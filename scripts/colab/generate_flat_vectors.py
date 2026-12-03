#!/usr/bin/env python3
"""
Pipeline Colab GPU para Shirube:
  Fase A: Generación raster plana con FLUX.1-schnell (si hay HF_TOKEN) o fallback
          automático a modelo abierto no-gated (segmind/SSD-1B Apache-2.0 o
          stabilityai/sdxl-turbo) en FP16 -> liberar VRAM.
  Fase B: CPU -> resize 512x512 + cv2.medianBlur(5) + cuantización Pillow MEDIANCUT (4 colores)
          -> vtracer (colormode='color', hierarchical='stacked', filter_speckle=20,
             length_threshold=6.0, path_precision=1, splice_threshold=60)
          -> limpieza mecánica sin <linearGradient>, <radialGradient> ni <filter>
          -> compresión SVG con scour o svgo si disponible.

Uso local (--dry-run):
  python3 scripts/colab/generate_flat_vectors.py --dry-run --limit 4

Uso en Colab:
  python3 /content/generate_flat_vectors.py --cover-plan /content/cover-plan.json \
    --out /content/out_vectors --report /content/pilot_report.json --limit 4
"""
from __future__ import annotations

import argparse
import gc
import json
import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path
from typing import Any

PROMPT_TEMPLATE = (
    'minimalist Japanese editorial flat vector illustration of {concept}, '
    'solid flat color fills, 4 muted solid colors, clean geometric shapes, '
    'pure solid white background, no gradients, no drop shadows, no neon glow, '
    'no text, no letters, no watermark'
)

NEGATIVE_PROMPT = (
    'gradient, shading, 3d render, photorealistic, texture, noise, drop shadow, '
    'glow, text, letters, kanji, hiragana, katakana, watermark, signature, frame'
)

FORBIDDEN_SVG_RE = re.compile(r'<(linearGradient|radialGradient|filter)\b', re.IGNORECASE)

# Mapeo explícito de conceptos visuales en inglés (sin texto/kana crudo en el prompt)
# para los primeros destinos pending del piloto y palabras clave comunes.
TARGET_CONCEPT_MAP: dict[str, str] = {
    'batch.katakana.s-application': 'modern minimalist laptop computer on a clean desk with geometric window',
    'ud.fund.hiragana.yoon-f06-7': 'traditional japanese calligraphy brush and inkstone on a minimalist tray',
    'batch.yoon.f06-7': 'minimalist folded origami crane and square paper sheet',
    'ud.fund.mora-f07-1': 'japanese postage stamp and sealed paper envelope',
    'ud.fund.mora-f07-4': 'steaming ceramic coffee cup on a round saucer',
    'ud.fund.hiragana.k-ko-recovery': 'minimalist wooden abacus and closed notebook',
}


def derive_concept(target: dict[str, Any]) -> str:
    target_id = str(target.get('targetId') or target.get('id') or 'japanese_motif')
    if target.get('concept'):
        return str(target['concept'])
    if target_id in TARGET_CONCEPT_MAP:
        return TARGET_CONCEPT_MAP[target_id]
    note = str(target.get('note') or '')
    if 'コーヒー' in note:
        return 'steaming ceramic coffee cup on a round saucer'
    if 'きって' in note:
        return 'japanese postage stamp and sealed paper envelope'
    if 'software' in note.lower():
        return 'modern minimalist laptop computer on a clean desk'
    clean_slug = re.sub(r'[^a-zA-Z0-9]+', ' ', target_id).strip()
    return f'minimalist japanese study object inspired by {clean_slug}'


def safe_filename(target_id: str) -> str:
    return re.sub(r'[^a-zA-Z0-9._-]+', '_', target_id).strip('_') or 'vector'


def load_pending_targets(cover_plan_path: Path, limit: int | None) -> list[dict[str, Any]]:
    plan = json.loads(cover_plan_path.read_text(encoding='utf-8'))
    entries = plan.get('covers') or plan.get('entries') or plan.get('targets') or []
    pending: list[dict[str, Any]] = []
    if isinstance(entries, dict):
        for target_id, meta in entries.items():
            if isinstance(meta, dict) and meta.get('status') == 'pending':
                pending.append({'id': target_id, **meta})
    elif isinstance(entries, list):
        for meta in entries:
            if isinstance(meta, dict) and meta.get('status') == 'pending':
                pending.append(meta)
    return pending[:limit] if limit else pending


