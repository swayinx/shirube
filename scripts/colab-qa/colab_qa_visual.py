#!/usr/bin/env python3
"""
Fase 1: QA visual y funcional paralelo de los 6 niveles de Shirube.
- En modo normal (Colab L4): descomprime /content/bundle.tar.gz, levanta servidor HTTP
  estatico en 127.0.0.1:4173, arranca vLLM (Qwen/Qwen3-VL-8B-Instruct-FP8) en 127.0.0.1:8000
  y ejecuta 6 workers Playwright en paralelo (uno por nivel: Fundamentos..N1).
- En modo --dry-run (local): omite vLLM y usa ./dist y ./output/colab-qa/sampled-lessons.json.
"""

import argparse
import asyncio
import base64
import functools
import http.server
import json
import os
import shutil
import signal
import socketserver
import subprocess
import sys
import tarfile
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

STAGES = ["Fundamentos", "N5", "N4", "N3", "N2", "N1"]
VLM_PORT = 8000
APP_PORT = 4173


def detect_gpu_profile() -> dict:
    try:
        out = subprocess.check_output(
            ["nvidia-smi", "--query-gpu=name", "--format=csv,noheader"],
            text=True,
        ).strip()
    except Exception:
        out = ""
    upper = out.upper()
    if "L4" in upper:
        return {
            "gpu": out or "L4",
            "model": "Qwen/Qwen3-VL-8B-Instruct-FP8",
            "extra_vllm": [],
            "max_concurrent_workers": 6,
        }
    if "A100" in upper:
        return {
            "gpu": out or "A100",
            "model": "Qwen/Qwen3-VL-8B-Instruct",
            "extra_vllm": ["--dtype", "bfloat16"],
            "max_concurrent_workers": 6,
        }
    if "T4" in upper:
        return {
            "gpu": out or "T4",
            "model": "Qwen/Qwen2.5-VL-7B-Instruct-AWQ",
            "extra_vllm": ["--dtype", "half"],
            "max_concurrent_workers": 3,
        }
    return {
        "gpu": out or "UNKNOWN",
        "model": "Qwen/Qwen3-VL-8B-Instruct",
        "extra_vllm": [],
        "max_concurrent_workers": 6,
    }


def log(msg: str) -> None:
    print(f"[qa-visual] {msg}", flush=True)


def run_cmd(cmd: list[str], env: dict | None = None) -> None:
    log(f"Ejecutando: {' '.join(cmd)}")
    proc = subprocess.run(cmd, env=env, check=True)
    if proc.returncode != 0:
        raise RuntimeError(f"Comando fallo: {' '.join(cmd)}")


def ensure_colab_deps() -> None:
    os.environ["HF_XET_HIGH_PERFORMANCE"] = "1"
    missing = []
    for pkg in ("vllm", "playwright", "httpx"):
        try:
            __import__(pkg)
        except ImportError:
            missing.append(pkg)
    if missing:
        log(f"Instalando dependencias faltantes: {missing}")
        installer = "uv" if shutil.which("uv") else None
        if installer:
            run_cmd(["uv", "pip", "install", "--system", *missing])
        else:
            run_cmd([sys.executable, "-m", "pip", "install", "-q", *missing])

    # Verificar Chromium de Playwright y sus librerias del sistema
    chromium_check = subprocess.run(
        [sys.executable, "-m", "playwright", "install", "--with-deps", "chromium"],
        capture_output=True,
        text=True,
    )
    if chromium_check.returncode != 0:
        log(f"Aviso playwright install chromium: {chromium_check.stderr[-400:]}")
    else:
        log("Playwright Chromium listo.")


class SpaHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

    def do_GET(self):
        parsed = urllib.parse.urlparse(self.path)
        rel = parsed.path.lstrip("/")
        target = Path(self.directory) / rel
        if rel and not target.exists():
            self.path = "/index.html"
        return super().do_GET()


def start_static_server(dist_dir: Path, port: int) -> socketserver.TCPServer:
    handler = functools.partial(SpaHandler, directory=str(dist_dir))
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", port), handler)
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    log(f"Servidor estatico Shirube activo en http://127.0.0.1:{port} ({dist_dir})")
    return httpd


