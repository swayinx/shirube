#!/usr/bin/env bash
# Ruta OPCIONAL de gemelo vocal: Style-Bert-VITS2 JP-Extra en entorno uv ESTRICTAMENTE AISLADO.
# NUNCA instalar en el mismo venv que Irodori-TTS (cu128).
set -euo pipefail

SBV2_VENV="${SBV2_VENV:-$HOME/venvs/sbv2-cu118}"
SBV2_DIR="${SBV2_DIR:-$HOME/Style-Bert-VITS2}"
DATASET_DIR="${1:-}"
MODEL_NAME="${2:-shirube-twin-a}"

if [[ -n "${VIRTUAL_ENV:-}" && "$VIRTUAL_ENV" == *"Irodori-TTS"* ]]; then
  echo "ERROR: Estás dentro del venv de Irodori-TTS (cu128). Desactívalo antes de ejecutar este script." >&2
  exit 1
fi

if [[ "$SBV2_VENV" == *"Irodori-TTS"* ]]; then
  echo "ERROR: SBV2_VENV no puede apuntar al entorno de Irodori-TTS." >&2
  exit 1
fi

echo "[sbv2-isolated] Creando venv aislado (torch<2.4 + cu118): $SBV2_VENV"
command -v uv >/dev/null 2>&1 || { echo "ERROR: uv no está instalado." >&2; exit 1; }

if [[ ! -d "$SBV2_DIR" ]]; then
  git clone https://github.com/litagin02/Style-Bert-VITS2.git "$SBV2_DIR"
fi

uv venv --python 3.10 "$SBV2_VENV"
# shellcheck disable=SC1090
source "$SBV2_VENV/bin/activate"

uv pip install "torch>=2.1,<2.4" "torchaudio>=2.1,<2.4" --index-url https://download.pytorch.org/whl/cu118
uv pip install -r "$SBV2_DIR/requirements.txt"

if [[ -z "$DATASET_DIR" ]]; then
  echo "[sbv2-isolated] Entorno aislado listo en $SBV2_VENV."
  echo "Uso para entrenar gemelo vocal: $0 <ruta_dataset_wav_lab> [nombre_modelo]"
  exit 0
fi

echo "[sbv2-isolated] Preparando dataset JP-Extra desde: $DATASET_DIR -> modelo=$MODEL_NAME"
python "$SBV2_DIR/preprocess_text.py" --config "$SBV2_DIR/Data/$MODEL_NAME/config.json" --transcription-path "$DATASET_DIR/esd.list"
python "$SBV2_DIR/bert_gen.py" --config "$SBV2_DIR/Data/$MODEL_NAME/config.json"
python "$SBV2_DIR/style_gen.py" --config "$SBV2_DIR/Data/$MODEL_NAME/config.json"
python "$SBV2_DIR/train_ms_jp_extra.py" --config "$SBV2_DIR/Data/$MODEL_NAME/config.json" --model "$MODEL_NAME"
