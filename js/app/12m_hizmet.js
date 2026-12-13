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
'use strict';

const HZ = {eslesen: 0, yeni: 0, hizmet: 0, kaynaklar: []};
const HZ_HIZMET_DISI = new Set(['Sanayi (İSO dışı)', 'Sanayi odası üyesi']);
const hizmetMi = tur => !HZ_HIZMET_DISI.has(tur);
const HZ_EY = {'Otel / konaklama': 'Gayrimenkul, Turizm ve İnşaat', 'Hastane / sağlık': 'Sağlık ve Yaşam Bilimleri', 'Özel üniversite / eğitim': 'Kamu ve Sosyal Sektör',
  'Bilişim / yazılım': 'Teknoloji, Medya ve Telekom', 'Lojistik / taşımacılık': 'İleri Üretim, Otomotiv ve Mobilite', 'Ticaret / perakende': 'Tüketici Ürünleri ve Perakende',
  'İnşaat / müteahhitlik': 'Gayrimenkul, Turizm ve İnşaat', 'Enerji / altyapı hizmeti': 'Enerji ve Kaynaklar', 'Finans / sigorta': 'Finansal Hizmetler', 'Holding / yatırım': 'Holding / çok sektörlü'};
// Sektör metni veya unvandan tür tahmini (ilk eşleşen kural)
const HZ_KURAL = [
  [/elektrik.?elek|beyaz esya|enerji uretim/, 'Sanayi (İSO dışı)'],
  [/otel|hotel|turizm|tatil|resort|konaklama|termal/, 'Otel / konaklama'],
  [/hastane|saglik|medikal|medical|tip merkez|klinik|hospital/, 'Hastane / sağlık'],
  [/universite|egitim|okul|kolej|akademi/, 'Özel üniversite / eğitim'],
  [/bilisim|yazilim|software|teknoloji|telekom|iletisim|bilgisayar|veri merkez|internet|medya|yayin/, 'Bilişim / yazılım'],
  [/lojistik|tasima|tasimacilik|kargo|nakliyat|havayol|hava yol|denizcilik|liman|ulastirma|transport/, 'Lojistik / taşımacılık'],
  [/insaat|muteahhit|taahhut|gayrimenkul|yapi\b|construction/, 'İnşaat / müteahhitlik'],
  [/elektrik dagitim|enerji|dogalgaz|dogal gaz|akaryakit|elektrik toptan|elektrik perakende/, 'Enerji / altyapı hizmeti'],
  [/banka|bank\b|sigorta|finans|leasing|faktoring|katilim|yatirim menkul|emeklilik/, 'Finans / sigorta'],
  [/holding/, 'Holding / yatırım'],
  [/perakende|market|magaza|ticaret|toptan|dagitim|e-ticaret|retail|otomotiv pazarlama/, 'Ticaret / perakende'],
  [/sanayi|uretim|imalat|fabrika|tekstil|konfeksiyon|gida|icecek|kimya|metal|celik|makine|plastik|otomotiv|ilac|tutun|cimento|gubre|lastik|kagit|ambalaj|cam|mobilya|maden|kuyum|tarim|savunma|insaat malzeme|seramik|elektronik|kablo|beyaz/, 'Sanayi (İSO dışı)']
];
function hzTurTahmin(ad, sektor) {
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
  const out = [...KR.list];
  if (typeof KATMAN_FIRMALAR !== 'undefined' && KATMAN_FIRMALAR && Array.isArray(KATMAN_FIRMALAR.kayitlar)) {
    const m = new Map();
    for (const x of KATMAN_FIRMALAR.kayitlar) { if (!x.ad) continue;
      const id = 'D' + (x.vkn ? keyName(x.vkn) : keyName(x.ad).slice(0, 40) + '-' + keyName(x.il || ''));
      let k = m.get(id); if (!k) { k = {id, ad: x.ad, il: x.il || null, ilce: x.ilce || null, oda: x.oda || null, sektor: x.sektor || null, vkn: x.vkn || null, kod: x.kod || null, web: x.web || null,
        tur: x.tur || hzTurTahmin(x.ad, x.sektor) || 'Diğer hizmet', kaynak: x.kaynak || KATMAN_FIRMALAR.ad || 'Toplayıcı', yillar: {}, _dosya: true}; m.set(id, k); }
      const y = +x.yil; if (!y) continue; const v = k.yillar[y] || (k.yillar[y] = {});
      for (const f of KR_FIN) if (x[f] != null && v[f] == null) v[f] = +x[f]; v.kaynak = v.kaynak ? (v.kaynak.includes(x.kaynak) ? v.kaynak : v.kaynak + ' · ' + x.kaynak) : x.kaynak;
      if (x.ciroOnceki != null && !(k.yillar[y - 1] && k.yillar[y - 1].ciro != null)) k.yillar[y - 1] = Object.assign(k.yillar[y - 1] || {}, {ciro: +x.ciroOnceki, kaynak: x.kaynak}); }
    out.push(...m.values());
  }
  return out;
}