def start_vllm_server(model: str, port: int, extra_args: list[str] | None = None) -> subprocess.Popen:
    env = os.environ.copy()
    env["HF_XET_HIGH_PERFORMANCE"] = "1"
    cmd = [
        sys.executable,
        "-m",
        "vllm.entrypoints.openai.api_server",
        "--model",
        model,
        "--host",
        "127.0.0.1",
        "--port",
        str(port),
        "--gpu-memory-utilization",
        "0.88",
        "--max-model-len",
        "8192",
        "--limit-mm-per-prompt",
        '{"image": 2}',
        "--disable-log-requests",
    ]
    if extra_args:
        cmd.extend(extra_args)
    log(f"Arrancando vLLM ({model}) en puerto {port}...")
    log_file = open("/tmp/vllm_visual.log", "w")
    proc = subprocess.Popen(cmd, env=env, stdout=log_file, stderr=subprocess.STDOUT)

    deadline = time.time() + 600
    last_ping = 0.0
    while time.time() < deadline:
        if proc.poll() is not None:
            tail = Path("/tmp/vllm_visual.log").read_text(errors="replace")[-2000:]
            raise RuntimeError(f"vLLM termino prematuramente ({proc.returncode}):\n{tail}")
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/health", timeout=2) as r:
                if r.status == 200:
                    log("vLLM listo y respondiendo /health 200.")
                    return proc
        except Exception:
            pass
        if time.time() - last_ping > 15:
            log("Esperando carga de pesos en vLLM...")
            last_ping = time.time()
        time.sleep(2)

    proc.terminate()
    raise TimeoutError("vLLM no respondio en 600s.")


def stop_process(proc: subprocess.Popen | None) -> None:
    if proc is None or proc.poll() is not None:
        return
    log("Deteniendo servidor vLLM para liberar VRAM...")
    proc.send_signal(signal.SIGTERM)
    try:
        proc.wait(timeout=20)
    except subprocess.TimeoutExpired:
        proc.kill()
        proc.wait()


async def analyze_screenshot_with_vlm(
    client,
    model: str,
    stage: str,
    context_label: str,
    img_bytes: bytes,
) -> dict:
    b64 = base64.b64encode(img_bytes).decode("ascii")
    prompt = (
        f"Eres un auditor QA experto en UI/UX y lengua japonesa para la app 'Shirube' (nivel {stage}, vista: {context_label}). "
        "Analiza la captura buscando exclusivamente problemas reales y visibles:\n"
        "1. layout_bugs: texto cortado, solapamientos, botones ocultos o scroll roto.\n"
        "2. jp_rendering_bugs: kanji/kana ilegibles, mojibake, marcas crudas tipo '/.../', romaji roto.\n"
        "3. tdah_violations: sobrecarga visual, demasiadas tablas/leyendas simultaneas en pantalla de estudio.\n"
        "4. audio_or_missing_ui: mensajes de error visibles, iconos rotos, imagenes faltantes.\n"
        "Responde SOLO JSON valido sin markdown con las claves exactas:\n"
        '{"severity": "none|low|medium|high", "layout_bugs": [], "jp_rendering_bugs": [], '
        '"tdah_violations": [], "audio_or_missing_ui": [], "summary": "frase breve en espanol"}'
    )
    payload = {
        "model": model,
        "temperature": 0.1,
        "max_tokens": 450,
        "messages": [
            {
                "role": "user",
                "content": [
                    {"type": "text", "text": prompt},
                    {
                        "type": "image_url",
                        "image_url": {"url": f"data:image/jpeg;base64,{b64}"},
                    },
                ],
            }
        ],
    }
    try:
        resp = await client.post(
            f"http://127.0.0.1:{VLM_PORT}/v1/chat/completions",
            json=payload,
            timeout=90.0,
        )
        resp.raise_for_status()
        raw = resp.json()["choices"][0]["message"]["content"].strip()
        if raw.startswith("```"):
            raw = raw.strip("`")
            if raw.startswith("json"):
                raw = raw[4:].strip()
        parsed = json.loads(raw)
        if not isinstance(parsed, dict):
            raise ValueError("Respuesta no es objeto JSON")
        return parsed
    except Exception as exc:
        return {
            "severity": "low",
            "layout_bugs": [],
            "jp_rendering_bugs": [],
            "tdah_violations": [],
            "audio_or_missing_ui": [],
            "summary": f"No se pudo parsear analisis VLM: {exc}",
        }


