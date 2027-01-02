#!/usr/bin/env bash
# build_brain.py output -> the two files the site loads. Needs @gltf-transform/cli on PATH.
set -euo pipefail
OUT="$(cd "$(dirname "$0")/../public/models" && pwd)"; T="$(mktemp -d)"
gltf-transform weld "$1" "$T/w.glb"
gltf-transform simplify "$T/w.glb" "$T/h.glb" --ratio 0.36 --error 0.0016
gltf-transform simplify "$T/w.glb" "$T/l.glb" --ratio 0.13 --error 0.005
gltf-transform meshopt "$T/h.glb" "$OUT/brain.glb" --level medium
gltf-transform meshopt "$T/l.glb" "$OUT/brain.lite.glb" --level medium
rm -rf "$T"
