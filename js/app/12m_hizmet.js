/* Mid Market Tool — 12m_hizmet.js
   HİZMET VE DİĞER FİRMALAR KATMANI
   İSO listelerinde olmayan firmalar (oteller, hastaneler, vakıf üniversiteleri, bilişim, lojistik, perakende, enerji, finans…)
   iki yerden gelir:
     1) Kurum / firma listesi yükleme (12i_kurumlar.js): Fortune 500 Türkiye, Capital 500, Bilişim 500, HİB, KAP finansalları,
        KTB / YÖK / Sağlık Bakanlığı listeleri vb. Excel/CSV olarak yüklenir.
     2) Toplayıcı veri dosyası data/katman_firmalar.js (varsa): global KATMAN_FIRMALAR = {ad, guncelleme, kaynaklar, kayitlar}.
   İSO firmasıyla eşleşen kayıt yeni firma olmaz; o firmanın kartına "Diğer kaynaklar" olarak eklenir (çift sayım yok).
   Eşleşmeyenler "Diğer listeler" (l = 2) satırları olarak modele girer: Firmalar, Harita, Mid market tanımı, Odak puanı
   ve diğer sayfalar bunları İSO firmaları gibi görür. Üst çubuktaki Kapsam seçimi (Tümü / Sanayi / Hizmet) süzer. */
// Çalışan sayısı akla yatkın mı? PDF/OCR kaynaklı listelerde sütun kayması milyonlarca çalışan gösterebiliyor (ör. Capital 500).
// Türkiye'nin en büyük işvereni ~100 bin kişi; 250 binin üstü okuma hatası sayılır.
// Ayrıca çalışan başına ciro 100 bin TL'nin altındaysa (asgari ücretin altında) çalışan sayısı yanlış okunmuştur.
const calisanMakul = (v, ciro) => (v == null || !(v > 0) || v > 250000 || (ciro > 0 && v > 1000 && ciro / v < 1e5)) ? null : v;
'use strict';

const HZ = {eslesen: 0, yeni: 0, hizmet: 0, kaynaklar: []};
const HZ_HIZMET_DISI = new Set(['Sanayi (İSO dışı)', 'Sanayi odası üyesi']);
const hizmetMi = tur => !HZ_HIZMET_DISI.has(tur);
const HZ_EY = {'Otel / konaklama': 'Gayrimenkul, Turizm ve İnşaat', 'Seyahat / tur operatörü': 'Gayrimenkul, Turizm ve İnşaat', 'Hastane / sağlık': 'Sağlık ve Yaşam Bilimleri', 'Özel üniversite / eğitim': 'Kamu ve Sosyal Sektör',
  'Bilişim / yazılım': 'Teknoloji, Medya ve Telekom', 'Lojistik / taşımacılık': 'İleri Üretim, Otomotiv ve Mobilite', 'Ticaret / perakende': 'Tüketici Ürünleri ve Perakende',
  'İnşaat / müteahhitlik': 'Gayrimenkul, Turizm ve İnşaat', 'Enerji / altyapı hizmeti': 'Enerji ve Kaynaklar', 'Finans / sigorta': 'Finansal Hizmetler', 'Holding / yatırım': 'Holding / çok sektörlü'};
