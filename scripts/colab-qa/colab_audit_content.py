#!/usr/bin/env python3
"""
Fase 2: Auditoria linguistica y curricular JLPT (N5-N1) para Shirube en Colab L4.
- Levanta vLLM con Qwen/Qwen3-32B-AWQ (fallback Qwen/Qwen3-14B-FP8) en 127.0.0.1:8000.
- Audita el 100% de los items en estado 'sin revisar' + muestra estratificada por nivel.
- Analiza el desbalance estructural N5 vs N1 y propone plan de correccion.
"""

import asyncio
import json
import os
import random
import signal
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

VLM_PORT = 8000
STAGES = ["Fundamentos", "N5", "N4", "N3", "N2", "N1"]


def log(msg: str) -> None:
    print(f"[audit-jlpt] {msg}", flush=True)


def detect_llm_candidates() -> list[tuple[str, list[str]]]:
    try:
        out = subprocess.check_output(
            ["nvidia-smi", "--query-gpu=name", "--format=csv,noheader"],
            text=True,
        ).strip().upper()
    except Exception:
        out = ""
    if "T4" in out:
        return [("Qwen/Qwen3-14B-AWQ", ["--dtype", "half"])]
    return [
        ("Qwen/Qwen3-32B-AWQ", []),
        ("Qwen/Qwen3-14B-AWQ", []),
    ]


def start_vllm(model: str, extra_args: list[str] | None = None) -> subprocess.Popen:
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
        str(VLM_PORT),
        "--gpu-memory-utilization",
        "0.90",
        "--max-model-len",
        "8192",
        "--disable-log-requests",
    ]
    if extra_args:
        cmd.extend(extra_args)

    log(f"Arrancando vLLM ({model}, extra={extra_args})...")
    log_file = open("/tmp/vllm_jlpt.log", "w")
    proc = subprocess.Popen(cmd, env=env, stdout=log_file, stderr=subprocess.STDOUT)

    deadline = time.time() + 600
    last_ping = 0.0
    while time.time() < deadline:
        if proc.poll() is not None:
            tail = Path("/tmp/vllm_jlpt.log").read_text(errors="replace")[-1500:]
            raise RuntimeError(f"vLLM fallo ({proc.returncode}):\n{tail}")
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{VLM_PORT}/health", timeout=2) as r:
                if r.status == 200:
                    log(f"vLLM listo con {model}.")
                    return proc
        except Exception:
            pass
        if time.time() - last_ping > 15:
            log("Cargando pesos LLM en VRAM...")
            last_ping = time.time()
        time.sleep(2)

    proc.terminate()
    raise TimeoutError("Timeout esperando vLLM en Fase 2.")


def stop_process(proc: subprocess.Popen | None) -> None:
    if proc is None or proc.poll() is not None:
        return
    log("Deteniendo vLLM de Fase 2...")
    proc.send_signal(signal.SIGTERM)
    try:
        proc.wait(timeout=20)
    except subprocess.TimeoutExpired:
        proc.kill()
        proc.wait()


def build_audit_targets(items: list[dict]) -> list[dict]:
    unreviewed = [it for it in items if it.get("glossReviewStatus") == "sin revisar"]
    seen_ids = {it["id"] for it in unreviewed}

    rng = random.Random(42)
    stratified = []
    for stage in STAGES:
        pool = [it for it in items if it.get("stage") == stage and it["id"] not in seen_ids]
        rng.shuffle(pool)
        stratified.extend(pool[:50])

    combined = unreviewed + stratified
    log(f"Items a auditar: {len(unreviewed)} sin revisar + {len(stratified)} muestreados = {len(combined)}")
    return combined


async def audit_batch(client, sem: asyncio.Semaphore, model: str, batch: list[dict], batch_idx: int) -> list[dict]:
    compact = [
        {
            "id": it["id"],
            "stage": it.get("stage"),
            "type": it.get("type"),
            "jp": it.get("jp"),
            "readingKana": it.get("readingKana"),
            "meaningEs": it.get("meaningEs"),
            "reviewStatus": it.get("glossReviewStatus"),
        }
        for it in batch
    ]
    prompt = (
        "Eres un linguista experto en japones (JLPT N5-N1) y lexicografia espanola.\n"
        "Revisa estos items de la app Shirube. Reporta SOLO los items que tengan errores reales "
        "(lectura kana incorrecta, kanji/palabra mal traducida al espanol, glosa muy ambigua, o nivel JLPT claramente errado).\n"
        "Si un item esta bien, NO lo incluyas en 'issues'.\n"
        "Responde SOLO JSON valido (sin bloques markdown, sin <think>) con este esquema exacto:\n"
        '{"issues": [{"id": "...", "stage": "...", "problem_type": "reading|meaning|jlpt_level|ambiguous", '
        '"severity": "low|medium|high", "reason": "...", "suggested_fix": "..."}]}\n\n'
        f"ITEMS:\n{json.dumps(compact, ensure_ascii=False)}"
    )
    payload = {
        "model": model,
        "temperature": 0.1,
        "max_tokens": 1400,
        "chat_template_kwargs": {"enable_thinking": False},
        "messages": [{"role": "user", "content": prompt}],
    }
    async with sem:
        try:
            r = await client.post(
                f"http://127.0.0.1:{VLM_PORT}/v1/chat/completions",
                json=payload,
                timeout=120.0,
            )
            r.raise_for_status()
            raw = r.json()["choices"][0]["message"]["content"].strip()
            if "</think>" in raw:
                raw = raw.split("</think>", 1)[1].strip()
            if raw.startswith("```"):
                raw = raw.strip("`")
                if raw.startswith("json"):
                    raw = raw[4:].strip()
            data = json.loads(raw)
            issues = data.get("issues", [])
            return issues if isinstance(issues, list) else []
        except Exception as exc:
            log(f"Aviso batch {batch_idx}: {exc}")
            return []


