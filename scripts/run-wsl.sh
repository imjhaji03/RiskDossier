#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."

for file in main.py requirements.txt models/credit_risk_model.pkl models/best_threshold.pkl static/index.html static/style.css static/script.js; do
    if [[ ! -f "$file" ]]; then
        printf 'Missing project file: %s\nRestore it from the original project folder and run the launcher again.\n' "$file" >&2
        exit 1
    fi
done

if ! python3 -c 'import ctypes, ensurepip; ctypes.CDLL("libgomp.so.1")' 2>/dev/null; then
    echo 'Installing Ubuntu packages. If prompted, enter your Ubuntu password.'
    sudo apt-get update
    sudo apt-get install -y python3-venv libgomp1
fi

venv="$HOME/.venvs/risk-dossier"
legacy_venv="$HOME/.venvs/credit-ledger"
if [[ ! -e "$venv" && -x "$legacy_venv/bin/python" ]]; then
    venv="$legacy_venv"
fi
if [[ ! -x "$venv/bin/python" ]]; then
    echo 'Creating the Python environment…'
    python3 -m venv "$venv"
fi

echo 'Checking Python dependencies. Missing packages will be downloaded.'
"$venv/bin/python" -m pip install --quiet --disable-pip-version-check -r requirements.txt

port="${RISK_DOSSIER_PORT:-8000}"
printf 'When startup is complete, open http://localhost:%s in your browser.\n' "$port"
exec "$venv/bin/python" -m uvicorn main:app --host 127.0.0.1 --port "$port"
