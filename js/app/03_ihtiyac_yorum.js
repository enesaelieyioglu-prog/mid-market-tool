/* EY Opportunities — 03_ihtiyac_yorum.js
   İhtiyaç segmentleri (puanlama), firma ek bilgileri, credential yorum motoru, il/yıl toplama yardımcıları.
   Bu dosya js/app/ altındaki parçalardan biridir; parçalar index.html'deki sırayla yüklenir ve ortak değişkenleri paylaşır. */
'use strict';
// =========================================================================
// İHTİYAÇ SEGMENTLERİ — kurallar js/kurallar.js (IHTIYAC) dosyasındadır
// =========================================================================
const TEMALAR = ['surdurulebilirlik', 'organizasyon', 'yonetisim', 'donusum', 'ihracat'];
const seviye = s => s >= IHTIYAC.GUCLU ? 'Güçlü' : s >= IHTIYAC.ORTA ? 'Orta' : 'Zayıf';
const segPill = s => { const l = seviye(s); return `<span class="pill ${l === 'Güçlü' ? 'p-akt' : l === 'Orta' ? 'p-ins' : 'p-yok'}">${l} · ${s}</span>`; };
let SEG = {key: null, map: new Map()};
function segments() {
  const k = S.ui.year + '|' + S.ui.base + '|' + S.extraV + '|' + S.rows.length + '|' + alanAktif();
  if (SEG.key !== k) { SEG.key = k; SEG.map = computeSegments(S.ui.year, S.ui.base); }
  return SEG.map;
}
function computeSegments(y, b) {
  const n = y - b, gs = [];
  for (const f of S.firms.values()) { const r1 = f.by[y], r0 = f.by[b]; if (r1 && r0) { const g = cagr(r0.ns, r1.ns, n); if (g != null) gs.push(g); } }
  gs.sort((p, q) => p - q);
  const thr = n > 0 && gs.length ? gs[Math.min(gs.length - 1, Math.floor(gs.length * IHTIYAC.donusum.ybboYuzdelik))] : Infinity;
  const m = new Map();
  for (const f of S.firms.values()) if (f.by[y]) m.set(f.id, scoreFirm(f, y, b, thr));
  return m;
}
function tsrsCheck(f, y, T) {
  let both = true, unknown = false;
  for (const yy of [y - 1, y]) { const r = f.by[yy]; if (!r) { both = false; unknown = true; continue; }
    let c = 0, k = 0; if (r.akt != null) { k++; if (r.akt > T.aktifTL) c++; } if (r.ns != null) { k++; if (r.ns > T.netSatisTL) c++; } if (r.emp != null) { k++; if (r.emp > T.calisan) c++; }
    if (c < 2) { both = false; if (k < 3) unknown = true; } }
  if (both) return {ok: true, txt: `TSRS kapsamında olması muhtemel (${y - 1} ve ${y}'de 3 ölçütten en az 2'si aşılıyor)`};
  return {ok: false, txt: unknown ? 'TSRS kapsamı veri eksikliği nedeniyle doğrulanamadı' : ''};
}
function scoreFirm(f, y, b, thr) {
  const r1 = f.by[y], r0 = f.by[b], n = y - b, X = S.extra[f.id] || {}, out = {};
  const add = (o, p, t) => { o.s += p; o.why.push(t); };
  { const R = IHTIYAC.surdurulebilirlik, P = R.puan, o = {s: 0, why: []};
    if (R.yuksekEtkiSektor.includes(f.isic)) add(o, P.yuksekEtki, `Enerji/emisyon yoğun sektör (${f.isic})`);
    else if (R.ortaEtkiSektor.includes(f.isic)) add(o, P.ortaEtki, `Orta düzeyde çevresel etkili sektör (${f.isic})`);
    if (R.cbamSektor.includes(f.isic) && r1.ihr > 0) add(o, P.cbamIhracatci, `SKDM/CBAM kapsamındaki sektörde ihracatçı (${fmtUSD(r1.ihr)})`);
    if (r1.ihr >= R.buyukIhracatBinDolar) add(o, P.buyukIhracat, `Büyük ihracatçı (${fmtUSD(r1.ihr)}): yabancı müşteri ve tedarik zinciri ESG beklentisi`);
    const t = tsrsCheck(f, y, R.tsrs); if (t.ok) add(o, P.tsrs, t.txt); else if (t.txt) o.why.push(t.txt);
    out.surdurulebilirlik = o; }
  { const R = IHTIYAC.organizasyon, P = R.puan, o = {s: 0, why: []};
    if (r1.emp >= R.buyukCalisan) add(o, P.buyukCalisan, `Büyük işveren (${fmtN(r1.emp)} çalışan)`);
    if (r1.emp >= R.cokBuyukCalisan) add(o, P.cokBuyukCalisan, `${fmtN(R.cokBuyukCalisan)}+ çalışan: çok katmanlı organizasyon`);
    if (r0 && r0.emp > 0 && r1.emp > 0) { const d = r1.emp - r0.emp; if (d / r0.emp >= R.calisanArtisOrani || d >= R.calisanArtisKisi) add(o, P.calisanArtisi, `Hızlı istihdam artışı: ${b}→${y} ${fmtN(r0.emp)}→${fmtN(r1.emp)} (${fmtP(d / r0.emp)})`); }
    if (r0 && r0.cr - r1.cr >= R.siraYukselisi) add(o, P.siraYukselisi, `Sırada ${r0.cr - r1.cr} basamak yükseliş (${r0.cr}→${r1.cr}): ölçeklenme`);
    if (r0 && r0.l === 1 && r1.l === 0) add(o, P.listeAtlama, `İkinci 500'den ISO 500'e geçiş`);
    out.organizasyon = o; }
  { const R = IHTIYAC.yonetisim, P = R.puan, o = {s: 0, why: []};
    const kur = X.kurulus ? +X.kurulus : null, yas = kur ? new Date().getFullYear() - kur : null;
    if (yas != null && yas >= R.yasEsigi) add(o, P.yas30, `${yas} yıllık firma (kuruluş ${kur}): kurumsallaşma ve nesil geçişi`);
    if (yas != null && yas >= R.yasliEsik) add(o, P.yas50, `${R.yasliEsik}+ yıllık köklü yapı`);
    if (yas == null) o.why.push('Kuruluş yılı bilinmiyor — Veri Yönetimi ▸ Firma ek bilgileri');
    if (X.aile === 'Evet') add(o, P.aileBeyan, 'Aile şirketi (ek bilgi)');
    if (f.own === 'Yerli özel' && !f.halka) add(o, P.aileOzel, 'Yerli özel sermaye, halka açık değil: aile/özel şirket olasılığı');
    if (f.halka) add(o, P.halkaAcik, 'Halka açık: SPK Kurumsal Yönetim İlkeleri uyumu');
    if (r1.cr <= R.buyukSira) add(o, P.buyukOlcek, `Büyük ölçek (birleşik sıra ${r1.cr})`);
    if (f.own === 'Kamu') o.why.push('Kamu kuruluşu: yönetişim çerçevesi farklıdır');
    out.yonetisim = o; }
  { const R = IHTIYAC.donusum, P = R.puan, o = {s: 0, why: []};
    const g = r0 ? cagr(r0.ns, r1.ns, n) : null;
    if (g != null && g >= thr) add(o, P.hizliBuyume, `Net satış YBBO ${fmtP(g)} (${b}→${y}): en hızlı büyüyen %${Math.round((1 - IHTIYAC.donusum.ybboYuzdelik) * 100)}`);
    if (r0 && r0.cr - r1.cr >= R.siraYukselisi) add(o, P.siraYukselisi, `Sırada ${r0.cr - r1.cr} basamak yükseliş`);
    if (r0 && r0.favok != null && r1.favok != null && r0.ns > 0 && r1.ns > 0) { const m0 = r0.favok / r0.ns, m1 = r1.favok / r1.ns;
      if (m0 - m1 >= R.favokMarjDususPuan) add(o, P.marjDusus, `FAVÖK marjı düşüyor: %${NF1.format(m0 * 100)} → %${NF1.format(m1 * 100)} (verimlilik / dijital dönüşüm)`); }
    if (r1.vok != null && r1.vok < 0) add(o, P.zarar, `${y} yılında vergi öncesi zarar (${fmtTL(r1.vok)})`);
    out.donusum = o; }
  { const R = IHTIYAC.ihracat, P = R.puan, o = {s: 0, why: []};
    if (r1.ihr > 0) {
      const ig = r0 ? cagr(r0.ihr, r1.ihr, n) : null;
      if (ig != null && ig >= R.ihracatYbbo) add(o, P.ihracatBuyume, `İhracat ($) YBBO ${fmtP(ig)} (${b}→${y})`);
      if (r1.ihr >= R.anlamliIhracatBinDolar) add(o, P.anlamliIhracat, `Anlamlı ihracat hacmi (${fmtUSD(r1.ihr)})`);
      if (f.own === 'Yerli özel') add(o, P.yerliSermaye, 'Yerli sermaye (Turquality başvurusu için önemli)');
      if (R.markaSektor.includes(f.isic)) add(o, P.markaSektor, `Markalaşmaya uygun sektör (${f.isic})`);
    } else o.why.push('İhracat verisi yok veya açıklanmamış');
    out.ihracat = o; }
  let best = null;
  for (const t of TEMALAR) { out[t].s = Math.min(100, out[t].s); out[t].lv = seviye(out[t].s); if (!best || out[t].s > out[best].s) best = t; }
  out.best = best;
  return out;
}

