"""
HOODOO Atelier — Neural Background Removal, True Colorway Dyeing & Unified Scale Normalization
Produces 72 razor-clean transparent RGBA WebP cutouts (12 SKUs x 3 colorways x front/back)
in public/assets/cutouts_v2/, with zero limestone halos and consistent physical framing.

Usage:
  python scripts/build_cutouts_v2.py --stage masters
  python scripts/build_cutouts_v2.py --stage all
"""
import argparse
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = r"C:\Users\sanjo\Downloads\hoodoo2"
SRC_DIR = os.path.join(ROOT, "public", "assets", "collection_v2")
RAW_BACKS_DIR = os.path.join(ROOT, ".impeccable", "backs_v2")
MASTER_RGBA_DIR = os.path.join(ROOT, ".impeccable", "masters_rgba")
OUT_DIR = os.path.join(ROOT, "public", "assets", "cutouts_v2")

os.makedirs(MASTER_RGBA_DIR, exist_ok=True)
os.makedirs(OUT_DIR, exist_ok=True)

CANVAS_W, CANVAS_H = 800, 920

# Exact category-calibrated scale boxes (max_w_ratio, max_h_ratio, bottom_margin_ratio)
SCALE_PROFILES = {
    "hd-01": (0.90, 0.88, 0.05),
    "hd-02": (0.90, 0.88, 0.05),
    "hd-03": (0.89, 0.87, 0.05),
    "te-01": (0.84, 0.80, 0.09),
    "te-02": (0.88, 0.82, 0.08),
    "te-03": (0.84, 0.80, 0.09),
    "kk-01": (0.84, 0.56, 0.16),
    "kk-02": (0.84, 0.60, 0.15),
    "kk-03": (0.82, 0.52, 0.18),
    "ac-01": (0.76, 0.84, 0.07),
    "ac-02": (0.64, 0.64, 0.14),
    "ac-03": (0.76, 0.62, 0.15),
}

# SKU -> (category_kind, [(slug, hex, is_lead, real_front_override, real_back_override)])
SKU_SPECS = {
    "hd-01": ("garment", [
        ("asphalt",        "#2A2928", True,  "hd_01_front", "hd_01_back"),
        ("raw-bone",       "#DFDAD0", False, "hd_01_bone",  None),
        ("oxidized-ochre", "#8E442A", False, "hd_01_oxide", None),
    ]),
    "hd-02": ("garment_brass", [
        ("carbon",     "#1B1A19", True,  "hd_02_front", "hd_02_back"),
        ("kiln-cocoa", "#4A372B", False, None,          None),
        ("slate-sage", "#5D6557", False, None,          None),
    ]),
    "hd-03": ("garment", [
        ("cement",     "#7E7B74", True,  "hd_03_front", "hd_03_back"),
        ("asphalt",    "#2A2928", False, None,          None),
        ("vat-indigo", "#2A3443", False, None,          None),
    ]),
    "te-01": ("garment", [
        ("asphalt",        "#2C2B2A", True,  "te_01_front", "te_01_back"),
        ("raw-bone",       "#EAE5DC", False, None,          None),
        ("oxidized-ochre", "#8E442A", False, None,          None),
    ]),
    "te-02": ("garment", [
        ("kiln-cocoa", "#4A372B", True,  "te_02_front", "te_02_back"),
        ("carbon",     "#1C1B1A", False, None,          None),
        ("cement",     "#8B877E", False, None,          None),
    ]),
    "te-03": ("garment", [
        ("raw-bone",   "#EAE5DC", True,  "te_03_front", "te_03_back"),
        ("slate-sage", "#5D6557", False, None,          None),
        ("asphalt",    "#2A2928", False, None,          None),
    ]),
    "kk-01": ("shoe_vulc", [
        ("obsidian",       "#1E1D1C", True,  "kk_01_front", "kk_01_back"),
        ("sand",           "#B8AC99", False, None,          None),
        ("oxidized-ochre", "#7F3D26", False, None,          None),
    ]),
    "kk-02": ("shoe_trail", [
        ("carbon",     "#1B1A19", True,  "kk_02_front", "kk_02_back"),
        ("kiln-cocoa", "#4A372B", False, None,          None),
        ("raw-bone",   "#D7D2C7", False, None,          None),
    ]),
    "kk-03": ("shoe_mule", [
        ("sand-taupe", "#9A8F7E", True,  "kk_03_front", "kk_03_back"),
        ("carbon",     "#1F1E1D", False, None,          None),
        ("slate-sage", "#596154", False, None,          None),
    ]),
    "ac-01": ("tote", [
        ("raw-duck",       "#DDD6C8", True,  "ac_01_front", "ac_01_back"),
        ("carbon",         "#1E1D1C", False, None,          None),
        ("oxidized-ochre", "#8E442A", False, None,          None),
    ]),
    "ac-02": ("beanie", [
        ("asphalt",        "#292827", True,  "ac_02_front", "ac_02_back"),
        ("oxidized-ochre", "#964428", False, None,          None),
        ("raw-bone",       "#DED9CE", False, None,          None),
    ]),
    "ac-03": ("cap", [
        ("slate-sage", "#586053", True,  "ac_03_front", "ac_03_back"),
        ("carbon",     "#1D1C1B", False, None,          None),
        ("kiln-cocoa", "#4D3A2E", False, None,          None),
    ]),
}


