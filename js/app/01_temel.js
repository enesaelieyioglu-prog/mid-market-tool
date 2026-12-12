/* SheetJS Community Edition (Apache-2.0) · Harita: turkey-map-react (MIT) */
/* EY Opportunities — 01_temel.js
   Yardımcılar, yerel depolama (IndexedDB), uygulama durumu (S), İSO veri modeli, EY sektör/bölge tasnifi, yeni yıl İSO dosyası yükleme.
   Bu dosya js/app/ altındaki parçalardan biridir; parçalar index.html'deki sırayla yüklenir ve ortak değişkenleri paylaşır. */
'use strict';
/* =========================================================================
   ISO 500 & İkinci 500 × EY Credential Analiz Uygulaması
   Tamamen çevrimdışı çalışır; hiçbir veri bilgisayardan dışarı gönderilmez.
   ========================================================================= */

// ---------- yardımcılar ----------
const TRM = {'İ':'i','I':'i','ı':'i','Ş':'s','ş':'s','Ğ':'g','ğ':'g','Ü':'u','ü':'u','Ö':'o','ö':'o','Ç':'c','ç':'c','Â':'a','â':'a','Î':'i','î':'i','Û':'u','û':'u'};
const trl = s => String(s ?? '').replace(/[İIıŞşĞğÜüÖöÇçÂâÎîÛû]/g, c => TRM[c]).toLowerCase();
const keyName = s => trl(s).replace(/[^a-z0-9]/g, '');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = (s, el = document) => el.querySelector(s);
const NF0 = new Intl.NumberFormat('tr-TR', {maximumFractionDigits: 0});
const NF1 = new Intl.NumberFormat('tr-TR', {maximumFractionDigits: 1, minimumFractionDigits: 1});
const fmtN = v => v == null || isNaN(v) ? '–' : NF0.format(v);
const fmtP = v => v == null || isNaN(v) || !isFinite(v) ? '–' : (v >= 0 ? '+' : '') + NF1.format(v * 100) + '%';
const fmtPct = v => v == null || isNaN(v) ? '–' : NF1.format(v * 100) + '%';
function fmtTL(v) { if (v == null || isNaN(v)) return '–'; const a = Math.abs(v);
  if (a >= 1e9) return NF1.format(v / 1e9) + ' mlr TL'; if (a >= 1e6) return NF0.format(v / 1e6) + ' mn TL'; return NF0.format(v) + ' TL'; }