// ---------- firma ek bilgileri (kuruluş yılı vb.) ----------
function extraTemplate() {
  const y = S.years[S.years.length - 1];
  const rows = [...S.firms.values()].sort((a, b) => (a.by[y] ? a.by[y].cr : 9999) - (b.by[y] ? b.by[y].cr : 9999)).map(f => { const X = S.extra[f.id] || {};
    return {'Firma ID': f.id, 'Firma Adı': f.name, 'İl': f.il || '', 'Web': f.web || '', 'Kuruluş Yılı': X.kurulus || null, 'Aile Şirketi (Evet/Hayır)': X.aile || '', 'Grup / Holding': X.grup || '', 'Not': X.not || ''}; });
  xlsxOut('Firma_Ek_Bilgileri.xlsx', [['Ek Bilgiler', rows]]);
}
async function loadExtraFile(file) {
  const wb = XLSX.read(await file.arrayBuffer(), {type: 'array'});
  const aoa = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], {header: 1, raw: true, defval: null});
  const h = (aoa[0] || []).map(keyName);
  const ix = k => h.findIndex(x => x.startsWith(k));
  const iId = ix('firmaid'), iAd = ix('firmaadi'), iK = ix('kurulus'), iA = ix('aile'), iG = ix('grup'), iN = ix('not');
  if (iK < 0 && iA < 0 && iG < 0) throw new Error('"Kuruluş Yılı", "Aile Şirketi" veya "Grup" sütunu bulunamadı.');
  const byName = new Map(); for (const f of S.firms.values()) for (const n of f.names) byName.set(keyName(n), f.id);
  let n = 0, miss = 0;
  for (const a of aoa.slice(1)) { if (!a) continue;
    let fid = iId >= 0 && a[iId] && S.firms.has(String(a[iId]).trim()) ? String(a[iId]).trim() : (iAd >= 0 && a[iAd] ? byName.get(keyName(a[iAd])) : null);
    const k = iK >= 0 ? numv(a[iK]) : null, al = iA >= 0 && a[iA] ? (/^e|^y/i.test(trl(a[iA])) ? 'Evet' : /^h|^n/i.test(trl(a[iA])) ? 'Hayır' : '') : '';
    const g = iG >= 0 && a[iG] ? String(a[iG]).trim() : '', nt = iN >= 0 && a[iN] ? String(a[iN]).trim() : '';
    if (!k && !al && !g && !nt) continue;
    if (!fid) { miss++; continue; }
    const eskiX = S.extra[fid] ? {...S.extra[fid]} : null;
    S.extra[fid] = Object.assign({}, S.extra[fid], k && k > 1800 && k <= new Date().getFullYear() ? {kurulus: k} : {}, al ? {aile: al} : {}, g ? {grup: g} : {}, nt ? {not: nt} : {}); n++; logChange('extra', fid, '', eskiX, S.extra[fid]);
  }
  S.extraV++; await IDB.set('extra', S.extra);
  return {n, miss};
}