async def macro_diagnosis(client, model: str, local_audit: dict, blockers: dict) -> str:
    summary_payload = {
        "stages": {
            k: {
                "lessonsCount": v["lessonsCount"],
                "totalItems": v["totalItems"],
                "byType": v["byType"],
                "audioCoveragePct": v["audioCoveragePct"],
                "glossUnreviewed": v["glossUnreviewed"],
            }
            for k, v in local_audit["stages"].items()
        },
        "blockersSummary": blockers.get("summary", {}),
    }
    prompt = (
        "Analiza la distribucion curricular de Shirube (datos reales abajo) y explica en espanol tecnico y conciso:\n"
        "1. Por que N1 y N2 estan desbalanceados frente a N5 (ej. N5 tiene 0 gramatica, N1 tiene 839 kanji y solo 11 palabras).\n"
        "2. Plan priorizado en 5 acciones concretas para equilibrar N5 -> N1 sin romper la progresion JLPT.\n\n"
        f"DATOS:\n{json.dumps(summary_payload, ensure_ascii=False)}"
    )
    payload = {
        "model": model,
        "temperature": 0.2,
        "max_tokens": 1200,
        "chat_template_kwargs": {"enable_thinking": False},
        "messages": [{"role": "user", "content": prompt}],
    }
    try:
        r = await client.post(
            f"http://127.0.0.1:{VLM_PORT}/v1/chat/completions",
            json=payload,
            timeout=120.0,
        )
        r.raise_for_status()
        raw = r.json()["choices"][0]["message"]["content"].strip()
        if "</think>" in raw:
            raw = raw.split("</think>", 1)[1].strip()
        return raw
    except Exception as exc:
        return f"No se pudo generar diagnostico macro: {exc}"


async def run_audit(model: str, targets: list[dict], local_audit: dict, blockers: dict) -> dict:
    import httpx

    sem = asyncio.Semaphore(8)
    batches = [targets[i : i + 10] for i in range(0, len(targets), 10)]
    all_issues = []

    async with httpx.AsyncClient() as client:
        tasks = [audit_batch(client, sem, model, b, idx) for idx, b in enumerate(batches)]
        for idx, coro in enumerate(asyncio.as_completed(tasks), start=1):
            res = await coro
            all_issues.extend(res)
            if idx % 10 == 0 or idx == len(batches):
                log(f"Progreso batches JLPT: {idx}/{len(batches)}")
        macro_md = await macro_diagnosis(client, model, local_audit, blockers)

    return {
        "generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "model": model,
        "audited_items_count": len(targets),
        "issues_count": len(all_issues),
        "issues": all_issues,
        "macro_diagnosis_md": macro_md,
    }


def write_md(report: dict, out_dir: Path) -> None:
    lines = [
        "# Auditoría Lingüística y Curricular JLPT — Shirube",
        "",
        f"- Fecha UTC: `{report['generated_at']}`",
        f"- Modelo: `{report['model']}`",
        f"- Ítems auditados: **{report['audited_items_count']}** | Hallazgos reportados: **{report['issues_count']}**",
        "",
        "## Diagnóstico Macro (Desbalance N5–N1)",
        "",
        report["macro_diagnosis_md"],
        "",
        "## Hallazgos por Ítem (Top 60)",
        "",
        "| ID | Nivel | Tipo | Severidad | Motivo | Corrección sugerida |",
        "|---|---|---|---|---|---|",
    ]
    for iss in report["issues"][:60]:
        lines.append(
            f"| `{iss.get('id','')}` | {iss.get('stage','')} | {iss.get('problem_type','')} | "
            f"{iss.get('severity','')} | {str(iss.get('reason','')).replace('|','/')} | "
            f"{str(iss.get('suggested_fix','')).replace('|','/')} |"
        )
    (out_dir / "curriculum_audit.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    work_root = Path("/content/shirube_work")
    out_dir = Path("/content/qa_output")
    out_dir.mkdir(parents=True, exist_ok=True)

    items_doc = json.loads((work_root / "docs" / "completitud" / "items.json").read_text(encoding="utf-8"))
    blockers_doc = json.loads((work_root / "docs" / "completitud" / "bloqueos.json").read_text(encoding="utf-8"))
    local_audit = json.loads((work_root / "output" / "colab-qa" / "local-audit.json").read_text(encoding="utf-8"))

    targets = build_audit_targets(items_doc.get("items", []))

    candidates = detect_llm_candidates()
    used_model = candidates[0][0]
    proc = None
    try:
        last_exc = None
        for model_name, extra_args in candidates:
            try:
                used_model = model_name
                proc = start_vllm(model_name, extra_args)
                break
            except Exception as exc:
                last_exc = exc
                log(f"Fallo modelo {model_name}: {exc}")
        if proc is None:
            raise RuntimeError(f"Ningun modelo de Fase 2 pudo iniciar: {last_exc}")

        report = asyncio.run(run_audit(used_model, targets, local_audit, blockers_doc))
        (out_dir / "curriculum_audit.json").write_text(
            json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8"
        )
        write_md(report, out_dir)
        log(f"Fase 2 completada. Reporte en {out_dir / 'curriculum_audit.md'}")
    finally:
        stop_process(proc)


if __name__ == "__main__":
    main()
