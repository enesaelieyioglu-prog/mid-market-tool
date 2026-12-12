/* EY Opportunities — 02_eslestirme_credential.js
   İsim eşleştirme motoru, credential Excel yükleme, kategoriler (Brand New Win…Open Opportunities), partner seçeneği, service line odağı, yıllık tekrar/mükerrer, eşleştirme sonuçları.
   Bu dosya js/app/ altındaki parçalardan biridir; parçalar index.html'deki sırayla yüklenir ve ortak değişkenleri paylaşır. */
'use strict';
// ---------- isim eşleştirme motoru ----------
const STOP = new Set(('a as aş anonim sirketi sirket sirketleri ltd sti limited ltdsti ltdsti san sanayi sanayii tic ticaret ve ith ihr ithalat ' +
  'ihracat paz pazarlama ins insaat nakliye taahhut gen genel mud mudurlugu ortakligi kurumu holding grubu grup group co inc corp sa tas the and of ' +
  'ic dis tic. ltd. as. turizm yatirim yatirimlari hizmetleri hiz isletmeleri').split(/\s+/));
const tokens = s => trl(s).replace(/[^a-z0-9]+/g, ' ').split(' ').filter(t => t.length >= 2 && !STOP.has(t));
const GR = new Map();
function grams(t) { let g = GR.get(t); if (g) return g; g = new Set(); const x = ' ' + t + ' '; for (let i = 0; i < x.length - 2; i++) g.add(x.substr(i, 3)); GR.set(t, g); return g; }
function dice(a, b) { const A = grams(a), B = grams(b); let c = 0; for (const g of A) if (B.has(g)) c++; return 2 * c / (A.size + B.size); }
function tokSim(a, b) { if (a === b) return 1; const [s, l] = a.length <= b.length ? [a, b] : [b, a];
  if (s.length >= 5 && s.length / l.length >= 0.6 && l.startsWith(s)) return 0.9; if (Math.abs(a.length - b.length) > 4) return 0; const d = dice(a, b); return d >= 0.72 ? d : 0; }

const M = {docs: [], idx: new Map(), df: new Map(), N: 1, vocab: new Map()};
function buildMatcher() {
  M.docs = []; M.idx = new Map(); M.df = new Map(); M.vocab = new Map();
  for (const f of S.firms.values()) {
    const seen = new Set();
    for (const nm of f.names) {
      const tk = [...new Set(tokens(nm))]; if (!tk.length) continue;
      const tkx = tk.concat(tk.slice(1).map((t, i) => tk[i] + t)); // bitişik yazım: "Şişe Cam" ↔ "Şişecam"
      const di = M.docs.length; M.docs.push({fid: f.id, nm, tk, tkx, core: tk.join('')});
      for (const t of tkx) { if (!M.idx.has(t)) M.idx.set(t, []); M.idx.get(t).push(di); }
      for (const t of tk) seen.add(t);
    }
    for (const t of seen) M.df.set(t, (M.df.get(t) || 0) + 1);
  }
  M.N = S.firms.size || 1;
  for (const t of M.idx.keys()) { const k = t[0]; if (!M.vocab.has(k)) M.vocab.set(k, []); M.vocab.get(k).push(t); }
}
const idf = t => Math.log(1 + M.N / (1 + (M.df.get(t) || 0)));
function sideScore(q, d) { let w = 0, s = 0; const hit = [];
  for (const t of q) { const wt = idf(t); w += wt; let b = 0, bt = null; for (const u of d) { const x = tokSim(t, u); if (x > b) { b = x; bt = u; } } s += wt * b; if (b > 0) hit.push(t); }
  return {v: w ? s / w : 0, hit}; }