async def audit_stage_worker(
    browser,
    stage: str,
    sampled_lessons: list[dict],
    out_dir: Path,
    dry_run: bool,
    vlm_client,
    vlm_model: str,
    worker_sem: asyncio.Semaphore,
) -> dict:
    async with worker_sem:
        return await _audit_stage_worker_impl(
            browser, stage, sampled_lessons, out_dir, dry_run, vlm_client, vlm_model
        )


async def _audit_stage_worker_impl(
    browser,
    stage: str,
    sampled_lessons: list[dict],
    out_dir: Path,
    dry_run: bool,
    vlm_client,
    vlm_model: str,
) -> dict:
    context = await browser.new_context(
        viewport={"width": 1280, "height": 720},
        reduced_motion="reduce",
    )
    page = await context.new_page()

    console_errors: list[str] = []
    page_errors: list[str] = []
    http_errors: list[dict] = []

    def on_console(msg):
        if msg.type == "error":
            console_errors.append(msg.text)

    def on_pageerror(err):
        page_errors.append(str(err))

    def on_response(resp):
        if resp.status >= 400:
            http_errors.append({"url": resp.url, "status": resp.status})

    page.on("console", on_console)
    page.on("pageerror", on_pageerror)
    page.on("response", on_response)

    ss_dir = out_dir / "screenshots" / stage
    ss_dir.mkdir(parents=True, exist_ok=True)

    stage_results = {
        "stage": stage,
        "map_check": {},
        "lessons_checked": [],
        "console_errors": console_errors,
        "page_errors": page_errors,
        "http_errors": http_errors,
    }

    map_url = f"http://127.0.0.1:{APP_PORT}/?view=mapa&dev=1&stage={urllib.parse.quote(stage)}"
    log(f"[{stage}] Abriendo mapa: {map_url}")
    await page.goto(map_url, wait_until="networkidle", timeout=30000)
    await page.wait_for_timeout(1200)

    map_img = await page.screenshot(type="jpeg", quality=82, full_page=False)
    if dry_run:
        map_vlm = {
            "severity": "none",
            "layout_bugs": [],
            "jp_rendering_bugs": [],
            "tdah_violations": [],
            "audio_or_missing_ui": [],
            "summary": "dry-run sin VLM",
        }
    else:
        map_vlm = await analyze_screenshot_with_vlm(
            vlm_client, vlm_model, stage, "mapa-nivel", map_img
        )

    if map_vlm.get("severity") in ("medium", "high"):
        (ss_dir / f"map_{stage}.jpg").write_bytes(map_img)

    body_text = await page.inner_text("body")
    stage_results["map_check"] = {
        "url": map_url,
        "dev_bar_visible": "Vista previa local" in body_text,
        "vlm": map_vlm,
    }

    # Recorrer lecciones estratificadas del nivel
    for idx, entry in enumerate(sampled_lessons, start=1):
        lesson_id = entry["lessonId"]
        sample_query = (entry.get("sampleItems") or [""])[0]
        err_before = (len(console_errors), len(page_errors), len(http_errors))

        lesson_report = {
            "lessonId": lesson_id,
            "band": entry.get("band"),
            "opened": False,
            "audio_button_found": False,
            "vlm": None,
            "new_errors": {},
        }

        try:
            # Volver al mapa si hace falta
            if "view=mapa" not in page.url:
                await page.goto(map_url, wait_until="networkidle", timeout=30000)
                await page.wait_for_timeout(800)

            search_box = page.locator('input[aria-label="Buscar en el mapa de aprendizaje"]')
            if await search_box.count() == 0:
                filter_btn = page.locator('button:has-text("Filtros"), button:has-text("Buscar")')
                if await filter_btn.count() > 0:
                    await filter_btn.first.click()
                    await page.wait_for_timeout(300)

            if await search_box.count() > 0:
                await search_box.fill(lesson_id)
                await page.wait_for_timeout(400)

            open_btns = page.locator('button:has-text("Abrir en Estudio")')
            if await open_btns.count() == 0 and await search_box.count() > 0 and sample_query:
                await search_box.fill(sample_query)
                await page.wait_for_timeout(400)
            if await open_btns.count() == 0 and await search_box.count() > 0:
                await search_box.fill("")
                await page.wait_for_timeout(300)

            if await open_btns.count() > 0:
                await open_btns.first.click()
                await page.wait_for_timeout(1200)
                lesson_report["opened"] = True

                # Verificar si existe boton de audio y probarlo
                audio_btn = page.locator(
                    'button:has-text("Audio"), button:has-text("Escuchar"), button:has-text("Reproducir")'
                )
                if await audio_btn.count() > 0:
                    lesson_report["audio_button_found"] = True
                    try:
                        await audio_btn.first.click(timeout=2000)
                        await page.wait_for_timeout(300)
                    except Exception:
                        pass

                lesson_img = await page.screenshot(type="jpeg", quality=82, full_page=False)
                if dry_run:
                    vlm_res = {
                        "severity": "none",
                        "layout_bugs": [],
                        "jp_rendering_bugs": [],
                        "tdah_violations": [],
                        "audio_or_missing_ui": [],
                        "summary": "dry-run sin VLM",
                    }
                else:
                    vlm_res = await analyze_screenshot_with_vlm(
                        vlm_client, vlm_model, stage, f"leccion-{lesson_id}", lesson_img
                    )

                lesson_report["vlm"] = vlm_res
                has_new_err = (
                    len(console_errors) > err_before[0]
                    or len(page_errors) > err_before[1]
                    or len(http_errors) > err_before[2]
                )
                if vlm_res.get("severity") in ("medium", "high") or has_new_err:
                    (ss_dir / f"{idx:02d}_{lesson_id}.jpg").write_bytes(lesson_img)
            else:
                lesson_report["vlm"] = {
                    "severity": "low",
                    "layout_bugs": [],
                    "jp_rendering_bugs": [],
                    "tdah_violations": [],
                    "audio_or_missing_ui": ["No se encontro boton 'Abrir en Estudio' tras filtrar"],
                    "summary": "No se pudo abrir la leccion desde el filtro del mapa",
                }
        except Exception as exc:
            lesson_report["vlm"] = {
                "severity": "high",
                "layout_bugs": [],
                "jp_rendering_bugs": [],
                "tdah_violations": [],
                "audio_or_missing_ui": [f"Excepcion navegando leccion: {exc}"],
                "summary": f"Error navegando {lesson_id}",
            }

        lesson_report["new_errors"] = {
            "console": len(console_errors) - err_before[0],
            "page": len(page_errors) - err_before[1],
            "http": len(http_errors) - err_before[2],
        }
        stage_results["lessons_checked"].append(lesson_report)

        # Regresar al mapa limpio para la siguiente leccion
        await page.goto(map_url, wait_until="networkidle", timeout=30000)
        await page.wait_for_timeout(400)

        if idx % 5 == 0 or idx == len(sampled_lessons):
            log(f"[{stage}] Progreso: {idx}/{len(sampled_lessons)} lecciones revisadas")

    await context.close()
    return stage_results