// =========================================================================
// CREDENTIAL YORUM MOTORU — kurallar js/yorum_kurallari.js (YORUM) dosyasındadır
// Credential yüklenince / eşleşme değişince kendiliğinden yeniden hesaplanır.
// =========================================================================
const YN = s => ' ' + trl(s).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
function kwHit(text, kw) { const k = YN(kw).trim(); if (!k) return false; return k.length <= 4 ? text.includes(' ' + k + ' ') : text.includes(' ' + k); }
const TAG_AD = Object.assign({}, ...Object.entries(YORUM.temalar).map(([k, d]) => ({[k]: d.ad})), ...Object.entries(YORUM.hizmetTipleri).map(([k, d]) => ({[k]: d.ad})));
const TEMA_TAG = Object.fromEntries(Object.entries(YORUM.temalar).map(([k, d]) => [d.segment, k])); // segment teması → hizmet etiketi
let YV = 0; const TGC = new WeakMap();
function tagEng(r) {
  const c = TGC.get(r); if (c && c.v === YV) return c.t;
  const t = YN([r.ename, r.ssl].join(' '));
  const tem = [], tip = [], hit = {};
  const bul = (d) => (d.haric || []).some(h => kwHit(t, h)) ? null : d.kelimeler.find(x => kwHit(t, x));
  for (const [k, d] of Object.entries(YORUM.temalar)) { const w = bul(d); if (w) { tem.push(k); hit[k] = w; } }
  for (const [k, d] of Object.entries(YORUM.hizmetTipleri)) { const w = bul(d); if (w) { tip.push(k); hit[k] = w; } }
  let yedek = false;
  if (!tem.length && !tip.length) { const sl = YN(r.sl);
    for (const [p, k] of YORUM.serviceLineYedek) if (kwHit(sl, p)) { (YORUM.temalar[k] ? tem : tip).push(k); hit[k] = 'service line: ' + r.sl; yedek = true; break; } }
  const out = {tem, tip, hit, bos: !tem.length && !tip.length, yedek};
  TGC.set(r, {v: YV, t: out}); return out;
}
const tagPills = g => ([...g.tem, ...g.tip].map(k => `<span class="pill ${YORUM.temalar[k] ? 'p-ins' : 'p-2500'}" title="eşleşen: ${esc(g.hit[k])}">${esc(TAG_AD[k])}</span>`).join(' ') || '<span class="pill p-red">sınıflanamadı</span>') + (g.yedek ? ' <span class="src">(service line\'dan)</span>' : '');