function matchName(name, exclude = []) {
  const q = [...new Set(tokens(name))]; if (!q.length) return [];
  const qcore = q.join('');
  const cand = new Set();
  for (const t of q) {
    (M.idx.get(t) || []).forEach(d => cand.add(d));
    for (const u of (M.vocab.get(t[0]) || [])) if (u !== t && tokSim(t, u) > 0) (M.idx.get(u) || []).forEach(d => cand.add(d));
  }
  const best = new Map();
  for (const di of cand) {
    const d = M.docs[di]; if (exclude.includes(d.fid)) continue;
    let sc, hit;
    let full = q.every(t => d.tkx.includes(t));
    if (d.core === qcore) { sc = 1; hit = q; full = true; }
    else { const a = sideScore(q, d.tkx), b = sideScore(d.tk, q); sc = 0.6 * Math.max(a.v, b.v) + 0.4 * Math.min(a.v, b.v); hit = a.hit; }
    const prev = best.get(d.fid);
    if (!prev || sc > prev.score) best.set(d.fid, {fid: d.fid, score: sc, via: d.nm, hit, full, qlen: qcore.length});
  }
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, 6);
}
const AUTO = 0.88, REVIEW = 0.55;

// ---------- credential yükleme ----------
const CRED_COLS = [
  ['ssl', ['engagementsubserviceline', 'subserviceline', 'smu', 'engagementsubservicelinesmu']],
  ['sl', ['engagementserviceline', 'serviceline']],
  ['sector', ['clientsector', 'sector', 'sektor']],
  ['statusDate', ['engagementstatuschangedate', 'statuschangedate']],
  ['eid', ['engagementid', 'engid', 'engagementno']],
  ['ename', ['engagementname']],
  ['partner', ['engagementpartner', 'partner']],
  ['manager', ['engagementmanager', 'manager']],
  ['fy', ['fy', 'fiscalyear', 'maliyil']],
  ['client', ['client', 'clientname', 'musteri']],
  ['account', ['account', 'accountname']],
  ['closeDate', ['effclosedate', 'effectiveclosedate', 'effclose', 'closedate', 'expectedclosedate', 'kapanistarihi']],
  ['value', ['contractedvalue', 'contractvalue', 'contractedamount', 'tcv', 'sozlesmedegeri', 'contractedvalueusd']],
  ['kat', ['category', 'kategori', 'credentialcategory', 'credcategory', 'wintype', 'type', 'tur', 'opportunitytype']]
];
function mapCredHeader(h) {
  const k = keyName(h);
  for (const [f, al] of CRED_COLS) if (al.includes(k)) return f;
  for (const [f, al] of CRED_COLS) if (al.some(a => a.length > 5 && k.startsWith(a))) return f;
  if (k.startsWith('engagementsub') || k.includes('smu')) return 'ssl';
  return null;
}
function parseFY(v) { if (v == null) return null; if (typeof v === 'number') return v < 100 ? 2000 + v : Math.round(v);
  const m = String(v).match(/(\d{4}|\d{2})/); if (!m) return null; const n = +m[1]; return n < 100 ? 2000 + n : n; }
// sayı biçimi: 1,234,567.89 · 1.234.567,89 · 1234567 · "$ 1.2M" gibi
function parseVal(v) { if (v == null || v === '' || v === '-') return null; if (typeof v === 'number') return isFinite(v) ? v : null;
  let s = String(v).replace(/[^\d.,\-kKmMbB]/g, ''); let mul = 1; const u = s.slice(-1).toLowerCase(); if ('kmb'.includes(u) && u) { mul = {k: 1e3, m: 1e6, b: 1e9}[u]; s = s.slice(0, -1); }
  const c = s.lastIndexOf(','), d = s.lastIndexOf('.');
  const son = i => s.length - i - 1; // ayırıcıdan sonraki hane sayısı
  if (c >= 0 && d >= 0) s = c > d ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (c >= 0) s = (s.split(',').length > 2 || son(c) === 3) ? s.replace(/,/g, '') : s.replace(',', '.');
  else if (d >= 0 && (s.split('.').length > 2 || son(d) === 3)) s = s.replace(/\./g, '');
  const n = parseFloat(s); return isNaN(n) ? null : n * mul; }
function parseDate(v) { if (v == null || v === '') return null; if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === 'number') { const d = XLSX.SSF.parse_date_code(v); return d ? `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}` : null; }
  const s = String(v).trim(); let m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/); if (m) { let [g, a] = [m[1], m[2]]; if (+a > 12 && +g <= 12) [g, a] = [a, g]; return `${m[3]}-${a.padStart(2, '0')}-${g.padStart(2, '0')}`; } // gg.aa.yyyy; ay>12 ise ABD biçimi (aa/gg/yyyy)
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[0] : s; }