def strip_forbidden_svg_tags(svg_text: str) -> str:
    """Garantía mecánica de superficie plana sólida sin gradientes ni filtros."""
    if FORBIDDEN_SVG_RE.search(svg_text):
        svg_text = re.sub(r'<linearGradient[\s\S]*?</linearGradient>', '', svg_text, flags=re.IGNORECASE)
        svg_text = re.sub(r'<radialGradient[\s\S]*?</radialGradient>', '', svg_text, flags=re.IGNORECASE)
        svg_text = re.sub(r'<filter[\s\S]*?</filter>', '', svg_text, flags=re.IGNORECASE)
        svg_text = re.sub(r'\sfilter="[^"]*"', '', svg_text, flags=re.IGNORECASE)
    return svg_text


def release_gpu_memory() -> None:
    gc.collect()
    try:
        import torch  # type: ignore

        if torch.cuda.is_available():
            torch.cuda.empty_cache()
    except ImportError:
        pass


def load_diffusion_pipeline():
    """Carga FLUX.1-schnell si hay acceso, o cae automáticamente a modelos abiertos no-gated."""
    import torch  # type: ignore
    from diffusers import AutoPipelineForText2Image, FluxPipeline  # type: ignore

    hf_token = os.environ.get('HF_TOKEN') or os.environ.get('HUGGING_FACE_HUB_TOKEN')
    gpu_name = torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'CPU'
    vram_gb = (
        round(torch.cuda.get_device_properties(0).total_memory / (1024**3), 2)
        if torch.cuda.is_available()
        else 0.0
    )
    print(f'[gpu] Dispositivo: {gpu_name} ({vram_gb} GB VRAM)', flush=True)

    # 1) Intentar FLUX.1-schnell solo si hay token o acceso cacheado/abierto
    if hf_token:
        try:
            print('[model] Intentando black-forest-labs/FLUX.1-schnell...', flush=True)
            pipe = FluxPipeline.from_pretrained(
                'black-forest-labs/FLUX.1-schnell',
                torch_dtype=torch.bfloat16,
                token=hf_token,
            )
            pipe.enable_model_cpu_offload()
            return pipe, {
                'model_id': 'black-forest-labs/FLUX.1-schnell',
                'license': 'Apache-2.0',
                'dtype': 'bfloat16',
                'steps': 4,
                'guidance_scale': 0.0,
                'width': 512,
                'height': 512,
                'fallback_reason': None,
            }
        except Exception as exc:
            print(f'[model] FLUX.1-schnell falló ({type(exc).__name__}: {exc}). Aplicando fallback...', flush=True)
    else:
        print('[model] Sin HF_TOKEN para repo gated black-forest-labs/FLUX.1-schnell; usando fallback abierto no-gated.', flush=True)

    # 2) Fallback abierto no-gated #1: segmind/SSD-1B (Apache-2.0, FP16)
    candidates = [
        {
            'model_id': 'segmind/SSD-1B',
            'license': 'Apache-2.0',
            'steps': 20,
            'guidance_scale': 7.5,
            'width': 512,
            'height': 512,
            'use_negative': True,
        },
        {
            'model_id': 'stabilityai/sdxl-turbo',
            'license': 'Stability AI Non-Commercial / SDXL Turbo',
            'steps': 4,
            'guidance_scale': 0.0,
            'width': 512,
            'height': 512,
            'use_negative': False,
        },
    ]

    last_err: Exception | None = None
    for cand in candidates:
        try:
            print(f"[model] Cargando {cand['model_id']} (FP16)...", flush=True)
            pipe = AutoPipelineForText2Image.from_pretrained(
                cand['model_id'],
                torch_dtype=torch.float16,
                variant='fp16',
                use_safetensors=True,
            ).to('cuda')
            return pipe, {
                'model_id': cand['model_id'],
                'license': cand['license'],
                'dtype': 'float16',
                'steps': cand['steps'],
                'guidance_scale': cand['guidance_scale'],
                'width': cand['width'],
                'height': cand['height'],
                'use_negative': cand['use_negative'],
                'fallback_reason': 'FLUX.1-schnell gated sin HF_TOKEN',
            }
        except Exception as exc:
            last_err = exc
            print(f"[model] Falló {cand['model_id']}: {exc}", flush=True)

    raise RuntimeError(f'No se pudo cargar ningún modelo de difusión: {last_err}')