const SINYAL = {firsat: ['Fırsat', 'p-akt'], yenileme: ['Yenileme', 'p-ins'], uyuyan: ['Uyuyan', 'p-red'], bagimsizlik: ['Bağımsızlık kontrolü', 'p-500'],
  tekhat: ['Tek service line', 'p-ins'], partner: ['Partner değişimi', 'p-2500'], artis: ['İş hacmi artıyor', 'p-akt'], azalis: ['İş hacmi azalıyor', 'p-red']};
const sinyalPill = k => `<span class="pill ${SINYAL[k][1]}">${SINYAL[k][0]}</span>`;

// engs: engagement listesi; sg: firmanın segment puanları (ISO dışı müşteride null)
function yorumla(engs, sg) {
  const maxFY = credMaxFY() || 0, Y = YORUM.sinyal;
  const fys = [...new Set(engs.map(r => r.fy).filter(Boolean))].sort((a, b) => a - b);
  const first = fys[0], last = fys[fys.length - 1];
  const tagN = {}, tagLast = {}, slN = {};
  for (const r of engs) { const g = tagEng(r);
    for (const k of [...g.tem, ...g.tip]) { tagN[k] = (tagN[k] || 0) + 1; if (r.fy && (!tagLast[k] || r.fy > tagLast[k])) tagLast[k] = r.fy; }
    const sl = r.sl || '(boş)'; slN[sl] = (slN[sl] || 0) + 1; }
  const sin = [], cum = [];
  cum.push(`${engs.length} engagement${first ? `, FY${String(first).slice(2)}–FY${String(last).slice(2)} (${fys.length} farklı yıl)` : ''}.`);
  const top = Object.entries(tagN).sort((a, b) => b[1] - a[1]).slice(0, 3);
  if (top.length) cum.push('Ağırlık: ' + top.map(([k, n]) => `${TAG_AD[k]} (${n})`).join(', ') + '.');
  if (last && maxFY && maxFY - last >= Y.uyuyanYil) { sin.push({k: 'uyuyan', t: `Son engagement FY${String(last).slice(2)}; ${maxFY - last} yıldır iş yok.`}); cum.push(`Son iş FY${String(last).slice(2)}'te, ${maxFY - last} yıldır engagement yok.`); }
  else if (maxFY) { const son2 = engs.filter(r => r.fy >= maxFY - 1).length, onc2 = engs.filter(r => r.fy >= maxFY - 3 && r.fy < maxFY - 1).length;
    if (onc2 && son2 >= onc2 * 1.5 && son2 - onc2 >= 2) { sin.push({k: 'artis', t: `Son iki FY'de ${son2} engagement (önceki iki FY: ${onc2}).`}); cum.push('Son iki yılda iş hacmi artıyor.'); }
    else if (onc2 >= 2 && son2 <= onc2 / 2) { sin.push({k: 'azalis', t: `Son iki FY'de ${son2} engagement (önceki iki FY: ${onc2}).`}); cum.push('Son iki yılda iş hacmi azalıyor.'); } }
  if (sg) for (const t of TEMALAR) { const tag = TEMA_TAG[t]; if (!tag) continue; const g = sg[t];
    if (g.s >= IHTIYAC.GUCLU && !tagN[tag]) { const t1 = `Güçlü ${IHTIYAC[t].ad} ihtiyacı (${g.why[0] || ''}) var; bu alanda engagement yok.`; sin.push({k: 'firsat', t: t1, tema: t}); }
    else if (g.s >= IHTIYAC.ORTA && tagN[tag] && maxFY - tagLast[tag] >= Y.temaYenilemeYil) sin.push({k: 'yenileme', t: `${TAG_AD[tag]} alanında son iş FY${String(tagLast[tag]).slice(2)}; ihtiyaç sürüyor (${g.lv}).`, tema: t}); }
  const fir = sin.filter(x => x.k === 'firsat'); if (fir.length) cum.push('Fırsat: ' + fir.map(x => IHTIYAC[x.tema].ad).join(', ') + '.');
  if (tagN.AUDIT && engs.some(r => tagEng(r).tip.includes('AUDIT') && r.fy >= maxFY - 1)) { sin.push({k: 'bagimsizlik', t: 'Güncel bağımsız denetim müşterisi: denetim dışı hizmet tekliflerinden önce bağımsızlık (independence) kontrolü gerekir.'}); cum.push('Güncel denetim müşterisi — danışmanlık tekliflerinde bağımsızlık kontrolü gerekir.'); }
  const sls = Object.keys(slN); if (sls.length === 1 && engs.length >= Y.tekHatMinEngagement) sin.push({k: 'tekhat', t: `Tüm işler tek service line'da (${sls[0]}): çapraz satış potansiyeli.`});
  const pLast = new Set(engs.filter(r => r.fy === last && r.partner).map(r => r.partner)), pOld = new Set(engs.filter(r => r.fy && r.fy < last && r.partner).map(r => r.partner));
  if (P() && pLast.size && pOld.size && ![...pLast].some(p => pOld.has(p))) sin.push({k: 'partner', t: `Partner değişimi: önceki ${[...pOld].join(', ')} → FY${String(last).slice(2)} ${[...pLast].join(', ')}.`});
  return {metin: cum.join(' '), sin, tagN, tagLast, bosluk: fir.map(x => x.tema), slN};
}
let YC = {key: '', m: new Map()};
function firmYorum(fid) {
  const k = SEG.key + '|' + YV + '|' + S.creds.length; if (YC.key !== k) YC = {key: k, m: new Map()};
  if (YC.m.has(fid)) return YC.m.get(fid);
  const e = S.firmEY.get(fid); const y = e ? yorumla(e.engs, segments().get(fid)) : null; YC.m.set(fid, y); return y;
}