// ---------- credential kategorileri (Brand New Win / Recurring / Expansion / Multiple Services / Open Opportunity) ----------
const KATLAR = () => (typeof YORUM !== 'undefined' && YORUM.kategoriler) || [];
function katBul(txt) {
  const k = ' ' + trl(String(txt || '')).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
  for (const c of KATLAR()) if (c.kelimeler.some(w => k.includes(trl(w)))) return c.ad;
  return null;
}
const katTanim = ad => KATLAR().find(c => c.ad === ad);
const isKazanim = r => { const ks = r.kat && r.kat.length ? r.kat : ['Genel']; return ks.some(k => { const t = katTanim(k); return !t || t.kazanim !== false; }); };
const katKisa = ad => { const t = katTanim(ad); return t ? t.kisa : ad; };
const katPill = ad => `<span class="pill ${ad === 'Open Opportunity' ? 'p-ins' : ad === 'Brand New Win' ? 'p-akt' : 'p-gec'}">${esc(katKisa(ad))}</span>`;
// partner adını varsayılan listeye göre birleştir ("AKMEŞE, SERHAT" → "Serhat Akmeşe")
function partnerKanon(p) {
  if (!p) return ''; const t = [...new Set(trl(p).split(/[^a-z0-9]+/).filter(Boolean))].sort().join(' ');
  for (const q of partnerAyar()) if ([...new Set(trl(q).split(/[^a-z0-9]+/).filter(Boolean))].sort().join(' ') === t) return q;
  return p;
}
async function loadCredFile(file) {
  const wb = XLSX.read(await file.arrayBuffer(), {type: 'array', cellDates: true});
  const sheets = [];
  for (const sn of wb.SheetNames) {
    const aoa = XLSX.utils.sheet_to_json(wb.Sheets[sn], {header: 1, raw: true, defval: null}); let best = null;
    for (let i = 0; i < Math.min(aoa.length, 15); i++) {
      const map = (aoa[i] || []).map(mapCredHeader); const n = map.filter(Boolean).length;
      if (map.includes('client') && n >= 2 && (!best || n > best.n)) best = {sn, aoa, i, map, n};
    }
    if (best) sheets.push(best);
  }
  if (!sheets.length) throw new Error('"Client" sütunu bulunamadı. Başlıklar: FY, Engagement ID, …, Client, Account, Client Sector, Service Line, Sub Service Line/SMU');
  const found = [...new Set(sheets.flatMap(b => b.map.filter(Boolean)))], recs = [], sayfalar = [];
  // ham sayfalar: Excel'deki tüm sütunlar ve satırlar olduğu gibi (Ham Veri Analizi ▸ Excel sayfaları)
  S.credHam = (S.credHam || []).filter(x => x.dosya !== file.name);
  for (const b of sheets) { const hdr = (b.aoa[b.i] || []).map((h, j) => h == null || String(h).trim() === '' ? 'Sütun ' + (j + 1) : String(h).trim()), ci = b.map.indexOf('client');
    const rows = b.aoa.slice(b.i + 1).filter(a => a && a[ci] != null && String(a[ci]).trim()).map(a => hdr.map((_, j) => { const v = a[j]; return v instanceof Date ? v.toISOString().slice(0, 10) : v; }));
    S.credHam.push({dosya: file.name, sayfa: b.sn, kat: katBul(b.sn) || 'Genel', basliklar: hdr, alanlar: b.map, satirlar: rows}); }
  await IDB.set('credHam', S.credHam);
  for (const best of sheets) {
    const sayfaKat = katBul(best.sn); let n0 = recs.length;
    for (let i = best.i + 1; i < best.aoa.length; i++) {
      const a = best.aoa[i]; if (!a) continue;
      const o = {}; best.map.forEach((f, j) => { if (f && o[f] == null) o[f] = a[j]; });
      if (!o.client || !String(o.client).trim()) continue;
      const kat = (o.kat != null && katBul(o.kat)) || sayfaKat || 'Genel';
      recs.push({eid: o.eid != null ? String(o.eid).trim() : null, fy: parseFY(o.fy), statusDate: parseDate(o.statusDate), closeDate: (d => /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d : null)(parseDate(o.closeDate)), value: parseVal(o.value),
        ename: o.ename ? String(o.ename).trim() : '', partner: partnerKanon(o.partner ? String(o.partner).trim() : ''), manager: o.manager ? String(o.manager).trim() : '',
        client: String(o.client).trim(), account: o.account ? String(o.account).trim() : '', sector: o.sector ? String(o.sector).trim() : '',
        sl: o.sl ? String(o.sl).trim() : '', ssl: o.ssl ? String(o.ssl).trim() : '', kat: [kat], src: `${file.name} · ${best.sn} · satır ${i + 1}`, file: file.name});
    }
    sayfalar.push({sayfa: best.sn, kat: sayfaKat || (best.map.includes('kat') ? 'sütundan' : 'Genel'), n: recs.length - n0});
  }
  // birleştir: Engagement ID ile tekilleştir, son durum tarihi kazanır; kategoriler birleşir
  // (aynı engagement hem "Open Opportunity" hem kazanım sayfasındaysa kazanılmış sayılır)
  const key = r => r.eid ? 'id:' + r.eid : 'x:' + keyName(r.client) + '|' + keyName(r.ename) + '|' + r.fy;
  const map = new Map(S.creds.map(r => [key(r), r])); let nNew = 0, nUpd = 0;
  for (const r of recs) { const k = key(r), p = map.get(k);
    if (!p) { map.set(k, r); nNew++; continue; }
    const kat = [...new Set([...(p.kat || ['Genel']), ...r.kat])].filter((x, _, A) => x !== 'Genel' || A.length === 1);
    if ((r.statusDate || '') >= (p.statusDate || '')) { r.kat = kat; if (r.value == null) r.value = p.value; if (!r.closeDate) r.closeDate = p.closeDate; map.set(k, r); nUpd++; } else { p.kat = kat; if (p.value == null) p.value = r.value; if (!p.closeDate) p.closeDate = r.closeDate; } }
  for (const r of map.values()) { if (!r.kat) r.kat = ['Genel']; if (r.kat.length > 1 && r.kat.includes('Open Opportunity') && r.kat.some(k => k !== 'Open Opportunity' && k !== 'Genel')) { r.kat = r.kat.filter(k => k !== 'Open Opportunity'); r.oppIdi = true; } }
  S.creds = [...map.values()];
  const katSay = {}; recs.forEach(r => r.kat.forEach(k => katSay[k] = (katSay[k] || 0) + 1));
  S.credFiles.push({name: file.name, at: new Date().toISOString(), n: recs.length, nNew, nUpd, cols: found, sayfalar, katSay});
  await IDB.set('creds', S.creds); await IDB.set('credFiles', S.credFiles);
  recomputeMatches();
  return {n: recs.length, nNew, nUpd, cols: found, sayfalar, katSay};
}

