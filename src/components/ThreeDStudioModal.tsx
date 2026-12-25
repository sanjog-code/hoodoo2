import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { X, RotateCw, Camera, Sparkles, Move3d } from 'lucide-react';
import type { Product, Swatch } from '../types';
import { BrandPalette, PALETTES } from './HoodooLogo';

interface ThreeDStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProduct: Product;
  initialColor?: string;
  palette?: BrandPalette;
}

// Module-level caches for zero-latency colorway swapping and minimal memory footprint
const textureCache = new Map<string, THREE.Texture>();
let sharedKicksNormal: THREE.Texture | null = null;
let sharedKicksRoughness: THREE.Texture | null = null;
let sharedHoodieNormal: THREE.Texture | null = null;
let sharedTeeNormal: THREE.Texture | null = null;
let sharedDracoLoader: DRACOLoader | null = null;

const getDracoLoader = () => {
  if (!sharedDracoLoader) {
    sharedDracoLoader = new DRACOLoader();
    sharedDracoLoader.setDecoderPath('/draco/');
    sharedDracoLoader.preload();
  }
  return sharedDracoLoader;
};

const detectLowEndDevice = (): boolean => {
  if (typeof navigator === 'undefined' || typeof window === 'undefined') return false;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  return cores <= 4 || (typeof mem === 'number' && mem <= 4) || coarsePointer;
};

const getSharedFabricNormal = (isHoodie: boolean, anisotropy: number): THREE.Texture | null => {
  if (isHoodie && sharedHoodieNormal) return sharedHoodieNormal;
  if (!isHoodie && sharedTeeNormal) return sharedTeeNormal;

  const size = 128; // Lightweight 128x128 tileable procedural normal map (4x faster than 256)
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const imgData = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      let nx = 128;
      let ny = 128;

      if (isHoodie) {
        const u = (x / size) * Math.PI * 32;
        const v = (y / size) * Math.PI * 32;
        const twill = Math.sin(u + v) * 0.4 + Math.sin(u * 2 - v) * 0.15;
        const micro = (((x * 13 + y * 29) % 17) / 17) * 0.1 - 0.05;
        nx = Math.min(255, Math.max(0, Math.floor(((twill + micro) * 0.45 + 0.5) * 255)));
        ny = Math.min(255, Math.max(0, Math.floor((Math.cos(u - v) * 0.35 + 0.5) * 255)));
      } else {
        const u = (x / size) * Math.PI * 44;
        const v = (y / size) * Math.PI * 44;
        const wale = Math.sin(u * 2) * 0.35 + Math.cos(v) * 0.15;
        nx = Math.min(255, Math.max(0, Math.floor((wale * 0.4 + 0.5) * 255)));
        ny = Math.min(255, Math.max(0, Math.floor((Math.sin(v * 2) * 0.2 + 0.5) * 255)));
      }

      imgData.data[idx] = nx;
      imgData.data[idx + 1] = ny;
      imgData.data[idx + 2] = 255;
      imgData.data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const normalTex = new THREE.CanvasTexture(canvas);
  normalTex.wrapS = THREE.RepeatWrapping;
  normalTex.wrapT = THREE.RepeatWrapping;
  normalTex.repeat.set(isHoodie ? 28 : 36, isHoodie ? 28 : 36);
  normalTex.anisotropy = anisotropy;

  if (isHoodie) sharedHoodieNormal = normalTex;
  else sharedTeeNormal = normalTex;

  return normalTex;
};

const disposeObjectGeometryAndMaterials = (root: THREE.Object3D) => {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      mesh.geometry?.dispose();
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else {
        mesh.material?.dispose();
      }
    }
  });
};

