#!/usr/bin/env python3
"""Servidor localhost para audicionar todos los audios generados con Gemini 3.8 TTS."""

from __future__ import annotations

import argparse
import json
import mimetypes
from collections import Counter
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.parse import unquote, urlparse

REPO_ROOT = Path(__file__).resolve().parent.parent.parent
BATCH_ROOT = REPO_ROOT / "output/tts/gemini_batch"
PROGRESS_PATH = BATCH_ROOT / "progress.jsonl"
FAILED_SPLITS_PATH = BATCH_ROOT / "failed_splits.jsonl"
LOCAL_ROOT = REPO_ROOT / "output/tts/mastered"

HTML_PAGE = """<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>Shirube — Audición Gemini 3.8 TTS</title>
<style>
  :root { color-scheme: dark; --bg:#0f1115; --card:#171a21; --line:#2a2f3a; --ink:#e8ecf3; --muted:#9aa4b2; --accent:#4ade80; --blue:#60a5fa; --warn:#fbbf24; }
  * { box-sizing:border-box; }
  body { margin:0; font:14px/1.45 system-ui,-apple-system,sans-serif; background:var(--bg); color:var(--ink); }
  main { max-width:1100px; margin:0 auto; padding:24px 16px 56px; }
  h1 { font-size:21px; margin:0 0 8px; }
  .summary { display:flex; flex-wrap:wrap; gap:10px; margin:12px 0 18px; }
  .stat { background:var(--card); border:1px solid var(--line); border-radius:8px; padding:10px 14px; }
  .stat strong { display:block; font-size:18px; color:var(--accent); }
  .stat span { font-size:12px; color:var(--muted); }
  .warnbox { background:#2a2112; border:1px solid #6b4c1c; border-radius:8px; padding:10px 14px; margin-bottom:16px; color:#fcd34d; font-size:13px; }
  .controls { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:16px; align-items:center; }
  input, select, button { background:var(--card); color:var(--ink); border:1px solid var(--line); border-radius:6px; padding:8px 11px; font:inherit; }
  input { flex:1; min-width:220px; }
  button { cursor:pointer; }
  button.primary { border-color:var(--accent); color:var(--accent); font-weight:600; }
  button:hover { border-color:var(--blue); }
  .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(320px,1fr)); gap:10px; }
  .card { background:var(--card); border:1px solid var(--line); border-radius:8px; padding:11px; display:flex; flex-direction:column; gap:7px; }
  .card.playing { border-color:var(--accent); box-shadow:0 0 0 1px var(--accent); }
  .head { display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; }
  .id { font:12px ui-monospace,monospace; color:var(--muted); }
  .jp { font-size:18px; font-weight:500; word-break:break-word; }
  .badges { display:flex; gap:5px; flex-wrap:wrap; }
  .badge { font-size:11px; padding:1px 6px; border-radius:999px; border:1px solid var(--line); color:var(--muted); }
  .badge.flash { color:var(--accent); border-color:#1f5132; }
  .badge.lite { color:var(--blue); border-color:#1e3a5f; }
  .badge.alias { color:var(--warn); border-color:#5a4319; }
  audio { width:100%; height:32px; }
  .subrow { display:flex; justify-content:space-between; align-items:center; font-size:11px; color:var(--muted); }
  .subrow a { color:var(--blue); text-decoration:none; }
</style>
</head>
<body>
<main>
  <h1>Shirube — Audición Gemini 3.8 TTS</h1>
  <div class="summary" id="summary">Cargando...</div>
  <div id="warnings"></div>
  <div class="controls">
    <input id="q" type="search" placeholder="Buscar por ID o texto japonés..." />
    <select id="stage"><option value="">Todas las etapas</option></select>
    <select id="lane">
      <option value="">Todos los carriles</option>
      <option value="A_mora">A_mora</option>
      <option value="B_vocab_sentence">B_vocab_sentence</option>
    </select>
    <select id="model"><option value="">Todos los modelos</option></select>
    <button id="play10" class="primary">Reproducir 10 seguidos</button>
    <button id="stop">Detener</button>
    <span id="count" style="color:var(--muted);font-size:12px;"></span>
  </div>
  <div class="grid" id="grid"></div>
</main>
<script>
let allItems = [];
let filtered = [];
let queue = [];
let queueAudio = null;

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function renderSummary(data) {
  const s = document.getElementById('summary');
  const cards = [
    ['Total clips', data.total],
    ['Fundamentos — Moras', data.by_group['Fundamentos:A_mora'] || 0],
    ['Fundamentos — Vocab', data.by_group['Fundamentos:B_vocab_sentence'] || 0],
    ['N5', data.by_group['N5:B_vocab_sentence'] || 0],
    ['3.8-flash-tts', data.by_model['gemini-3.8-flash-tts'] || 0],
    ['3.8-flash-lite-tts', data.by_model['gemini-3.8-flash-lite-tts'] || 0],
    ['Aliases dedup', data.aliases || 0],
  ];
  s.innerHTML = cards.map(([l, v]) => `<div class="stat"><strong>${v}</strong><span>${esc(l)}</span></div>`).join('');

  const w = document.getElementById('warnings');
  if (data.failed_splits && data.failed_splits.length) {
    w.innerHTML = `<div class="warnbox">Lotes con <code>split_mismatch</code> pendientes (${data.failed_splits.length}): ` +
      data.failed_splits.map(f => `<code>${esc(f.batch_id)}</code> (${f.count} ítems)`).join(', ') + `</div>`;
  } else {
    w.innerHTML = '';
  }

  const stageSel = document.getElementById('stage');
  stageSel.innerHTML = '<option value="">Todas las etapas</option>' +
    Object.keys(data.by_stage).map(k => `<option value="${esc(k)}">${esc(k)} (${data.by_stage[k]})</option>`).join('');
  const modelSel = document.getElementById('model');
  modelSel.innerHTML = '<option value="">Todos los modelos</option>' +
    Object.keys(data.by_model).map(k => `<option value="${esc(k)}">${esc(k)} (${data.by_model[k]})</option>`).join('');
}

function renderList() {
  const q = document.getElementById('q').value.trim().toLowerCase();
  const st = document.getElementById('stage').value;
  const ln = document.getElementById('lane').value;
  const md = document.getElementById('model').value;
  filtered = allItems.filter(it => {
    if (st && it.stage !== st) return false;
    if (ln && it.lane !== ln) return false;
    if (md && it.model !== md) return false;
    if (q && !(it.id.toLowerCase().includes(q) || (it.display_text || '').toLowerCase().includes(q) || (it.tts_input || '').toLowerCase().includes(q))) return false;
    return true;
  });
  document.getElementById('count').textContent = `${filtered.length} clips`;
  const grid = document.getElementById('grid');
  grid.innerHTML = filtered.map((it, idx) => {
    const mClass = it.model.includes('lite') ? 'lite' : 'flash';
    const aliasBadge = it.alias_of ? `<span class="badge alias">alias de ${esc(it.alias_of)}</span>` : '';
    const dur = `${(it.duration_ms / 1000).toFixed(2)}s`;
    return `
      <article class="card" data-idx="${idx}">
        <div class="head">
          <span class="id">${esc(it.id)}</span>
          <span class="id">${dur}</span>
        </div>
        <div class="jp">${esc(it.display_text)}</div>
        <div class="badges">
          <span class="badge">${esc(it.stage)}</span>
          <span class="badge">${esc(it.lane)}</span>
          <span class="badge ${mClass}">${esc(it.model.replace('gemini-',''))}</span>
          ${aliasBadge}
        </div>
        <audio controls preload="none" src="/${esc(it.audio_file)}"></audio>
        <div class="subrow">
          <span>tts: ${esc(it.tts_input)}</span>
          <a href="/local/audio/${esc(it.id)}.opus" target="_blank">local</a>
        </div>
      </article>
    `;
  }).join('');
}

function stopQueue() {
  queue = [];
  if (queueAudio) { queueAudio.pause(); queueAudio = null; }
  document.querySelectorAll('.card.playing').forEach(el => el.classList.remove('playing'));
}

function playNext() {
  document.querySelectorAll('.card.playing').forEach(el => el.classList.remove('playing'));
  if (!queue.length) return;
  const idx = queue.shift();
  const card = document.querySelector(`.card[data-idx="${idx}"]`);
  if (!card) return;
  card.classList.add('playing');
  card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const a = card.querySelector('audio');
  queueAudio = a;
  a.currentTime = 0;
  a.onended = () => { setTimeout(playNext, 350); };
  a.onerror = () => { setTimeout(playNext, 150); };
  a.play().catch(() => { stopQueue(); });
}

document.getElementById('play10').onclick = () => {
  stopQueue();
  queue = filtered.slice(0, 10).map((_, i) => i);
  playNext();
};
document.getElementById('stop').onclick = stopQueue;
['q','stage','lane','model'].forEach(id => {
  document.getElementById(id).addEventListener(id === 'q' ? 'input' : 'change', renderList);
});

fetch('/api/items').then(r => r.json()).then(data => {
  allItems = data.items;
  renderSummary(data);
  renderList();
});
</script>
</body>
</html>
"""


