// Middle Chinese (Guangyun, through TshetUinh.js) for the simplified characters of the dictionary glosses.
//   node mc.mjs chars.txt > mc.json
import fs from 'fs';
import TshetUinh from 'tshet-uinh';
import * as Ex from 'tshet-uinh-examples';
import * as OpenCC from 'opencc-js';
const bax = Ex.baxter(), put = Ex.putonghua();
const ST = {};
for (const d of OpenCC.Locale.from.cn) for (const e of String(d).split('|')) {
  const [k, ...v] = e.split(' ');
  if ([...k].length === 1) ST[k] = v.filter(x => [...x].length === 1);
}
const VAR = Object.fromEntries('众衆 勾句 匝帀 奶嬭 婿壻 寛寬 撃擊 擕攜 柿柹 棋棊 橛橜 玛瑪 琉瑠 瑙碯 皓晧 硷鹼 碗椀 窗窻 窝窩 糯稬 缧縲 胸胷 腮顋 賖賒 账帳 辣辢 郄郤 鐡鐵 锹鍫 闫閻 间閒 隠隱 鞍鞌 韩韓 鶽隼 鹌鵪 众眾 韩𩏑 㳂沿 㺍獺 蝴胡 葡蒲 撒㪚 锈繡 馅餡 琊邪 嚎號 莴萵 菠波 茉末 喇剌 啦拉 噜嚕 嘛麻 妮尼 袱袱 檩檁'.split(' ').map(x => { const a = [...x]; return [a[0], a[1]]; }));
const out = {};
for (const c of [...fs.readFileSync(process.argv[2], 'utf8').trim()]) {
  const cands = [...new Set([...(ST[c] || []), c])];
  const rs = [];
  for (const t of cands) for (const r of TshetUinh.資料.query字頭(t)) {
    const d = r.音韻地位;
    const o = { t, d: d.描述, i: d.母, s: d.攝, y: d.韻, g: d.等, h: d.呼 || '', tn: d.聲, b: bax(d, t), p: put(d, t) };
    if (!rs.some(x => x.t === o.t && x.d === o.d)) rs.push(o);
  }
  if (!rs.length && VAR[c]) for (const r of TshetUinh.資料.query字頭(VAR[c])) { const d = r.音韻地位; rs.push({ t: VAR[c], via: 1, d: d.描述, i: d.母, s: d.攝, y: d.韻, g: d.等, h: d.呼 || '', tn: d.聲, b: bax(d, VAR[c]), p: put(d, VAR[c]) }); }
  out[c] = rs;
}
process.stdout.write(JSON.stringify(out));