// SVG ikonlar (tek çizgi kalınlığı; karakter/emoji yerine)
const IC = {x: '<svg class="ic sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  ok: '<svg class="ic sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  star: '<svg class="ic sm" viewBox="0 0 24 24" aria-hidden="true" style="fill:currentColor;stroke:none"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
  flag: '<svg class="ic sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>',
  link: '<svg class="ic sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  yenile: '<svg class="ic sm" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg>'};
// Ekran başındaki "Nasıl kullanılır?" kutusu (kapalı gelir; tıklayınca adımlar açılır)
const nasilKutusu = (adimlar, baslik = 'Nasıl kullanılır?') => `<details class="nasil noprint"><summary>${baslik} (${adimlar.length} adım)</summary><ol>${adimlar.map(a => `<li>${a}</li>`).join('')}</ol></details>`;
const fmtUSD = v => v == null || isNaN(v) ? '–' : (Math.abs(v) >= 1e6 ? NF1.format(v / 1e6) + ' mlr $' : NF0.format(v / 1e3) + ' mn $'); // ihracat bin $
const cagr = (a, b, n) => (a > 0 && b > 0 && n > 0) ? Math.pow(b / a, 1 / n) - 1 : null;
const sum = arr => arr.reduce((s, x) => s + (x || 0), 0);
function toast(msg, ms = 3500) { const t = $('#toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(t._h); t._h = setTimeout(() => t.style.display = 'none', ms); }
const LISTNAME = ['ISO 500', 'İkinci 500', 'Diğer listeler'];
// Boş durum: ne olduğunu ve nasıl doldurulacağını anlatır
const bosDurum = (baslik, metin, git, dugme) => `<div class="bos"><div class="bos-ic"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h10M4 17h7"/></svg></div><h3>${baslik}</h3><p>${metin}</p>${git ? `<button class="b pri" data-go="${git}">${dugme}</button>` : ''}</div>`;

// ---------- kalıcı depolama (IndexedDB) ----------
const IDB = {
  db: null,
  open() { return new Promise((res) => { try { const r = indexedDB.open('mid-market-tool', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => { this.db = r.result; res(true); }; r.onerror = () => res(false); } catch (e) { res(false); } }); },
  get(k) { return new Promise(res => { if (!this.db) return res(undefined); const q = this.db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); }); },
  set(k, v) { return new Promise(res => { if (!this.db) return res(false); const tx = this.db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => res(true); tx.onerror = () => res(false); }); },
  del(k) { return new Promise(res => { if (!this.db) return res(false); const tx = this.db.transaction('kv', 'readwrite'); tx.objectStore('kv').delete(k); tx.oncomplete = () => res(true); }); }
};

// ---------- durum ----------
const S = {
  isoExtra: [],      // kullanıcının yüklediği İSO satırları (yeni yıllar)
  isoFiles: [],      // yüklenen İSO dosyaları meta
  creds: [],         // engagement kayıtları
  extra: {}, extraV: 0, // firma ek bilgileri: {fid: {kurulus, aile, grup, not}}
  ov: {},            // elle düzenlemeler: {fid: {sek, alt, ofis, ey, partner, hedef, haric, not}}
  ayar: {},          // tasnif ayarları (NACE, liderler, il→ofis, çekirdek bölge, partner listesi)
  sel: new Set(),    // toplu düzenleme seçimi
  log: [], user: '', // değişiklik günlüğü ve kullanıcı adı (ortak çalışma)
  credFiles: [],     // yüklenen cred dosyaları meta
  credHam: [],       // credential Excel sayfalarının ham hali (tüm sütunlar): {dosya, sayfa, kat, basliklar, satirlar}
  dict: {},          // eşleştirme kararları: clientKey -> {st:'onay'|'red'|'isodisi', fid, rej:[], at}
  rows: [], firms: new Map(), years: [], hidden: [],
  clients: [], clientRes: new Map(), firmEY: new Map(), firmOpp: new Map(),
  gor: {gizli: [], ozetGizli: [], sl: null, partner: false}, // sayfa görünürlüğü (bu bilgisayara özel)
  ui: {tab: 'giris', year: null, base: null, list: 'all', metric: 'n', il: null, sort: {}, mfilter: 'inceleme', opp: 'ihtiyac', tema: 'surdurulebilirlik', seviye: 'Orta'}
};

// ---------- İSO veri modeli ----------
const F = ISO_BASE.fields;
const fi = Object.fromEntries(F.map((f, i) => [f, i]));
function rowObj(a) { const o = {}; F.forEach((f, i) => o[f] = a[i]); return o; }

function buildModel() {
  // yüklenen bir (liste, yıl) gömülü veriyi tamamen değiştirir
  const over = new Set(S.isoExtra.map(r => r.l + '|' + r.y));
  const base = ISO_BASE.rows.map(rowObj).filter(r => !over.has(r.l + '|' + r.y));
  base.forEach(r => r.origin = 'gömülü');
  S.rows = base.concat(S.isoExtra);
  S.years = [...new Set(S.rows.map(r => r.y))].sort();
  if (!S.ui.year || !S.years.includes(S.ui.year)) S.ui.year = S.years[S.years.length - 1];
  if (!S.ui.base || !S.years.includes(S.ui.base)) S.ui.base = S.years[0];
  S.firms = new Map();
  for (const r of S.rows) {
    if (r._ilOrj === undefined) r._ilOrj = r.il ?? null; const oi = S.ov[r.id] && S.ov[r.id].il; r.il = oi || r._ilOrj; // elle il düzeltmesi
    r.cr = r.rk + (r.l === 1 ? 500 : 0); // birleşik sıra
    if (String(r.id).startsWith('G')) continue;
    let f = S.firms.get(r.id);
    if (!f) { f = {id: r.id, by: {}, names: []}; S.firms.set(r.id, f); }
    f.by[r.y] = r;
  }
  for (const f of S.firms.values()) {
    const ys = Object.keys(f.by).map(Number).sort();
    const last = f.by[ys[ys.length - 1]];
    f.lastY = ys[ys.length - 1]; f.ys = ys;
    f.name = last.nm; f.il = last.il || ys.map(y => f.by[y].il).filter(Boolean).pop() || null;
    f.ilce = last.ilce; f.isic = last.isic || '—'; f.nace = last.nace; f.oda = last.oda; f.web = last.web;
    f.names = [...new Set(ys.map(y => f.by[y].nm))];
    f.own = (last.kamu >= 50) ? 'Kamu' : (last.yab > 0 ? 'Yabancı ortaklı' : 'Yerli özel');
    f.halka = last.halka > 0;
    const es = eySektor(f.name, f.isic, f.nace, f.own); f.eySek = es.sek; f.eyAlt = es.alt; f.eyLider = es.lider; f.eyKay = es.kay; f.kamuK = es.kamu;
    f.bolge = MAPREG[f.il] || ''; f.bolgeG = bolgeGrubu(f.il, f.ilce); f.ofis = eyOfis(f.il);
    applyOv(f);
    f.tqSek = tqSektor(f.name, f.isic, f.nace); f.ihrTuru = 'Mal ihracatı';
    if (S.gor && S.gor.sekSis === 'tq') { f.eySekEY = f.eySek; f.eyAltEY = f.eyAlt; f.eySek = f.tqSek; f.eyAlt = f.isic; f.eyLider = ''; }
    f.lastNs = last.ns;
  }
  buildMatcher();
  if (typeof hariciEkle === 'function') hariciEkle(); // hizmet ve İSO dışı firmalar (12m_hizmet.js)
}


// ---------- Turquality / ihracat sektörü (kurallar js/turquality_sektorleri.js) ----------
function tqSektor(name, isic, nace) {
  if (typeof TQ_SEKTOR === 'undefined') return 'Sınıflandırılmamış';
  const n = trl(name); for (const [ifade, sek] of TQ_SEKTOR.mal.isim) if (n.includes(trl(ifade))) return sek;
  if (isic && TQ_SEKTOR.mal.isic[isic]) return TQ_SEKTOR.mal.isic[isic];
  const m = String(nace ?? '').match(/(\d+)/), k = m ? m[1].padStart(2, '0') : null; return (k && TQ_SEKTOR.mal.nace[k]) || 'Sınıflandırılmamış';
}
const sekSisAd = () => S.gor && S.gor.sekSis === 'tq' ? 'Turquality sektörü' : 'EY sektörü';

// ---------- EY sektör tasnifi ve bölge (kurallar js/sektor_tasnifi.js) ----------
function eySektor(name, isic, nace, own) {
  const m = String(nace ?? '').match(/(\d+)/), k = m ? m[1].padStart(2, '0') : null;
  let sek = 'Sınıflandırılmamış', alt = '', kay = 'yok';
  if (k && SEKTOR.nace[k]) { [sek, alt] = SEKTOR.nace[k]; kay = 'NACE ' + k; }
  for (const [ifade, s2, a2] of SEKTOR.isicKural) if (trl(isic).includes(trl(ifade))) { sek = s2; alt = a2; kay = 'İSO sektörü: ' + ifade; }
  for (const kr of SEKTOR.isimKural) { const [ifade, s2, a2, izin] = kr; if (trl(name).includes(trl(ifade)) && (!izin || izin.includes(k))) { sek = s2; alt = a2; kay = 'Firma adı: ' + ifade; } }
  return {sek, alt, lider: SEKTOR.liderler[sek] || '', kay, kamu: own === 'Kamu'};
}
const MAPREG = {}; // il → coğrafi bölge (init'te doldurulur)
const MAPREG_BASE = {}; // il → resmi coğrafi bölge (harita verisi); Ayarlar ▸ İl eşleştirmesi ile değiştirilebilir
const GRUP_VARS = ['Çekirdek Marmara', 'Diğer bölgeler'];
const grupListesi = () => [...new Set([...GRUP_VARS, ...((S.ayar && S.ayar.gruplar) || []), ...Object.values((S.ayar && S.ayar.ilGrup) || {})])];
const bolgeListesi = () => [...new Set([...Object.values(MAPREG_BASE), ...Object.values((S.ayar && S.ayar.ilBolge) || {})])].filter(Boolean).sort((a, b) => a.localeCompare(b, 'tr'));
function bolgeUygula() { for (const k of Object.keys(MAPREG)) delete MAPREG[k]; Object.assign(MAPREG, MAPREG_BASE, (S.ayar && S.ayar.ilBolge) || {}); }
function bolgeGrubuVars(il, ilce) { const c = SEKTOR.cekirdek; if (c.iller.includes(il)) return 'Çekirdek Marmara';
  if (c.ilceler[il] && ilce && c.ilceler[il].map(trl).includes(trl(ilce))) return 'Çekirdek Marmara'; return 'Diğer bölgeler'; }
function bolgeGrubu(il, ilce) { const g = S.ayar && S.ayar.ilGrup && S.ayar.ilGrup[il]; return g || bolgeGrubuVars(il, ilce); }
function eyOfis(il) { const o = SEKTOR.ofis; return o.ilIstisna[il] || o.varsayilanBolge[MAPREG[il]] || 'Belirsiz'; }

// ---------- İSO dosyası yükleme (yeni yıl) ----------
const ISO_HDR = {
  'genelsirano': 'rk', 'genelsiranooncekiyil': 'prk', 'kurulusadi': 'nm', 'yil': 'y', 'il': 'il', 'ilce': 'ilce',
  'isicsektortanimi': 'isic', 'nacekodu': 'nace', 'baglioldugoda': 'oda', 'webadresi': 'web',
  'netsatislartl': 'ns', 'uretimdensatislarnettl': 'ps', 'brutkatmadegertl': 'bkd', 'ozkaynaktl': 'oz', 'aktiftoplamitl': 'akt',
  'donemkarizararivergioncesitl': 'vok', 'favoktl': 'favok', 'ihracatbin': 'ihr', 'ucretlecalisanlarortalamasikisi': 'emp',
  'sermayepayikamu': 'kamu', 'sermayepayiyabanci': 'yab', 'sermayepayihalkaacik': 'halka'
};
const ODA_IL = {'Ege Bölgesi': 'İzmir', 'Dörtyol': 'Hatay', 'Ünye': 'Ordu', 'İnegöl': 'Bursa', 'Çorlu': 'Tekirdağ', 'Lüleburgaz': 'Kırklareli', 'Orhangazi': 'Bursa', 'Çerkezköy': 'Tekirdağ', 'Kadirli': 'Osmaniye',
  // ilçe ticaret ve sanayi odaları → bağlı il
  'Bor': 'Niğde', 'Bozüyük': 'Bilecik', 'Karacabey': 'Bursa', 'Gemlik': 'Bursa', 'Afşin': 'Kahramanmaraş', 'Tarsus': 'Mersin', 'Vezirköprü': 'Samsun', 'Suluova': 'Amasya',
  'Bucak': 'Burdur', 'Çarşamba': 'Samsun', 'Çayeli': 'Rize', 'Çaycuma': 'Zonguldak', 'Salihli': 'Manisa', 'Yenişehir (Bursa)': 'Bursa', 'Ereğli (Konya)': 'Konya', 'İskenderun': 'Hatay',
  'Akhisar': 'Manisa', 'Milas': 'Muğla', 'Tavşanlı': 'Kütahya', 'Akyazı': 'Sakarya', 'Silifke': 'Mersin', 'Kdz. Ereğli': 'Zonguldak', 'Zile': 'Tokat', 'Mustafakemalpaşa': 'Bursa', 'Sungurlu': 'Çorum',
  'Turgutlu': 'Manisa', 'Nazilli': 'Aydın', 'Söke': 'Aydın', 'Ödemiş': 'İzmir', 'Torbalı': 'İzmir', 'Elbistan': 'Kahramanmaraş', 'Ceyhan': 'Adana', 'Kozan': 'Adana', 'Erdemli': 'Mersin', 'Fethiye': 'Muğla', 'Alanya': 'Antalya', 'Manavgat': 'Antalya', 'Biga': 'Çanakkale', 'Bandırma': 'Balıkesir', 'Edremit': 'Balıkesir', 'Gönen': 'Balıkesir', 'Bafra': 'Samsun', 'Ünye ': 'Ordu', 'Fatsa': 'Ordu', 'Hendek': 'Sakarya', 'Ereğli': 'Zonguldak', 'İMEAK Deniz': 'İstanbul'};
let MAPKEY = {};
function ilFromText(s) { const k = keyName(s); return MAPKEY[k] || null; }
function ilFromOda(o) { if (!o || o === 'Kamu') return null; o = String(o).replace(' Ticaret ve Sanayi Odası', '').replace(' Sanayi Odası', '').trim(); return ilFromText(ODA_IL[o] || o); }
const numv = v => { if (v == null || v === '' || v === '-') return null; const n = typeof v === 'number' ? v : Number(String(v).replace(/\./g, '').replace(',', '.')); return isNaN(n) ? null : n; };

async function loadIsoFile(file) {
  const wb = XLSX.read(await file.arrayBuffer(), {type: 'array'});
  const sn = wb.SheetNames[0];
  const aoa = XLSX.utils.sheet_to_json(wb.Sheets[sn], {header: 1, raw: true, defval: null});
  const hi = aoa.findIndex(r => r && r.some(c => keyName(c) === 'kurulusadi'));
  if (hi < 0) throw new Error('"Kuruluş Adı" başlığı bulunamadı. Dosya İSO formatında olmalı.');
  const hdr = aoa[hi].map(c => { const k = keyName(c); for (const [p, f] of Object.entries(ISO_HDR)) if (k === p || (p === 'ihracatbin' && k.startsWith('ihracatbin'))) return f; return null; });
  const tag = trl(sn + ' ' + file.name);
  const l = /ikinci|2\.?500/.test(tag.replace(/\s/g, '')) || /ikinci/.test(tag) ? 1 : 0;
  // mevcut firmalar için isim ve sıra indeksleri
  const byName = new Map(), byRank = new Map();
  for (const r of S.rows) { if (!String(r.id).startsWith('G')) byName.set(keyName(r.nm), r.id); byRank.set(r.l + '|' + r.y + '|' + r.rk, r.id); }
  const out = []; let yr = null;
  for (let i = hi + 1; i < aoa.length; i++) {
    const a = aoa[i]; if (!a) continue;
    const o = {}; hdr.forEach((f, j) => { if (f) o[f] = a[j]; });
    const rk = numv(o.rk); if (!rk || !o.nm || /genel toplam/i.test(String(o.nm))) continue;
    const y = numv(o.y); if (!y) continue; yr = y;
    const nm = String(o.nm).trim(), prk = numv(o.prk);
    let id;
    if (nm === '-') id = 'G-' + y + '-' + l + '-' + rk;
    else id = byName.get(keyName(nm)) || (prk ? byRank.get(l + '|' + (y - 1) + '|' + prk) : null);
    if (id && String(id).startsWith('G')) id = null;
    if (!id) id = 'N' + y + '-' + l + '-' + rk;
    let il = o.il ? ilFromText(o.il) : null, ilsrc = 0;
    if (!il) { il = ilFromOda(o.oda); ilsrc = 2; }
    const rec = {id, y, l, rk, prk, nm, il, ilsrc, ilce: o.ilce && o.ilce !== '-' ? String(o.ilce) : null,
      isic: o.isic && o.isic !== '-' ? String(o.isic).trim() : null, nace: o.nace != null && o.nace !== '-' ? String(o.nace).replace('.0', '') : null,
      oda: o.oda || null, web: o.web && o.web !== '-' ? String(o.web) : null, origin: 'yüklendi',
      src: `${file.name} · sıra ${rk}`};
    for (const f of ['ns', 'ps', 'bkd', 'oz', 'akt', 'vok', 'favok', 'ihr', 'emp', 'kamu', 'yab', 'halka']) rec[f] = numv(o[f]);
    out.push(rec);
  }
  if (!out.length) throw new Error('Dosyada geçerli firma satırı bulunamadı.');
  const y = yr;
  // ilçe/il eksikse önceki yıllardan doldur
  for (const r of out) if (!r.il && S.firms.get(r.id)) { r.il = S.firms.get(r.id).il; r.ilsrc = 1; }
  S.isoExtra = S.isoExtra.filter(r => !(r.l === l && r.y === y)).concat(out);
  S.isoFiles = S.isoFiles.filter(m => !(m.l === l && m.y === y)).concat([{name: file.name, l, y, n: out.length, at: new Date().toISOString(),
    linked: out.filter(r => !String(r.id).startsWith('N') && !String(r.id).startsWith('G')).length}]);
  await IDB.set('isoExtra', S.isoExtra); await IDB.set('isoFiles', S.isoFiles);
  S.ui.year = null; buildModel(); recomputeMatches();
  return {l, y, n: out.length, linked: S.isoFiles[S.isoFiles.length - 1].linked};
}
