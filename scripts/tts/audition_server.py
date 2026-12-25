#!/usr/bin/env python3
"""Servidor localhost ligero para audicionar los audios generados en ``output/tts/``."""

from __future__ import annotations

import argparse
import json
import mimetypes
import re
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, unquote, urlparse

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
TTS_DIR = REPO_ROOT / "output/tts"

FEATURED_SECTIONS: list[tuple[str, list[str]]] = [
    ("Carril A — Moras aisladas (VOICEVOX Nemo)", ["kana-a", "kana-ha", "kana-he", "kana-wo", "kana-n", "kana-ka"]),
    (
        "Carril B — Vocabulario y oraciones (Irodori-TTS v5-Small)",
        [
            "word-arigatou",
            "word-sumimasen",
            "word-onegaishimasu",
            "jlpt-n5-l-01",
            "jlpt-n3-l-01",
            "jlpt-n2-l-04",
            "jlpt-n1-l-04",
            "jlpt-n1-l-02",
        ],
    ),
    (
        "Carril C — Diálogos multi-turno (sincronizados por turno)",
        [
            "text.n4.d01.repair-dialogue",
            "text.n3.d01.invitation-dialogue",
            "text.n3.d02.noise-report",
            "text.n4.d02.experience-invitation",
        ],
    ),
    (
        "QA residual / fallback VOICEVOX Nemo (para comparar)",
        ["fund-f13-violin", "bs-con-contraction.te-oku-short", "gram-pat-n5-d01-long-vowel"],
    ),
]

