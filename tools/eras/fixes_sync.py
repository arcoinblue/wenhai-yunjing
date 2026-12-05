#!/usr/bin/env python3
"""Copy the "era fixes" tab of the Google Sheet 年號 into tools/eras/src/fixes.json (rows: key, field, value, note).

Run by .github/workflows/eras-sync.yml before build_eras.py. The sheet must be shared "Anyone with the link: Viewer".
The first row of the tab is a header; rows whose key is empty are skipped.
"""
import csv, io, json, os, sys, urllib.parse, urllib.request

SHEET_ID = '102YMqxKDX9yYV813YDBLsvx9Ioq9IhuQs2wY2lLKLyk'
TAB = 'era fixes'
URL = ('https://docs.google.com/spreadsheets/d/%s/gviz/tq?tqx=out:csv&sheet=%s'
       % (SHEET_ID, urllib.parse.quote(TAB)))
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'src', 'fixes.json')

req = urllib.request.Request(URL, headers={'User-Agent': 'Mozilla/5.0 (eras-sync)'})
with urllib.request.urlopen(req, timeout=60) as r:
    text = r.read().decode('utf-8')
if text.lstrip().startswith('<'):
    sys.exit('The sheet did not come back as CSV: it is probably not shared ("Anyone with the link", Viewer).')
rows = list(csv.reader(io.StringIO(text)))
fixes = [[c.strip() for c in (row + ['', '', '', ''])[:4]] for row in rows[1:] if row and row[0].strip()]
json.dump(fixes, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print(len(fixes), 'fixes')