// ---------- seçili yıl/filtre yardımcıları ----------
const kapsamUygun = r => { const k = S.ui.kapsam || 'tumu'; return k === 'tumu' || (k === 'hizmet') === !!r.hz; }; // Kapsam: Tümü / Sanayi / Hizmet (12m_hizmet.js)
const listeKapsam = r => alanUygun(r) && kapsamUygun(r) && (r.l === 2 || katmanAcik(r.l === 0 ? 'iso500' : 'iso2')) && statuUygun(r); // tanım hariç evren (çalışma alanı + liste katmanları + Kapsam + Şirket türü)
const inList = r => listeKapsam(r) && tanimUygun(r); // + aktif mid market tanımı (12h_tanim.js)
const rowsOf = (y, kap) => S.rows.filter(r => r.y === y && inList(r) && !isHaric(r.id) && (!kap || kap(r)));
// harita gösterim seviyesi (il / coğrafi bölge / bölge grubu) ve kapsam (Marmara, Marmara dışı, grup…)
const rowGrup = r => (S.ov[r.id] && S.ov[r.id].bolgeG) || bolgeGrubu(r.il, r.ilce);
const HSEV = {il: {ad: 'İl bazında', k: r => r.il || 'Belirsiz', p: il => il}, bolge: {ad: 'Coğrafi bölge', k: r => MAPREG[r.il] || 'Belirsiz', p: il => MAPREG[il] || 'Belirsiz'},
  grup: {ad: 'Bölge grubu', k: r => rowGrup(r), p: il => bolgeGrubu(il, '')}};