HTML_PAGE = """<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Shirube TTS — Audición Local</title>
<style>
  :root { color-scheme: dark; --bg:#0f1115; --card:#171a21; --line:#2a2f3a; --ink:#e8ecf3; --muted:#9aa4b2; --accent:#5fa8d3; --ok:#4ade80; --warn:#fbbf24; --bad:#f87171; }
  * { box-sizing: border-box; }
  body { margin:0; font:14px/1.45 system-ui,-apple-system,sans-serif; background:var(--bg); color:var(--ink); }
  main { max-width:980px; margin:0 auto; padding:24px 16px 48px; }
  h1 { font-size:20px; margin:0 0 6px; }
  h2 { font-size:15px; margin:24px 0 10px; color:var(--accent); border-bottom:1px solid var(--line); padding-bottom:6px; }
  .sub { color:var(--muted); margin:0 0 18px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(300px,1fr)); gap:10px; }
  .card { background:var(--card); border:1px solid var(--line); border-radius:8px; padding:12px; display:flex; flex-direction:column; gap:8px; }
  .row { display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; }
  .id { font:12px ui-monospace,monospace; color:var(--muted); }
  .jp { font-size:17px; font-weight:500; word-break:break-word; }
  .meta { font-size:12px; color:var(--muted); display:flex; gap:8px; flex-wrap:wrap; }
  .badge { padding:1px 6px; border-radius:999px; font-size:11px; border:1px solid var(--line); }
  .ok { color:var(--ok); border-color:#1f5132; }
  .fail { color:var(--bad); border-color:#5b2323; }
  audio { width:100%; height:34px; }
  .turns { display:flex; flex-direction:column; gap:4px; border-top:1px solid var(--line); padding-top:6px; }
  .turn { padding:4px 6px; border-radius:4px; font-size:13px; border:1px solid transparent; }
  .turn.active { background:#1e2c3a; border-color:var(--accent); }
  .turn .spk { font-size:11px; color:var(--muted); margin-right:6px; }
  .controls { display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px; }
  input, select, button { background:var(--card); color:var(--ink); border:1px solid var(--line); border-radius:6px; padding:7px 10px; font:inherit; }
  input { flex:1; min-width:220px; }
  button { cursor:pointer; }
  button:hover { border-color:var(--accent); }
</style>
</head>
<body>
<main>
  <h1>Shirube TTS — Audición Local</h1>
  <p class="sub" id="summary">Cargando catálogo...</p>

  <h2>Voces de referencia (~60 s)</h2>
  <div class="grid">
    <div class="card">
      <div class="row"><strong>Voz A (principal, mujer Tokio)</strong><span class="id">ref_A_60s.wav</span></div>
      <audio controls preload="none" src="/media/ref_A_60s.wav"></audio>
    </div>
    <div class="card">
      <div class="row"><strong>Voz B (interlocutor B)</strong><span class="id">ref_B_60s.wav</span></div>
      <audio controls preload="none" src="/media/ref_B_60s.wav"></audio>
    </div>
  </div>

  <div id="featured"></div>

  <h2>Buscador (4.491 clips)</h2>
  <div class="controls">
    <input id="q" type="search" placeholder="Buscar por ID, texto japonés o hipótesis ASR..." />
    <select id="lane">
      <option value="">Todos los carriles</option>
      <option value="A_mora">A_mora</option>
      <option value="B_vocab_sentence">B_vocab_sentence</option>
      <option value="C_dialogue">C_dialogue</option>
    </select>
    <select id="status">
      <option value="">Todos los estados</option>
      <option value="pass">PASS</option>
      <option value="fail">FAIL</option>
    </select>
    <select id="strategy">
      <option value="">Cualquier motor/estrategia</option>
      <option value="initial">initial (Irodori)</option>
      <option value="irodori_seed_plus_1">irodori_seed_plus_1</option>
      <option value="irodori_seed_plus_2">irodori_seed_plus_2</option>
      <option value="kana_token_rewrite">kana_token_rewrite</option>
      <option value="lane_a_deterministic_fallback">Nemo fallback</option>
      <option value="dialogue_turn_resynth">dialogue_turn_resynth</option>
      <option value="lane_a">lane_a</option>
    </select>
    <button id="go">Buscar</button>
  </div>
  <div id="results-info" class="sub"></div>
  <div id="results" class="grid"></div>
</main>
<script>
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function makeCard(item) {
  const card = document.createElement('div');
  card.className = 'card';
  const badge = item.passed === true
    ? '<span class="badge ok">PASS</span>'
    : item.passed === false
      ? '<span class="badge fail">FAIL</span>'
      : '<span class="badge">SIN AUDIO</span>';
  const cerText = item.kana_cer != null ? `CER ${item.kana_cer}` : '';
  const strat = item.strategy || '';
  const dur = item.duration_ms ? `${(item.duration_ms / 1000).toFixed(2)}s` : '';
  const audioHtml = item.audio_path
    ? `<audio controls preload="none" src="/media/mastered/${encodeURI(item.audio_path)}"></audio>`
    : `<div class="meta">Sin audio aislado (audio_path: null)</div>`;

  let turnsHtml = '';
  if (Array.isArray(item.turns) && item.turns.length) {
    turnsHtml = '<div class="turns">' + item.turns.map((t, i) =>
      `<div class="turn" data-idx="${i}" data-start="${t.start_ms||0}" data-end="${t.end_ms||0}">
        <span class="spk">${esc(t.speaker)} (${((t.start_ms||0)/1000).toFixed(1)}s–${((t.end_ms||0)/1000).toFixed(1)}s)</span>
        <span>${esc(t.display_text)}</span>
      </div>`
    ).join('') + '</div>';
  }

  const textHtml = turnsHtml ? '' : `<div class="jp">${esc(item.display_text)}</div>`;
  const hypHtml = (item.hypothesis && item.passed === false)
    ? `<div class="meta">ASR: ${esc(item.hypothesis)}</div>`
    : '';

  card.innerHTML = `
    <div class="row"><span class="id">${esc(item.id)}</span>${badge}</div>
    ${textHtml}
    ${audioHtml}
    <div class="meta"><span>${esc(item.lane)}</span><span>${esc(dur)}</span><span>${esc(cerText)}</span><span>${esc(strat)}</span></div>
    ${hypHtml}
    ${turnsHtml}
  `;

  if (turnsHtml && item.audio_path) {
    const audio = card.querySelector('audio');
    const turnEls = [...card.querySelectorAll('.turn')];
    audio.addEventListener('timeupdate', () => {
      const ms = audio.currentTime * 1000;
      for (const el of turnEls) {
        const s = Number(el.dataset.start);
        const e = Number(el.dataset.end);
        el.classList.toggle('active', ms >= s && ms <= e);
      }
    });
    for (const el of turnEls) {
      el.style.cursor = 'pointer';
      el.addEventListener('click', () => {
        audio.currentTime = Number(el.dataset.start) / 1000;
        audio.play().catch(() => {});
      });
    }
  }
  return card;
}

async function init() {
  const res = await fetch('/api/featured');
  const data = await res.json();
  document.getElementById('summary').textContent =
    `Total: ${data.stats.total} clips | PASS: ${data.stats.passed} | FAIL: ${data.stats.failed} | Sin audio: ${data.stats.null_audio}`;
  const root = document.getElementById('featured');
  for (const sec of data.sections) {
    const h = document.createElement('h2');
    h.textContent = sec.title;
    root.appendChild(h);
    const g = document.createElement('div');
    g.className = 'grid';
    for (const it of sec.items) g.appendChild(makeCard(it));
    root.appendChild(g);
  }
  runSearch();
}

async function runSearch() {
  const q = document.getElementById('q').value.trim();
  const lane = document.getElementById('lane').value;
  const status = document.getElementById('status').value;
  const strategy = document.getElementById('strategy').value;
  const params = new URLSearchParams({ q, lane, status, strategy, limit: '30' });
  const res = await fetch('/api/items?' + params.toString());
  const data = await res.json();
  document.getElementById('results-info').textContent =
    `Mostrando ${data.items.length} de ${data.total} coincidencias`;
  const root = document.getElementById('results');
  root.innerHTML = '';
  for (const it of data.items) root.appendChild(makeCard(it));
}

document.getElementById('go').addEventListener('click', runSearch);
document.getElementById('q').addEventListener('keydown', e => { if (e.key === 'Enter') runSearch(); });
for (const id of ['lane', 'status', 'strategy']) document.getElementById(id).addEventListener('change', runSearch);
init();
</script>
</body>
</html>
"""


