#!/bin/bash
# Builds the single offline page patient-coder.html from src.html + pinned libraries.
set -euo pipefail
cd "$(dirname "$0")"; out=$PWD; t=$(mktemp -d); trap 'rm -rf "$t"' EXIT
npm install --prefix "$t" --ignore-scripts --silent xlsx@0.18.5 jszip@3.10.1
python3 - "$t/node_modules" "$out" <<'PY'
import sys
m,o=sys.argv[1:]
s=open(o+'/src.html',encoding='utf-8').read()
for tag,p in (('/*XLSX*/','xlsx/dist/xlsx.full.min.js'),('/*JSZIP*/','jszip/dist/jszip.min.js')):
    lib=open(f'{m}/{p}',encoding='utf-8').read()
    assert '</script' not in lib.lower() and s.count(tag)==1
    s=s.replace(tag,lib)
open(o+'/patient-coder.html','w',encoding='utf-8').write(s)
PY
