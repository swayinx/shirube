#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT"

SESSION="shirube-qa"
TS="$(date +%Y%m%d-%H%M)"
OUT_DIR="$ROOT/output/colab-qa/$TS"
BUNDLE="/tmp/shirube-qa-bundle.tar.gz"
mkdir -p "$OUT_DIR"

cleanup() {
  echo "[run-colab-qa] Asegurando cierre de VM $SESSION..."
  colab stop -s "$SESSION" >/dev/null 2>&1 || true
}
trap cleanup EXIT

echo "=== 1. Pre-vuelo Colab ==="
colab sessions
colab usage

echo "=== 2. Auditoria local + build + bundle ==="
node scripts/colab-qa/audit-local.mjs
npm run build
tar -czf "$BUNDLE" \
  dist \
  docs/completitud/items.json \
  docs/completitud/bloqueos.json \
  src/audio/manifest.json \
  output/colab-qa/sampled-lessons.json \
  output/colab-qa/local-audit.json
ls -lh "$BUNDLE"

echo "=== 3. Provisionando Colab GPU (L4 -> A100 -> T4) ($SESSION) ==="
ALLOCATED_GPU=""
for GPU in L4 A100 T4; do
  echo "[run-colab-qa] Intentando provisionar GPU $GPU..."
  if colab new -s "$SESSION" --gpu "$GPU"; then
    ALLOCATED_GPU="$GPU"
    break
  fi
  echo "[run-colab-qa] No se pudo provisionar $GPU; probando siguiente..."
done
if [ -z "$ALLOCATED_GPU" ]; then
  echo "[run-colab-qa] ERROR: Ninguna GPU (L4, A100, T4) disponible en Colab."
  exit 1
fi
echo "[run-colab-qa] GPU asignada: $ALLOCATED_GPU"

echo "=== 4. Subiendo bundle y scripts a /content/ ==="
colab upload -s "$SESSION" "$BUNDLE" /content/bundle.tar.gz
colab upload -s "$SESSION" scripts/colab-qa/colab_qa_visual.py /content/colab_qa_visual.py
colab upload -s "$SESSION" scripts/colab-qa/colab_audit_content.py /content/colab_audit_content.py

ONLY_VISUAL="${1:-}"

echo "=== 5. Ejecutando Fase 1 (QA Visual paralelo 6 niveles) ==="
echo '!python3 -u /content/colab_qa_visual.py' | colab exec -s "$SESSION" --timeout 0

if [ "$ONLY_VISUAL" != "--only-visual" ]; then
  echo "=== 6. Ejecutando Fase 2 (Auditoria linguistica JLPT) ==="
  echo '!python3 -u /content/colab_audit_content.py' | colab exec -s "$SESSION" --timeout 0
fi

echo "=== 7. Empaquetando y descargando resultados ==="
echo '!tar -czf /content/qa_output.tar.gz -C /content/qa_output .' | colab exec -s "$SESSION" --timeout 0
colab download -s "$SESSION" /content/qa_output.tar.gz "$OUT_DIR/qa_output.tar.gz"
tar -xzf "$OUT_DIR/qa_output.tar.gz" -C "$OUT_DIR"

echo "=== 8. Apagado y verificacion final de cuota ==="
colab stop -s "$SESSION"
trap - EXIT
colab sessions
colab usage
echo "Resultados guardados en: $OUT_DIR"