def _load_catalog(tts_dir: Path) -> tuple[list[dict[str, Any]], dict[str, dict[str, Any]], dict[str, int]]:
    audio_manifest = json.loads((tts_dir / "audio_manifest.json").read_text(encoding="utf-8"))
    man_rows = [json.loads(line) for line in (tts_dir / "manifest.jsonl").read_text(encoding="utf-8").splitlines() if line.strip()]
    qa_map: dict[str, dict[str, Any]] = {}
    qa_path = tts_dir / "qa_report.jsonl"
    if qa_path.is_file():
        for line in qa_path.read_text(encoding="utf-8").splitlines():
            if line.strip():
                rec = json.loads(line)
                qa_map[rec["id"]] = rec

    items: list[dict[str, Any]] = []
    by_id: dict[str, dict[str, Any]] = {}
    passed = 0
    failed = 0
    null_audio = 0

    for row in man_rows:
        eid = row["id"]
        am = audio_manifest.get(eid, {})
        qa = qa_map.get(eid, {})
        audio_path = am.get("audio_path")
        lane = row["lane"]
        is_passed = qa.get("passed")
        if audio_path is None:
            null_audio += 1
        elif is_passed is True:
            passed += 1
        else:
            failed += 1

        strategy = qa.get("strategy")
        if not strategy and lane == "A_mora" and audio_path is not None:
            strategy = "lane_a"

        item = {
            "id": eid,
            "lane": lane,
            "display_text": row.get("display_text", ""),
            "audio_path": audio_path,
            "duration_ms": am.get("duration_ms", 0),
            "turns": am.get("turns") or row.get("turns"),
            "passed": is_passed if audio_path is not None else None,
            "kana_cer": qa.get("kana_cer"),
            "strategy": strategy,
            "hypothesis": qa.get("hypothesis"),
        }
        items.append(item)
        by_id[eid] = item

    return items, by_id, {"total": len(items), "passed": passed, "failed": failed, "null_audio": null_audio}