// Sektör metni veya unvandan tür tahmini (ilk eşleşen kural)
const HZ_KURAL = [
  [/elektrik.?elek|beyaz esya|enerji uretim/, 'Sanayi (İSO dışı)'],
  [/otel|hotel|resort|konaklama|termal|tatil koy/, 'Otel / konaklama'],
  [/seyahat|acente|tur operat|servis turistik|odeon turizm|ekim turizm|gezinomi|jolly|etstur|ets ersoy/, 'Seyahat / tur operatörü'],
  [/hastane|saglik|medikal|medical|tip merkez|klinik|hospital/, 'Hastane / sağlık'],
  [/universite|egitim|okul|kolej|akademi/, 'Özel üniversite / eğitim'],
  [/bilisim|yazilim|software|teknoloji|telekom|iletisim|bilgisayar|veri merkez|internet|medya|yayin/, 'Bilişim / yazılım'],
  [/lojistik|tasima|tasimacilik|kargo|nakliyat|havayol|hava yol|denizcilik|liman|ulastirma|transport/, 'Lojistik / taşımacılık'],
  [/insaat|muteahhit|taahhut|gayrimenkul|yapi\b|construction/, 'İnşaat / müteahhitlik'],
  [/elektrik dagitim|enerji|dogalgaz|dogal gaz|akaryakit|elektrik toptan|elektrik perakende/, 'Enerji / altyapı hizmeti'],
  [/banka|bank\b|sigorta|finans|leasing|faktoring|katilim|yatirim menkul|emeklilik/, 'Finans / sigorta'],
  [/holding/, 'Holding / yatırım'],
  [/perakende|market|magaza|ticaret|toptan|dagitim|e-ticaret|retail|otomotiv pazarlama/, 'Ticaret / perakende'],
  [/turizm tasimacilik|personel tasima|servis ticaret/, 'Lojistik / taşımacılık'],
  [/sanayi|uretim|imalat|fabrika|tekstil|konfeksiyon|gida|icecek|kimya|metal|celik|makine|plastik|otomotiv|ilac|tutun|cimento|gubre|lastik|kagit|ambalaj|cam|mobilya|maden|kuyum|tarim|savunma|insaat malzeme|seramik|elektronik|kablo|beyaz/, 'Sanayi (İSO dışı)'],
  [/turizm|tatil/, 'Otel / konaklama']   // yalnız "turizm" geçen unvan: başka faaliyet kelimesi yoksa konaklama say
];
function hzTurTahmin(ad, sektor) {
  const a = ad ? trl(ad) : ''; // unvan açıkça otel/acente diyorsa genel sektör metninden önce gelir
  if (/otel|hotel|resort|konaklama/.test(a)) return 'Otel / konaklama';
  if (/seyahat|acente|tur operat|servis turistik|odeon turizm|ekim turizm|gezinomi|jolly|etstur|ets ersoy/.test(a)) return 'Seyahat / tur operatörü';
  if (/turizm tasimacilik|personel tasima/.test(a)) return 'Lojistik / taşımacılık';
  for (const metin of [sektor, ad]) { if (!metin) continue; const t = trl(metin); for (const [re, tur] of HZ_KURAL) if (re.test(t)) return tur; }
  return null;
}
function hzTqSektor(tur, ad, sektor) {
  if (tur === 'Sanayi (İSO dışı)' || tur === 'Sanayi odası üyesi') return tqSektor(ad, sektor, null);
  const m = {'Bilişim / yazılım': 'Bilişim ve yazılım', 'Lojistik / taşımacılık': 'Lojistik ve taşımacılık', 'İnşaat / müteahhitlik': 'Yurt dışı müteahhitlik, mühendislik ve mimarlık'};
  return m[tur] || (TQ_SEKTOR.kurumTur && TQ_SEKTOR.kurumTur[tur]) || 'Diğer hizmetler';
}

// Kurum katmanı + toplayıcı dosyası → tek tip kayıt listesi (kayıt nesneleri yerinde işaretlenir: _isoFid)
function hariciKayitlar() {
  const out = katmanAcik('elle') ? [...KR.list] : [];
  if (typeof KATMAN_FIRMALAR !== 'undefined' && KATMAN_FIRMALAR && Array.isArray(KATMAN_FIRMALAR.kayitlar)) {
    const m = new Map();
    for (const x of KATMAN_FIRMALAR.kayitlar) { if (!x.ad || !katmanAcik('src:' + (x.kaynak || 'Toplayıcı'))) continue;
      const id = 'D' + (x.vkn ? keyName(x.vkn) : keyName(x.ad).slice(0, 40) + '-' + keyName(x.il || ''));
      let k = m.get(id); if (!k) { k = {id, ad: x.ad, il: x.il || null, ilce: x.ilce || null, oda: x.oda || null, sektor: x.sektor || null, vkn: x.vkn || null, kod: x.kod || null, web: x.web || null,
        tur: x.tur || hzTurTahmin(x.ad, x.sektor) || 'Diğer hizmet', kaynak: x.kaynak || KATMAN_FIRMALAR.ad || 'Toplayıcı', yillar: {}, _dosya: true}; m.set(id, k); }
      const y = +x.yil; if (!y) continue; const v = k.yillar[y] || (k.yillar[y] = {});
      for (const f of KR_FIN) if (x[f] != null && v[f] == null) v[f] = +x[f]; v.kaynak = v.kaynak ? (v.kaynak.includes(x.kaynak) ? v.kaynak : v.kaynak + ' · ' + x.kaynak) : x.kaynak;
      if (x.ciroOnceki != null && !(k.yillar[y - 1] && k.yillar[y - 1].ciro != null)) k.yillar[y - 1] = Object.assign(k.yillar[y - 1] || {}, {ciro: +x.ciroOnceki, kaynak: x.kaynak}); }
    out.push(...m.values());
  }
  out.push(...ktbKayitlar());
  return out;
}