// İSO eşleşmesi: kesin eşleşme (AUTO) ya da kısa marka adı ("Ford Otosan" ↔ "Ford Otomotiv Sanayi A.Ş.", "Tüpraş" ↔ "TÜPRAŞ-Türkiye Petrol…"):
// aynı ayırt edici ilk kelime + en az orta benzerlik
const HZ_GENEL = new Set(['turk', 'turkiye', 'anadolu', 'istanbul', 'ankara', 'izmir', 'ege', 'marmara', 'akdeniz', 'karadeniz', 'global', 'mega', 'yeni', 'buyuk', 'ozel', 'grup', 'genel', 'uluslararasi', 'dunya', 'yildiz', 'altin', 'can', 'ak', 'aksa', 'koc', 'sabanci']);
const hzIlkKelime = n => (trl(n).split(/[^a-z0-9]+/).filter(Boolean)[0] || '');
function hzIsoEsle(ad, m) {
  for (const x of m.slice(0, 3)) { const f = S.firms.get(x.fid); if (!f) continue;
    if (x.score >= AUTO) return x.fid;
    const k1 = hzIlkKelime(ad), k2 = hzIlkKelime(f.name);
    if (x.score >= 0.58 && k1.length >= 4 && k1 === k2 && !HZ_GENEL.has(k1)) return x.fid; }
  return null;
}