async def run_parallel_qa(
    sampled_doc: dict,
    out_dir: Path,
    dry_run: bool,
    max_lessons: int | None,
    vlm_model: str,
    max_concurrent_workers: int,
) -> dict:
    from playwright.async_api import async_playwright
    import httpx

    worker_sem = asyncio.Semaphore(max_concurrent_workers)
    async with async_playwright() as p:
        # 2 procesos Chromium compartidos por 6 BrowserContexts para no saturar vCPU
        browser_a = await p.chromium.launch(headless=True)
        browser_b = await p.chromium.launch(headless=True)

        async with httpx.AsyncClient() as vlm_client:
            tasks = []
            for i, stage in enumerate(STAGES):
                lessons_list = sampled_doc["stages"].get(stage, [])
                if max_lessons is not None:
                    lessons_list = lessons_list[:max_lessons]
                browser = browser_a if i < 3 else browser_b
                tasks.append(
                    audit_stage_worker(
                        browser, stage, lessons_list, out_dir, dry_run, vlm_client, vlm_model, worker_sem
                    )
                )
            results = await asyncio.gather(*tasks)

        await browser_a.close()
        await browser_b.close()

    return {
        "generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "dry_run": dry_run,
        "vlm_model": None if dry_run else vlm_model,
        "stages": results,
    }