// İSO eşleşmesi: kesin eşleşme (AUTO) ya da kısa marka adı ("Ford Otosan" ↔ "Ford Otomotiv Sanayi A.Ş.", "Tüpraş" ↔ "TÜPRAŞ-Türkiye Petrol…"):
// aynı ayırt edici ilk kelime + en az orta benzerlik
const HZ_GENEL = new Set(['turk', 'turkiye', 'anadolu', 'istanbul', 'ankara', 'izmir', 'ege', 'marmara', 'akdeniz', 'karadeniz', 'global', 'mega', 'yeni', 'buyuk', 'ozel', 'grup', 'genel', 'uluslararasi', 'dunya', 'yildiz', 'altin', 'can', 'ak', 'aksa', 'koc', 'sabanci']);
const hzIlkKelime = n => (trl(n).split(/[^a-z0-9]+/).filter(Boolean)[0] || '');
// Kısa marka kuralı yalnız kısa adlı listeler (Capital vb.) için: KAP tam unvan verir, orada "BOSCH FREN" ≠ "Bosch San.",
// "OYAK YATIRIM ORTAKLIĞI" ≠ "OYAK Çimento" olduğundan yalnız kesin eşleşme kabul edilir.
// Ciro teyidi: kaydın bir yıldaki cirosu İSO'daki aynı yılın net satışına yakın mı? (Capital/KAP ciroları İSO'dan biraz farklı olabilir)
function hzCiroYakin(k, f, lo = 0.6, hi = 1.6) {
  const yl = (k && k.yillar) || {}; let n = 0, ok = 0;
  for (const [y, v] of Object.entries(yl)) { const r = f.by[+y]; if (!v || !(v.ciro > 0) || !r || !(r.ns > 0)) continue; n++; const q = v.ciro / r.ns; if (q >= lo && q <= hi) ok++; }
  if (!n && k && k.ciro > 0 && k.yil) { const r = f.by[+k.yil]; if (r && r.ns > 0) { n++; const q = k.ciro / r.ns; if (q >= lo && q <= hi) ok++; } }
  return n ? ok / n >= 0.5 : null; // null: karşılaştırılacak yıl yok
}
function hzIsoEsle(ad, m, k) {
  const tamUnvan = k && (k.kod || /(a\.?\s?ş|a\.?\s?o|t\.?a\.?ş|ltd)\.?\s*$/i.test(String(ad).trim()));
  for (const x of m.slice(0, 3)) { const f = S.firms.get(x.fid); if (!f) continue;
    if (x.score >= AUTO) return x.fid;
    // kısa ad İSO unvanının başında aynen geçiyor ("Türk Traktör" ↔ "Türk Traktör ve Ziraat Makineleri A.Ş.") ve ciro tutuyor
    const cy = hzCiroYakin(k, f);
    if (x.score >= 0.6 && cy === true && (x.full || x.score >= 0.66)) return x.fid;
    if (x.score >= 0.75 && x.full && cy !== false && x.qlen >= 6) return x.fid;
    if (x.score >= 0.5 && hzCiroYakin(k, f, 0.92, 1.08) === true && tokens(ad)[0] && tokens(ad)[0] === tokens(f.name)[0]) return x.fid; // kısaltmalı unvan, ciro neredeyse aynı
    if (tamUnvan) continue;
    const k1 = hzIlkKelime(ad), k2 = hzIlkKelime(f.name);
    if (x.score >= 0.58 && k1.length >= 4 && k1 === k2 && !HZ_GENEL.has(k1)) return x.fid; }
  return null;
}

// Kaynaklar arası aynı firma anahtarı: unvan kökü (genel ekler atılır); kök tek kelimeyse il de eklenir
const HZ_EK = new Set(['ao', 'tao', 'tas', 'ab', 'aas']);
function hzGrupAnahtar(k, ikisi) {
  const w = (typeof dnKok === 'function' ? dnKok(k.ad) : trl(k.ad).split(/[^a-z0-9]+/)).filter(x => x && !HZ_EK.has(x));
  if (!w.length || w.join('').length < 4) return ikisi ? [null, null] : null;
  const a = w.slice(0, 3).join(' ') + (w.length === 1 ? '|' + keyName(k.il || '') : '');
  // yedek anahtar: ayırt edici ilk kelime (≥5 harf, genel değil) + il — "Turkcell" ↔ "TURKCELL İLETİŞİM HİZMETLERİ A.Ş."
  const b = w[0].length >= 5 && !HZ_GENEL.has(w[0]) && k.il ? 'i:' + w[0] + '|' + keyName(k.il) : null;
  return ikisi ? [a, b] : a;
}

