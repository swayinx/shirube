# Scripts de Google Colab — Audio `.apack` y Datasets Libres

Ejecuta estos scripts en Google Colab (vía `colab-cli` o notebook) **sin modificar `public/audio/` ni `worker/access-policy.json`**.

## Requisitos en el runtime de Colab

- **Audio (GPU L4 o A100, CUDA 13):** `7z` (`apt-get install -y p7zip-full`), `ffmpeg`, `faster-whisper`, y opcionalmente `ctc-forced-aligner` (si no está instalado, las moras usan recorte por energía RMS).
- **Datasets (CPU):** `fugashi`, `unidic`, `pyopenjtalk-plus` (instalados automáticamente salvo `--skip-install`).

El módulo compartido `aivis_colab_common.py` resuelve automáticamente el conflicto **CUDA 13 ↔ CUDA 12** instalando `nvidia-cublas-cu12`, `nvidia-cudnn-cu12` y `nvidia-cuda-runtime-cu12` y anteponiendo `site-packages/nvidia/*/lib` en `LD_LIBRARY_PATH` sin degradar PyTorch.

## 1. Audición femenina rápida (~2 min, 3 voces × 15 clips)

Compara `honoka` (`ほのか`, estilo `ノーマル`), `morioki` (`morioki`, estilo `ノーマル`) y `airi` (`みちのくあいり`, estilo **`標準`** — no `ノーマル`).

```bash
python3 scripts/colab/run_female_audition_lab.py \
  --manifest src/audio/manifest.json \
  --out-dir output/audition-female
```

Descarga `output/audition-female/` y abre `audition-female.html` en un navegador local para escuchar lado a lado las 11 moras difíciles (`あ う は へ を け つ ふ ら ん きゃ`) y las 4 palabras/oraciones reales con su resultado QA (`kotoba-whisper-v2.0-faster`).

## 2. Pipeline completo reanudable -> `.apack` (< 24 MiB/pack)

Reemplaza `<VOZ>` por la ganadora (`honoka`, `morioki` o `airi`):

```bash
# Prueba rápida opcional de 20 clips:
python3 scripts/colab/run_full_audio_apack_pipeline.py \
  --voice <VOZ> --limit 20 --out-dir output/apack-test

# Ejecución completa reanudable:
python3 scripts/colab/run_full_audio_apack_pipeline.py \
  --voice <VOZ> \
  --manifest src/audio/manifest.json \
  --out-dir output/apack-build \
  --resume
```

- Moras aisladas (`vowel-*`, `kana-*`, `yoon-*`): frase portadora (`次は、{KATA}、です。`, o `次は、ん。` para `ん`) + `ctc-forced-aligner` + pad `20 ms` + micro-fade `8 ms` + normalización `aloop` (`< 400 ms`).
- Palabras y oraciones (`>= 400 ms`): EBU R128 2-pass lineal (`I=-16`, `TP=-1.5`, `LRA=11`).
- Codificación dual-codec: Opus 32 kbps VBR (`.ogg`) + AAC-LC 64 kbps (`.m4a`).
- Reintento automático vía `/accent_phrases?is_kana=true` si QA falla; fallos residuales en `qa_failures.json`.
- Empaquetado verificado con `scripts/build-apack-bundles.py --verify` (`output/apack-build/apacks/apack-manifest.json`).

## 3. Datasets libres en CPU (~5 min)

```bash
python3 scripts/colab/run_datasets_colab.py \
  --out-dir output/datasets-free
```

Genera `prosody-index.json` (UniDic + OpenJTalk + Kaikki) y `smart-distractors.json` (Lars Yencken + siikamiika/similar-kanji + KRADFILE decodificado en `euc_jp` + KanjiVG).

## Créditos de voces (`ACML 1.0`)

- `honoka`: `ほのか` (`ノーマル`), `[声は(x.com/dopoiro)のAI]`
- `morioki`: `morioki` (`ノーマル`), `morioki`
- `airi`: `みちのくあいり` (`標準`), `みちのくあいり`