function kapsamlar() { return [['', 'Tüm Türkiye'], ['ist', 'İstanbul'], ['istDisi', 'İstanbul dışı'], ['mar', 'Marmara bölgesi'], ['marDisi', 'Marmara dışı'], ...grupListesi().map(g => ['g:' + g, g === 'Diğer bölgeler' ? 'Çekirdek Marmara dışı' : g]), ...bolgeListesi().filter(b => b !== 'Marmara').map(b => ['b:' + b, b + ' bölgesi'])]; }
function kapsamFn(k) { if (!k) return null; if (k === 'ist') return r => r.il === 'İstanbul'; if (k === 'istDisi') return r => r.il !== 'İstanbul'; if (k === 'mar') return r => MAPREG[r.il] === 'Marmara'; if (k === 'marDisi') return r => MAPREG[r.il] !== 'Marmara';
  if (k.startsWith('g:')) { const g = k.slice(2); return r => rowGrup(r) === g; } if (k.startsWith('b:')) { const g = k.slice(2); return r => MAPREG[r.il] === g; } return null; }
function kapsamIl(k, il) { if (!k) return true; if (k === 'ist') return il === 'İstanbul'; if (k === 'istDisi') return il !== 'İstanbul'; if (k === 'mar') return MAPREG[il] === 'Marmara'; if (k === 'marDisi') return MAPREG[il] !== 'Marmara';
  if (k.startsWith('b:')) return MAPREG[il] === k.slice(2);
  const g = k.slice(2); return bolgeGrubu(il, '') === g || (!!SEKTOR.cekirdek.ilceler[il] && !(S.ayar.ilGrup || {})[il]); }