function hzBenzerYeni(k, yl, yeni) {
  const t1 = tokens(k.ad).join(' '); if (t1.length < 4) return null;
  for (const e of yeni) { const t2 = tokens(e[0].ad).join(' '); if (!t2) continue;
    const kisa = t1.length <= t2.length ? t1 : t2, uzun = t1.length <= t2.length ? t2 : t1;
    const ad = uzun.startsWith(kisa.split(' ')[0]) && (dice(t1, t2) >= 0.55 || uzun.replace(/ /g, '').startsWith(kisa.replace(/ /g, '')));
    if (!ad) continue; let n = 0, ok = 0;
    for (const [y, v] of Object.entries(yl)) { const w = e[1][y]; if (!v || !w || !(v.ciro > 0) || !(w.ciro > 0)) continue; n++; const q = v.ciro / w.ciro; if (q >= 0.8 && q <= 1.25) ok++; }
    if (n && ok / n >= 0.5) return e; }
  return null;
}
// buildModel() sonunda çağrılır: İSO modeli ve eşleştirici hazırken
function hariciEkle() {
  Object.assign(HZ, {eslesen: 0, yeni: 0, hizmet: 0}); const kay = new Map();
  for (const f of S.firms.values()) delete f.harici;
  const yeni = [], grup = new Map(); // kaynaklar arası tekilleştirme (Capital "Migros" = KAP "MİGROS TİCARET A.Ş.")
  for (const k of hariciKayitlar()) {
    k._isoFid = null; if (!k.ad) continue;
    const ks = k.kaynak || 'Diğer'; const ky = kay.get(ks) || {ad: ks, kayit: 0, eslesen: 0, yeni: 0, yillar: new Set()}; kay.set(ks, ky); ky.kayit++;
    const yl = k.yillar && Object.keys(k.yillar).length ? k.yillar : (k.yil ? {[k.yil]: Object.fromEntries(KR_FIN.filter(f => k[f] != null).map(f => [f, k[f]]))} : {});
    Object.keys(yl).forEach(y => ky.yillar.add(+y));
    const m = matchName(k.ad), fid = hzIsoEsle(k.ad, m, k);
    if (fid) { k._isoFid = fid; const f = S.firms.get(fid); (f.harici || (f.harici = [])).push(k); HZ.eslesen++; ky.eslesen++; continue; }
    if (!Object.keys(yl).length) continue; // yıl/büyüklük bilgisi olmayan kayıt yalnız il görünümünde kalır
    const [gk, gk2] = hzGrupAnahtar(k, true); let g = (gk && grup.get(gk)) || (gk2 && grup.get(gk2));
    if (!g) g = hzBenzerYeni(k, yl, yeni); // "Türk Telekom" (Capital) ↔ "TÜRK TELEKOMÜNİKASYON A.Ş." (KAP): ad benzer + aynı yıl ciro yakın
    if (g) { // aynı firma başka kaynakta: yılları birleştir (önce gelen kaynağın değeri öncelikli)
      g[2].push(k); for (const [y, v] of Object.entries(yl)) { const h = g[1][y] || (g[1][y] = {});
        for (const [f, x] of Object.entries(v)) if (h[f] == null) h[f] = x; else if (f === 'kaynak' && !String(h.kaynak).includes(x)) h.kaynak += ' · ' + x; }
      if (!g[0].sektor && k.sektor) g[0].sektor = k.sektor; if (!g[0].kod && k.kod) g[0].kod = k.kod; continue; }
    const yl2 = JSON.parse(JSON.stringify(yl)), e = [k, yl2, [k]]; yeni.push(e); if (gk) grup.set(gk, e); if (gk2 && !grup.has(gk2)) grup.set(gk2, e); ky.yeni++;
  }
  const rows = [];
  for (const [k, yl, kl] of yeni) {
    const tur = k.tur || 'Diğer hizmet', hz = hizmetMi(tur);
    for (const [y, v] of Object.entries(yl)) {
      if (v.ciro == null && v.calisan == null && v.kapasite == null && v.aktif == null) continue;
      rows.push({id: k.id, y: +y, l: 2, rk: null, prk: null, nm: k.ad, il: k.il || null, ilsrc: 0, ilce: k.ilce || null, isic: k.sektor || tur, nace: null, oda: k.oda || null, web: k.web || null,
        ns: v.ciro ?? null, ps: null, bkd: null, oz: v.ozkaynak ?? null, akt: v.aktif ?? null, vok: v.kar ?? v.net_kar ?? null, favok: v.favok ?? null, ihr: v.ihr != null ? v.ihr / 1e3 : null, emp: calisanMakul(v.calisan, v.ciro),
        kamu: 0, yab: 0, halka: k.kod ? 1 : 0, src: v.kaynak || k.kaynak, origin: 'harici', hz, tur, kap: v.kapasite ?? null, _k: k, _kl: kl});
    }
  }
  // yıl içinde ciroya göre sıra (birleşik sıra 1000+)
  const byY = {}; for (const r of rows) (byY[r.y] || (byY[r.y] = [])).push(r);
  for (const L of Object.values(byY)) { L.sort((a, b) => (b.ns || 0) - (a.ns || 0) || (b.emp || 0) - (a.emp || 0)); L.forEach((r, i) => { r.rk = i + 1; r.cr = 1000 + i + 1; }); }
  for (const r of rows) {
    if (r._ilOrj === undefined) r._ilOrj = r.il; const oi = S.ov[r.id] && S.ov[r.id].il; r.il = oi || r._ilOrj;
    let f = S.firms.get(r.id); if (!f) { f = {id: r.id, by: {}, names: [], harici: r._kl}; S.firms.set(r.id, f); } f.by[r.y] = r;
  }
  S.rows = S.rows.concat(rows);
  const yeniIds = new Set(rows.map(r => r.id));
  for (const id of yeniIds) { const f = S.firms.get(id), ys = Object.keys(f.by).map(Number).sort(), last = f.by[ys[ys.length - 1]], k = last._k;
    Object.assign(f, {ys, lastY: ys[ys.length - 1], name: last.nm, names: [last.nm], il: last.il, ilce: last.ilce, isic: last.isic, nace: null, oda: last.oda, web: last.web,
      own: 'Yerli özel', halka: !!last.halka, hz: last.hz, tur: last.tur, harici: last._kl});
    const es = eySektor(f.name, last.tur === 'Sanayi (İSO dışı)' ? (k.sektor || '') : '', null, f.own);
    f.eySek = HZ_EY[last.tur] || (es.sek !== 'Sınıflandırılmamış' ? es.sek : 'Diğer hizmetler'); f.eyAlt = k.sektor || last.tur; f.eyLider = SEKTOR.liderler[f.eySek] || ''; f.eyKay = 'Tür: ' + last.tur; f.kamuK = false;
    f.bolge = MAPREG[f.il] || ''; f.bolgeG = bolgeGrubu(f.il, f.ilce); f.ofis = eyOfis(f.il);
    applyOv(f);
    f.tqSek = hzTqSektor(last.tur, f.name, k.sektor); f.ihrTuru = f.hz ? 'Hizmet ihracatı' : 'Mal ihracatı';
    if (S.gor && S.gor.sekSis === 'tq') { f.eySekEY = f.eySek; f.eyAltEY = f.eyAlt; f.eySek = f.tqSek; f.eyAlt = last.tur; f.eyLider = ''; }
    f.lastNs = last.ns; HZ.yeni++; if (f.hz) HZ.hizmet++;
  }
  HZ.kaynaklar = [...kay.values()].map(x => Object.assign(x, {yillar: [...x.yillar].sort()})).sort((a, b) => b.kayit - a.kayit);
  if (rows.length) { S.years = [...new Set(S.rows.map(r => r.y))].sort(); buildMatcher(); }
}