def hex_to_rgb01(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i+2], 16) / 255.0 for i in (0, 2, 4)], dtype=np.float32)


def find_source_image(key):
    for d in (SRC_DIR, RAW_BACKS_DIR):
        for ext in (".webp", ".png", ".jpg", ".jpeg"):
            p = os.path.join(d, key + ext)
            if os.path.exists(p):
                return p
    return None


def decontaminate_edges(rgba_img):
    """Eliminate pale limestone fringe by bleeding interior opaque RGB out across edge alpha."""
    arr = np.array(rgba_img, dtype=np.float32)
    rgb = arr[:, :, :3]
    alpha = arr[:, :, 3]

    # Clean whisper-faint dust alpha & tighten outer halo slightly
    alpha[alpha < 14] = 0
    # Slight smooth clamp so hard interior is solid 255
    alpha = np.clip((alpha - 10.0) * (255.0 / 238.0), 0.0, 255.0)

    # Interior solid mask for nearest-neighbor RGB color bleeding
    solid = alpha > 235
    if solid.any() and (alpha > 0).any():
        _, indices = ndimage.distance_transform_edt(~solid, return_indices=True)
        bleed_rgb = rgb[indices[0], indices[1]]
        fringe = (alpha > 0) & (alpha < 235)
        # Replace edge RGB with clean nearest solid interior color
        mix = np.clip((235.0 - alpha) / 140.0, 0.0, 1.0)[:, :, None]
        rgb[fringe] = rgb[fringe] * (1.0 - mix[fringe]) + bleed_rgb[fringe] * mix[fringe]

    # Keep only largest connected component (remove tiny stray dust islands)
    lbl, num = ndimage.label(alpha > 24)
    if num > 1:
        sizes = ndimage.sum(alpha > 24, lbl, range(1, num + 1))
        keep = np.argmax(sizes) + 1
        mask_keep = ndimage.binary_dilation(lbl == keep, iterations=2)
        alpha[~mask_keep] = 0

    out = np.dstack([np.clip(rgb, 0, 255), np.clip(alpha, 0, 255)]).astype(np.uint8)
    return Image.fromarray(out, mode="RGBA")


def run_rembg_session():
    from rembg import new_session
    # isnet-general-use excels on low-contrast garments (Raw Bone / Canvas on limestone)
    for model_name in ("isnet-general-use", "u2net"):
        try:
            sess = new_session(model_name)
            print(f"[REMBG] Loaded model: {model_name}", flush=True)
            return sess
        except Exception as e:
            print(f"[REMBG] {model_name} unavailable ({e}), trying fallback...", flush=True)
    return new_session()


def extract_master(key, session, force=False):
    out_path = os.path.join(MASTER_RGBA_DIR, key + ".png")
    if os.path.exists(out_path) and not force:
        return out_path
    src_path = find_source_image(key)
    if not src_path:
        print(f"[SKIP] Missing source for {key}", flush=True)
        return None
    from rembg import remove
    im = Image.open(src_path).convert("RGB")
    cut = remove(im, session=session, post_process_mask=True)
    cleaned = decontaminate_edges(cut)
    cleaned.save(out_path)
    print(f"[MATTE] {key} -> {os.path.basename(out_path)}", flush=True)
    return out_path