def load_data() -> dict[str, Any]:
    by_id: dict[str, dict[str, Any]] = {}
    if PROGRESS_PATH.exists():
        for line in PROGRESS_PATH.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line:
                continue
            rec = json.loads(line)
            by_id[rec["id"]] = rec
    items = list(by_id.values())
    by_stage = Counter(it.get("stage", "Otros") for it in items)
    by_model = Counter(it.get("model", "desconocido") for it in items)
    by_group = Counter(f"{it.get('stage','Otros')}:{it.get('lane','')}" for it in items)
    aliases = sum(1 for it in items if it.get("alias_of"))

    failed_splits: list[dict[str, Any]] = []
    if FAILED_SPLITS_PATH.exists():
        for line in FAILED_SPLITS_PATH.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line:
                f = json.loads(line)
                failed_splits.append({"batch_id": f.get("batch_id"), "count": f.get("count"), "stage": f.get("stage")})

    return {
        "total": len(items),
        "aliases": aliases,
        "by_stage": dict(by_stage),
        "by_model": dict(by_model),
        "by_group": dict(by_group),
        "failed_splits": failed_splits,
        "items": items,
    }


class AuditionHandler(BaseHTTPRequestHandler):
    def do_HEAD(self) -> None:
        self._serve(head_only=True)

    def do_GET(self) -> None:
        self._serve(head_only=False)

    def _serve(self, head_only: bool) -> None:
        path = unquote(urlparse(self.path).path)
        if path in ("/", "/index.html"):
            body = HTML_PAGE.encode("utf-8")
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if not head_only:
                self.wfile.write(body)
            return

        if path == "/api/items":
            body = json.dumps(load_data(), ensure_ascii=False).encode("utf-8")
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if not head_only:
                self.wfile.write(body)
            return

        if path.startswith("/audio/"):
            target = (BATCH_ROOT / path.lstrip("/")).resolve()
            if not str(target).startswith(str(BATCH_ROOT.resolve())) or not target.is_file():
                self.send_error(HTTPStatus.NOT_FOUND)
                return
            self._send_file(target, head_only)
            return

        if path.startswith("/local/"):
            target = (LOCAL_ROOT / path[len("/local/") :]).resolve()
            if not str(target).startswith(str(LOCAL_ROOT.resolve())) or not target.is_file():
                self.send_error(HTTPStatus.NOT_FOUND)
                return
            self._send_file(target, head_only)
            return

        self.send_error(HTTPStatus.NOT_FOUND)

    def _send_file(self, target: Path, head_only: bool) -> None:
        ctype, _ = mimetypes.guess_type(str(target))
        if target.suffix == ".opus":
            ctype = "audio/ogg; codecs=opus"
        data = target.read_bytes()
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", ctype or "application/octet-stream")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Accept-Ranges", "bytes")
        self.end_headers()
        if not head_only:
            self.wfile.write(data)

    def log_message(self, fmt: str, *args: Any) -> None:
        pass


def main() -> int:
    parser = argparse.ArgumentParser(description="Servidor localhost de audición Gemini TTS")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()

    ThreadingHTTPServer.allow_reuse_address = True
    with ThreadingHTTPServer((args.host, args.port), AuditionHandler) as server:
        print(f"Sirviendo audición Gemini TTS en http://{args.host}:{args.port}", flush=True)
        server.serve_forever()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