export const ThreeDStudioModal: React.FC<ThreeDStudioModalProps> = ({
  isOpen,
  onClose,
  initialProduct,
  initialColor,
  palette = 'silver',
}) => {
  const currentPalette = PALETTES[palette] || PALETTES.silver;
  const mountRef = useRef<HTMLDivElement>(null);

  const activeProduct = initialProduct;
  const [activeColor, setActiveColor] = useState<string>(
    initialColor || initialProduct.swatches?.[0]?.name || 'Standard'
  );
  const [isAutoRotate, setIsAutoRotate] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
    return true;
  });
  const [activePreset, setActivePreset] = useState<'front' | 'back' | 'angle' | 'close'>('front');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [snapshotTaken, setSnapshotTaken] = useState<boolean>(false);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const currentModelGroupRef = useRef<THREE.Group | null>(null);
  const fabricMeshRef = useRef<THREE.Mesh | null>(null);
  const floorRef = useRef<THREE.Mesh | null>(null);
  const pedestalRef = useRef<THREE.Mesh | null>(null);
  const needsRenderRef = useRef<boolean>(true);
  const isLowEndRef = useRef<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setActiveColor(initialColor || initialProduct.swatches?.[0]?.name || 'Standard');
      setActivePreset('front');
    }
  }, [isOpen, initialProduct.id, initialColor]);

  // Main Three.js Scene Setup with hardware-adaptive quality & on-demand rendering
  useEffect(() => {
    if (!isOpen || !mountRef.current) return;

    const container = mountRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;
    const lowEnd = detectLowEndDevice();
    isLowEndRef.current = lowEnd;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 50);
    camera.position.set(0, 0.08, 2.2);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: !lowEnd,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: lowEnd ? 'default' : 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowEnd ? 1.25 : 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.0;
    controls.maxDistance = 4.0;
    controls.maxPolarAngle = Math.PI / 2 + 0.12;
    controls.target.set(0, -0.05, 0);
    controls.autoRotate = isAutoRotate;
    controls.autoRotateSpeed = 1.4;
    controlsRef.current = controls;

    controls.addEventListener('change', () => {
      needsRenderRef.current = true;
    });

    // Balanced 3-Light Studio Rig + Ambient
    const keyLight = new THREE.DirectionalLight(0xfff6ec, 3.2);
    keyLight.position.set(2.2, 3.0, 2.0);
    keyLight.castShadow = true;
    const shadowSize = lowEnd ? 512 : 1024;
    keyLight.shadow.mapSize.width = shadowSize;
    keyLight.shadow.mapSize.height = shadowSize;
    keyLight.shadow.bias = -0.0003;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xdbeafe, 1.3);
    fillLight.position.set(-2.5, 1.5, 1.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 4.0);
    rimLight.position.set(0, 2.8, -2.4);
    scene.add(rimLight);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambientLight);

    const floorGeo = new THREE.PlaneGeometry(14, 14);
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.42 });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -1.12;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);
    floorRef.current = floorMesh;

    const pedestalGeo = new THREE.CylinderGeometry(0.85, 0.90, 0.03, lowEnd ? 32 : 48);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x141416,
      roughness: 0.45,
      metalness: 0.25,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = -1.13;
    pedestal.receiveShadow = true;
    scene.add(pedestal);
    pedestalRef.current = pedestal;

    // On-demand render loop: pauses when tab hidden or idle with autoRotate off
    let animationFrameId = 0;
    let lastFrameTime = 0;
    const minFrameMs = lowEnd ? 32 : 16; // Cap ~30fps on low-end GPUs, 60fps otherwise
    needsRenderRef.current = true;

    const animate = (now: number) => {
      animationFrameId = requestAnimationFrame(animate);
      if (document.hidden) return;
      if (now - lastFrameTime < minFrameMs) return;

      const updated = controls.update();
      if (controls.autoRotate || updated || needsRenderRef.current) {
        lastFrameTime = now;
        needsRenderRef.current = false;
        renderer.render(scene, camera);
      }
    };
    animationFrameId = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container || !camera || !renderer) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      needsRenderRef.current = true;
    };
    window.addEventListener('resize', handleResize);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'p' || e.key === 'P') {
        take4KSnapshot();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      cancelAnimationFrame(animationFrameId);
      if (currentModelGroupRef.current) {
        scene.remove(currentModelGroupRef.current);
        disposeObjectGeometryAndMaterials(currentModelGroupRef.current);
        currentModelGroupRef.current = null;
      }
      floorGeo.dispose();
      floorMat.dispose();
      pedestalGeo.dispose();
      pedestalMat.dispose();
      controls.dispose();
      renderer.dispose();
      sceneRef.current = null;
      cameraRef.current = null;
      rendererRef.current = null;
      controlsRef.current = null;
    };
  }, [isOpen]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = isAutoRotate;
      needsRenderRef.current = true;
    }
  }, [isAutoRotate]);

  // Load 3D Model once per product open
  useEffect(() => {
    if (!isOpen || !sceneRef.current) return;

    let cancelled = false;
    setIsLoading(true);
    const modelPath = activeProduct.model3d || '/assets/models/hoodie_master.glb';
    const isKicks = activeProduct.category === 'kicks' || modelPath.includes('kicks');

    if (currentModelGroupRef.current && sceneRef.current) {
      sceneRef.current.remove(currentModelGroupRef.current);
      disposeObjectGeometryAndMaterials(currentModelGroupRef.current);
      currentModelGroupRef.current = null;
    }

    const loader = new GLTFLoader();
    loader.setDRACOLoader(getDracoLoader());

    loader.load(
      modelPath,
      (gltf) => {
        if (cancelled || !sceneRef.current) {
          disposeObjectGeometryAndMaterials(gltf.scene);
          return;
        }

        const model = gltf.scene;

        if (isKicks) {
          model.scale.set(3.4, 3.4, 3.4);
          model.position.set(0, -0.06, 0);
          model.rotation.y = -Math.PI / 4;

          if (floorRef.current) floorRef.current.position.y = -0.32;
          if (pedestalRef.current) pedestalRef.current.position.y = -0.33;

          if (cameraRef.current && controlsRef.current) {
            cameraRef.current.position.set(0.65, 0.38, 0.95);
            controlsRef.current.target.set(0, 0.05, 0);
            controlsRef.current.minDistance = 0.35;
            controlsRef.current.maxDistance = 2.5;
            controlsRef.current.update();
          }
        } else {
          model.scale.set(1.15, 1.15, 1.15);
          model.position.set(0, 0, 0);
          model.rotation.y = 0;

          if (floorRef.current) floorRef.current.position.y = -1.12;
          if (pedestalRef.current) pedestalRef.current.position.y = -1.13;

          if (cameraRef.current && controlsRef.current) {
            cameraRef.current.position.set(0, 0.08, 2.2);
            controlsRef.current.target.set(0, -0.05, 0);
            controlsRef.current.minDistance = 0.8;
            controlsRef.current.maxDistance = 4.0;
            controlsRef.current.update();
          }
        }

        fabricMeshRef.current = null;
        model.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            if (!mesh.material || !(mesh.material as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
              mesh.material = new THREE.MeshStandardMaterial({
                color: 0xffffff,
                roughness: 0.72,
                metalness: 0.05,
              });
            }
            fabricMeshRef.current = mesh;
          }
        });

        sceneRef.current.add(model);
        currentModelGroupRef.current = model;
        setIsLoading(false);
        needsRenderRef.current = true;

        applyActiveColorway();
      },
      undefined,
      (err) => {
        if (!cancelled) {
          console.error('Error loading 3D model:', err);
          setIsLoading(false);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [activeProduct.id, isOpen]);

  const getTextureAtlasUrl = (model3dPath: string | undefined, swatchName: string) => {
    let modelKey = 'hero';
    if (model3dPath) {
      const match = model3dPath.match(/(?:hoodie|tee|kicks)_([a-z0-9]+)\.glb/i);
      if (match) {
        modelKey = match[1] === 'master' ? 'hero' : match[1];
      }
    }

    const lower = (swatchName || '').toLowerCase().trim();

    // Exact model+swatch overrides for multi-keyword swatch labels
    const exactOverrides: Record<string, Record<string, string>> = {
      p1: { 'royal blue': 'blue', 'crimson red': 'red' },
      p5: { 'washed black': 'black', 'golden sunset': 'gold' },
      p6: { 'carbon black': 'carbon' },
      p9: { 'triple obsidian': 'black' },
      p10: { 'onyx & bone': 'onyx' },
      p11: { 'chocolate suede': 'choco' },
      p12: { 'obsidian & crimson': 'crimson' },
      p14: { 'washed onyx': 'onyx' },
      p15: { 'washed pine': 'pine', 'slate charcoal': 'slate' },
      p16: { 'off-white raw duck': 'duck', 'navy blue heavyweight': 'navy' },
    };

    let matchedSlug = exactOverrides[modelKey]?.[lower] || '';

    if (!matchedSlug) {
      // Match whole words first so 'ash' never collides with 'washed'
      const validSlugs = [
        'asphalt', 'charcoal', 'obsidian', 'espresso', 'graphite',
        'crimson', 'indigo', 'emerald', 'carbon', 'cement',
        'cocoa', 'choco', 'khaki', 'olive', 'maroon', 'ivory',
        'noir', 'onyx', 'sail', 'duck', 'moss', 'navy',
        'royal', 'blue', 'black', 'white', 'bone', 'sand',
        'rose', 'sage', 'pine', 'slate', 'grey', 'gold',
        'ash', 'tan', 'red', 'jet',
      ];
      for (const slug of validSlugs) {
        const re = new RegExp(`\\b${slug}\\b`, 'i');
        if (re.test(lower)) {
          matchedSlug = slug;
          break;
        }
      }
    }

    if (matchedSlug === 'blue' && modelKey !== 'p1') matchedSlug = 'royal';
    if (!matchedSlug) {
      const defaults: Record<string, string> = {
        hero: 'asphalt',
        p1: 'black',
        p2: 'cocoa',
        p3: 'black',
        p4: 'sand',
        p5: 'white',
        p6: 'carbon',
        p7: 'sand',
        p8: 'indigo',
        p9: 'bone',
        p10: 'noir',
        p11: 'choco',
        p12: 'sail',
        p13: 'asphalt',
        p14: 'graphite',
        p15: 'espresso',
        p16: 'obsidian',
      };
      matchedSlug = defaults[modelKey] || 'black';
    }

    return {
      atlasUrl: `/assets/models/textures/tex_${modelKey}_${matchedSlug}.webp`,
      fallbackUrl: `/assets/models/textures/tex_${modelKey}.webp`,
    };
  };

  const applyActiveColorway = () => {
    const currentSwatch =
      activeProduct.swatches?.find((s) => s.name === activeColor) ||
      activeProduct.swatches?.[0];

    if (!fabricMeshRef.current) return;

    const mat = fabricMeshRef.current.material as THREE.MeshStandardMaterial;
    if (!mat) return;

    const isKicks = activeProduct.category === 'kicks' || (activeProduct.model3d || '').includes('kicks');
    const { atlasUrl, fallbackUrl } = getTextureAtlasUrl(
      activeProduct.model3d,
      currentSwatch?.name || activeColor
    );

    const textureLoader = new THREE.TextureLoader();
    const maxAniso = Math.min(
      rendererRef.current?.capabilities.getMaxAnisotropy() || 4,
      isLowEndRef.current ? 2 : 4
    );

    const loadCachedTexture = (
      url: string,
      isSRGB: boolean,
      onDone: (tex: THREE.Texture) => void,
      onErr?: () => void
    ) => {
      if (textureCache.has(url)) {
        onDone(textureCache.get(url)!);
        return;
      }
      textureLoader.load(
        url,
        (tex) => {
          if (isSRGB) tex.colorSpace = THREE.SRGBColorSpace;
          tex.flipY = false;
          tex.anisotropy = maxAniso;
          textureCache.set(url, tex);
          onDone(tex);
        },
        undefined,
        onErr
      );
    };

    if (isKicks) {
      const normalUrl = '/assets/models/shoe_textures/normal_opt.webp';
      const ormUrl = '/assets/models/shoe_textures/orm_opt.webp';

      const applyKicksPbr = () => {
        if (sharedKicksNormal) {
          mat.normalMap = sharedKicksNormal;
          mat.normalScale = new THREE.Vector2(0.85, 0.85);
        }
        if (sharedKicksRoughness) {
          mat.roughnessMap = sharedKicksRoughness;
          mat.metalnessMap = sharedKicksRoughness;
        }

        if (activeProduct.id === 'wc-cat-11') {
          mat.roughness = 0.88;
          mat.metalness = 0.02;
        } else if (activeProduct.id === 'wc-cat-10') {
          mat.roughness = 0.76;
          mat.metalness = 0.08;
        } else if (activeProduct.id === 'wc-cat-16') {
          mat.roughness = 0.82;
          mat.metalness = 0.03;
        } else {
          mat.roughness = 0.68;
          mat.metalness = 0.05;
        }

        mat.color.set(0xffffff);
        mat.needsUpdate = true;
        needsRenderRef.current = true;
      };

      if (!sharedKicksNormal) {
        textureLoader.load(normalUrl, (normTex) => {
          normTex.flipY = false;
          normTex.anisotropy = maxAniso;
          sharedKicksNormal = normTex;
          applyKicksPbr();
        });
      }
      if (!sharedKicksRoughness) {
        textureLoader.load(ormUrl, (aoTex) => {
          aoTex.flipY = false;
          sharedKicksRoughness = aoTex;
          applyKicksPbr();
        });
      }

      loadCachedTexture(
        atlasUrl,
        true,
        (diffuseTex) => {
          mat.map = diffuseTex;
          applyKicksPbr();
        },
        () => {
          loadCachedTexture(fallbackUrl, true, (tex) => {
            mat.map = tex;
            applyKicksPbr();
          });
        }
      );
      return;
    }

    const isHoodie = activeProduct.category === 'hoodie' || (activeProduct.model3d || '').includes('hoodie');
    const fabricNormal = getSharedFabricNormal(isHoodie, maxAniso);

    const applyApparelTexture = (tex: THREE.Texture) => {
      mat.map = tex;
      if (fabricNormal) {
        mat.normalMap = fabricNormal;
        mat.normalScale = new THREE.Vector2(isHoodie ? 0.42 : 0.30, isHoodie ? 0.42 : 0.30);
      }
      mat.color.set(0xffffff);
      mat.roughness = isHoodie ? 0.90 : 0.84;
      mat.metalness = 0.02;
      mat.needsUpdate = true;
      needsRenderRef.current = true;
    };

    loadCachedTexture(
      atlasUrl,
      true,
      applyApparelTexture,
      () => {
        loadCachedTexture(fallbackUrl, true, applyApparelTexture);
      }
    );
  };

  useEffect(() => {
    applyActiveColorway();
  }, [activeColor]);

  const setCameraPreset = (view: 'front' | 'back' | 'angle' | 'close') => {
    if (!cameraRef.current || !controlsRef.current) return;
    setActivePreset(view);
    setIsAutoRotate(false);
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    const isKicks = activeProduct.category === 'kicks' || (activeProduct.model3d || '').includes('kicks');

    if (isKicks) {
      if (view === 'front') {
        cam.position.set(0.65, 0.28, 0.65);
        ctrl.target.set(0, 0.05, 0);
      } else if (view === 'back') {
        cam.position.set(-0.65, 0.28, -0.65);
        ctrl.target.set(0, 0.05, 0);
      } else if (view === 'angle') {
        cam.position.set(0.85, 0.40, 0.85);
        ctrl.target.set(0, 0.05, 0);
      } else if (view === 'close') {
        cam.position.set(0.38, 0.20, 0.42);
        ctrl.target.set(0, 0.05, 0);
      }
    } else {
      if (view === 'front') {
        cam.position.set(0, 0.08, 2.2);
        ctrl.target.set(0, -0.05, 0);
      } else if (view === 'back') {
        cam.position.set(0, 0.08, -2.2);
        ctrl.target.set(0, -0.05, 0);
      } else if (view === 'angle') {
        cam.position.set(1.4, 0.30, 1.6);
        ctrl.target.set(0, -0.05, 0);
      } else if (view === 'close') {
        cam.position.set(0, 0.20, 1.20);
        ctrl.target.set(0, 0.14, 0);
      }
    }
    ctrl.update();
    needsRenderRef.current = true;
  };

  const take4KSnapshot = () => {
    if (!rendererRef.current || !sceneRef.current || !cameraRef.current) return;
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;

    const origWidth = renderer.domElement.clientWidth || 1280;
    const origHeight = renderer.domElement.clientHeight || 720;
    const targetW = isLowEndRef.current ? 1920 : 2560;
    const targetH = isLowEndRef.current ? 1080 : 1440;

    renderer.setSize(targetW, targetH, false);
    camera.aspect = targetW / targetH;
    camera.updateProjectionMatrix();

    renderer.render(scene, camera);
    const dataURL = renderer.domElement.toDataURL('image/png');

    const link = document.createElement('a');
    link.download = `HOODOO_3D_${activeProduct.name.replace(/\s+/g, '_')}_${activeColor}.png`;
    link.href = dataURL;
    link.click();

    renderer.setSize(origWidth, origHeight, false);
    camera.aspect = origWidth / origHeight;
    camera.updateProjectionMatrix();
    needsRenderRef.current = true;

    setSnapshotTaken(true);
    setTimeout(() => setSnapshotTaken(false), 2500);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#09090b]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-3d-title"
    >
      {/* 3D WebGL Canvas Viewport */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing select-none" />

      {/* Top Header Floating Dock */}
      <div className="absolute top-0 left-0 right-0 p-5 sm:p-6 flex items-center justify-between pointer-events-none z-20">
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-xl ${currentPalette.studioAccentClass} flex items-center justify-center`}>
            <Move3d className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className={`text-[10px] font-mono font-bold uppercase tracking-widest ${currentPalette.badgeText}`}>
              3D ATELIER VIEWPORT · 360° INSPECTION
            </div>
            <h2 id="studio-3d-title" className="text-sm sm:text-base font-extrabold tracking-tight text-white uppercase font-sans">
              {activeProduct.name}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-3 pointer-events-auto">
          <button
            onClick={take4KSnapshot}
            aria-label="Export HD render frame"
            className="hidden sm:flex items-center gap-2 px-3.5 py-2 rounded-full bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-mono font-bold tracking-wider border border-neutral-700/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400"
            title="Export Frame (Hotkey: P)"
          >
            <Camera className={`w-3.5 h-3.5 ${currentPalette.badgeText}`} aria-hidden="true" />
            <span>EXPORT FRAME (P)</span>
          </button>

          <button
            onClick={onClose}
            aria-label="Close 3D View Space"
            className="p-2.5 rounded-full bg-neutral-900 hover:bg-neutral-800 text-white border border-neutral-700 transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Left Dock: Dedicated Single-Item Specification HUD */}
      <div className="absolute left-6 top-24 pointer-events-auto z-20 max-w-[260px] hidden sm:flex flex-col gap-3">
        <div className="p-4 rounded-2xl bg-neutral-950/90 border border-neutral-800 shadow-lg">
          <div className="flex items-center gap-2 mb-2">
            <span className={`px-2 py-0.5 rounded-full text-[9px] font-mono font-bold tracking-widest uppercase border border-neutral-800 ${currentPalette.badgeBg} ${currentPalette.badgeText}`}>
              {activeProduct.category}
            </span>
            <span className="text-[10px] font-mono font-bold text-neutral-400 tabular-nums">
              ${activeProduct.price} USD
            </span>
          </div>

          <h3 className="text-xs font-sans font-black uppercase tracking-tight text-white leading-snug mb-1">
            {activeProduct.name}
          </h3>
          <p className="text-[10px] font-mono text-neutral-400 mb-3 leading-relaxed">
            {activeProduct.subtitle}
          </p>

          {activeProduct.fabricSpecs && activeProduct.fabricSpecs.length > 0 && (
            <div className="space-y-1.5 pt-2.5 border-t border-neutral-800">
              <div className="text-[9px] font-mono font-bold text-neutral-300 uppercase tracking-wider">
                MATERIAL & SPECS:
              </div>
              <ul className="space-y-1 text-[9px] font-mono text-neutral-400">
                {activeProduct.fabricSpecs.slice(0, 3).map((spec, i) => (
                  <li key={i} className="flex items-center gap-1.5">
                    <span className="w-1 h-1 rounded-full bg-neutral-600 flex-shrink-0" />
                    <span className="truncate">{spec}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mt-3 pt-2.5 border-t border-neutral-800 flex items-center gap-2 text-[9px] font-mono text-neutral-400">
            <Move3d className="w-3.5 h-3.5 text-neutral-400 flex-shrink-0" aria-hidden="true" />
            <span>DRAG TO ORBIT · SCROLL TO ZOOM</span>
          </div>
        </div>
      </div>

      {/* Right Dock: Camera Presets & Auto-Rotate */}
      <div className="absolute right-6 top-24 flex flex-col gap-2 pointer-events-auto z-20">
        <button
          onClick={() => setIsAutoRotate((prev) => !prev)}
          aria-label="Toggle Auto-Rotate"
          className={`flex items-center gap-2 px-3 py-2 rounded-full text-xs font-mono font-bold tracking-wider border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 ${
            isAutoRotate
              ? `${currentPalette.buttonClass} border-transparent`
              : 'bg-neutral-900 text-neutral-400 border-neutral-700 hover:text-white'
          }`}
          title="Toggle Auto-Rotate"
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span>{isAutoRotate ? 'ORBIT ON' : 'ORBIT OFF'}</span>
        </button>

        <div className="flex flex-col gap-1 p-1 bg-neutral-950/90 border border-neutral-800 rounded-2xl" role="radiogroup" aria-label="Camera angles">
          {[
            { id: 'front', label: 'FRONT' },
            { id: 'angle', label: '45° ANGLE' },
            { id: 'back', label: 'BACK' },
            { id: 'close', label: 'CLOSE-UP' },
          ].map((preset) => (
            <button
              key={preset.id}
              onClick={() => setCameraPreset(preset.id as 'front' | 'back' | 'angle' | 'close')}
              role="radio"
              aria-checked={activePreset === preset.id}
              aria-label={`Camera view ${preset.label}`}
              className={`px-3 py-2 min-h-[36px] text-[10px] font-mono font-bold uppercase rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-neutral-400 ${
                activePreset === preset.id
                  ? 'bg-neutral-800 text-white font-extrabold'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Floating Control Dock: Real-Time Colorway Switching */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-3 pointer-events-auto z-20 max-w-lg w-full px-4">
        <div className="flex items-center gap-3 px-5 py-2.5 rounded-full bg-neutral-950/95 border border-neutral-800 shadow-lg">
          <div className="text-[10px] font-mono font-bold text-neutral-400 uppercase tracking-widest flex items-center gap-1.5 mr-1">
            <Sparkles className={`w-3.5 h-3.5 ${currentPalette.badgeText}`} aria-hidden="true" />
            <span>COLORWAY:</span>
          </div>

          <div className="flex items-center gap-2" role="radiogroup" aria-label="3D model colorway options">
            {activeProduct.swatches?.map((swatch: Swatch) => {
              const isSelected = activeColor === swatch.name;
              return (
                <button
                  key={swatch.name}
                  onClick={() => setActiveColor(swatch.name)}
                  role="radio"
                  aria-checked={isSelected}
                  className={`group relative min-w-[40px] min-h-[40px] flex items-center justify-center p-1.5 rounded-full transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-400 ${
                    isSelected ? `scale-110 ring-2 ${currentPalette.ringClass}` : 'opacity-75 hover:opacity-100'
                  }`}
                  title={`Apply ${swatch.name} in 3D`}
                  aria-label={`Select colorway ${swatch.name}`}
                >
                  <div
                    className="w-6 h-6 rounded-full border border-neutral-600 shadow-inner"
                    style={{ backgroundColor: swatch.color }}
                  />
                  {isSelected && (
                    <span className="absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-neutral-900 border border-neutral-700 text-white text-[9px] font-mono font-bold whitespace-nowrap pointer-events-none">
                      {swatch.name}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-widest">
          DRAG TO ORBIT 360° • SCROLL TO ZOOM • SHIFT+DRAG TO PAN
        </span>
      </div>

      {isLoading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 z-30">
          <div className="w-10 h-10 rounded-full border-2 border-neutral-400 border-t-transparent animate-spin mb-3" />
          <span className={`text-xs font-mono font-bold ${currentPalette.badgeText} uppercase tracking-widest`}>
            LOADING 3D GARMENT...
          </span>
        </div>
      )}

      {snapshotTaken && (
        <div className={`absolute top-20 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full ${currentPalette.buttonClass} text-xs font-mono font-bold uppercase tracking-widest shadow-lg z-40 transition-opacity`}>
          FRAME SAVED TO DOWNLOADS
        </div>
      )}
    </div>
  );
};
