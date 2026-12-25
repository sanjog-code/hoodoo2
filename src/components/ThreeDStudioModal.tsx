import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { X, RotateCw, Ruler, Compass, Layers } from 'lucide-react';
import type { Product } from '../types';
import { CATALOG_PRODUCTS } from '../data/products';

interface ThreeDStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialProduct: Product;
  initialColor?: string;
}

type CameraPreset = 'iso' | 'front' | 'back' | 'detail';

interface MetricDims {
  w: number;
  d: number;
  h: number;
}

const getSwatchHex = (product: Product, colorName: string): string => {
  const sw = product.swatches?.find((s) => s.name === colorName);
  return sw?.color || product.swatches?.[0]?.color || '#2A2928';
};

/**
 * Applies live dye-lot tinting to Fabric_Primary & Fabric_Rib material slots while
 * preserving hardware (brass/black), vulcanized rubber soles, laces, woven tags & emblems.
 */
const applyDyeLotTint = (root: THREE.Object3D, hex: string) => {
  const baseColor = new THREE.Color(hex);
  const ribColor = baseColor.clone().multiplyScalar(0.84);

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    mats.forEach((mat) => {
      if (!(mat instanceof THREE.MeshStandardMaterial)) return;
      const name = mat.name || '';
      if (name.startsWith('Fabric_Primary')) {
        mat.color.copy(baseColor);
        mat.map = null;
        mat.roughness = 0.94;
        mat.metalness = 0.0;
        mat.needsUpdate = true;
      } else if (name.startsWith('Fabric_Rib')) {
        mat.color.copy(ribColor);
        mat.map = null;
        mat.roughness = 0.96;
        mat.metalness = 0.0;
        mat.needsUpdate = true;
      }
    });
  });
};

const SHORT_SPECIMEN_LABELS: Record<string, string> = {
  'hd-01': 'Slab',
  'hd-02': 'Kiln',
  'hd-03': 'Plinth',
  'te-01': 'Vernon',
  'te-02': 'Dockside',
  'te-03': 'Pocket',
  'kk-01': 'Venice',
  'kk-02': 'Quarry',
  'kk-03': 'Mule',
  'ac-01': 'Tote',
  'ac-02': 'Beanie',
  'ac-03': 'Cap',
};

/**
 * Generates a subtle procedural limestone micro-grain roughness/color canvas texture
 * for the architectural 1:1 studio pedestal floor (zero external network fetches).
 */