// buildModel() sonunda çağrılır: İSO modeli ve eşleştirici hazırken
function hariciEkle() {
  Object.assign(HZ, {eslesen: 0, yeni: 0, hizmet: 0}); const kay = new Map();
  for (const f of S.firms.values()) delete f.harici;
  const yeni = [];
  for (const k of hariciKayitlar()) {
    k._isoFid = null; if (!k.ad) continue;
    const ks = k.kaynak || 'Diğer'; const ky = kay.get(ks) || {ad: ks, kayit: 0, eslesen: 0, yeni: 0, yillar: new Set()}; kay.set(ks, ky); ky.kayit++;
    const yl = k.yillar && Object.keys(k.yillar).length ? k.yillar : (k.yil ? {[k.yil]: Object.fromEntries(KR_FIN.filter(f => k[f] != null).map(f => [f, k[f]]))} : {});
    Object.keys(yl).forEach(y => ky.yillar.add(+y));
    const m = matchName(k.ad), fid = hzIsoEsle(k.ad, m);
    if (fid) { k._isoFid = fid; const f = S.firms.get(fid); (f.harici || (f.harici = [])).push(k); HZ.eslesen++; ky.eslesen++; continue; }
    if (!Object.keys(yl).length) continue; // yıl/büyüklük bilgisi olmayan kayıt yalnız il görünümünde kalır
    yeni.push([k, yl]); ky.yeni++;
  }
  const rows = [];
  for (const [k, yl] of yeni) {
    const tur = k.tur || 'Diğer hizmet', hz = hizmetMi(tur);
    for (const [y, v] of Object.entries(yl)) {
      if (v.ciro == null && v.calisan == null && v.kapasite == null && v.aktif == null) continue;
      rows.push({id: k.id, y: +y, l: 2, rk: null, prk: null, nm: k.ad, il: k.il || null, ilsrc: 0, ilce: k.ilce || null, isic: k.sektor || tur, nace: null, oda: k.oda || null, web: k.web || null,
        ns: v.ciro ?? null, ps: null, bkd: null, oz: v.ozkaynak ?? null, akt: v.aktif ?? null, vok: v.kar ?? null, favok: v.favok ?? null, ihr: v.ihr != null ? v.ihr / 1e3 : null, emp: v.calisan ?? null,
        kamu: 0, yab: 0, halka: k.kod ? 1 : 0, src: v.kaynak || k.kaynak, origin: 'harici', hz, tur, kap: v.kapasite ?? null, _k: k});
    }
  }
  // yıl içinde ciroya göre sıra (birleşik sıra 1000+)
  const byY = {}; for (const r of rows) (byY[r.y] || (byY[r.y] = [])).push(r);
  for (const L of Object.values(byY)) { L.sort((a, b) => (b.ns || 0) - (a.ns || 0) || (b.emp || 0) - (a.emp || 0)); L.forEach((r, i) => { r.rk = i + 1; r.cr = 1000 + i + 1; }); }
  for (const r of rows) {
    if (r._ilOrj === undefined) r._ilOrj = r.il; const oi = S.ov[r.id] && S.ov[r.id].il; r.il = oi || r._ilOrj;
    let f = S.firms.get(r.id); if (!f) { f = {id: r.id, by: {}, names: [], harici: [r._k]}; S.firms.set(r.id, f); } f.by[r.y] = r;
  }
  S.rows = S.rows.concat(rows);
  const yeniIds = new Set(rows.map(r => r.id));
  for (const id of yeniIds) { const f = S.firms.get(id), ys = Object.keys(f.by).map(Number).sort(), last = f.by[ys[ys.length - 1]], k = last._k;
    Object.assign(f, {ys, lastY: ys[ys.length - 1], name: last.nm, names: [last.nm], il: last.il, ilce: last.ilce, isic: last.isic, nace: null, oda: last.oda, web: last.web,
      own: 'Yerli özel', halka: !!last.halka, hz: last.hz, tur: last.tur, harici: [k]});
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
    for (const [y, v] of Object.entries(yl).sort((a, b) => b[0] - a[0])) satir.push(`<tr><td>${y}</td><td>${esc(v.kaynak || k.kaynak || '')}</td><td class="n">${fmtTL(v.ciro)}</td><td class="n">${fmtN(v.calisan)}</td><td class="n">${fmtTL(v.favok)}</td><td class="n">${fmtTL(v.kar)}</td><td class="n">${fmtTL(v.aktif)}</td><td class="n">${fmtTL(v.ozkaynak)}</td><td class="n">${v.ihr != null ? fmtN(v.ihr / 1e6) + ' mn $' : '–'}</td></tr>`); }
  const k0 = f.harici[0];
  return `<div class="card" style="margin-top:12px"><h3>Diğer kaynaklar <small>${f.harici.length} kayıt${k0.tur ? ' · ' + esc(k0.tur) : ''}${k0.sektor ? ' · ' + esc(k0.sektor) : ''}</small></h3>
    ${satir.length ? `<div class="scroll"><table class="t"><thead><tr><th>Yıl</th><th>Kaynak</th><th class="n">Ciro</th><th class="n">Çalışan</th><th class="n">FAVÖK</th><th class="n">Kâr</th><th class="n">Aktif</th><th class="n">Özkaynak</th><th class="n">İhracat</th></tr></thead><tbody>${satir.join('')}</tbody></table></div>` : '<p class="muted small">Bu kayıtlarda finansal veri yok.</p>'}</div>`;
}