// ---------- partner bilgisi seçeneği (js/surum.js: partnerSecenegi; Ayarlar ▸ Sayfa görünümü ▸ Partner bilgileri) ----------
const P = () => typeof SURUM !== 'undefined' && SURUM.partnerSecenegi && !!(S.gor && S.gor.partner);
const pc = h => P() ? h : '';

// ---------- service line odağı ve hizmet kataloğu (js/hizmet_katalogu.js) ----------
const SLS = () => Object.keys((typeof HIZMET !== 'undefined' && HIZMET.serviceLines) || {});
const odak = () => S.gor.sl || 'Tümü';
function slOf(r) { if (r._slv === r.sl) return r._slk; const t = ' ' + trl(r.sl || '').replace(/[^a-z0-9]+/g, ' ').trim() + ' '; let k = 'Diğer';
  for (const sl of SLS()) if (HIZMET.serviceLines[sl].slEslesme.some(w => t.includes(' ' + trl(w)))) { k = sl; break; }
  r._slv = r.sl; r._slk = k; return k; }
const odakUyar = r => odak() === 'Tümü' || slOf(r) === odak();
const HZC = new WeakMap();
function hizmetBul(r) { const c = HZC.get(r); if (c) return c; const t = YN([r.ename, r.ssl].join(' ')), sl = slOf(r), out = [];
  for (const k of SLS()) HIZMET.serviceLines[k].hizmetler.forEach((h, i) => { if ((k === sl || sl === 'Diğer') && h.kelimeler.some(w => kwHit(t, w))) out.push(k + '|' + i); });
  HZC.set(r, out); return out; }
