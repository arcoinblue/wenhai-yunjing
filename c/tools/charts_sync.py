#!/usr/bin/env python3
"""Random charts (c/charts.html): copy the Google Sheet "Charts" into c/data/charts.json.

Run by .github/workflows/charts-sync.yml on a schedule; by hand:
    python3 c/tools/charts_sync.py            # download the sheet (it must be shared "anyone with the link: viewer")
    python3 c/tools/charts_sync.py some.xlsx  # or read an xlsx exported from it

Every tab becomes one chart. Kept per cell: the value, merged cells, fill and text colour, bold / italic /
underline / strike / superscript / subscript (also for part of a cell), alignment, links; per column, its width.
Hidden tabs and tabs whose name starts with "_" are skipped. Needs openpyxl.
"""
import datetime, io, json, os, sys, urllib.request

from openpyxl import load_workbook
from openpyxl.cell.rich_text import CellRichText, TextBlock

SHEET_ID = '1cE8n9KytIBSk9fAKc2Wze_RLYmvkK7wkbLscrE9Qahw'
URL = 'https://docs.google.com/spreadsheets/d/%s/export?format=xlsx' % SHEET_ID
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'charts.json')
MAX_ROWS, MAX_COLS = 2000, 200


def fetch():
    req = urllib.request.Request(URL, headers={'User-Agent': 'Mozilla/5.0 (charts-sync)'})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
    if data[:2] != b'PK':
        sys.exit('The sheet did not come back as a spreadsheet: it is probably not shared. '
                 'In Google Sheets: Share > General access > "Anyone with the link" (Viewer).')
    return data


def rgb(color):
    """'#rrggbb' for an explicit colour, else None (theme and indexed colours are left to the page)."""
    v = getattr(color, 'rgb', None) if color is not None and getattr(color, 'type', None) == 'rgb' else None
    if not isinstance(v, str) or len(v) not in (6, 8):
        return None
    if len(v) == 8 and v[:2] == '00' and v != '00000000':
        v = v[2:]                     # some writers put 00 for alpha and mean opaque
    elif len(v) == 8:
        if v[:2] == '00':
            return None
        v = v[2:]
    return '#' + v.lower()


def fmt(v, number_format=''):
    if v is None:
        return ''
    if isinstance(v, bool):
        return 'TRUE' if v else 'FALSE'
    if isinstance(v, float):
        if '%' in (number_format or ''):
            return ('%.10g' % (v * 100)) + '%'
        return str(int(v)) if v == int(v) and abs(v) < 1e15 else '%.10g' % v
    if isinstance(v, datetime.datetime):
        return v.strftime('%Y-%m-%d %H:%M') if (v.hour or v.minute) else v.strftime('%Y-%m-%d')
    if isinstance(v, (datetime.date, datetime.time)):
        return v.isoformat()
    return str(v)


def font_flags(f, base=None):
    """Style of a font (or of a run inside a cell) as a small dict; `base` is the cell's own font for runs."""
    d = {}
    if f is None:
        return d
    if f.b: d['b'] = 1
    if f.i: d['i'] = 1
    if f.u: d['u'] = 1
    if f.strike: d['s'] = 1
    va = getattr(f, 'vertAlign', None)
    if va == 'superscript': d['sup'] = 1
    if va == 'subscript': d['sub'] = 1
    c = rgb(f.color)
    if c: d['c'] = c
    return d


def cell_json(cell):
    v, o = cell.value, {}
    if isinstance(v, CellRichText):
        runs = []
        for part in v:
            if isinstance(part, TextBlock):
                r = font_flags(part.font); r['t'] = part.text
            else:
                r = {'t': str(part)}
            if r['t']:
                runs.append(r)
        if any(len(r) > 1 for r in runs):
            o['r'] = runs
        else:
            o['v'] = ''.join(r['t'] for r in runs)
    else:
        s = fmt(v, cell.number_format)
        if s != '':
            o['v'] = s
    if cell.has_style:
        o.update(font_flags(cell.font))
        fill = cell.fill
        if fill is not None and fill.fill_type == 'solid':
            bg = rgb(fill.fgColor)
            if bg and bg != '#ffffff':
                o['bg'] = bg
        al = cell.alignment
        if al is not None:
            if al.horizontal in ('center', 'right', 'left'): o['h'] = al.horizontal[0]
            if al.vertical in ('center', 'top'): o['va'] = al.vertical[0]
            if al.wrap_text: o['w'] = 1
            if al.text_rotation in (90, 180, 255): o['rot'] = 1
    if cell.hyperlink is not None and cell.hyperlink.target:
        o['a'] = cell.hyperlink.target
    # black text is the default, not a choice: let the page's own ink colour show on unfilled cells
    if o.get('c') == '#000000':
        del o['c']
    return o