// Model yeniden kurulumu (liste yükleme/silme sonrası)
function modelYenile() {
  buildModel(); recomputeMatches(); if (typeof ksEslestir === 'function') ksEslestir();
  if (typeof SEG !== 'undefined') SEG.key = null; if (typeof YC !== 'undefined') YC.key = ''; render();
}

// Firma kartı: diğer kaynaklardaki finansallar
function hariciKarti(fid) {
  const f = S.firms.get(fid); if (!f || !f.harici || !f.harici.length) return '';
  const satir = [];
  for (const k of f.harici) { const yl = k.yillar && Object.keys(k.yillar).length ? k.yillar : (k.yil ? {[k.yil]: k} : {});
    for (const [y, v] of Object.entries(yl).sort((a, b) => b[0] - a[0])) satir.push(`<tr><td>${y}</td><td>${esc(v.kaynak || k.kaynak || '')}</td><td class="n">${fmtTL(v.ciro)}</td><td class="n">${fmtN(v.calisan)}</td><td class="n">${fmtTL(v.favok ?? v.esas_faaliyet_kari)}</td><td class="n">${fmtTL(v.kar)}</td><td class="n">${fmtTL(v.net_kar)}</td><td class="n">${fmtTL(v.aktif)}</td><td class="n">${fmtTL(v.ozkaynak)}</td><td class="n">${v.ihr != null ? fmtN(v.ihr / 1e6) + ' mn $' : '–'}</td></tr>`); }
  const k0 = f.harici[0];
  return `<div class="card" style="margin-top:12px"><h3>Diğer kaynaklar <small>${f.harici.length} kayıt${k0.tur ? ' · ' + esc(k0.tur) : ''}${k0.sektor ? ' · ' + esc(k0.sektor) : ''}</small></h3>
    ${satir.length ? `<div class="scroll"><table class="t"><thead><tr><th>Yıl</th><th>Kaynak</th><th class="n">Ciro</th><th class="n">Çalışan</th><th class="n" title="FAVÖK; yoksa esas faaliyet kârı (KAP)">FAVÖK / EFK</th><th class="n">Vergi öncesi kâr</th><th class="n">Net kâr</th><th class="n">Aktif</th><th class="n">Özkaynak</th><th class="n">İhracat</th></tr></thead><tbody>${satir.join('')}</tbody></table></div>` : '<p class="muted small">Bu kayıtlarda finansal veri yok.</p>'}</div>`;
}