async function odakSec(sl) { S.gor.sl = sl; await IDB.set('gorunum', S.gor); buildFirmEY(); SEG.key = null; }

// ---------- contracted value: para birimi ve kurlar (js/yorum_kurallari.js → deger; Ayarlar ▸ Kur ve para birimi) ----------
const DEG = () => { const B = (typeof YORUM !== 'undefined' && YORUM.deger) || {kaynakParaBirimi: 'USD', kurlar: {USDTRY: 50.3, USDEUR: 0.9}, yaklasanGun: 90}, A = (S.ayar && S.ayar.kur) || {};
  return {kaynak: A.kaynak || B.kaynakParaBirimi, USDTRY: +(A.USDTRY || B.kurlar.USDTRY), USDEUR: +(A.USDEUR || B.kurlar.USDEUR), gun: +(A.gun || B.yaklasanGun || 90)}; };
const PB = () => (S.gor && S.gor.pb) || 'USD';
const PB_SIM = {USD: '$', TRY: 'TL', EUR: '€'};
function cevir(v, hedef = PB()) { if (v == null) return null; const K = DEG(); const usd = K.kaynak === 'USD' ? v : K.kaynak === 'TRY' ? v / K.USDTRY : v / K.USDEUR;
  return hedef === 'USD' ? usd : hedef === 'TRY' ? usd * K.USDTRY : usd * K.USDEUR; }
function fmtPara(v, hedef = PB(), hamMi) { if (v == null || isNaN(v)) return '–'; const x = hamMi ? v : cevir(v, hedef), a = Math.abs(x), s = PB_SIM[hedef];
  if (a >= 1e9) return NF1.format(x / 1e9) + ' mlr ' + s; if (a >= 1e6) return NF1.format(x / 1e6) + ' mn ' + s; if (a >= 1e3) return NF0.format(x / 1e3) + ' bin ' + s; return NF0.format(x) + ' ' + s; }
const degerVar = () => S.creds.some(r => r.value != null);
const ceyrek = d => { if (!d) return null; const y = +d.slice(0, 4), m = +d.slice(5, 7); return y && m ? `${y}-Ç${Math.ceil(m / 3)}` : null; };
const bugun = () => new Date().toISOString().slice(0, 10);