// Veri katmanları sayfası: hangi katmanda ne var
function renderKatmanlar() {
  const y = S.ui.year, isoN = new Set(S.rows.filter(r => r.l !== 2).map(r => r.id)).size;
  const isoY = [...new Set(S.rows.filter(r => r.l !== 2).map(r => r.y))].sort();
  const kart = (baslik, sayi, alt, detay, dugme) => `<div class="card kt-kart"><div class="kt-ust"><h3>${baslik}</h3>${dugme || ''}</div><div class="kt-sayi">${sayi}</div><div class="kt-alt">${alt}</div>${detay ? `<div class="kt-detay">${detay}</div>` : ''}</div>`;
  const dn = typeof KATMAN_DENETIM !== 'undefined' && KATMAN_DENETIM ? KATMAN_DENETIM : null;
  const kfd = typeof KATMAN_FIRMALAR !== 'undefined' && KATMAN_FIRMALAR ? KATMAN_FIRMALAR : null;
  $('#view').innerHTML = `<div class="page-head"><div><h2>Veri katmanları</h2><p class="sub">Araçtaki her kaynak ayrı bir katman. İSO firmaları omurga; diğer listelerdeki firmalar İSO'da varsa o firmaya bağlanır, yoksa "Diğer listeler" olarak eklenir. Üst çubuktaki Liste ve Kapsam seçimleri tüm sayfaları süzer.</p></div>
    <div class="row"><button class="b pri" data-krekle>Firma / kurum listesi yükle</button></div></div>
  <div class="kt-grid">
    ${kart('İSO 500 ve İkinci 500', fmtN(isoN), `sanayi firması · ${isoY[0]}–${isoY[isoY.length - 1]}`, 'Yeni yıl: Veri yönetimi ▸ İSO listesi yükle.', '<button class="b sm" data-go="veri">Veri yönetimi</button>')}
    ${kart('Diğer listeler (hizmet ve İSO dışı)', fmtN(HZ.yeni), `yeni firma · ${fmtN(HZ.hizmet)} hizmet · ${fmtN(HZ.eslesen)} kayıt İSO firmasına bağlandı`, HZ.kaynaklar.length ? `<table class="t kt-t"><thead><tr><th>Kaynak</th><th class="n">Kayıt</th><th class="n">İSO'ya bağlanan</th><th class="n">Yeni firma</th><th>Yıllar</th></tr></thead><tbody>${HZ.kaynaklar.map(k => `<tr><td>${esc(k.ad)}</td><td class="n">${fmtN(k.kayit)}</td><td class="n">${fmtN(k.eslesen)}</td><td class="n">${fmtN(k.yeni)}</td><td>${k.yillar.join(', ') || '–'}</td></tr>`).join('')}</tbody></table>` : 'Henüz liste yok. Fortune 500 Türkiye, Capital 500, Bilişim 500, HİB, KAP finansalları ya da otel/hastane/üniversite listelerini yükleyin.', '<button class="b sm" data-krekle>Liste yükle</button>')}
    ${kart('Toplayıcı verisi', kfd ? fmtN((kfd.kayitlar || []).length) : '–', kfd && kfd.guncelleme ? `kayıt · güncelleme ${esc(kfd.guncelleme)}` : 'toplayıcı henüz çalışmadı', kfd && kfd.kaynaklar ? kfd.kaynaklar.map(k => esc(k.ad || k)).join(' · ') : 'GitHub toplayıcıları çalıştığında bu dosyayı doldurur; uygulama açılışta okur.')}
    ${kart('KAP denetçileri', dn ? fmtN((dn.kayitlar || []).length) : '–', dn ? `şirket · güncelleme ${esc(dn.guncelleme || '')}` : 'veri yok', 'Borsa şirketleri ve bağımsız denetim kuruluşları.', '<button class="b sm" data-go="denetim">Denetçiler</button>')}
    ${kart('Kurumlar (il görünümü)', fmtN(KR.list.length), `kayıt · ${fmtN(KR.dosyalar.length)} dosya`, 'Otel, hastane, üniversite, oda üyesi listeleri. Büyüklük bilgisi olanlar firma listelerine de girer.', '<button class="b sm" data-go="ilg">İl görünümü</button>')}
    ${kart('Kişiler', fmtN(typeof KS !== 'undefined' ? KS.list.length : 0), `kişi · ${fmtN(typeof KS !== 'undefined' ? KS.list.filter(ksEskiEY).length : 0)} eski EY'li`, 'Yalnızca bu bilgisayarda saklanır.', '<button class="b sm" data-go="kisiler">Kişiler</button>')}
    ${kart('EY credentials', fmtN(S.creds.length), 'kayıt', 'EY verisi ▸ EY credentials.', '<button class="b sm" data-go="cred">Credentials</button>')}
  </div>
  <input type="file" id="fKurum" accept=".xlsx,.xls,.csv" hidden>`;
}