def write_markdown_report(report: dict, out_dir: Path) -> None:
    lines = [
        "# Reporte QA Visual Paralelo (6 Niveles) — Shirube",
        "",
        f"- Fecha UTC: `{report['generated_at']}`",
        f"- Modelo VLM: `{report['vlm_model']}` (dry_run={report['dry_run']})",
        "",
        "| Nivel | Lecciones revisadas | Abiertas OK | Botón Audio | Bugs Medium/High | Errores Consola/Page | Errores HTTP >=400 |",
        "|---|---:|---:|---:|---:|---:|---:|",
    ]
    details = []
    for st in report["stages"]:
        stage = st["stage"]
        checked = st["lessons_checked"]
        opened = sum(1 for x in checked if x["opened"])
        audio_btns = sum(1 for x in checked if x["audio_button_found"])
        med_high = sum(
            1
            for x in checked
            if (x.get("vlm") or {}).get("severity") in ("medium", "high")
        )
        if (st["map_check"].get("vlm") or {}).get("severity") in ("medium", "high"):
            med_high += 1
        err_cp = len(st["console_errors"]) + len(st["page_errors"])
        err_http = len(st["http_errors"])
        lines.append(
            f"| **{stage}** | {len(checked)} | {opened} | {audio_btns} | {med_high} | {err_cp} | {err_http} |"
        )

        # Detalles relevantes
        stage_findings = []
        map_vlm = st["map_check"].get("vlm") or {}
        if map_vlm.get("severity") in ("medium", "high"):
            stage_findings.append(f"- **Mapa {stage}** ({map_vlm.get('severity')}): {map_vlm.get('summary')}")
        for l in checked:
            v = l.get("vlm") or {}
            if v.get("severity") in ("medium", "high"):
                stage_findings.append(
                    f"- `{l['lessonId']}` [{l.get('band')}] ({v.get('severity')}): {v.get('summary')} "
                    f"| layout={v.get('layout_bugs')} | jp={v.get('jp_rendering_bugs')} | tdah={v.get('tdah_violations')}"
                )
        if st["http_errors"]:
            stage_findings.append(f"- HTTP >=400 ({len(st['http_errors'])}): {st['http_errors'][:5]}")
        if st["console_errors"]:
            stage_findings.append(f"- Console errors ({len(st['console_errors'])}): {st['console_errors'][:5]}")
        if stage_findings:
            details.append(f"\n### Detalles {stage}\n" + "\n".join(stage_findings))

    md = "\n".join(lines) + "\n" + "\n".join(details) + "\n"
    (out_dir / "qa_visual_report.md").write_text(md, encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true", help="Ejecuta Playwright sin vLLM en local")
    parser.add_argument("--max-lessons", type=int, default=None, help="Limita lecciones por nivel")
    args, _ = parser.parse_known_args()

    if args.dry_run:
        work_root = Path.cwd()
        dist_dir = work_root / "dist"
        sampled_path = work_root / "output" / "colab-qa" / "sampled-lessons.json"
        out_dir = work_root / "output" / "colab-qa" / "dry-run"
    else:
        ensure_colab_deps()
        work_root = Path("/content/shirube_work")
        if work_root.exists():
            shutil.rmtree(work_root)
        work_root.mkdir(parents=True, exist_ok=True)
        with tarfile.open("/content/bundle.tar.gz", "r:gz") as tf:
            tf.extractall(work_root)
        dist_dir = work_root / "dist"
        sampled_path = work_root / "output" / "colab-qa" / "sampled-lessons.json"
        out_dir = Path("/content/qa_output")

    out_dir.mkdir(parents=True, exist_ok=True)
    sampled_doc = json.loads(sampled_path.read_text(encoding="utf-8"))

    profile = detect_gpu_profile() if not args.dry_run else {
        "gpu": "local",
        "model": "dry-run",
        "extra_vllm": [],
        "max_concurrent_workers": 6,
    }
    log(f"Perfil detectado: {profile}")

    httpd = start_static_server(dist_dir, APP_PORT)
    vllm_proc = None
    try:
        if not args.dry_run:
            vllm_proc = start_vllm_server(profile["model"], VLM_PORT, profile["extra_vllm"])
        report = asyncio.run(
            run_parallel_qa(
                sampled_doc,
                out_dir,
                args.dry_run,
                args.max_lessons,
                profile["model"],
                profile["max_concurrent_workers"],
            )
        )
        (out_dir / "qa_visual_report.json").write_text(
            json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8"
        )
        write_markdown_report(report, out_dir)
        log(f"Fase 1 completada. Reporte escrito en {out_dir / 'qa_visual_report.md'}")
    finally:
        stop_process(vllm_proc)
        httpd.shutdown()


if __name__ == "__main__":
    main()