function ilAgg(y, key, kap) {
  const m = new Map();
  for (const r of rowsOf(y, kap)) { const k = key ? key(r) : (r.il || 'Belirsiz'); let a = m.get(k); if (!a) { a = {n: 0, ns: 0, emp: 0, ne: 0, ey: 0, ihr: 0, firms: []}; m.set(k, a); }
    a.n++; a.ns += r.ns || 0; if (r.emp > 0) { a.emp += r.emp; a.ne++; } a.ihr += r.ihr || 0;
    if (!String(r.id).startsWith('G')) { a.firms.push(r); if (eyHas(r.id)) a.ey++; } }
  return m;
}

// il bazında büyüme: YBBO, Türkiye payı, aynı firmalarda çalışan
function ilGrowth(y, b, key, kap) {
  const A = ilAgg(y, key, kap), B = ilAgg(b, key, kap), n = y - b, out = new Map();
  const totA = sum(rowsOf(y).map(r => r.ns || 0)), totB = sum(rowsOf(b).map(r => r.ns || 0)); // pay her zaman Türkiye toplamına göre
  const same = new Map();
  for (const f of S.firms.values()) { const r0 = f.by[b], r1 = f.by[y]; if (!r0 || !r1 || !inList(r1) || isHaric(f.id) || (kap && !kap(r1))) continue; const k = key ? key(r1) : (r1.il || 'Belirsiz');
    let x = same.get(k); if (!x) { x = {n: 0, e0: 0, e1: 0, nn: 0, s0: 0, s1: 0, u0: 0, u1: 0}; same.set(k, x); }
    if (r0.emp > 0 && r1.emp > 0) { x.n++; x.e0 += r0.emp; x.e1 += r1.emp; }
    if (r0.ns > 0 && r1.ns > 0) { x.nn++; x.s0 += r0.ns; x.s1 += r1.ns; const k0 = usdKur(b), k1 = usdKur(y); if (k0 && k1) { x.u0 += r0.ns / k0; x.u1 += r1.ns / k1; } } }
  for (const k of new Set([...A.keys(), ...B.keys()])) {
    const a = A.get(k) || {n: 0, ns: 0, ihr: 0, emp: 0, ey: 0, firms: []}, bb = B.get(k) || {n: 0, ns: 0, ihr: 0, emp: 0};
    const sm = same.get(k) || {n: 0, e0: 0, e1: 0, nn: 0, s0: 0, s1: 0, u0: 0, u1: 0};
    const SGm = segments(); const seg = {}; for (const t of TEMALAR) seg[t] = a.firms.filter(r => { const g = SGm.get(r.id); return g && g[t].s >= IHTIYAC.GUCLU; }).length;
    out.set(k, {il: k, a, b: bb, n: a.n, seg, dn: a.n - bb.n, ns: a.ns, nsCagr: n > 0 ? cagr(bb.ns, a.ns, n) : null,
      share: totA ? a.ns / totA : 0, dShare: (totA ? a.ns / totA : 0) - (totB ? bb.ns / totB : 0),
      ihr: a.ihr, ihrCagr: n > 0 ? cagr(bb.ihr, a.ihr, n) : null,
      sameN: sm.n, e0: sm.e0, e1: sm.e1, empChg: sm.e0 ? sm.e1 / sm.e0 - 1 : null,
      sameNs: sm.nn, sameNsCagr: n > 0 && sm.s0 ? cagr(sm.s0, sm.s1, n) : null, sameUsdCagr: n > 0 && sm.u0 ? cagr(sm.u0, sm.u1, n) : null,
      ey: a.ey, track: a.firms.length, eyr: a.firms.length ? a.ey / a.firms.length : null});
  }
  return out;
}