// ---------- Elle yükleme: toplayıcı dosyası ve KAP denetçi listesi ----------
// GitHub'dan indirilen data/katman_firmalar.js (ya da .json) dosyası depoyu çekmeden yüklenebilir; daha yeni olan kullanılır.
async function hzYukle() {
  const kf = await IDB.get('katmanFirmalarElle');
  if (kf && typeof KATMAN_FIRMALAR !== 'undefined' && (kf.guncelleme || '') > (KATMAN_FIRMALAR.guncelleme || '')) Object.assign(KATMAN_FIRMALAR, kf, {_elle: true});
  const dn = await IDB.get('denetimElle'); if (dn && dn.length) dnElleUygula(dn);
}
async function toplayiciDosyaOku(file) {
  const t = await file.text(), m = t.match(/=\s*(\{[\s\S]*\})\s*;?\s*$/) || t.match(/^\s*(\{[\s\S]*\})\s*$/);
  if (!m) throw new Error('Dosyada KATMAN_FIRMALAR verisi bulunamadı (katman_firmalar.js ya da .json bekleniyor).');
  const d = JSON.parse(m[1]); if (!Array.isArray(d.kayitlar)) throw new Error('"kayitlar" listesi yok.');
  d.guncelleme = d.guncelleme || new Date().toISOString().slice(0, 10);
  await IDB.set('katmanFirmalarElle', d); Object.assign(KATMAN_FIRMALAR, d, {_elle: true}); return d.kayitlar.length;
}
const DN_GRUP_RE = [['EY', /^G[ÜU]NEY BA[ĞG]IMSIZ|ERNST/], ['Deloitte', /^DRT BA[ĞG]IMSIZ|DELOITTE/], ['PwC', /^PWC|PRICEWATERHOUSE/], ['KPMG', /^KPMG|AK[İI]S BA[ĞG]IMSIZ/], ['BDO', /^BDO /],
  ['Grant Thornton', /GRANT THORNTON/], ['Mazars', /MAZARS|FORV[İI]S/], ['Baker Tilly', /BAKER T[İI]LLY/], ['PKF', /^PKF /], ['RSM', /^RSM /], ['Crowe', /CROWE|HSY DANI/], ['Nexia', /NEX[İI]A/]];
const dnGrup = d => { const u = String(d || '').toLocaleUpperCase('tr'); for (const [g, re] of DN_GRUP_RE) if (re.test(u)) return g; return u ? 'Diğer' : ''; };
function dnElleUygula(L) {
  if (typeof KATMAN_DENETIM === 'undefined' || !KATMAN_DENETIM) return; const K = KATMAN_DENETIM;
  K._orj = K._orj || K.kayitlar.slice(); const al = K.alanlar;
  const satir = r => al.map(f => ({kod: r.kod, ad: r.ad, il: r.il, denetci: r.denetci, denetci_grup: dnGrup(r.denetci), uye_turu: 'Elle', yil: r.yil, kaynak_url: r.kaynak || 'Elle yükleme', guncelleme: r.at})[f] ?? null);
  K.kayitlar = K._orj.concat(L.map(satir));
  if (typeof DN !== 'undefined') { DN.hazir = false; DN.adIdx = null; }
}
async function dnDosyaOku(file) {
  const wb = /\.(csv|txt)$/i.test(file.name) ? XLSX.read((await file.text()).replace(/^﻿/, ''), {type: 'string'}) : XLSX.read(await file.arrayBuffer(), {type: 'array'});
  const SUT = {kod: ['kod', 'borsakodu', 'hisse', 'hissekodu'], ad: ['sirket', 'unvan', 'sirketunvani', 'firma', 'firmaadi', 'ad'], il: ['il', 'sehir'], denetci: ['denetci', 'denetimkurulusu', 'bagimsizdenetimkurulusu', 'denetcifirma'], yil: ['yil', 'donem']};
  const out = [];
  for (const sn of wb.SheetNames) { const aoa = XLSX.utils.sheet_to_json(wb.Sheets[sn], {header: 1, raw: false, defval: null});
    const hi = aoa.findIndex(r => r && r.some(c => SUT.denetci.includes(keyName(c)))); if (hi < 0) continue;
    const map = aoa[hi].map(c => { const k = keyName(c); for (const [f, a] of Object.entries(SUT)) if (a.includes(k)) return f; return null; });
    for (const a of aoa.slice(hi + 1)) { if (!a) continue; const o = {}; map.forEach((f, j) => { if (f && a[j] != null && a[j] !== '') o[f] = String(a[j]).trim(); });
      if (!o.ad || !o.denetci) continue; out.push({kod: o.kod || ('E' + keyName(o.ad).slice(0, 12)).toUpperCase(), ad: o.ad, il: o.il || null, denetci: o.denetci, yil: +o.yil || new Date().getFullYear(), kaynak: file.name, at: new Date().toISOString()}); } }
  if (!out.length) throw new Error('"Şirket" ve "Denetçi" (ya da Denetim kuruluşu) sütunları bulunamadı.');
  const eski = ((await IDB.get('denetimElle')) || []).filter(r => r.kaynak !== file.name), L = eski.concat(out);
  await IDB.set('denetimElle', L); dnElleUygula(L); return out.length;
}
function dnSablonIndir() {
  const ws = XLSX.utils.aoa_to_sheet([['Borsa kodu', 'Şirket', 'İl', 'Denetçi', 'Yıl'], ['', 'Örnek Otelcilik A.Ş.', 'Antalya', 'Güney Bağımsız Denetim ve SMMM A.Ş.', 2025]]);
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Denetçiler'); XLSX.writeFile(wb, 'Mid_Market_denetci_sablonu.xlsx');
}
function hzListeSablonIndir() {
  const ws = XLSX.utils.aoa_to_sheet([['Firma adı', 'Sektör', 'İl', 'Yıl', 'Ciro (TL)', 'Önceki yıl ciro', 'Çalışan', 'FAVÖK', 'Net kâr', 'Aktif', 'Özkaynak', 'İhracat (USD)', 'VKN', 'Borsa kodu', 'Kaynak'],
    ['Örnek Bilişim A.Ş.', 'Bilişim', 'İstanbul', 2025, 3100000000, 2000000000, 640, 700000000, 400000000, 2500000000, 1400000000, 12000000, '', '', 'Bilişim 500']]);
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Firmalar'); XLSX.writeFile(wb, 'Mid_Market_firma_listesi_sablonu.xlsx');
}
// Tek dosya seçici: tür → okuyucu
async function hzDosyaSec(tur) {
  const inp = Object.assign(document.createElement('input'), {type: 'file', accept: tur === 'toplayici' ? '.js,.json' : '.xlsx,.xls,.csv', multiple: tur === 'iso' || tur === 'cred'});
  inp.onchange = async () => {
    for (const f of inp.files) { try {
      if (tur === 'iso') { const r = await loadIsoFile(f); toast(`${f.name}: ${LISTNAME[r.l]} ${r.y} · ${fmtN(r.n)} firma`, 6000); }
      else if (tur === 'cred') { const r = await loadCredFile(f); toast(`${f.name}: ${fmtN(r.n)} satır credential`, 6000); }
      else if (tur === 'toplayici') { const n = await toplayiciDosyaOku(f); toast(`${fmtN(n)} kayıt toplayıcı verisi yüklendi.`); }
      else if (tur === 'denetim') { const n = await dnDosyaOku(f); toast(`${fmtN(n)} şirket–denetçi kaydı yüklendi.`); }
    } catch (e) { toast('Yüklenemedi: ' + e.message, 7000); } }
    modelYenile();
  };
  inp.click();
}