def optimize_svg_file(svg_path: Path) -> str:
    """Comprime el SVG con scour o svgo si está disponible; retorna el optimizador usado."""
    try:
        from scour import scour  # type: ignore

        opts = scour.sanitizeOptions()
        opts.enable_viewboxing = True
        opts.strip_comments = True
        opts.strip_ids = True
        opts.shorten_ids = True
        opts.remove_metadata = True
        opts.simple_colors = True
        opts.digits = 1
        opts.indent_type = 'none'
        opts.newlines = False
        raw = svg_path.read_text(encoding='utf-8')
        optimized = scour.scourString(raw, options=opts)
        if optimized and len(optimized) <= len(raw):
            svg_path.write_text(optimized, encoding='utf-8')
            return 'scour'
    except Exception:
        pass

    svgo_bin = shutil.which('svgo')
    if svgo_bin:
        try:
            subprocess.run(
                [svgo_bin, '--multipass', '-i', str(svg_path), '-o', str(svg_path)],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            return 'svgo'
        except Exception:
            pass

    scour_bin = shutil.which('scour')
    if scour_bin:
        try:
            tmp_out = svg_path.with_suffix('.scour.svg')
            subprocess.run(
                [
                    scour_bin,
                    '--enable-viewboxing',
                    '--strip-xml-prolog',
                    '--remove-metadata',
                    '--enable-comment-stripping',
                    '--shorten-ids',
                    '--indent=none',
                    '--set-precision=1',
                    '-i',
                    str(svg_path),
                    '-o',
                    str(tmp_out),
                ],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
            tmp_out.replace(svg_path)
            return 'scour-cli'
        except Exception:
            pass

    return 'none'


def raster_to_flat_svg(
    png_path: Path,
    quant_png_path: Path,
    svg_path: Path,
    colors: int,
) -> dict[str, Any]:
    import cv2  # type: ignore
    import vtracer  # type: ignore
    from PIL import Image  # type: ignore

    img_bgr = cv2.imread(str(png_path), cv2.IMREAD_COLOR)
    if img_bgr is None:
        raise RuntimeError(f'No se pudo leer PNG generado: {png_path}')

    if img_bgr.shape[:2] != (512, 512):
        img_bgr = cv2.resize(img_bgr, (512, 512), interpolation=cv2.INTER_AREA)

    # Preprocesamiento CPU: cv2.medianBlur(5) + cuantización Pillow MEDIANCUT a N colores planos
    blurred_bgr = cv2.medianBlur(img_bgr, 5)
    blurred_rgb = cv2.cvtColor(blurred_bgr, cv2.COLOR_BGR2RGB)
    pil_img = Image.fromarray(blurred_rgb)
    quantized = pil_img.quantize(colors=colors, method=Image.Quantize.MEDIANCUT).convert('RGB')
    quantized.save(quant_png_path)

    # Vectorización vtracer optimizada para bajo peso
    vtracer.convert_image_to_svg_py(
        str(quant_png_path),
        str(svg_path),
        colormode='color',
        hierarchical='stacked',
        filter_speckle=20,
        length_threshold=6.0,
        path_precision=1,
        splice_threshold=60,
    )

    raw_svg = svg_path.read_text(encoding='utf-8')
    had_forbidden = bool(FORBIDDEN_SVG_RE.search(raw_svg))
    clean_svg = strip_forbidden_svg_tags(raw_svg)
    svg_path.write_text(clean_svg, encoding='utf-8')

    optimizer_used = optimize_svg_file(svg_path)
    final_svg = svg_path.read_text(encoding='utf-8')
    forbidden_remaining = len(FORBIDDEN_SVG_RE.findall(final_svg))
    size_bytes = svg_path.stat().st_size
    return {
        'svg_file': svg_path.name,
        'svg_bytes': size_bytes,
        'svg_kb': round(size_bytes / 1024, 2),
        'svg_optimizer': optimizer_used,
        'had_forbidden_before_clean': had_forbidden,
        'forbidden_tags_remaining': forbidden_remaining,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description='Generador vectorial plano GPU + vtracer.')
    parser.add_argument('--cover-plan', type=Path, default=Path('src/course/cover-plan.json'))
    parser.add_argument('--out', type=Path, default=Path('output/colab-vectors-opt'))
    parser.add_argument('--report', type=Path, default=Path('output/verification/colab-vectors-opt-20261127.json'))
    parser.add_argument('--colors', type=int, default=4, help='Colores planos tras cuantización Pillow MEDIANCUT.')
    parser.add_argument('--limit', type=int, default=4)
    parser.add_argument('--dry-run', action='store_true', help='Valida plan y prompts sin requerir GPU.')
    args = parser.parse_args()

    if not args.cover_plan.exists():
        print(f'ERROR: No existe cover-plan {args.cover_plan}', file=sys.stderr)
        return 1

    pending = load_pending_targets(args.cover_plan, args.limit)
    print(f'[generate_flat_vectors] Destinos pendientes leídos: {len(pending)}', flush=True)
    print(
        f'[generate_flat_vectors] Pipeline: Difusión GPU (512x512) -> empty_cache -> '
        f'cv2.medianBlur(5) + Pillow MEDIANCUT({args.colors}) + '
        f'vtracer(filter_speckle=20, length_threshold=6.0, path_precision=1, splice_threshold=60) + scour/svgo',
        flush=True,
    )

    if args.dry_run:
        for idx, target in enumerate(pending, start=1):
            concept = derive_concept(target)
            print(f'  [{idx}] {target.get("targetId")} -> {PROMPT_TEMPLATE.format(concept=concept)}', flush=True)
        print('[generate_flat_vectors] Modo --dry-run OK (sin ejecución GPU).', flush=True)
        return 0

    import torch  # type: ignore

    t0 = time.time()
    args.out.mkdir(parents=True, exist_ok=True)
    tmp_dir = args.out / '_tmp_raster'
    tmp_dir.mkdir(parents=True, exist_ok=True)
    args.report.parent.mkdir(parents=True, exist_ok=True)

    # Fase A: Generación GPU
    pipe, model_meta = load_diffusion_pipeline()
    if hasattr(pipe, 'set_progress_bar_config'):
        pipe.set_progress_bar_config(disable=True)
    generated_items: list[dict[str, Any]] = []

    for idx, target in enumerate(pending):
        target_id = str(target.get('targetId') or target.get('id'))
        concept = derive_concept(target)
        prompt = PROMPT_TEMPLATE.format(concept=concept)
        slug = safe_filename(target_id)
        raw_png = tmp_dir / f'{slug}.png'

        print(f'[fase-a] ({idx + 1}/{len(pending)}) Generando {target_id}...', flush=True)
        generator = torch.Generator(device='cuda' if torch.cuda.is_available() else 'cpu').manual_seed(42 + idx)
        kwargs: dict[str, Any] = {
            'prompt': prompt,
            'num_inference_steps': model_meta['steps'],
            'guidance_scale': model_meta['guidance_scale'],
            'width': model_meta['width'],
            'height': model_meta['height'],
            'generator': generator,
        }
        if model_meta.get('use_negative'):
            kwargs['negative_prompt'] = NEGATIVE_PROMPT

        image = pipe(**kwargs).images[0]
        image.save(raw_png)
        generated_items.append({
            'targetId': target_id,
            'concept': concept,
            'prompt': prompt,
            'raw_png': raw_png,
            'quant_png': tmp_dir / f'{slug}.quant.png',
            'svg_path': args.out / f'{slug}.svg',
        })

    del pipe
    release_gpu_memory()
    print('[fase-a] VRAM liberada. Iniciando Fase B (CPU + vtracer)...', flush=True)

    # Fase B: Preprocesamiento CPU + vtracer + limpieza SVG
    results: list[dict[str, Any]] = []
    for idx, item in enumerate(generated_items, start=1):
        print(f'[fase-b] ({idx}/{len(generated_items)}) Vectorizando {item["targetId"]}...', flush=True)
        vec_meta = raster_to_flat_svg(
            png_path=item['raw_png'],
            quant_png_path=item['quant_png'],
            svg_path=item['svg_path'],
            colors=args.colors,
        )
        results.append({
            'targetId': item['targetId'],
            'concept': item['concept'],
            'prompt': item['prompt'],
            **vec_meta,
        })

    # Limpiar PNGs temporales para dejar solo SVGs en args.out
    for p in tmp_dir.glob('*.png'):
        p.unlink(missing_ok=True)
    try:
        tmp_dir.rmdir()
    except OSError:
        pass

    elapsed_s = round(time.time() - t0, 2)
    total_svg_bytes = sum(r['svg_bytes'] for r in results)
    avg_svg_kb = round((total_svg_bytes / len(results)) / 1024, 2) if results else 0.0
    report_data = {
        'generated_at_epoch': int(time.time()),
        'elapsed_seconds': elapsed_s,
        'count': len(results),
        'model': model_meta,
        'preprocessing': {
            'resolution': '512x512',
            'median_blur_ksize': 5,
            'quantize_method': 'PIL.Image.Quantize.MEDIANCUT',
            'colors': args.colors,
        },
        'vtracer': {
            'colormode': 'color',
            'hierarchical': 'stacked',
            'filter_speckle': 20,
            'length_threshold': 6.0,
            'path_precision': 1,
            'splice_threshold': 60,
        },
        'all_zero_gradients_and_filters': all(r['forbidden_tags_remaining'] == 0 for r in results),
        'total_svg_kb': round(total_svg_bytes / 1024, 2),
        'avg_svg_kb': avg_svg_kb,
        'items': results,
    }
    args.report.write_text(json.dumps(report_data, indent=2, ensure_ascii=False), encoding='utf-8')
    print(f'[done] {len(results)} SVGs generados en {elapsed_s}s. Reporte: {args.report}', flush=True)
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