// ---------- yıl bazında tekrar / kopya tespiti ve fırsat sonucu ----------
// işAnahtarı: müşteri + engagement adının yıl/FY/rakam ayıklanmış hali + service line
const isAdi = t => trl(t).replace(/\b(fy|cy|q[1-4]|h[12])\s*'?\d{2,4}\b/g, ' ').replace(/\b(19|20)\d{2}(\s*[\/-]\s*\d{2,4})?\b/g, ' ').replace(/\b(fy|cy|yil|yili|year|donem|yilsonu|yil sonu)\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
function credTuret() {
  const g = new Map();
  for (const r of S.creds) { r.isKey = keyName(r.client) + '|' + isAdi(r.ename) + '|' + trl(r.sl || ''); let a = g.get(r.isKey); if (!a) g.set(r.isKey, a = []); a.push(r); }
  for (const a of g.values()) {
    a.sort((p, q) => (p.fy || 0) - (q.fy || 0) || String(p.statusDate || '').localeCompare(String(q.statusDate || '')));
    const fyGor = new Map(); let ilkFY = null;
    for (const r of a) {
      const won = isKazanim(r);
      if (!won) { r.tekrar = 'firsat'; continue; }
      if (fyGor.has(r.fy)) r.tekrar = 'kopya';          // aynı müşteri+iş+FY, farklı ID → olası mükerrer kayıt
      else if (ilkFY != null && r.fy > ilkFY) r.tekrar = 'yillik'; // önceki FY'larda da yapılmış iş → yıllık tekrar
      else r.tekrar = 'ilk';
      fyGor.set(r.fy, r); if (ilkFY == null) ilkFY = r.fy;
    }
  }
  // açık fırsatların sonucu: aynı müşteride fırsat FY'ı veya sonrasında kazanılmış iş var mı?
  const wonBy = new Map(); for (const r of S.creds) if (isKazanim(r)) { const k = keyName(r.client); (wonBy.get(k) || wonBy.set(k, []).get(k)).push(r); }
  const maxFY = credMaxFY();
  for (const r of S.creds) {
    if (r.oppIdi) { r.sonuc = 'donustu'; continue; }
    if (isKazanim(r)) { r.sonuc = ''; continue; }
    const w = (wonBy.get(keyName(r.client)) || []).filter(x => (x.fy || 0) >= (r.fy || 0) && (!r.sl || !x.sl || trl(x.sl) === trl(r.sl)));
    r.sonuc = w.length ? 'donustu' : (r.closeDate && r.closeDate >= bugun()) ? 'acik' : (maxFY && r.fy && r.fy < maxFY - 1 ? 'eski' : 'acik'); // ileri tarihli Eff Close Date → hâlâ açık
  }
}
const SONUC = {donustu: 'Kazanıldı / dönüştü', acik: 'Açık', eski: 'Sonuçsuz (2+ FY eski)'};
const TEKRAR = {ilk: 'Yeni iş (ilk kez)', yillik: 'Yıllık tekrar', kopya: 'Olası mükerrer', firsat: 'Açık fırsat'};

// ---------- eşleştirme sonuçları ----------
function recomputeMatches() {
  credTuret();
  const g = new Map();
  for (const r of S.creds) {
    const k = keyName(r.client); if (!k) continue;
    let c = g.get(k); if (!c) { c = {key: k, names: {}, accounts: new Set(), sectors: new Set(), engs: [], fys: new Set(), sls: new Set()}; g.set(k, c); }
    c.names[r.client] = (c.names[r.client] || 0) + 1; if (r.account) c.accounts.add(r.account); if (r.sector) c.sectors.add(r.sector);
    c.engs.push(r); if (r.fy) c.fys.add(r.fy); if (r.sl) c.sls.add(r.sl);
  }
  S.clients = [...g.values()].map(c => { c.name = Object.entries(c.names).sort((a, b) => b[1] - a[1])[0][0]; c.lastFY = Math.max(0, ...c.fys) || null; return c; });
  S.clientRes = new Map();
  for (const c of S.clients) S.clientRes.set(c.key, resolveClient(c));
  buildFirmEY();
}
function resolveClient(c) {
  const d = S.dict[c.key];
  if (d && d.st === 'onay') return {st: 'onay', fid: d.fid, score: 1, cands: [], how: 'Kullanıcı onayı' + (d.at ? ' · ' + d.at.slice(0, 10) : '')};
  if (d && d.st === 'isodisi') return {st: 'isodisi', fid: null, cands: [], how: 'ISO dışı olarak işaretlendi'};
  const rej = (d && d.rej) || [];
  let cands = matchName(c.name, rej), via = 'Client adı';
  if ((!cands.length || cands[0].score < AUTO) && c.accounts.size) {
    for (const acc of c.accounts) { const ac = matchName(acc, rej);
      if (ac.length && (!cands.length || ac[0].score > cands[0].score + 0.05)) { cands = ac; via = 'Account adı (' + acc + ')'; } }
  }
  if (!cands.length) return {st: 'yok', fid: null, cands, how: 'Aday bulunamadı'};
  const top = cands[0], gap = top.score - (cands[1] ? cands[1].score : 0);
  const group = /holding|grup|group/i.test(via === 'Client adı' ? c.name : via);
  const strong = top.score >= AUTO && gap >= 0.08;
  const contained = top.full && top.qlen >= 5 && top.score >= 0.7 && gap >= 0.2; // aranan adın tüm kelimeleri adayda birebir var ve rakipsiz
  if (!rej.length && !group && (strong || contained)) return {st: 'otomatik', fid: top.fid, score: top.score, cands, how: `Otomatik · ${via} · ${strong ? 'benzerlik ' + NF0.format(top.score * 100) : 'adın tamamı unvanda geçiyor, rakip aday yok'}`};
  if (top.score >= REVIEW) return {st: 'inceleme', fid: top.fid, score: top.score, cands, how: `Onay bekliyor · ${via}`};
  return {st: 'yok', fid: null, score: top.score, cands, how: 'Benzerlik düşük'};
}
function linkedFid(c) { const r = S.clientRes.get(c.key); return r && (r.st === 'onay' || r.st === 'otomatik') ? r.fid : null; }
function credMaxFY() { return Math.max(0, ...S.creds.map(r => r.fy || 0)) || null; }
function buildFirmEY() {
  YV++;
  S.firmEY = new Map(); S.firmOpp = new Map(); S.slFirms = {}; const maxFY = Math.max(0, ...S.creds.filter(r => isKazanim(r) && odakUyar(r)).map(r => r.fy || 0)) || credMaxFY();
  for (const c of S.clients) {
    const fid = linkedFid(c); if (!fid) continue;
    const won0 = c.engs.filter(r => isKazanim(r) && r.tekrar !== 'kopya');
    for (const r of won0) { const k = slOf(r); (S.slFirms[k] = S.slFirms[k] || new Set()).add(fid); }
    const won = won0.filter(odakUyar), opp = c.engs.filter(r => !isKazanim(r) && odakUyar(r));
    if (opp.length) { let o = S.firmOpp.get(fid); if (!o) { o = {engs: [], partners: new Set(), sls: new Set(), lastFY: 0}; S.firmOpp.set(fid, o); }
      o.engs.push(...opp); opp.forEach(r => { if (r.partner) o.partners.add(r.partner); if (r.sl) o.sls.add(r.sl); if (r.fy > o.lastFY) o.lastFY = r.fy; }); }
    if (!won.length) continue;
    let e = S.firmEY.get(fid); if (!e) { e = {engs: [], clients: [], sls: new Set(), partners: new Set(), lastFY: 0, kat: {}}; S.firmEY.set(fid, e); }
    e.clients.push(c); e.engs.push(...won);
    won.forEach(r => { if (r.sl) e.sls.add(r.sl); if (r.partner) e.partners.add(r.partner); if (r.fy > e.lastFY) e.lastFY = r.fy; (r.kat || ['Genel']).forEach(k => e.kat[k] = (e.kat[k] || 0) + 1); });
  }
  for (const e of S.firmEY.values()) e.status = maxFY && e.lastFY >= maxFY - 1 ? 'aktif' : 'gecmis';
}
const eyStatus = fid => { const o = S.ov[fid]; if (o && o.ey) return o.ey; const e = S.firmEY.get(fid); return e ? e.status : 'yok'; };
const eyHas = fid => eyStatus(fid) !== 'yok';
const isHaric = fid => !!(S.ov[fid] && S.ov[fid].haric);
const eyPill = fid => { const s = eyStatus(fid), m = S.ov[fid] && S.ov[fid].ey ? ' ✎' : ''; return (s === 'aktif' ? `<span class="pill p-akt">EY · aktif${m}</span>` : s === 'gecmis' ? `<span class="pill p-gec">EY · geçmiş${m}</span>` : `<span class="pill p-yok">EY yok${m}</span>`) + (S.firmOpp && S.firmOpp.has(fid) ? ` <span class="pill p-ins" title="Credential'da açık fırsat (Open Opportunity) var">Açık fırsat · ${S.firmOpp.get(fid).engs.length}</span>` : '') + (S.ov[fid] && S.ov[fid].hedef ? ' <span class="pill p-ins" title="Hedef listesinde">★</span>' : ''); };
const listPill = l => l === 0 ? '<span class="pill p-500">ISO 500</span>' : l === 1 ? '<span class="pill p-2500">İkinci 500</span>' : l === 2 ? '<span class="pill p-dig">Diğer liste</span>' : '';

async function setDecision(key, d) {
  const eski = S.dict[key] || null;
  if (d == null) delete S.dict[key]; else S.dict[key] = Object.assign({at: new Date().toISOString()}, d);
  logChange('dict', key, '', eski, S.dict[key] || null);
  await IDB.set('dict', S.dict);
  const c = S.clients.find(x => x.key === key); if (c) S.clientRes.set(key, resolveClient(c));
  buildFirmEY();
}
