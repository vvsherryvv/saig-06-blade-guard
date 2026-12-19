#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
python3.12 -c 'import platform; assert platform.machine()=="arm64", "Requires Apple Silicon arm64 Python 3.12"'
echo "5806e77cd80f8b59890b7e101eabd078d9fb84e6937f9e85e4ecb61988df416f  models/ViT-B-16.pt" | shasum -a 256 -c -
echo "9d8f8368122fc3356feddaaf46f05641d2c7b99dc445819d73f4f42aad9a09cc  models/yolo11m-pose.torchscript" | shasum -a 256 -c -
python3.12 -m venv "${VENV_DEST:-.venv}"
"${VENV_DEST:-.venv}/bin/python" -m pip install --no-index --find-links=wheelhouse -r requirements-macos.lock
