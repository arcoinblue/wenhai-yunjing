/* Era names (eras.html): a timeline, a year view and a list of the era names of China, Japan, Korea, Vietnam and
   their neighbours, with lunar dates converted to the day where DILA gives the months.
   Data: data/eras.json (eras, polities, search variants) and data/eracal.json (months, loaded when first needed),
   both built by tools/eras/build_eras.py. */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const REG = [['cn', 'China'], ['ot', 'Inner Asia, Yunnan, Bohai'], ['kr', 'Korea'], ['jp', 'Japan'], ['vn', 'Vietnam']];
  const REGNAME = Object.fromEntries(REG);
  const GAN = '甲乙丙丁戊己庚辛壬癸', ZHI = '子丑寅卯辰巳午未申酉戌亥';
  const ZN = '〇一二三四五六七八九';

  let D, CAL = null, calP = null, P = [], E = [];
  const st = { v: 'timeline', q: '', y: null, d: null, e: null, regs: new Set(REG.map(r => r[0])), rival: true, regnal: true, tg: false,
    greg: false, ppy: 4 };

  // ------------------------------------------------------------------ dates
  function jdToYMD(jd, greg) {
    let b, c;
    if (greg || jd >= 2299161) { const a = jd + 32044; b = Math.floor((4 * a + 3) / 146097); c = a - Math.floor(146097 * b / 4); }
    else { b = 0; c = jd + 32082; }
    const d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153);
    return [100 * b + d - 4800 + Math.floor(m / 10), m + 3 - 12 * Math.floor(m / 10), e - Math.floor((153 * m + 2) / 5) + 1];
  }
  function ymdToJD(y, m, d, greg) {
    const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    const g = greg || (y > 1582 || (y === 1582 && (m > 10 || (m === 10 && d >= 15))));
    return g ? d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045
      : d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - 32083;
  }
  const yr = y => y <= 0 ? (1 - y) + ' BCE' : String(y);
  const pad = n => String(n).padStart(2, '0');
  function fmtJD(jd, prec) {
    if (prec === '?') return '?';
    if (jd == null) return '…';
    const [y, m, d] = jdToYMD(jd, st.greg);
    if (prec === 'y') return yr(y);
    if (prec === 'm') return yr(y) + '-' + pad(m);
    return (y <= 0 ? yr(y) + ' ' : y + '-') + (y <= 0 ? pad(m) + '-' + pad(d) : pad(m) + '-' + pad(d));
  }
  const fyear = jd => (jd - 1721423.5) / 365.2425 + 1;          // fractional year, for drawing only
  const ganzhiYear = y => { const i = ((y - 4) % 60 + 60) % 60; return GAN[i % 10] + ZHI[i % 12]; };
  const ganzhiDay = jd => { const i = ((jd + 49) % 60 + 60) % 60; return GAN[i % 10] + ZHI[i % 12]; };
  function zhNum(n) {
    if (n === 1) return '元';
    if (n <= 0) return String(n);
    if (n >= 1000) return String(n);
    const h = Math.floor(n / 100), t = Math.floor(n % 100 / 10), u = n % 10;
    let s = h ? (h === 1 ? '' : ZN[h]) + '百' : '';
    if (t) s += (t === 1 && !h ? '' : ZN[t]) + '十'; else if (h && u) s += '〇';
    if (u) s += ZN[u];
    return s;
  }

  // the name to show: an era name, or the ruler for years counted by reign
  const label = e => e.t === 'era' || !/^[（(]/.test(e.n) ? e.n : (e.r || e.n).replace(/、.*/, '');

  // ------------------------------------------------------------------ months (eracal.json)
  const MN = ['', '正', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
  const TOK = /\|(\d+):|#(\d+)|(p?)(?:\{([^}|]*)(?:\|(-?\d+))?\})?([abAB]|\((\d+)\))(?:@(\d+))?/g;
  const monthCache = new Map();
  function months(e) {
    if (monthCache.has(e.i)) return monthCache.get(e.i);
    const s = CAL && CAL[e.i];
    if (!s) return null;
    const out = []; let y = null, n = null, jd = null, m;
    TOK.lastIndex = 0;
    while ((m = TOK.exec(s))) {
      if (m[1]) { y = +m[1]; n = null; continue; }
      if (m[2]) { jd = +m[2]; continue; }
      const L = /[aA]/.test(m[6]) ? 29 : /[bB]/.test(m[6]) ? 30 : +m[7];
      let name = m[4], leap = false;
      if (name == null) {
        if (m[6] === 'A' || m[6] === 'B') { name = '閏' + MN[n]; leap = true; }
        else { n = n % 12 + 1; name = MN[n]; }
      } else {
        leap = /^[閏後]/.test(name);
        if (m[5] != null) n = +m[5];
        else { const b = name.replace(/^[閏後]/, ''); const k = MN.indexOf(b); if (k > 0) n = k; }
      }
      out.push({ y, name, n, leap, first: jd, last: jd + L - 1, sf: m[8] ? +m[8] : 1, p: !!m[3] });
      jd += L;
    }
    monthCache.set(e.i, out);
    return out;
  }
  function loadCal() {
    if (CAL) return Promise.resolve(CAL);
    if (!calP) calP = fetch('data/eracal.json?v=1').then(r => r.json()).then(c => (CAL = c));
    return calP;
  }
  // lunar date of a Julian day in an era (needs its months)
  function lunarDate(e, jd) {
    const ms = months(e);
    if (!ms) return null;
    let hit = null;
    for (const m of ms) if (m.first <= jd && jd <= m.last && (!hit || hit.p)) hit = m;
    if (!hit) return null;
    return { y: hit.y, m: hit, d: hit.sf + jd - hit.first, p: hit.p };
  }

  // ------------------------------------------------------------------ search
  let VMAP = {};
  const norm = s => Array.from(String(s)).map(c => VMAP[c] || c).join('');
  const plain = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[\s'’]/g, '').toLowerCase();
  const kanaPlain = s => String(s || '').replace(/[（(].*?[）)]/g, '');
  const ZH2N = s => {
    if (/^\d+$/.test(s)) return +s;
    if (s === '元') return 1;
    let n = 0, cur = 0;
    for (const c of s) {
      const k = ZN.indexOf(c) >= 0 ? ZN.indexOf(c) : '零〇'.includes(c) ? 0 : null;
      if (k != null) cur = k;
      else if (c === '十') { n += (cur || 1) * 10; cur = 0; }
      else if (c === '百') { n += (cur || 1) * 100; cur = 0; }
      else return null;
    }
    return n + cur;
  };
  function eraMatches(e, qn, qp) {
    if (!qn) return true;
    const p = P[e.p];
    if (norm(e.n).includes(qn) || norm(e.r || '').includes(qn) || norm(p.n).includes(qn)) return true;
    if (e.alt && e.alt.some(a => norm(a).includes(qn))) return true;
    if (p.alt && p.alt.some(a => norm(a).includes(qn))) return true;
    if (qp && e.py && plain(e.py).includes(qp)) return true;
    if (e.kana && kanaPlain(e.kana).includes(qn)) return true;
    if (e.ko && e.ko.some(k => k.includes(qn))) return true;
    if (e.rko && e.rko.includes(qn)) return true;
    if (tgForms(e).some(w => w.includes(qn))) return true;
    return false;
  }
  // what the search box asks for
  function parseQuery(q) {
    q = q.trim();
    if (!q) return { kind: 'none' };
    let m = q.match(/^(-?\d{1,4})-(\d{1,2})-(\d{1,2})$/);
    if (m) return { kind: 'date', y: +m[1], mo: +m[2], d: +m[3] };
    m = q.match(/^(\d{1,4})\s*(bce|bc|BCE|BC|前)$/) || q.match(/^(?:前|BCE?\s*)(\d{1,4})$/i);
    if (m) return { kind: 'year', y: 1 - +m[1] };
    if (/^-?\d{1,4}$/.test(q)) return { kind: 'year', y: +q };
    m = q.match(/^(.+?)\s*([元〇一二三四五六七八九十百\d]+)\s*年?$/);
    if (m && !/^\d+$/.test(m[1])) { const n = ZH2N(m[2]); if (n) return { kind: 'eraYear', name: m[1], n }; }
    m = q.match(/^(.+?)\s*([甲乙丙丁戊己庚辛壬癸][子丑寅卯辰巳午未申酉戌亥])\s*年?$/);
    if (m) return { kind: 'eraGZ', name: m[1], gz: m[2] };
    return { kind: 'text', q };
  }

  // ------------------------------------------------------------------ filters
  function visible(e) {
    const p = P[e.p];
    if (!st.regs.has(p.g)) return false;
    if (!st.rival && p.k === 'rival') return false;
    if (!st.regnal && e.t !== 'era') return false;
    if (st.tg && !e.tg && !e.ta) return false;
    return true;
  }
  function searchSet() {
    const pq = parseQuery(st.q);
    if (pq.kind === 'text') {
      const qn = norm(pq.q), qp = plain(pq.q);
      return new Set(E.filter(e => eraMatches(e, qn, /^[a-z\s'’āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]+$/i.test(pq.q) ? qp : '')).map(e => e.i));
    }
    if (pq.kind === 'eraYear' || pq.kind === 'eraGZ') {
      const qn = norm(pq.name);
      return new Set(E.filter(e => norm(e.n) === qn || (e.alt || []).some(a => norm(a) === qn)).map(e => e.i));
    }
    return null;
  }

  // ------------------------------------------------------------------ timeline
  const ROWH = 39, AXIS = 48, Y0 = -1260, Y1 = 2035;
  // the line of dynasties traditionally counted as legitimate (正統): drawn first and darker
  const MAINLINE = new Set(['商', '周', '秦', '西漢', '新', '東漢', '曹魏', '西晉', '東晉', '劉宋', '南齊', '南梁', '陳', '隋', '唐', '武周',
    '後梁', '後唐', '後晉', '後漢', '後周', '北宋', '南宋', '元', '明', '清', '民國']);
  // periods of Chinese history, shown under the year axis (astronomical years: -769 = 770 BCE)
  const PERIODS = [[-1259, -1045, '商'], [-1045, -770, '西周'], [-769, -475, '春秋'], [-474, -220, '戰國'], [-220, -206, '秦'],
    [-205, 9, '西漢'], [9, 23, '新'], [23, 220, '東漢'], [220, 280, '三國'], [280, 317, '西晉'], [317, 420, '東晉十六國'],
    [420, 589, '南北朝'], [589, 618, '隋'], [618, 907, '唐'], [907, 979, '五代十國'], [979, 1127, '北宋'],
    [1127, 1279, '南宋 · 金'], [1279, 1368, '元'], [1368, 1644, '明'], [1644, 1912, '清'], [1912, 2035, '民國']];
  let layout = null;
  function buildLayout() {
    const byPol = new Map();
    for (const e of E) {
      if (!visible(e) || e.s == null) continue;
      if (!byPol.has(e.p)) byPol.set(e.p, []);
      byPol.get(e.p).push(e);
    }
    const regions = [];
    for (const [g] of REG) {
      if (!st.regs.has(g)) continue;
      const pols = [];
      for (const [pi, es] of byPol) if (P[pi].g === g) {
        const a = Math.min(...es.map(e => e.s)), b = Math.max(...es.map(e => e.e == null ? 2462900 : e.e));
        pols.push({ pi, es, a: fyear(a), b: fyear(b + 1) });
      }
      const isMain = p => g === 'cn' && MAINLINE.has(P[p.pi].n);
      pols.sort((x, y) => isMain(y) - isMain(x) || x.a - y.a || (P[x.pi].k === 'rival') - (P[y.pi].k === 'rival'));
      const rows = [];
      let mainRows = 0;
      for (const p of pols) {
        // a state takes at least the width of its name, so a short-lived one keeps its label
        const nameW = (P[p.pi].n.length * 13 + 10) / st.ppy;
        const end = Math.max(p.b, p.a + nameW);
        const from = isMain(p) ? 0 : mainRows;                // the main line keeps the top rows to itself
        // the main line may touch or overlap its predecessor by a year or two (a dynasty's first months)
        const slack = isMain(p) ? 2.5 : -1 / st.ppy;
        let r = rows.findIndex((e, k) => k >= from && e <= p.a + slack);
        if (r < 0) { r = rows.length; rows.push(-Infinity); }
        rows[r] = Math.max(rows[r], end); p.row = r; p.main = isMain(p);
        if (p.main) mainRows = Math.max(mainRows, r + 1);
      }
      regions.push({ g, pols, nrows: rows.length });
    }
    layout = regions;
  }
  function drawTimeline(keepScroll) {
    const main = $('#emain');
    const old = $('#tl', main);
    const prevScroll = old ? { l: old.scrollLeft, t: old.scrollTop, w: old.scrollWidth } : null;
    buildLayout();
    const W = Math.round((Y1 - Y0) * st.ppy);
    const hits = searchSet();
    let y = AXIS, html = [];
    // axis
    const step = st.ppy >= 12 ? 10 : st.ppy >= 3 ? 50 : st.ppy >= 1.2 ? 100 : 200;
    const ticks = [];
    for (let t = Math.ceil(Y0 / step) * step; t <= Y1; t += step) {
      const x = (t - Y0) * st.ppy;
      ticks.push(`<span class="tick${t % (step * 5) === 0 ? ' maj' : ''}" style="left:${x}px">${t <= 0 ? (1 - t) + ' BCE' : t}</span>`);
    }
    const grid = ticks.map(t => t.replace('class="tick', 'class="gl'));
    for (const R of layout) {
      html.push(`<div class="rhead" style="top:${y}px"><span>${esc(REGNAME[R.g])}</span></div>`);
      y += 20;
      for (const p of R.pols) {
        const top = y + p.row * ROWH, pol = P[p.pi];
        const x0 = (p.a - Y0) * st.ppy, w = Math.max(2, (p.b - p.a) * st.ppy);
        html.push(`<div class="pol${pol.k === 'rival' ? ' rival' : ''}${p.main ? ' main' : ''}" style="left:${x0}px;top:${top}px;width:${w}px" title="${esc(pol.n)}"><span>${esc(pol.n)}</span></div>`);
        for (const e of p.es) {
          const a = fyear(e.s), b = e.e == null ? fyear(2462900) : fyear(e.e + 1);
          const ex = (a - Y0) * st.ppy, ew = Math.max(1.5, (b - a) * st.ppy);
          const cls = ['era', p.main ? 'main' : '', e.t !== 'era' ? 'regnal' : '', pol.k === 'rival' ? 'rival' : '', e.sp === 'y' ? 'yr' : '',
            hits && !hits.has(e.i) ? 'dim' : '', hits && hits.has(e.i) ? 'hit' : '', st.e === e.k ? 'on' : ''].filter(Boolean).join(' ');
          const lb = label(e), labelHtml = ew > 16 * Math.min(lb.length, 6) ? esc(lb) : '';
          html.push(`<a class="${cls}" data-i="${e.i}" style="left:${ex}px;top:${top + 18}px;width:${ew}px" title="${esc(label(e) + ' · ' + pol.n + (e.r ? ' ' + e.r : '') + ' · ' + fmtJD(e.s, e.sp) + ' – ' + fmtJD(e.e, e.ep))}">${labelHtml}</a>`);
        }
      }
      y += R.nrows * ROWH + 10;
    }
    main.innerHTML = `<div class="tlbar"><span class="muted" id="tlinfo"></span>
        <span class="zoom"><button type="button" class="btn sm" data-z="-1" title="Zoom out">−</button><button type="button" class="btn sm" data-z="1" title="Zoom in">+</button></span></div>
      <div id="tl" tabindex="0" aria-label="Timeline"><div class="tlin" style="width:${W}px;height:${y + 10}px">
        <div class="grid">${grid.join('')}</div>
        <div class="axis" style="width:${W}px"><div class="ticks">${ticks.join('')}</div>
          <div class="periods">${st.regs.has('cn') ? PERIODS.map(([a, b, n]) => `<span style="left:${(a - Y0) * st.ppy}px;width:${(b - a) * st.ppy}px" title="${esc(n)}: ${esc(yr(a))} – ${esc(yr(b))}"><b>${esc(n)}</b></span>`).join('') : ''}</div>
          <span class="ylab" hidden></span></div>
        ${html.join('')}</div></div>`;
    const tl = $('#tl');
    const nHits = hits ? hits.size : null;
    $('#tlinfo').textContent = nHits == null ? `${E.filter(e => visible(e) && e.s != null).length} names` : `${nHits} match${nHits === 1 ? '' : 'es'}`;
    if (prevScroll && keepScroll) {
      tl.scrollLeft = prevScroll.l * (tl.scrollWidth / prevScroll.w); tl.scrollTop = prevScroll.t;
    } else if (hits && hits.size) {
      const first = E[[...hits].sort((a, b) => (E[a].s || 0) - (E[b].s || 0))[0]];
      if (first.s != null) scrollToYear(fyear(first.s), first);
    } else if (st.y != null) scrollToYear(st.y + 0.5);
    else scrollToYear(-215);
  }
  function scrollToYear(fy, e) {
    const tl = $('#tl'); if (!tl) return;
    tl.scrollLeft = Math.max(0, (fy - Y0) * st.ppy - tl.clientWidth * 0.3);
    if (e) { const el = $(`.era[data-i="${e.i}"]`, tl); if (el) tl.scrollTop = Math.max(0, el.offsetTop - tl.clientHeight / 3); }
  }
  function zoom(f, cx) {
    const tl = $('#tl'); if (!tl) return;
    const px = cx == null ? tl.clientWidth / 2 : cx;
    const yAt = (tl.scrollLeft + px) / st.ppy + Y0;
    st.ppy = Math.min(120, Math.max(0.35, st.ppy * f));
    drawTimeline(true);
    const t2 = $('#tl');
    t2.scrollLeft = (yAt - Y0) * st.ppy - px;
  }

  // ------------------------------------------------------------------ year view
  function eraYearLabel(e, y) { const n = y - e.y0 + 1; return n >= 1 ? label(e) + zhNum(n) + '年' : ''; }
  async function drawYear() {
    const main = $('#emain');
    const pq = parseQuery(st.q);
    let Y = st.y != null ? st.y : 1038, jd = null;
    if (st.d) { jd = ymdToJD(st.d[0], st.d[1], st.d[2], st.greg); Y = st.d[0]; }
    main.innerHTML = '<p class="muted">Loading the calendars…</p>';
    await loadCal();
    const ja = ymdToJD(Y, 1, 1, st.greg), jb = ymdToJD(Y, 12, 31, st.greg);
    const lo = jd != null ? jd : ja, hi = jd != null ? jd : jb;
    const act = E.filter(e => visible(e) && e.s != null && e.s <= hi && (e.e == null || e.e >= lo));
    const groups = REG.map(([g, nm]) => [g, nm, act.filter(e => P[e.p].g === g)]).filter(x => x[2].length);
    const head = `<div class="yhead">
        <button type="button" class="btn sm" data-ystep="-1" title="Previous year">‹</button>
        <h2>${jd != null ? esc(fmtJD(jd, 'd')) + ' <span class="muted">' + ganzhiDay(jd) + ' day</span>' : esc(yr(Y))}
          <span class="gz">${ganzhiYear(Y)}</span></h2>
        <button type="button" class="btn sm" data-ystep="1" title="Next year">›</button>
        ${st.cands && st.cands.length > 1 ? `<div class="cands">${st.cands.map(([i, y]) => `<a href="#" data-cy="${y}" data-ci="${i}" class="${y === Y && !jd ? 'on' : ''}"><span class="cjk">${esc(P[E[i].p].n)}</span> ${esc(yr(y))}</a>`).join('')}</div>` : ''}
        <form id="dform" class="dform"><input type="text" id="dIn" placeholder="year or YYYY-MM-DD" value="${esc(jd != null ? st.d.join('-') : Y)}"><button class="btn sm">Go</button></form>
      </div>`;
    if (!groups.length) { main.innerHTML = head + '<p class="muted">No era names in use in this year with the current filters.</p>'; return; }
    const rows = groups.map(([g, nm, es]) => `<h3>${esc(nm)}</h3><table class="ytab"><tbody>${es.map(e => {
      const p = P[e.p];
      let what = '', when = '';
      if (jd != null) {
        const ld = lunarDate(e, jd);
        what = ld ? `${esc(label(e))}${zhNum(ld.y)}年${esc(ld.m.name)}月${zhNum(ld.d).replace('元', '一')}日` : esc(eraYearLabel(e, Y));
        if (ld && ld.p) when = '<span class="muted2">proleptic month</span>';
      } else {
        const s = Math.max(e.s, ja), t = Math.min(e.e == null ? jb : e.e, jb);
        const la = lunarDate(e, s), lb = lunarDate(e, t);
        const ns = new Set([la && la.y, lb && lb.y].filter(Boolean));
        what = ns.size ? [...ns].map(n => esc(label(e)) + zhNum(n) + '年').join(' – ') : esc(eraYearLabel(e, Y));
        when = (e.s > ja || (e.e != null && e.e < jb)) && e.sp !== 'y' ? `${fmtJD(s, e.sp)} – ${fmtJD(t, e.ep)}` : '';
      }
      return `<tr data-i="${e.i}" class="${e.t !== 'era' ? 'regnal' : ''}${p.k === 'rival' ? ' rival' : ''}"><td class="en cjk">${what}</td><td class="pn cjk">${esc(p.n)}</td><td class="rn cjk">${esc(e.r || '')}</td><td class="wn">${when}</td></tr>`;
    }).join('')}</tbody></table>`).join('');
    main.innerHTML = head + `<div class="ywrap">${rows}</div>
      <p class="muted note">Era years follow the lunar year: a CE year usually overlaps the end of one lunar year and most of the next.
      ${jd != null ? 'Lunar dates come from DILA\'s months; eras dated only to the month or year show the era year.' : 'Click a date in the box above to convert it to the day.'}</p>`;
  }

  // ------------------------------------------------------------------ list
  function drawList() {
    const hits = searchSet();
    const es = E.filter(e => visible(e) && (!hits || hits.has(e.i)));
    const main = $('#emain');
    const shown = es.slice(0, 600);
    main.innerHTML = `<div class="tlbar"><span class="muted">${es.length} name${es.length === 1 ? '' : 's'}${es.length > shown.length ? ', first 600 shown' : ''}</span>
        <button type="button" class="btn sm" id="csv">Download CSV</button></div>
      <table class="ltab"><thead><tr><th>Era</th><th>State</th><th>Ruler</th><th>元年</th><th>Start</th><th>End</th><th>Readings</th><th>Source</th></tr></thead>
      <tbody>${shown.map(e => `<tr data-i="${e.i}" class="${e.t !== 'era' ? 'regnal' : ''}">
        <td class="cjk en">${esc(label(e))}${tgForms(e).length ? ` <span class="tg">${esc(tgForms(e)[0])}</span>` : ''}</td><td class="cjk">${esc(P[e.p].n)}</td><td class="cjk">${esc(e.r || '')}</td>
        <td class="num">${e.y0 != null ? esc(yr(e.y0)) : '?'}</td><td class="num">${esc(fmtJD(e.s, e.sp))}</td><td class="num">${esc(fmtJD(e.e, e.ep))}</td>
        <td class="rd">${esc([e.py, kanaPlain(e.kana), (e.ko || []).join(', ')].filter(Boolean).join(' · '))}</td><td class="muted2">${esc(srcName(e))}</td></tr>`).join('')}</tbody></table>`;
    $('#csv').onclick = () => {
      const cols = ['key', 'era', 'state', 'region', 'ruler', 'type', 'year1', 'start', 'end', 'precision', 'pinyin', 'kana', 'korean', 'source', 'note'];
      const lines = [cols.join(',')].concat(es.map(e => [e.k, e.n, P[e.p].n, P[e.p].g, e.r, e.t, e.y0, fmtJD(e.s, 'd'), fmtJD(e.e, 'd'), e.sp,
        e.py, e.kana, (e.ko || []).join(' '), srcName(e), e.note].map(v => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"').join(',')));
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv' }));
      a.download = 'era-names.csv'; a.click();
    };
  }
  const srcName = e => ({ DILA: 'DILA', wiki: 'Wikipedia', sheet: '年號 sheet', calendar: 'solar calendar' }[e.src] || e.src);

  // ------------------------------------------------------------------ era panel
  async function openEra(e, push) {
    st.e = e.k;
    if (push !== false) writeHash();
    $('#erasApp').classList.add('has-panel');
    $('#epanel').hidden = false;
    $$('.era.on, tr.on').forEach(x => x.classList.remove('on'));
    $$(`[data-i="${e.i}"]`).forEach(x => x.classList.add('on'));
    renderPanel(e);
    if (e.src === 'DILA' && !CAL) { await loadCal(); if (st.e === e.k) renderPanel(e); }
  }
  // the Tangut forms of an era: attested without dispute first, then the dictionary's, then disputed readings
  function tgForms(e) {
    const sure = (e.ta || []).filter(t => t.ev.some(v => v[0] !== 'coin?')).map(t => t.w);
    const rest = (e.ta || []).filter(t => !t.ev.some(v => v[0] !== 'coin?')).map(t => t.w);
    return [...new Set([...sure, ...(e.tg || []).map(t => t.w), ...rest])];
  }
  function renderPanel(e) {
    const p = P[e.p];
    const same = E.filter(x => x !== e && norm(x.n) === norm(e.n) && x.t === 'era');
    const ms = months(e);
    const nYears = e.y0 != null && e.e != null ? Math.max(1, jdToYMD(e.e, false)[0] - e.y0 + 1) : null;
    let yearsHtml = '';
    if (ms) {
      const byY = new Map();
      for (const m of ms) { if (!byY.has(m.y)) byY.set(m.y, []); byY.get(m.y).push(m); }
      yearsHtml = `<h3>Calendar <span class="muted2">click a year for its months</span></h3><table class="cal"><tbody>${[...byY].map(([y, list]) => {
        const s = list.filter(m => !m.p), use = s.length ? s : list;
        return `<tr class="cy${s.length ? '' : ' pro'}" data-y="${y}"><td class="cjk">${esc(label(e))}${zhNum(y)}年</td><td class="gz cjk">${e.y0 != null ? ganzhiYear(e.y0 + y - 1) : ''}</td>
          <td class="num">${fmtJD(use[0].first, 'd')}</td><td class="num">${fmtJD(use[use.length - 1].last, 'd')}</td></tr>
          <tr class="cm" data-y="${y}" hidden><td colspan="4"><table class="mon">${list.map(m => `<tr class="${m.p ? 'pro' : ''}"><td class="cjk">${esc(m.name)}月</td>
            <td class="num">${m.sf > 1 ? m.sf + '日 = ' : ''}${fmtJD(m.first, 'd')}</td><td class="muted2">${m.last - m.first + m.sf}日${m.p ? ' · proleptic' : ''}</td></tr>`).join('')}</table></td></tr>`;
      }).join('')}</tbody></table>`;
    } else if (e.y0 != null && nYears && nYears <= 200) {
      yearsHtml = `<h3>Years</h3><table class="cal"><tbody>${Array.from({ length: nYears }, (_, k) =>
        `<tr><td class="cjk">${esc(label(e))}${zhNum(k + 1)}年</td><td class="gz cjk">${ganzhiYear(e.y0 + k)}</td><td class="num">${yr(e.y0 + k)}</td><td></td></tr>`).join('')}</tbody></table>`;
    }
    // Tangut: the dictionary's spelling, and the forms a dated text or a coin attests (tools/eras/src/tangut_attested.tsv)
    const tgt = x => esc(x).replace(/[\u{17000}-\u{18AFF}]+/gu, m => `<span class="tg">${m}</span>`);
    const EV = { text: 'text', coin: 'coin', 'coin?': 'coin, disputed' }, isXia = p.n === '西夏';
    const forms = new Map();
    (e.tg || []).forEach(t => forms.set(t.w, { ...t, dict: true, ev: [] }));
    (e.ta || []).forEach(t => { const f = forms.get(t.w); if (f) f.ev = t.ev; else forms.set(t.w, { ...t }); });
    const tg = [...forms.values()].map(t => `<div class="tgw"><a class="tg" href="write.html#p=${encodeURIComponent(t.w)}" title="Open in Write (parse)">${esc(t.w)}</a>
      <span class="ipa">${esc(t.ghc)}</span>${t.h ? ' <span class="muted2">(the dictionary gives it as a homophone of this era name)</span>' : ''}
      ${isXia && t.dict && !t.ev.length ? '<div class="tgev muted2">dictionary only: no dated text or coin on record here</div>' : ''}
      ${t.ev.map(([k, w, n, u]) => `<div class="tgev"><span class="evk${k === 'coin?' ? ' q' : ''}">${EV[k]}</span> ${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${tgt(w)}</a>` : tgt(w)}${n ? ` <span class="muted2 cjk">${tgt(n)}</span>` : ''}</div>`).join('')}
      ${!t.dict ? '<div class="tgev muted2">not an entry of the dictionary</div>' : ''}</div>`).join('');
    const reads = [e.py && ['Pinyin', esc(e.py)], e.kana && ['Kana', esc(e.kana)], e.ko && e.ko.length && ['Korean', esc(e.ko.join(', '))]].filter(Boolean);
    $('#ebody').innerHTML = `
      <div class="eh cjk">${esc(label(e))}${label(e) !== e.n ? ` <span class="muted2">${esc(e.n)}</span>` : ''}</div>
      <div class="rsub"><span class="cjk">${esc(p.n)}</span>${e.r ? ' · <span class="cjk">' + esc(e.r) + '</span>' : ''}${e.no ? ' (' + e.no + ')' : ''}
        · ${esc(REGNAME[p.g])}${p.k === 'rival' ? ' · rival claimant' : ''}${e.t !== 'era' ? ' · reign years' : ''}</div>
      ${e.alt ? `<div class="muted2 cjk">also written ${e.alt.map(esc).join('、')}</div>` : ''}
      ${tg ? `<h3>Tangut</h3>${tg}` : ''}
      <table class="rv"><tbody>
        <tr><td class="l">Start</td><td>${esc(fmtJD(e.s, e.sp))}${e.sp !== 'd' ? ` <span class="muted2">(${e.sp === 'm' ? 'month' : e.sp === 'y' ? 'year' : 'unknown'})</span>` : ''}</td></tr>
        <tr><td class="l">End</td><td>${esc(fmtJD(e.e, e.ep))}${e.e != null && e.ep !== 'd' ? ` <span class="muted2">(${e.ep === 'm' ? 'month' : e.ep === 'y' ? 'year' : 'unknown'})</span>` : ''}</td></tr>
        ${e.y0 != null ? `<tr><td class="l">元年</td><td>${esc(yr(e.y0))} <span class="cjk gz">${ganzhiYear(e.y0)}</span>${nYears ? ` <span class="muted2">· ${nYears} year${nYears > 1 ? 's' : ''} counted</span>` : ''}</td></tr>` : ''}
        ${reads.map(([l, v]) => `<tr><td class="l">${l}</td><td>${v}</td></tr>`).join('')}
        <tr><td class="l">Source</td><td>${esc(srcName(e))}${e.calnote === 'cn' ? ' <span class="muted2">(months by the Chinese calendar)</span>' : ''}</td></tr>
        ${e.note ? `<tr><td class="l">Note</td><td class="cjk">${esc(e.note)}</td></tr>` : ''}
        <tr><td class="l">Key</td><td class="mono muted2">${esc(e.k)}</td></tr>
      </tbody></table>
      ${same.length ? `<h3>Same name</h3><div class="same">${same.map(x => `<a href="#e=${encodeURIComponent(x.k)}" data-i="${x.i}" class="cjk">${esc(P[x.p].n)} ${esc(x.r || '')} <span class="muted2">${esc(x.y0 != null ? yr(x.y0) : '?')}</span></a>`).join('')}</div>` : ''}
      ${yearsHtml}`;
    $('#epanel').scrollTop = 0;
  }

  // ------------------------------------------------------------------ state, hash, wiring
  function readHash() {
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.get('v')) st.v = h.get('v');
    st.q = h.get('q') || '';
    st.y = h.has('y') ? +h.get('y') : null;
    const dm = (h.get('d') || '').match(/^(-?\d+)-(\d+)-(\d+)$/);
    st.d = dm ? [+dm[1], +dm[2], +dm[3]] : null;
    st.e = h.get('e') || null;
  }
  function writeHash() {
    const h = new URLSearchParams();
    if (st.v !== 'timeline') h.set('v', st.v);
    if (st.q) h.set('q', st.q);
    if (st.v === 'year') { if (st.d) h.set('d', st.d.join('-')); else if (st.y != null) h.set('y', st.y); }
    if (st.e) h.set('e', st.e);
    const s = h.toString();
    history.replaceState(null, '', s ? '#' + s : location.pathname);
  }
  function render() {
    $$('.vbtn').forEach(b => b.classList.toggle('on', b.dataset.v === st.v));
    if (st.v === 'year') drawYear(); else if (st.v === 'table') drawList(); else drawTimeline();
    writeHash();
  }
  function runQuery() {
    st.q = $('#q').value.trim();
    st.cands = null;
    const pq = parseQuery(st.q);
    if (pq.kind === 'year') { st.y = pq.y; st.d = null; st.v = 'year'; }
    else if (pq.kind === 'date') { st.d = [pq.y, pq.mo, pq.d]; st.y = pq.y; st.v = 'year'; }
    else if (pq.kind === 'eraYear' || pq.kind === 'eraGZ') {
      // every era of that name, with the CE year asked for; the longest-lived era goes first
      const len = e => (e.e == null ? 2462900 : e.e) - e.s;
      const hits = [...(searchSet() || [])].map(i => E[i]).filter(e => e.y0 != null && e.s != null).sort((a, b) => len(b) - len(a));
      st.cands = hits.map(e => {
        let y;
        if (pq.kind === 'eraYear') y = e.y0 + pq.n - 1;
        else { y = e.y0; while (ganzhiYear(y) !== pq.gz && y < e.y0 + 60) y++; }
        return [e.i, y];
      }).filter(([i, y]) => { const e = E[i]; return y <= jdToYMD(e.e == null ? 2462900 : e.e, false)[0] + 1; });
      if (st.cands.length) {
        st.y = st.cands[0][1]; st.d = null; st.v = 'year';
        render(); openEra(E[st.cands[0][0]]); return;
      }
    } else if (st.v === 'year' && pq.kind === 'text') st.v = 'timeline';
    render();
  }

  function wire() {
    const rb = $('#regBox');
    rb.insertAdjacentHTML('beforeend', REG.map(([g, n]) => `<label><input type="checkbox" data-reg="${g}" checked> ${esc(n)}</label>`).join(''));
    rb.addEventListener('change', ev => { const g = ev.target.dataset.reg; if (!g) return; ev.target.checked ? st.regs.add(g) : st.regs.delete(g); render(); });
    $('#optRival').onchange = ev => { st.rival = ev.target.checked; render(); };
    $('#optRegnal').onchange = ev => { st.regnal = ev.target.checked; render(); };
    $('#optTg').onchange = ev => { st.tg = ev.target.checked; render(); };
    $$('input[name=cal]').forEach(r => r.onchange = () => { st.greg = r.value === 'greg' && r.checked; render(); const e = E.find(x => x.k === st.e); if (e) renderPanel(e); });
    $('#qform').addEventListener('submit', ev => { ev.preventDefault(); runQuery(); });
    let tmr; $('#q').addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(() => { const pq = parseQuery($('#q').value); if (pq.kind === 'text' || pq.kind === 'none') runQuery(); }, 250); });
    $$('.vbtn').forEach(b => b.onclick = () => { st.v = b.dataset.v; render(); });
    $('#eclose').onclick = () => { st.e = null; $('#erasApp').classList.remove('has-panel'); $('#epanel').hidden = true; $$('.on[data-i]').forEach(x => x.classList.remove('on')); writeHash(); };
    const main = $('#emain');
    main.addEventListener('click', ev => {
      const z = ev.target.closest('[data-z]');
      if (z) { zoom(z.dataset.z === '1' ? 1.6 : 1 / 1.6); return; }
      const cy = ev.target.closest('[data-cy]');
      if (cy) { ev.preventDefault(); st.y = +cy.dataset.cy; st.d = null; render(); openEra(E[+cy.dataset.ci]); return; }
      const ys = ev.target.closest('[data-ystep]');
      if (ys) { const n = +ys.dataset.ystep; if (st.d) { const j = ymdToJD(st.d[0], st.d[1], st.d[2], st.greg) + 0; st.d = null; st.y = jdToYMD(j, st.greg)[0] + n; } else st.y = (st.y != null ? st.y : 1038) + n; render(); return; }
      const it = ev.target.closest('[data-i]');
      if (it) { ev.preventDefault(); openEra(E[+it.dataset.i]); return; }
      const ax = ev.target.closest('.ticks');
      if (ax) { const tl = $('#tl'); const x = ev.clientX - tl.getBoundingClientRect().left + tl.scrollLeft; st.y = Math.floor(x / st.ppy + Y0); st.d = null; st.v = 'year'; render(); }
    });
    main.addEventListener('submit', ev => {
      if (ev.target.id !== 'dform') return;
      ev.preventDefault();
      const v = $('#dIn').value.trim(), pq = parseQuery(v);
      if (pq.kind === 'date') { st.d = [pq.y, pq.mo, pq.d]; st.y = pq.y; } else if (pq.kind === 'year') { st.y = pq.y; st.d = null; }
      render();
    });
    main.addEventListener('wheel', ev => {
      if (!(ev.ctrlKey || ev.metaKey) || !$('#tl')) return;
      ev.preventDefault();
      zoom(ev.deltaY < 0 ? 1.15 : 1 / 1.15, ev.clientX - $('#tl').getBoundingClientRect().left);
    }, { passive: false });
    main.addEventListener('mousemove', ev => {
      const tl = $('#tl'); if (!tl || !tl.contains(ev.target)) return;
      const c = $('.ylab', tl); const x = ev.clientX - tl.getBoundingClientRect().left + tl.scrollLeft;
      c.hidden = false; c.style.left = x + 'px';
      c.textContent = yr(Math.floor(x / st.ppy + Y0));
    });
    main.addEventListener('mouseleave', () => { const c = $('.ylab'); if (c) c.hidden = true; });
    $('#epanel').addEventListener('click', ev => {
      const cy = ev.target.closest('tr.cy');
      if (cy) { const m = cy.nextElementSibling; if (m) m.hidden = !m.hidden; return; }
      const a = ev.target.closest('a[data-i]');
      if (a) { ev.preventDefault(); const e = E[+a.dataset.i]; openEra(e); if (st.v === 'timeline' && e.s != null) scrollToYear(fyear(e.s), e); }
    });
    window.addEventListener('hashchange', () => { readHash(); $('#q').value = st.q; render(); const e = E.find(x => x.k === st.e); if (e) openEra(e, false); });
  }

  fetch('data/eras.json?v=2').then(r => r.json()).then(d => {
    D = d; VMAP = d.vmap || {};
    P = d.polities.map(([n, g, k, alt]) => ({ n, g, k, alt }));
    E = d.eras;
    wire();
    readHash();
    $('#q').value = st.q;
    render();
    const e = st.e && E.find(x => x.k === st.e);
    if (e) { openEra(e, false); if (st.v === 'timeline' && e.s != null) scrollToYear(fyear(e.s), e); }
  }).catch(err => { $('#emain').innerHTML = '<p class="muted">Could not load the data: ' + esc(err.message) + '</p>'; });
})();
