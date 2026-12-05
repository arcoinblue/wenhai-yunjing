#!/usr/bin/env python3
# Convert the DILA authority_time MySQL dump to SQLite (data only; columns by position).
import re, sqlite3, sys
src, dst = sys.argv[1], sys.argv[2]
text = open(src, encoding='utf-8').read()
db = sqlite3.connect(dst)
# column lists from CREATE TABLE
for m in re.finditer(r"CREATE TABLE `(\w+)` \((.*?)\n\)", text, re.S):
    name, body = m.group(1), m.group(2)
    cols = re.findall(r"^\s+`(\w+)`", body, re.M)
    db.execute('DROP TABLE IF EXISTS %s' % name)
    db.execute('CREATE TABLE %s (%s)' % (name, ','.join(cols)))
def parse_values(s, i):
    rows = []
    n = len(s)
    while i < n:
        while s[i] in ' ,\n': i += 1
        if s[i] == ';': return rows
        assert s[i] == '(', s[i:i+50]
        i += 1; row = []
        while True:
            c = s[i]
            if c == "'":
                i += 1; buf = []
                while True:
                    c = s[i]
                    if c == '\\': buf.append({'n':'\n','t':'\t','r':'\r','0':'\0'}.get(s[i+1], s[i+1])); i += 2
                    elif c == "'":
                        if s[i+1] == "'": buf.append("'"); i += 2
                        else: i += 1; break
                    else: buf.append(c); i += 1
                row.append(''.join(buf))
            else:
                j = i
                while s[j] not in ',)': j += 1
                tok = s[i:j].strip(); i = j
                row.append(None if tok == 'NULL' else (float(tok) if '.' in tok else int(tok)))
            if s[i] == ',': i += 1; continue
            if s[i] == ')': i += 1; break
        rows.append(row)
    return rows
for m in re.finditer(r"INSERT INTO `(\w+)` VALUES ", text):
    name = m.group(1)
    rows = parse_values(text, m.end())
    db.executemany('INSERT INTO %s VALUES (%s)' % (name, ','.join('?'*len(rows[0]))), rows)
db.commit()
for (t,) in db.execute("select name from sqlite_master where type='table'"):
    print(t, db.execute('select count(*) from %s' % t).fetchone()[0])