def sheet_json(ws):
    merges, covered = {}, set()
    for m in ws.merged_cells.ranges:
        merges[(m.min_row, m.min_col)] = (m.max_row - m.min_row + 1, m.max_col - m.min_col + 1)
        for r in range(m.min_row, m.max_row + 1):
            for c in range(m.min_col, m.max_col + 1):
                if (r, c) != (m.min_row, m.min_col):
                    covered.add((r, c))
    cells, r0, r1, c0, c1 = {}, None, 0, None, 0
    for row in ws.iter_rows():
        for cell in row:
            if cell.row > MAX_ROWS or cell.column > MAX_COLS or (cell.row, cell.column) in covered:
                continue
            o = cell_json(cell)
            if not ('v' in o or 'r' in o or 'bg' in o):
                continue                       # nothing to see: an empty, unfilled cell
            rs, cs = merges.get((cell.row, cell.column), (1, 1))
            if rs > 1: o['rs'] = rs
            if cs > 1: o['cs'] = cs
            cells[(cell.row, cell.column)] = o
            r0 = cell.row if r0 is None else min(r0, cell.row)
            c0 = cell.column if c0 is None else min(c0, cell.column)
            r1 = max(r1, cell.row + rs - 1); c1 = max(c1, cell.column + cs - 1)
    if r0 is None:
        return None
    r1, c1 = min(r1, MAX_ROWS), min(c1, MAX_COLS)
    rows = []
    for r in range(r0, r1 + 1):
        line = []
        for c in range(c0, c1 + 1):
            if (r, c) in covered:
                line.append(None)              # under a merged cell
            else:
                line.append(cells.get((r, c), {}))
        rows.append(line)
    from openpyxl.utils import get_column_letter
    widths = []
    for c in range(c0, c1 + 1):
        dim = ws.column_dimensions.get(get_column_letter(c))
        w = dim.width if dim is not None and dim.width else None
        widths.append(round(w * 7.2) if w else None)
    out = {'name': ws.title, 'rows': rows}
    if any(widths): out['widths'] = widths
    frozen = ws.freeze_panes
    if frozen:
        from openpyxl.utils.cell import coordinate_from_string, column_index_from_string
        col, row = coordinate_from_string(frozen)
        fr, fc = max(0, row - r0), max(0, column_index_from_string(col) - c0)
        if fr: out['frozenRows'] = min(fr, len(rows))
        if fc: out['frozenCols'] = min(fc, c1 - c0 + 1)
    return out


def main():
    src = open(sys.argv[1], 'rb').read() if len(sys.argv) > 1 else fetch()
    wb = load_workbook(io.BytesIO(src), data_only=True, rich_text=True)
    charts = []
    for ws in wb.worksheets:
        if ws.sheet_state != 'visible' or ws.title.startswith('_'):
            continue
        s = sheet_json(ws)
        if s:
            charts.append(s)
    old = {}
    try:
        old = json.load(open(OUT, encoding='utf-8'))
    except (OSError, ValueError):
        pass
    if old.get('charts') == charts and old.get('sheet') == SHEET_ID:
        print('No change: %d chart(s).' % len(charts))
        return
    data = {'sheet': SHEET_ID,
            'synced': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
            'charts': charts}
    with open(OUT, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print('Wrote %d chart(s): %s' % (len(charts), ', '.join(c['name'] for c in charts) or '(the sheet is empty)'))


if __name__ == '__main__':
    main()