// Veri katmanları sayfası: her katman, kaynağı ve elle yükleme yolu
function renderKatmanlar() {
  const isoN = new Set(S.rows.filter(r => r.l !== 2).map(r => r.id)).size, isoY = [...new Set(S.rows.filter(r => r.l !== 2).map(r => r.y))].sort();
  const dn = typeof KATMAN_DENETIM !== 'undefined' && KATMAN_DENETIM ? KATMAN_DENETIM : null, kfd = typeof KATMAN_FIRMALAR !== 'undefined' && KATMAN_FIRMALAR ? KATMAN_FIRMALAR : null;
  const dnElle = dn ? dn.kayitlar.filter(a => a[dn.alanlar.indexOf('uye_turu')] === 'Elle').length : 0;
  const ks = typeof KS !== 'undefined' ? KS : {list: [], dosyalar: []};
  const yk = (t, l, pri) => `<button class="b sm${pri ? ' pri' : ''}" data-hzyukle="${t}">${l}</button>`;
  const kart = (o) => `<div class="card kt-kart${o.genis ? ' kt-genis' : ''}">
    <div class="kt-ust"><div><h3>${o.baslik}</h3><div class="kt-kaynak">${o.kaynak}</div></div>${o.git ? `<button class="b sm" data-go="${o.git[0]}">${o.git[1]}</button>` : ''}</div>
    <div class="kt-sayi">${o.sayi}</div><div class="kt-alt">${o.alt}</div>${o.detay ? `<div class="kt-detay">${o.detay}</div>` : ''}
    <div class="kt-yukle"><span>Elle ekle</span>${o.yukle}</div></div>`;
  $('#view').innerHTML = `<div class="page-head"><div><h2>Veri katmanları</h2><p class="sub">Her kaynak ayrı bir katman; her birine buradan elle dosya ekleyebilirsiniz. İSO firmaları omurga: diğer listelerdeki firmalar İSO'da varsa o firmaya bağlanır, yoksa "Diğer listeler" olarak eklenir. Üst çubuktaki Liste ve Kapsam seçimleri tüm sayfaları süzer.</p></div></div>
  ${katmanPaneli('Katmanları aç / kapat')}${statuPaneli()}
  <div class="kt-grid">
    ${kart({baslik: 'İSO 500 ve İkinci 500', kaynak: 'İstanbul Sanayi Odası · gömülü + yüklenen yıllar', sayi: fmtN(isoN), alt: `sanayi firması · ${isoY[0]}–${isoY[isoY.length - 1]}`, git: ['veri', 'Veri yönetimi'],
      yukle: yk('iso', 'İSO Excel yükle', true)})}
    ${kart({baslik: 'Diğer listeler (hizmet ve İSO dışı)', kaynak: 'Capital 500 (otomatik) · Fortune 500, Bilişim 500, HİB, KAP finansalları (elle)', sayi: fmtN(HZ.yeni), genis: true,
      alt: `yeni firma · ${fmtN(HZ.hizmet)} hizmet · ${fmtN(HZ.eslesen)} kayıt İSO firmasına bağlandı`,
      detay: HZ.kaynaklar.length ? `<table class="t kt-t"><thead><tr><th>Kaynak</th><th class="n">Kayıt</th><th class="n">İSO'ya bağlanan</th><th class="n">Yeni firma</th><th>Yıllar</th></tr></thead><tbody>${HZ.kaynaklar.map(k => `<tr><td>${esc(k.ad)}</td><td class="n">${fmtN(k.kayit)}</td><td class="n">${fmtN(k.eslesen)}</td><td class="n">${fmtN(k.yeni)}</td><td>${k.yillar.join(', ') || '–'}</td></tr>`).join('')}</tbody></table>` : '',
      yukle: `<button class="b sm pri" data-krekle>Firma listesi yükle</button><button class="b sm" data-hzsablon>Şablon</button>`})}
    ${kart({baslik: 'Toplayıcı verisi', kaynak: 'GitHub ▸ Actions ▸ Firma listelerini topla (ayda bir)', sayi: kfd ? fmtN((kfd.kayitlar || []).length) : '–',
      alt: kfd && kfd.guncelleme ? `kayıt · güncelleme ${esc(kfd.guncelleme)}${kfd._elle ? ' · elle yüklendi' : ''}` : 'toplayıcı henüz çalışmadı',
      detay: 'Depoyu çekmeden güncellemek için GitHub\'daki data/katman_firmalar.js dosyasını indirip buraya yükleyebilirsiniz.', yukle: yk('toplayici', 'katman_firmalar.js yükle')})}
    ${kart({baslik: 'KAP denetçileri', kaynak: 'KAP BIST şirketleri (otomatik, ayda bir) + elle', sayi: dn ? fmtN(dn.kayitlar.length) : '–', alt: dn ? `kayıt · ${dnElle ? fmtN(dnElle) + ' elle · ' : ''}güncelleme ${esc(String(dn.guncelleme || '').slice(0, 10))}` : 'veri yok', git: ['denetim', 'Denetçiler'],
      yukle: yk('denetim', 'Denetçi listesi yükle') + '<button class="b sm" data-dnsablon>Şablon</button>'})}
    ${kart({baslik: 'Yüklenen kurum ve firma kayıtları', kaynak: 'KTB tesis listeleri, Sağlık Bakanlığı, YÖK, oda üye listeleri (elle)', sayi: fmtN(KR.list.length), alt: `kayıt · ${fmtN(KR.dosyalar.length)} dosya`, git: ['ilg', 'İl görünümü'],
      yukle: `<button class="b sm pri" data-krekle>Kurum listesi yükle</button><button class="b sm" data-krsablon>Şablon</button>`})}
    ${kart({baslik: 'Kişiler', kaynak: 'LinkedIn bağlantılarınız, EY alumni dizini, Sales Navigator listeleri (elle)', sayi: fmtN(ks.list.length), alt: `kişi · ${fmtN(ks.list.filter(ksEskiEY).length)} eski EY'li · ${fmtN(ks.list.filter(k => k.fid || k.kid).length)} firmayla eşleşti`, git: ['kisiler', 'Kişiler'],
      detay: 'Yalnızca bu bilgisayarda saklanır.', yukle: `<button class="b sm pri" data-ksekle>Kişi listesi yükle</button><button class="b sm" data-kssablon>Şablon</button>`})}
    ${kart({baslik: 'EY credentials', kaynak: 'EY iç kayıtları (elle)', sayi: fmtN(S.creds.length), alt: 'kayıt', git: ['cred', 'Credentials'], yukle: yk('cred', 'Credential Excel yükle', true)})}
  </div>
  <input type="file" id="fKurum" accept=".xlsx,.xls,.csv" hidden><input type="file" id="fKisi" accept=".xlsx,.xls,.csv" hidden>`;
}
document.addEventListener('click', e => { const el = e.target.closest('[data-hzyukle]'); if (el) { hzDosyaSec(el.dataset.hzyukle); return; }
  if (e.target.closest('[data-dnsablon]')) { dnSablonIndir(); return; } if (e.target.closest('[data-hzsablon]')) { hzListeSablonIndir(); return; } });