const createPlinthTexture = (isDark: boolean): THREE.CanvasTexture => {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = isDark ? '#1D1C1A' : '#E3E0D8';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 4200; i++) {
    const x = (i * 73) % size;
    const y = (i * 137 + Math.floor(i / 256) * 29) % size;
    const v = (i * 19) % 14;
    ctx.fillStyle = isDark
      ? `rgba(255,255,255,${0.008 + v * 0.001})`
      : `rgba(20,20,19,${0.012 + v * 0.0015})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
};

export const ThreeDStudioModal: React.FC<ThreeDStudioModalProps> = ({
  isOpen,
  onClose,
  initialProduct,
  initialColor,
}) => {
  const [activeProduct, setActiveProduct] = useState<Product>(initialProduct);
  const [activeColor, setActiveColor] = useState<string>(
    initialColor || initialProduct.swatches?.[0]?.name || 'Asphalt'
  );
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [preset, setPreset] = useState<CameraPreset>('iso');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [metricDims, setMetricDims] = useState<MetricDims | null>(null);
  const [triCount, setTriCount] = useState<number>(0);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const modelGroupRef = useRef<THREE.Group | null>(null);
  const plinthGroupRef = useRef<THREE.Group | null>(null);
  const framingRef = useRef<{ center: THREE.Vector3; radius: number }>({
    center: new THREE.Vector3(0, 0.35, 0),
    radius: 0.45,
  });
  const targetCamRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const activeColorRef = useRef<string>(activeColor);
  const activeProductRef = useRef<Product>(activeProduct);
  const autoRotateRef = useRef<boolean>(autoRotate);

  activeColorRef.current = activeColor;
  activeProductRef.current = activeProduct;
  autoRotateRef.current = autoRotate;

  // Sync incoming product/color props when modal opens
  useEffect(() => {
    if (!isOpen) return;
    setActiveProduct(initialProduct);
    setActiveColor(initialColor || initialProduct.swatches?.[0]?.name || 'Asphalt');
    setPreset('iso');
    setAutoRotate(true);
  }, [isOpen, initialProduct, initialColor]);

  // Escape key & scroll lock
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  const moveCameraToPreset = useCallback((p: CameraPreset, instant = false) => {
    const { center, radius } = framingRef.current;
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;

    const fovRad = THREE.MathUtils.degToRad(cam.fov);
    const dist = (radius / Math.sin(fovRad / 2)) * 1.48;

    let pos: THREE.Vector3;
    let tgt = center.clone();

    switch (p) {
      case 'front':
        pos = new THREE.Vector3(center.x, center.y + radius * 0.14, center.z + dist * 0.98);
        break;
      case 'back':
        pos = new THREE.Vector3(center.x, center.y + radius * 0.14, center.z - dist * 0.98);
        break;
      case 'detail':
        pos = new THREE.Vector3(
          center.x + dist * 0.42,
          center.y + radius * 0.56,
          center.z + dist * 0.54
        );
        tgt = new THREE.Vector3(center.x, center.y + radius * 0.25, center.z);
        break;
      case 'iso':
      default:
        // Front-3/4 angle showcasing laces/vamp/pocket cleanly under key light
        pos = new THREE.Vector3(
          center.x - dist * 0.58,
          center.y + radius * 0.44,
          center.z + dist * 0.80
        );
        break;
    }

    if (instant) {
      cam.position.copy(pos);
      ctrl.target.copy(tgt);
      ctrl.update();
      targetCamRef.current = null;
    } else {
      targetCamRef.current = { pos, target: tgt };
    }
    setPreset(p);
  }, []);

  // Build WebGL scene once per modal open
  useEffect(() => {
    if (!isOpen || !mountRef.current) return;
    const container = mountRef.current;
    const isDark = document.documentElement.classList.contains('dark');

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isDark ? '#181715' : '#ECEAE4');
    sceneRef.current = scene;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 560;
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.01, 30);
    camera.position.set(1.0, 0.7, 1.35);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = isDark ? 1.15 : 1.04;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.minPolarAngle = 0.08;
    controls.addEventListener('start', () => {
      targetCamRef.current = null;
      setAutoRotate(false);
    });
    controlsRef.current = controls;

    // Architectural 3-point Concrete Dye-House Lighting
    const hemi = new THREE.HemisphereLight(
      isDark ? 0xd9d5cc : 0xfffdf8,
      isDark ? 0x262421 : 0xcfc9bc,
      isDark ? 0.95 : 1.15
    );
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff6e8, isDark ? 2.1 : 1.75);
    key.position.set(-2.4, 3.2, 2.8);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0004;
    key.shadow.radius = 3;
    scene.add(key);

    const fill = new THREE.DirectionalLight(0xdce6f5, 0.95);
    fill.position.set(2.6, 1.8, 1.8);
    scene.add(fill);

    const rim = new THREE.DirectionalLight(0xffffff, isDark ? 1.15 : 0.75);
    rim.position.set(0.4, 2.2, -2.8);
    scene.add(rim);

    // 1:1 Studio Pedestal Group (scaled dynamically around loaded Box3)
    const plinthGroup = new THREE.Group();
    const plinthTex = createPlinthTexture(isDark);
    const plinthGeo = new THREE.CylinderGeometry(0.55, 0.58, 0.035, 64);
    const plinthMat = new THREE.MeshStandardMaterial({
      map: plinthTex,
      roughness: 0.9,
      metalness: 0.02,
    });
    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    plinthMesh.position.y = -0.0185;
    plinthMesh.receiveShadow = true;
    plinthGroup.add(plinthMesh);

    const rimRingGeo = new THREE.RingGeometry(0.51, 0.516, 64);
    rimRingGeo.rotateX(-Math.PI / 2);
    const rimRingMat = new THREE.MeshBasicMaterial({
      color: isDark ? 0xb54a28 : 0xb54a28,
      transparent: true,
      opacity: 0.45,
    });
    const rimRing = new THREE.Mesh(rimRingGeo, rimRingMat);
    rimRing.position.y = -0.0005;
    plinthGroup.add(rimRing);

    // Concentric crosshair scale rings strictly inside circular pedestal (zero square overhang)
    const gridColor = isDark ? 0x3b3833 : 0xc6c0b4;
    const guideMat = new THREE.MeshBasicMaterial({
      color: gridColor,
      transparent: true,
      opacity: 0.6,
    });
    [0.18, 0.34].forEach((r) => {
      const rg = new THREE.RingGeometry(r, r + 0.004, 64);
      rg.rotateX(-Math.PI / 2);
      const rm = new THREE.Mesh(rg, guideMat);
      rm.position.y = -0.0007;
      plinthGroup.add(rm);
    });
    const crossVerts = new Float32Array([
      -0.5, -0.0006, 0, 0.5, -0.0006, 0,
      0, -0.0006, -0.5, 0, -0.0006, 0.5,
    ]);
    const crossGeo = new THREE.BufferGeometry();
    crossGeo.setAttribute('position', new THREE.BufferAttribute(crossVerts, 3));
    const crossMat = new THREE.LineBasicMaterial({ color: gridColor, transparent: true, opacity: 0.55 });
    plinthGroup.add(new THREE.LineSegments(crossGeo, crossMat));

    scene.add(plinthGroup);
    plinthGroupRef.current = plinthGroup;

    const modelGroup = new THREE.Group();
    scene.add(modelGroup);
    modelGroupRef.current = modelGroup;

    // Resize observer
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    // Animation loop
    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);

      if (targetCamRef.current) {
        camera.position.lerp(targetCamRef.current.pos, Math.min(1, dt * 6));
        controls.target.lerp(targetCamRef.current.target, Math.min(1, dt * 6));
        if (camera.position.distanceTo(targetCamRef.current.pos) < 0.005) {
          targetCamRef.current = null;
        }
      } else if (autoRotateRef.current && modelGroupRef.current) {
        modelGroupRef.current.rotation.y += dt * 0.42;
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      plinthTex.dispose();
      plinthGeo.dispose();
      plinthMat.dispose();
      rimRingGeo.dispose();
      rimRingMat.dispose();
      renderer.dispose();
      sceneRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      modelGroupRef.current = null;
      plinthGroupRef.current = null;
    };
  }, [isOpen]);

  // Load 1:1 metric GLB whenever activeProduct changes
  useEffect(() => {
    if (!isOpen || !modelGroupRef.current) return;
    const url = activeProduct.model3d;
    if (!url) {
      setLoadError('No 3D CAD file assigned to this lot.');
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);

    const group = modelGroupRef.current;
    // Dispose previous meshes/materials cleanly
    while (group.children.length > 0) {
      const child = group.children.pop()!;
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => m?.dispose());
        }
      });
    }
    group.rotation.set(0, 0, 0);

    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        if (cancelled || !modelGroupRef.current) return;
        const root = gltf.scene;
        // Strict 1:1 metric scale — Blender exported exact meters grounded at Y=0
        root.scale.set(1, 1, 1);

        let tris = 0;
        root.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            const g = obj.geometry;
            tris += g.index ? g.index.count / 3 : (g.attributes.position?.count || 0) / 3;
          }
        });

        // Compute true physical Box3 before adding
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        // Center X/Z at 0 and ground exact bottom at Y=0
        root.position.set(-center.x, -box.min.y, -center.z);
        applyDyeLotTint(root, getSwatchHex(activeProductRef.current, activeColorRef.current));

        modelGroupRef.current.add(root);

        // Recompute grounded Box3 for pedestal scaling & camera framing
        const groundedBox = new THREE.Box3().setFromObject(modelGroupRef.current);
        const gCenter = new THREE.Vector3();
        const gSize = new THREE.Vector3();
        groundedBox.getCenter(gCenter);
        groundedBox.getSize(gSize);

        const maxHoriz = Math.max(gSize.x, gSize.z);
        const maxDim = Math.max(gSize.x, gSize.y, gSize.z);
        const sphereRadius = Math.max(0.14, maxDim * 0.62);

        if (plinthGroupRef.current) {
          const pScale = Math.max(0.32, Math.min(1.35, (maxHoriz * 1.45) / 1.0));
          plinthGroupRef.current.scale.set(pScale, 1, pScale);
        }

        framingRef.current = { center: gCenter, radius: sphereRadius };
        if (controlsRef.current) {
          controlsRef.current.minDistance = sphereRadius * 0.9;
          controlsRef.current.maxDistance = sphereRadius * 6.5;
        }

        setMetricDims({
          w: +(gSize.x * 100).toFixed(1),
          d: +(gSize.z * 100).toFixed(1),
          h: +(gSize.y * 100).toFixed(1),
        });
        setTriCount(Math.round(tris));
        moveCameraToPreset('iso', true);
        setIsLoading(false);
      },
      undefined,
      () => {
        if (cancelled) return;
        setLoadError('Failed to load 1:1 Blender GLB asset.');
        setIsLoading(false);
      }
    );

    return () => {
      cancelled = true;
    };
  }, [isOpen, activeProduct, moveCameraToPreset]);

  // Live colorway swatch tinting without reloading GLB
  useEffect(() => {
    if (!isOpen || !modelGroupRef.current) return;
    applyDyeLotTint(modelGroupRef.current, getSwatchHex(activeProduct, activeColor));
  }, [isOpen, activeProduct, activeColor]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`1:1 3D Studio — ${activeProduct.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[1280px] h-[92vh] max-h-[820px] bg-stone-ground border border-stone-line flex flex-col overflow-hidden shadow-2xl">
        {/* Top Architectural Bar */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-stone-line bg-stone-slab">
          <div className="flex items-center gap-3 min-w-0">
            <span className="px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-[0.16em] bg-ochre text-white shrink-0">
              {activeProduct.lot}
            </span>
            <h2 className="font-display text-lg sm:text-2xl font-extrabold uppercase tracking-tight text-stone-ink truncate">
              {activeProduct.name}
            </h2>
            <span className="hidden md:inline text-[10px] font-mono uppercase tracking-[0.14em] text-stone-muted">
              · BLENDER 5.3 · 1:1 METRIC CAD
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close 3D Studio"
            className="w-9 h-9 flex items-center justify-center border border-stone-line hover:border-ochre hover:text-ochre text-stone-ink transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Main Viewport + Inspector Sidebar */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          {/* WebGL Stage */}
          <div className="relative flex-1 min-h-[320px] bg-[#ECEAE4] dark:bg-[#181715]">
            <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

            {/* Top-left 1:1 Metric Readout */}
            <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-stone-ground/90 border border-stone-line text-[10px] font-mono uppercase tracking-[0.12em] text-stone-ink">
                <Ruler className="w-3 h-3 text-ochre" aria-hidden="true" />
                <span className="tabular-lot">
                  {metricDims
                    ? `${metricDims.w} × ${metricDims.d} × ${metricDims.h} cm`
                    : activeProduct.dimensionsCm}
                </span>
              </div>
              {triCount > 0 && (
                <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 bg-stone-ground/90 border border-stone-line text-[10px] font-mono uppercase tracking-[0.12em] text-stone-muted">
                  <Layers className="w-3 h-3" aria-hidden="true" />
                  <span className="tabular-lot">{triCount.toLocaleString()} TRIS</span>
                </div>
              )}
            </div>

            {/* Bottom Camera Preset Bar */}
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
              <div className="inline-flex items-center border border-stone-line bg-stone-ground/92 pointer-events-auto">
                {(['iso', 'front', 'back', 'detail'] as CameraPreset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setAutoRotate(false);
                      moveCameraToPreset(p);
                    }}
                    className={`px-2.5 sm:px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.14em] transition-colors ${
                      preset === p
                        ? 'bg-ochre text-white font-bold'
                        : 'text-stone-ink hover:bg-stone-slab'
                    }`}
                  >
                    {p === 'iso' ? '3/4' : p.toUpperCase()}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setAutoRotate((r) => !r)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 border text-[10px] font-mono uppercase tracking-[0.14em] pointer-events-auto transition-colors ${
                  autoRotate
                    ? 'border-ochre bg-stone-ground/92 text-ochre font-bold'
                    : 'border-stone-line bg-stone-ground/92 text-stone-ink hover:border-ochre'
                }`}
              >
                <RotateCw className={`w-3 h-3 ${autoRotate ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>{autoRotate ? 'ORBIT ON' : 'ORBIT OFF'}</span>
              </button>
            </div>

            {/* Loading / Error State */}
            {(isLoading || loadError) && (
              <div className="absolute inset-0 flex items-center justify-center bg-stone-ground/80 backdrop-blur-[2px]">
                {loadError ? (
                  <p className="text-xs font-mono uppercase tracking-wider text-ochre px-4 text-center">
                    {loadError}
                  </p>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <Compass className="w-5 h-5 text-ochre animate-spin" aria-hidden="true" />
                    <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-stone-ink">
                      Loading 1:1 Metric Mesh...
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Inspector Panel */}
          <aside className="w-full lg:w-[300px] border-t lg:border-t-0 lg:border-l border-stone-line bg-stone-ground p-4 sm:p-5 flex flex-col gap-5 overflow-y-auto shrink-0">
            {/* Dye-Lot Pigment Swatches */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-stone-muted">
                  Live Dye-Lot Tint
                </span>
                <span className="text-[10px] font-mono uppercase text-stone-ink">
                  {activeColor}
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                {(activeProduct.swatches || []).map((sw) => {
                  const selected = sw.name === activeColor;
                  return (
                    <button
                      key={sw.name}
                      type="button"
                      onClick={() => setActiveColor(sw.name)}
                      title={sw.name}
                      aria-label={`Apply pigment ${sw.name}`}
                      className={`w-8 h-8 rounded-full border border-stone-line transition-transform ${
                        selected
                          ? 'ring-2 ring-ochre ring-offset-2 ring-offset-stone-ground scale-105'
                          : 'opacity-85 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: sw.color }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Fabric Specs */}
            <div className="space-y-2 border-t border-stone-line pt-4">
              <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-stone-muted block">
                Specification
              </span>
              <p className="text-xs text-stone-muted leading-relaxed">
                {activeProduct.description}
              </p>
              <ul className="space-y-1 pt-1">
                {activeProduct.fabricSpecs.map((spec) => (
                  <li key={spec} className="text-[11px] font-mono text-stone-ink flex items-center gap-2">
                    <span className="w-1 h-1 bg-ochre shrink-0" aria-hidden="true" />
                    <span>{spec}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* In-Modal 12-Lot Switcher */}
            <div className="space-y-2 border-t border-stone-line pt-4 flex-1">
              <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-stone-muted block">
                Switch Specimen (12 Lots)
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {CATALOG_PRODUCTS.map((item) => {
                  const isCurrent = item.id === activeProduct.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveProduct(item);
                        setActiveColor(item.swatches?.[0]?.name || 'Asphalt');
                      }}
                      className={`px-2 py-1.5 text-left border text-[10px] font-mono uppercase tracking-[0.06em] transition-colors truncate ${
                        isCurrent
                          ? 'border-ochre bg-stone-slab text-ochre font-bold'
                          : 'border-stone-line text-stone-muted hover:text-stone-ink hover:border-stone-ink'
                      }`}
                      title={item.name}
                    >
                      {item.lot.replace('LOT ', '#')} · {SHORT_SPECIMEN_LABELS[item.id] || item.name.split(' ')[0]}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