def make_handler(tts_dir: Path, items: list[dict[str, Any]], by_id: dict[str, dict[str, Any]], stats: dict[str, int]):
    root_resolved = tts_dir.resolve()
    range_re = re.compile(r"bytes=(\d*)-(\d*)")

    class AuditionHandler(BaseHTTPRequestHandler):
        def log_message(self, format: str, *args: Any) -> None:  # noqa: A002
            return

        def _send_json(self, payload: Any, status: int = HTTPStatus.OK) -> None:
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def _serve_media(self, rel_path: str) -> None:
            rel_clean = unquote(rel_path).lstrip("/")
            target = (root_resolved / rel_clean).resolve()
            if not str(target).startswith(str(root_resolved)) or not target.is_file():
                self.send_error(HTTPStatus.NOT_FOUND, "Archivo no encontrado")
                return

            ctype = "audio/ogg" if target.suffix == ".opus" else (
                "audio/wav" if target.suffix == ".wav" else (mimetypes.guess_type(str(target))[0] or "application/octet-stream")
            )
            size = target.stat().st_size
            range_hdr = self.headers.get("Range")
            if range_hdr:
                match = range_re.match(range_hdr.strip())
                if match:
                    start = int(match.group(1)) if match.group(1) else 0
                    end = int(match.group(2)) if match.group(2) else size - 1
                    end = min(end, size - 1)
                    if 0 <= start <= end < size:
                        length = end - start + 1
                        self.send_response(HTTPStatus.PARTIAL_CONTENT)
                        self.send_header("Content-Type", ctype)
                        self.send_header("Accept-Ranges", "bytes")
                        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
                        self.send_header("Content-Length", str(length))
                        self.end_headers()
                        with target.open("rb") as fh:
                            fh.seek(start)
                            self.wfile.write(fh.read(length))
                        return

            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", ctype)
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Length", str(size))
            self.end_headers()
            with target.open("rb") as fh:
                self.wfile.write(fh.read())

        def do_GET(self) -> None:  # noqa: N802
            parsed = urlparse(self.path)
            if parsed.path == "/":
                body = HTML_PAGE.encode("utf-8")
                self.send_response(HTTPStatus.OK)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
                return

            if parsed.path == "/api/featured":
                sections = [
                    {"title": title, "items": [by_id[eid] for eid in ids if eid in by_id]}
                    for title, ids in FEATURED_SECTIONS
                ]
                self._send_json({"stats": stats, "sections": sections})
                return

            if parsed.path == "/api/items":
                qs = parse_qs(parsed.query)
                q = (qs.get("q", [""])[0] or "").strip().lower()
                lane = (qs.get("lane", [""])[0] or "").strip()
                status = (qs.get("status", [""])[0] or "").strip()
                strategy = (qs.get("strategy", [""])[0] or "").strip()
                limit = min(100, max(1, int(qs.get("limit", ["30"])[0] or "30")))

                filtered = []
                for it in items:
                    if lane and it["lane"] != lane:
                        continue
                    if status == "pass" and it["passed"] is not True:
                        continue
                    if status == "fail" and it["passed"] is not False:
                        continue
                    if strategy and (it["strategy"] or "") != strategy:
                        continue
                    if q:
                        hay = f"{it['id']} {it['display_text']} {it['hypothesis'] or ''}".lower()
                        if q not in hay:
                            continue
                    filtered.append(it)
                self._send_json({"total": len(filtered), "items": filtered[:limit]})
                return

            if parsed.path.startswith("/media/"):
                self._serve_media(parsed.path[len("/media/") :])
                return

            self.send_error(HTTPStatus.NOT_FOUND)

    return AuditionHandler


def main() -> int:
    parser = argparse.ArgumentParser(description="Servidor localhost de audición TTS Shirube.")
    parser.add_argument("--tts-dir", type=Path, default=TTS_DIR)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()

    items, by_id, stats = _load_catalog(args.tts_dir)
    handler = make_handler(args.tts_dir, items, by_id, stats)
    server = ThreadingHTTPServer((args.host, args.port), handler)
    print(f"[audition_server] Escuchando en http://{args.host}:{args.port} ({stats['total']} clips)", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