def normalize_to_canvas(rgba_img, sku_id):
    """Trim alpha bbox and seat cleanly at consistent physical scale on 800x920 transparent canvas."""
    arr = np.array(rgba_img)
    ys, xs = np.where(arr[:, :, 3] > 20)
    if len(xs) == 0:
        return Image.new("RGBA", (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    cropped = rgba_img.crop((x0, y0, x1, y1))

    max_wr, max_hr, bot_mr = SCALE_PROFILES[sku_id]
    target_w = int(CANVAS_W * max_wr)
    target_h = int(CANVAS_H * max_hr)
    cw, ch = cropped.size
    scale = min(target_w / max(cw, 1), target_h / max(ch, 1))
    nw, nh = max(1, int(round(cw * scale))), max(1, int(round(ch * scale)))
    resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)

    canvas = Image.new("RGBA", (CANVAS_W, CANVAS_H), (0, 0, 0, 0))
    px = (CANVAS_W - nw) // 2
    py = int(CANVAS_H * (1.0 - bot_mr)) - nh
    py = max(12, min(CANVAS_H - nh - 8, py))
    canvas.paste(resized, (px, py), resized)
    return canvas


def dye_garment_rgba(rgba_img, target_hex, kind, is_back=False):
    """
    Luminance-preserving mineral pigment dye recoloring:
    Preserves real enzyme-wash grain, seams, folds, shadows, brass hardware,
    woven black labels, vulcanized rubber soles & cream embroidery!
    """
    arr = np.array(rgba_img, dtype=np.float32) / 255.0
    rgb = arr[:, :, :3]
    alpha = arr[:, :, 3]
    fg = alpha > 0.12
    if not fg.any():
        return rgba_img

    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
    maxc = np.maximum(np.maximum(r, g), b)
    minc = np.minimum(np.minimum(r, g), b)
    sat = (maxc - minc) / (maxc + 1e-5)

    # Bounding box inside image for shoe/hardware masking
    ys, xs = np.where(fg)
    y_min, y_max = float(ys.min()), float(ys.max())
    x_min, x_max = float(xs.min()), float(xs.max())
    y_norm = np.broadcast_to((np.arange(rgb.shape[0])[:, None] - y_min) / max(1.0, (y_max - y_min)), fg.shape)
    x_norm = np.broadcast_to((np.arange(rgb.shape[1])[None, :] - x_min) / max(1.0, (x_max - x_min)), fg.shape)

    # Compute lead fabric median luminance BEFORE masking minor highlights
    med_lum = max(float(np.median(lum[fg])), 0.08)

    # Build fabric protection mask (1.0 = dye, 0.0 = keep original detail)
    dye_mask = fg.astype(np.float32)

    # Protect antique brass hardware cleanly by category region (avoid false hits on warm beige canvas!)
    if kind == "tote":
        in_rivet_zone = (y_norm > 0.34) & (y_norm < 0.46) & ((x_norm < 0.16) | (x_norm > 0.84))
        is_brass = in_rivet_zone & (r > g * 1.15) & (g > b * 1.25) & (sat > 0.30) & (lum < 0.65)
        dye_mask[is_brass] = 0.0
    elif kind in ("garment_brass", "shoe_trail", "cap"):
        is_brass = (r > g * 1.15) & (g > b * 1.25) & (sat > 0.28) & (lum > 0.15)
        if kind == "cap" and is_back:
            is_brass &= (y_norm > 0.62) & (x_norm > 0.42) & (x_norm < 0.86)
        elif kind == "cap" and not is_back:
            is_brass &= False
        elif kind == "garment_brass":
            is_brass &= (x_norm > 0.45) & (x_norm < 0.55) & (not is_back)
        is_brass = ndimage.binary_dilation(is_brass, iterations=1)
        dye_mask[is_brass] = 0.0

    # Protect cream crosshair embroidery centered on cap front (strictly bright high-contrast stitches only)
    if kind == "cap" and not is_back:
        h, w = fg.shape
        yy, xx = np.mgrid[0:h, 0:w]
        xc = 0.5 * (x_min + x_max)
        yc = y_min + 0.45 * (y_max - y_min)
        in_emblem = ((xx - xc) ** 2 + (yy - yc) ** 2) < (0.125 * (x_max - x_min)) ** 2
        is_cream_stitch = in_emblem & (lum > max(0.68, med_lum + 0.24)) & (sat < 0.14)
        dye_mask[is_cream_stitch] = 0.0

    # Protect dark woven HOODOO label (front views ONLY — never mask shadows on rear views!)
    if not is_back:
        is_very_dark_patch = (lum < 0.065) & (sat < 0.20)
        if kind == "tote":
            dye_mask[is_very_dark_patch & (y_norm > 0.48) & (y_norm < 0.72) & (x_norm > 0.36) & (x_norm < 0.64)] = 0.0
        elif kind == "beanie":
            dye_mask[is_very_dark_patch & (y_norm > 0.74) & (x_norm > 0.60)] = 0.0
        elif kind in ("garment", "garment_brass"):
            near_tag = (y_norm > 0.07) & (y_norm < 0.18) & (x_norm > 0.44) & (x_norm < 0.56) & (lum < 0.075)
            dye_mask[near_tag] = 0.0

    # Protect rubber foxing/outsole/lug zones on footwear!
    if kind == "shoe_vulc":
        if not is_back:
            # Exact pixel-measured foxing lip curve across the 3/4 Venice suede silhouette
            sole_line = np.interp(
                x_norm,
                [0.0, 0.15, 0.35, 0.50, 0.65, 0.85, 1.0],
                [0.625, 0.657, 0.723, 0.770, 0.785, 0.802, 0.790],
            )
        else:
            # Exact pixel-measured rear foxing lip curve
            sole_line = np.interp(
                x_norm,
                [0.0, 0.15, 0.35, 0.50, 0.65, 0.85, 1.0],
                [0.705, 0.738, 0.752, 0.758, 0.752, 0.730, 0.705],
            )
        dye_mask[y_norm > sole_line] = 0.0
        band = (y_norm > sole_line - 0.012) & (y_norm <= sole_line)
        dye_mask[band] *= np.clip((sole_line[band] - y_norm[band]) / 0.012, 0.0, 1.0)
    elif kind == "shoe_trail":
        sole_cut = 0.67 if not is_back else 0.70
        dye_mask[y_norm > sole_cut] = 0.0
        band = (y_norm > sole_cut - 0.03) & (y_norm <= sole_cut)
        dye_mask[band] *= np.clip((sole_cut - y_norm[band]) / 0.03, 0.0, 1.0)
    elif kind == "shoe_mule":
        sole_cut = 0.78 if not is_back else 0.74
        dye_mask[y_norm > sole_cut] = 0.0
        # Keep dark molded EVA heel cup / footbed dark WITHOUT touching shadowed inner suede arch on rear view
        if is_back:
            is_dark_bed = (y_norm > 0.55) & (lum < 0.25) & (sat < 0.18)
        else:
            is_dark_bed = (lum < 0.24) & (sat < 0.18)
        dye_mask[is_dark_bed] = 0.0

    # Refresh median luminance on true fabric pixels only
    fabric_pixels = dye_mask > 0.5
    if not fabric_pixels.any():
        return rgba_img
    med_lum = max(float(np.median(lum[fabric_pixels])), 0.08)

    target_rgb = hex_to_rgb01(target_hex)
    t_lum = float(0.2126 * target_rgb[0] + 0.7152 * target_rgb[1] + 0.0722 * target_rgb[2])

    # Normalize local texture shading around 1.0 with controlled contrast curve
    # Higher dynamic compression when lightening darks so shadows stay silky, not noisy!
    rel = lum / med_lum
    if t_lum > med_lum + 0.22:
        # Lightening (e.g. Asphalt -> Raw Bone): compress contrast cleanly
        shade = 1.0 + (np.clip(rel, 0.25, 2.2) - 1.0) * 0.42
        # Soft sunlit sheen boost on pigment dye
        recolored = np.clip(target_rgb[None, None, :] * shade[:, :, None] + 0.03 * (shade[:, :, None] - 1.0), 0.0, 1.0)
    elif t_lum < med_lum - 0.22:
        # Darkening (e.g. Raw Bone -> Asphalt/Carbon): deepen fold contrast cleanly
        shade = np.clip(rel, 0.45, 1.45) ** 1.15
        recolored = np.clip(target_rgb[None, None, :] * shade[:, :, None], 0.0, 1.0)
    else:
        # Mid-shift dye bath (e.g. Asphalt -> Cocoa / Indigo / Sage / Ochre)
        shade = 1.0 + (np.clip(rel, 0.30, 2.0) - 1.0) * 0.78
        recolored = np.clip(target_rgb[None, None, :] * shade[:, :, None], 0.0, 1.0)

    # Blend smoothly via dye_mask (preserving original pixel details where masked)
    m3 = dye_mask[:, :, None]
    out_rgb = rgb * (1.0 - m3) + recolored * m3
    out_rgba = np.dstack([
        np.clip(out_rgb * 255.0, 0, 255),
        np.clip(alpha * 255.0, 0, 255),
    ]).astype(np.uint8)
    return Image.fromarray(out_rgba, mode="RGBA")


def save_webp(rgba_img, out_path):
    rgba_img.save(out_path, format="WEBP", quality=88, method=6)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--stage", choices=["masters", "all"], default="all")
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()

    # Collect all master keys
    master_keys = []
    for sku, (_, swatches) in SKU_SPECS.items():
        for slug, hx, is_lead, rf, rb in swatches:
            if rf and rf not in master_keys:
                master_keys.append(rf)
            if rb and rb not in master_keys:
                master_keys.append(rb)

    session = run_rembg_session()
    for k in master_keys:
        extract_master(k, session, force=args.force)

    if args.stage == "masters":
        print("[DONE] Master RGBA cutouts ready.", flush=True)
        return

    # Stage 2: Normalize masters + Lab-dye all alternate colorways front & back
    built = 0
    for sku, (kind, swatches) in SKU_SPECS.items():
        lead_sw = swatches[0]
        lead_front_key = lead_sw[3]
        lead_back_key = lead_sw[4]
        lf_path = os.path.join(MASTER_RGBA_DIR, lead_front_key + ".png")
        lb_path = os.path.join(MASTER_RGBA_DIR, lead_back_key + ".png") if lead_back_key else None
        if not os.path.exists(lf_path):
            print(f"[WARN] Missing lead front master: {lf_path}", flush=True)
            continue

        lead_front_img = Image.open(lf_path).convert("RGBA")
        lead_back_img = Image.open(lb_path).convert("RGBA") if (lb_path and os.path.exists(lb_path)) else None

        for slug, hx, is_lead, rf, rb in swatches:
            # FRONT
            if rf and os.path.exists(os.path.join(MASTER_RGBA_DIR, rf + ".png")):
                f_img = Image.open(os.path.join(MASTER_RGBA_DIR, rf + ".png")).convert("RGBA")
            else:
                f_img = dye_garment_rgba(lead_front_img, hx, kind, is_back=False)
            f_canvas = normalize_to_canvas(f_img, sku)
            save_webp(f_canvas, os.path.join(OUT_DIR, f"{sku}_{slug}_front.webp"))
            built += 1

            # BACK
            if rb and os.path.exists(os.path.join(MASTER_RGBA_DIR, rb + ".png")):
                b_img = Image.open(os.path.join(MASTER_RGBA_DIR, rb + ".png")).convert("RGBA")
            elif lead_back_img is not None:
                b_img = dye_garment_rgba(lead_back_img, hx, kind, is_back=True)
            else:
                # Should never happen once all 6 missing backs are generated
                b_img = f_img
                print(f"[WARN] Fallback back used for {sku}_{slug}", flush=True)
            b_canvas = normalize_to_canvas(b_img, sku)
            save_webp(b_canvas, os.path.join(OUT_DIR, f"{sku}_{slug}_back.webp"))
            built += 1

    print(f"[DONE] Exported {built} transparent RGBA WebP cutouts to {OUT_DIR}", flush=True)


if __name__ == "__main__":
    main()
