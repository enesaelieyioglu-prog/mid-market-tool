/* =========================================================================
   12b — BÜYÜME ALANLARI (Growth Heads) yönetici sayfası
   Kurallar ve ağırlıklar: js/buyume_kurallari.js (BUYUME)
   Aday = EY sektörü × ihtiyaç teması. Dört soru:
     Pazar (USD bazında büyüme, genişlik, ölçek, kârlılık) + İhtiyaç (güçlü sinyal oranı) → Çekicilik
     EY konumu (penetrasyon, tema referansı, kazanma oranı)                              → Kazanma gücü
     Hedef firma × medyan iş büyüklüğü × kazanma olasılığı                              → Ödül
   ========================================================================= */
const GH_TEMA_AD = t => (IHTIYAC[t] && IHTIYAC[t].ad) || t;
const usdKur = y => ((typeof BUYUME !== 'undefined' && BUYUME.usdTryOrtalama) || {})[y] || null;
const medyan = a => { if (!a.length) return null; const s = a.slice().sort((p, q) => p - q), m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
// sıra yüzdeliği (0–100): değerin diğerlerine göre konumu; tek değer → 50
// eşit değerler sıranın altına konur (ör. çoğu adayda 0 olan "referans" için 0 puan; ortalama sıra 50 verip yanıltmasın)
const yuzdelik = (arr, v) => { const A = arr.filter(x => x != null); if (v == null || A.length < 2) return v == null ? null : 50; const lt = A.filter(x => x < v).length; return Math.round(lt / (A.length - 1) * 100); };
// ağırlıklı ortalama; değeri olmayan bileşenin ağırlığı diğerlerine dağılır
const agirlikli = parcalar => { const P = parcalar.filter(([v, w]) => v != null && w > 0), W = sum(P.map(p => p[1])); return W ? Math.round(sum(P.map(([v, w]) => v * w)) / W) : null; };
const usdGoster = v => { const K = DEG(), pb = PB(); return fmtPara(pb === 'TRY' ? v * K.USDTRY : pb === 'EUR' ? v * K.USDEUR : v, pb, true); };
// neden metnini firmaya özgü sayılardan arındırır ki aynı kural tek satırda toplansın ("Sırada 410 basamak yükseliş" → "Sırada N basamak yükseliş")
const nedenKisa = s => String(s).replace(/\s*\([^)]*\)/g, '').replace(/:.*$/, '').replace(/\b(19|20)\d{2} yılında /g, '').replace(/\d[\d.,]*/g, 'N').replace(/\s+/g, ' ').trim();

// tema başına medyan iş büyüklüğü (USD): kazanılmış ve Contracted Value dolu işlerden; yoksa varsayılan
function ghMedIs() { const medIs = {}, medKay = {};
  for (const t of TEMALAR) { const tag = TEMA_TAG[t], v = S.creds.filter(r => isKazanim(r) && r.tekrar !== 'kopya' && r.value != null && tagEng(r).tem.includes(tag)).map(r => cevir(r.value, 'USD'));
    if (v.length >= 3) { medIs[t] = medyan(v); medKay[t] = `credential medyanı (${v.length} iş)`; } else { medIs[t] = (BUYUME.odul.varsayilanIsBuyuklugu || {})[t] || 100000; medKay[t] = 'varsayılan (js/buyume_kurallari.js)'; } }
  return {medIs, medKay}; }
function buyumeHesapla() {
  const B = BUYUME, y = S.ui.year, b = S.ui.base, n = y - b, SG = segments(), k1 = usdKur(y), k0 = usdKur(b), hasCred = S.creds.length > 0;
  const sek = new Map(), get = k => { let a = sek.get(k); if (!a) sek.set(k, a = {k, firms: [], ns1: 0, us0: 0, us1: 0, t0: 0, t1: 0, same: 0, buyuyen: 0, fv0: 0, fn0: 0, fv1: 0, fn1: 0, fN: 0, e0: 0, e1: 0, ey: 0}); return a; };
  let tot = 0;
  for (const f of S.firms.values()) {
    if (isHaric(f.id)) continue; const r1 = f.by[y]; if (!r1 || !inList(r1)) continue; const k = f.eySek; if (!k || k === '—' || k === 'Sınıflandırılmamış') continue;
    const a = get(k); a.firms.push(f); a.ns1 += r1.ns || 0; tot += r1.ns || 0; if (eyHas(f.id)) a.ey++;
    const r0 = f.by[b];
    if (r0 && r0.ns > 0 && r1.ns > 0 && n > 0) { a.same++; a.t0 += r0.ns; a.t1 += r1.ns;
      if (k0 && k1) { const u0 = r0.ns / k0, u1 = r1.ns / k1; a.us0 += u0; a.us1 += u1; if (u1 > u0) a.buyuyen++; }
      if (r0.favok != null && r1.favok != null) { a.fN++; a.fv0 += r0.favok; a.fn0 += r0.ns; a.fv1 += r1.favok; a.fn1 += r1.ns; }
      if (r0.emp > 0 && r1.emp > 0) { a.e0 += r0.emp; a.e1 += r1.emp; } }
  }
  const S_ = [...sek.values()].filter(a => a.firms.length >= B.esik.minSektorFirma);
  for (const a of S_) {
    a.usdG = a.same >= 3 && k0 && k1 ? cagr(a.us0, a.us1, n) : null; a.tlG = a.same >= 3 ? cagr(a.t0, a.t1, n) : null;
    a.genislik = a.same >= 3 && k0 && k1 ? a.buyuyen / a.same : null; a.pay = tot ? a.ns1 / tot : 0;
    a.marjD = a.fN >= 3 && a.fn0 && a.fn1 ? a.fv1 / a.fn1 - a.fv0 / a.fn0 : null; a.empG = a.e0 > 0 ? cagr(a.e0, a.e1, n) : null;
    a.pen = a.firms.length ? a.ey / a.firms.length : 0;
    // açık fırsatların akıbeti (sektör firmaları)
    let don = 0, kap = 0; for (const f of a.firms) { const o = S.firmOpp.get(f.id); if (o) for (const r of o.engs) { if (r.sonuc === 'donustu') { don++; kap++; } else if (r.sonuc === 'eski') kap++; } }
    a.kazOran = kap >= 3 ? don / kap : null; a.kapSay = kap;
  }
  // sektör düzeyi yüzdelikler
  const col = f => S_.map(f);
  for (const a of S_) a.p = {usdG: yuzdelik(col(x => x.usdG), a.usdG), genislik: yuzdelik(col(x => x.genislik), a.genislik), pay: yuzdelik(col(x => x.pay), a.pay),
    marjD: yuzdelik(col(x => x.marjD), a.marjD), pen: hasCred ? yuzdelik(col(x => x.pen), a.pen) : null, kazOran: hasCred ? yuzdelik(col(x => x.kazOran), a.kazOran) : null};
  // tema başına medyan iş büyüklüğü (USD) — kazanılmış ve Contracted Value dolu işlerden
  const {medIs, medKay} = ghMedIs();
  // adaylar
  const C = [];
  for (const a of S_) for (const t of TEMALAR) {
    const tag = TEMA_TAG[t], guclu = a.firms.filter(f => { const g = SG.get(f.id); return g && g[t].s >= IHTIYAC.GUCLU; });
    let ref = 0; const temaliFirma = new Set();
    for (const f of a.firms) { const e = S.firmEY.get(f.id); if (e) for (const r of e.engs) if (r.tekrar !== 'kopya' && tagEng(r).tem.includes(tag)) { ref++; temaliFirma.add(f.id); } }
    const yeni = guclu.filter(f => !eyHas(f.id)), capraz = guclu.filter(f => eyHas(f.id) && !temaliFirma.has(f.id));
    const neden = {}; for (const f of guclu) for (const w of SG.get(f.id)[t].why) { const k = nedenKisa(w); if (k) neden[k] = (neden[k] || 0) + 1; }
    const P = B.odul.kazanmaOlasiligi, med = medIs[t];
    C.push({sek: a.k, a, t, tag, guclu, yeni, capraz, ref, temaliFirma: temaliFirma.size, yog: a.firms.length ? guclu.length / a.firms.length : 0,
      neden: Object.entries(neden).sort((p, q) => q[1] - p[1]).slice(0, 4), med, medKay: medKay[t],
      adres: (yeni.length + capraz.length) * med, odul: yeni.length * med * P.yeniMusteri + capraz.length * med * P.caprazSatis, uygun: guclu.length >= B.esik.minFirma});
  }
  const U = C.filter(c => c.uygun), W1 = B.cekicilik, W2 = B.kazanma;
  for (const c of U) {
    c.pIht = yuzdelik(U.map(x => x.yog), c.yog); c.pRef = hasCred ? yuzdelik(U.map(x => x.ref), c.ref) : null;
    c.pazar = agirlikli([[c.a.p.usdG, W1.usdBuyume], [c.a.p.genislik, W1.genislik], [c.a.p.pay, W1.olcek], [c.a.p.marjD, W1.karlilik]]);
    c.cek = agirlikli([[c.a.p.usdG, W1.usdBuyume], [c.a.p.genislik, W1.genislik], [c.a.p.pay, W1.olcek], [c.a.p.marjD, W1.karlilik], [c.pIht, W1.ihtiyac]]);
    c.kaz = hasCred ? agirlikli([[c.a.p.pen, W2.penetrasyon], [c.pRef, W2.temaReferansi], [c.a.p.kazOran, W2.kazanmaOrani]]) : null;
    const ck = c.cek >= B.esik.cekicilik, kz = c.kaz != null && c.kaz >= B.esik.kazanma;
    c.kutu = !hasCred ? (ck ? 'hucum' : 'izle') : ck && kz ? 'hucum' : ck ? 'insa' : kz ? 'savun' : 'izle';
  }
  const WS = B.skor || {cekicilik: 45, kazanma: 30, odul: 25};
  for (const c of U) { c.pOdul = yuzdelik(U.map(x => x.odul), c.odul); c.skor = agirlikli([[c.cek, WS.cekicilik], [c.kaz, WS.kazanma], [c.pOdul, WS.odul]]); }
  // büyüme alanlarını seç: Hücum kutusundan en yüksek skor (sektör çeşitliliği korunarak) + İnşa kutusundan yatırım bahsi
  const secili = [], sekSay = {}, ekle = (c, rol) => { if ((sekSay[c.sek] || 0) >= B.esik.sektorBasinaEnFazla || c.yeni.length + c.capraz.length < (B.esik.secimMinHedef || 0)) return false; secili.push(Object.assign(c, {rol})); sekSay[c.sek] = (sekSay[c.sek] || 0) + 1; return true; };
  let k = 0; for (const c of U.filter(c => c.kutu === 'hucum').sort((p, q) => q.skor - p.skor || q.odul - p.odul)) { if (k >= B.esik.buyumeAlaniSayisi) break; if (ekle(c, 'buyume')) k++; }
  if (hasCred) { let j = 0; for (const c of U.filter(c => c.kutu === 'insa').sort((p, q) => q.skor - p.skor)) { if (j >= B.esik.yatirimBahsi) break; if (ekle(c, 'bahis')) j++; } }
  U.sort((p, q) => q.skor - p.skor);
  return {y, b, n, k0, k1, hasCred, sektorler: S_.sort((p, q) => q.ns1 - p.ns1), aday: U, tumu: C, secili, medIs, medKay, kurEksik: !(k0 && k1)};
}

// otomatik tez cümlesi
function ghTez(c, R) {
  const a = c.a, p = [];
  p.push(`<b>${esc(c.sek)}</b> sektörü ${R.b}–${R.y} arasında ${a.usdG != null ? `USD bazında yıllık <b>${fmtPct(a.usdG)}</b>` : `TL bazında yıllık ${fmtPct(a.tlG)}`} büyüdü${a.genislik != null ? ` (USD bazında büyüyen firma oranı ${fmtPct(a.genislik)})` : ''}.`);
  p.push(`Sektördeki ${a.firms.length} firmadan <b>${c.guclu.length}</b> tanesinde (${fmtPct(c.yog)}) güçlü <b>${esc(GH_TEMA_AD(c.t))}</b> ihtiyacı sinyali var${c.neden.length ? `; en sık neden: ${esc(c.neden[0][0])}` : ''}.`);
  if (R.hasCred) p.push(`EY'nin bu sektördeki erişimi ${fmtPct(a.pen)}; bu temada ${c.ref ? `<b>${c.ref}</b> referans iş var (${c.temaliFirma} firma)` : '<b>henüz referans iş yok</b>'}.`);
  p.push(`Hedef: <b>${c.yeni.length}</b> yeni müşteri${R.hasCred ? ` + <b>${c.capraz.length}</b> çapraz satış` : ''}; adreslenebilir pazar ≈ ${usdGoster(c.adres)}, beklenen gelir ≈ <b>${usdGoster(c.odul)}</b>.`);
  return p.join(' ');
}
// tema hizmetleri; seçili service line odağının hizmetleri önce gelir
const ghHizmetler = t => typeof HIZMET === 'undefined' ? [] : Object.values(HIZMET.serviceLines).flatMap(sl => (sl.hizmetler || []).filter(h => (h.temalar || []).includes(t)).map(h => ({sl: sl.ad, ad: h.ad}))).sort((p, q) => (q.sl === odak()) - (p.sl === odak()));
const ghKutu = k => BUYUME.kutular[k] || {ad: k, renk: '#999', hamle: ''};
const ghKey = c => esc(c.sek + '|' + c.t);

function renderBuyume() {
  if (typeof BUYUME === 'undefined') { $('#view').innerHTML = '<div class="empty">js/buyume_kurallari.js yüklenemedi.</div>'; return; }
  const R = buyumeHesapla(), H = R.secili, BZ = BUYUME, ys = S.years;
  const sel = (k, v) => ys.map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('');
  const buyumeH = H.filter(c => c.rol === 'buyume'), bahis = H.filter(c => c.rol === 'bahis');
  const topOdul = sum(H.map(c => c.odul)), topAdres = sum(H.map(c => c.adres));
  const ozet = H.length
    ? `${R.b}–${R.y} ISO verisi ve EY credential'larına göre önerilen <b>${buyumeH.length} büyüme alanı</b>${bahis.length ? ` ve <b>${bahis.length} yatırım bahsi</b>` : ''}: ${H.map(c => `<b>${esc(c.sek)} × ${esc(GH_TEMA_AD(c.t))}</b>`).join(', ')}. Bu alanlarda <b>${fmtN(sum(H.map(c => c.yeni.length + c.capraz.length)))}</b> hedef firma, adreslenebilir pazar ≈ <b>${usdGoster(topAdres)}</b>, gerçekçi kazanma olasılığıyla beklenen gelir ≈ <b>${usdGoster(topOdul)}</b>.${R.hasCred ? '' : ' <i>Credential yüklenmediği için EY konumu (kazanma gücü) hesaplanmadı; seçim yalnızca çekiciliğe göre yapıldı.</i>'}`
    : 'Seçili yıllar ve eşiklerle büyüme alanı bulunamadı. Baz yılı değiştirmeyi veya js/buyume_kurallari.js eşiklerini düşürmeyi deneyin.';
  const kart = (c, i) => { const K = ghKutu(c.kutu), hz = ghHizmetler(c.t).slice(0, 5);
    return `<div class="card click" data-gh="${ghKey(c)}" style="cursor:pointer">
      <h3 style="margin:0 0 2px">${c.rol === 'bahis' ? 'Yatırım bahsi' : (i + 1) + '.'} ${esc(c.sek)} × ${esc(GH_TEMA_AD(c.t))}</h3>
      <div class="small" style="margin-bottom:6px"><span class="rol" style="background:${K.renk}22;color:#2E2E38"><i style="background:${K.renk}"></i>${esc(K.ad)}</span></div>
      <div class="kpis" style="margin:6px 0"><div class="kpi"><div class="l">Çekicilik</div><div class="v" style="font-size:18px">${c.cek}</div></div>
       ${R.hasCred ? `<div class="kpi"><div class="l">Kazanma gücü</div><div class="v" style="font-size:18px">${c.kaz}</div></div>` : ''}
       <div class="kpi"><div class="l">Hedef firma</div><div class="v" style="font-size:18px">${c.yeni.length + (R.hasCred ? c.capraz.length : 0)}</div></div>
       <div class="kpi hl"><div class="l">Beklenen gelir</div><div class="v" style="font-size:18px">${usdGoster(c.odul)}</div></div></div>
      <p class="small" style="margin:6px 0">${ghTez(c, R)}</p>
      ${ghPuanDokum(c, R)}
      ${hz.length ? `<div class="small"><b>Teklif:</b> ${hz.map(h => esc(h.ad)).join(' · ')}</div>` : ''}
      <div class="small" style="margin-top:4px"><b>İlk hedefler:</b> ${c.yeni.concat(c.capraz).sort((p, q) => (q.by[R.y].ns || 0) - (p.by[R.y].ns || 0)).slice(0, 4).map(f => `<a href="#" data-fid="${f.id}">${esc(f.name)}</a>`).join(', ') || '–'}</div>
      <div class="src" style="margin-top:6px">${esc(K.hamle)} Ayrıntı için tıklayın.</div></div>`; };
  // matris
  const pts = R.hasCred ? R.aday.slice(0, 30).map(c => ({x: c.kaz, y: c.cek, r: c.odul || c.guclu.length, l: `${c.sek} × ${GH_TEMA_AD(c.t)}`, c: ghKutu(c.kutu).renk, t: `beklenen ${usdGoster(c.odul)}`, attr: `data-gh="${ghKey(c)}" style="cursor:pointer"`})) : [];
  // ısı haritası
  const isi = R.sektorler.map(a => `<tr><td><b>${esc(a.k)}</b><div class="src">${a.firms.length} firma</div></td>${TEMALAR.map(t => { const c = R.tumu.find(x => x.sek === a.k && x.t === t), v = c ? c.yog : 0, sec = H.includes(c);
      return `<td class="n ${c && c.uygun ? 'click' : ''}" ${c && c.uygun ? `data-gh="${ghKey(c)}"` : ''} style="background:rgba(255,230,0,${(0.08 + 0.8 * v).toFixed(2)});${sec ? 'outline:2px solid #161D23;outline-offset:-2px;font-weight:700' : ''}">${fmtPct(v)}${sec ? ' ' + IC.star : ''}<div class="src">${c ? c.guclu.length : 0} firma</div></td>`; }).join('')}</tr>`).join('');
  $('#view').innerHTML = `<h1>Büyüme Alanları <small>Growth heads · yönetici görünümü</small></h1>
   <p class="lead">Her aday bir <b>EY sektörü × ihtiyaç teması</b>dır. Uygulama dört soruyu veriden cevaplar: <b>1) Pazar</b> büyüyor mu (USD bazında, aynı firmalar)? <b>2) İhtiyaç</b> var mı (güçlü sinyal oranı)? <b>3) EY</b> kazanabilir mi (penetrasyon, referans, kazanma oranı)? <b>4) Ödül</b> ne kadar (hedef firma × medyan iş × kazanma olasılığı)? Dördüne de iyi cevap veren adaylar büyüme alanıdır.</p>
   ${nasilKutusu(['<b>Yönetici özeti</b> ve kartlar: seçilen büyüme alanları ve yatırım bahsi, tez ve beklenen gelirle.', '<b>Önceliklendirme matrisi</b>: sağ üst (Hücum et) = çekici ve EY güçlü. Bir kabarcığa tıklayınca puan kırılımı açılır; altındaki <b>Matris neye göre?</b> eksenleri ve temaları açıklar.', '<b>İhtiyaç ısı haritası</b>: hangi sektörde hangi ihtiyaç yoğun.', '<b>Tüm adaylar</b> tablosu ve <b>Yöntem</b>: tam liste ve varsayımlar. Ağırlık ve kurlar js/buyume_kurallari.js dosyasında.'])}
   <div class="toolbar noprint"><label>Yıl<select data-ui="year">${sel('y', R.y)}</select></label><label>Karşılaştırma (baz) yılı<select data-ui="base">${sel('b', R.b)}</select></label>${pbSec()}
    <button class="b" data-act="ghExport">Excel'e aktar (board eki)</button><button class="b" onclick="window.print()">Yazdır / PDF</button></div>
   ${R.kurEksik ? `<div class="note">${R.b} veya ${R.y} için ortalama USD/TRY kuru js/buyume_kurallari.js içinde yok; büyüme TL bazında değerlendirilemez, USD büyümesi boş kalır.</div>` : ''}
   <div class="note" style="font-size:14px;line-height:1.5"><b>Yönetici özeti.</b> ${ozet}</div>
   <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:12px;margin:12px 0">${H.map((c, i) => kart(c, c.rol === 'bahis' ? i : buyumeH.indexOf(c))).join('')}</div>
   ${R.hasCred ? `<div class="card"><h3>Önceliklendirme matrisi <small>dikey: çekicilik (pazar + ihtiyaç) · yatay: EY kazanma gücü · kabarcık: beklenen gelir · tıklayın</small></h3>
     ${CH.bubble(pts, {w: 900, h: 440, xmax: 105, ymax: 105, xmid: BZ.esik.kazanma, ymid: BZ.esik.cekicilik, xl: 'EY kazanma gücü (0–100)', yl: 'Çekicilik (0–100)', xfmt: v => NF0.format(v), yfmt: v => NF0.format(v), q: [['İnşa et', 'l', 't'], ['Hücum et', 'r', 't'], ['İzle', 'l', 'b'], ['Savun', 'r', 'b']]})}
     <div class="small">${Object.values(BZ.kutular).map(K => `<span style="color:${K.renk};font-weight:600">● ${esc(K.ad)}</span>: ${esc(K.hamle)}`).join('<br>')}</div>${ghMatrisAciklama()}</div>` : `<div class="card">${ghMatrisAciklama()}</div>`}
   <div class="card" style="margin-top:12px"><h3>İhtiyaç ısı haritası <small>hücre: sektör firmalarında güçlü ihtiyaç sinyali oranı · ${IC.star} seçilen büyüme alanı · tıklayın</small></h3>
    <div class="scroll"><table class="t"><thead><tr><th>${sekSisAd()}</th>${TEMALAR.map(t => `<th class="n">${esc(GH_TEMA_AD(t))}</th>`).join('')}</tr></thead><tbody>${isi}</tbody></table></div></div>
   <div class="card" style="margin-top:12px"><h3>1. soru — Pazar: hangi sektör gerçekten büyüyor? <small>aynı firma seti, ${R.b}→${R.y}</small></h3>
    <div class="scroll"><table class="t"><thead><tr><th>${sekSisAd()}</th><th class="n">Firma</th><th class="n">Ciro payı</th><th class="n">TL büyüme (yıllık)</th><th class="n">USD büyüme (yıllık)</th><th class="n">USD'de büyüyen firma</th><th class="n">FAVÖK marjı Δ</th><th class="n">İstihdam (yıllık)</th>${R.hasCred ? '<th class="n">EY penetrasyonu</th><th class="n">Fırsat kazanma oranı</th>' : ''}<th class="n">Pazar puanı</th></tr></thead><tbody>
    ${R.sektorler.slice().sort((p, q) => (q.usdG ?? -9) - (p.usdG ?? -9)).map(a => { const pz = agirlikli([[a.p.usdG, BZ.cekicilik.usdBuyume], [a.p.genislik, BZ.cekicilik.genislik], [a.p.pay, BZ.cekicilik.olcek], [a.p.marjD, BZ.cekicilik.karlilik]]);
      return `<tr><td>${esc(a.k)}</td><td class="n">${a.firms.length}</td><td class="n">${fmtPct(a.pay)}</td><td class="n">${a.tlG != null ? fmtPct(a.tlG) : '–'}</td><td class="n"><b style="color:${a.usdG > 0 ? '#168A52' : a.usdG < 0 ? '#B9251C' : 'inherit'}">${a.usdG != null ? fmtPct(a.usdG) : '–'}</b></td><td class="n">${a.genislik != null ? fmtPct(a.genislik) : '–'}</td><td class="n">${a.marjD != null ? (a.marjD >= 0 ? '+' : '') + NF1.format(a.marjD * 100) + ' puan' : '–'}</td><td class="n">${a.empG != null ? fmtPct(a.empG) : '–'}</td>${R.hasCred ? `<td class="n">${fmtPct(a.pen)}</td><td class="n">${a.kazOran != null ? fmtPct(a.kazOran) : '<span class="muted">az veri</span>'}</td>` : ''}<td class="n"><b>${pz ?? '–'}</b></td></tr>`; }).join('')}</tbody></table></div>
    <p class="src">TL büyüme enflasyonu içerir; asıl ölçü USD bazlı büyümedir (yıllık ortalama kurlar js/buyume_kurallari.js, ${R.b}: ${R.k0 ?? '?'} · ${R.y}: ${R.k1 ?? '?'} TL/USD). Yalnızca iki yılda da listede olan firmalar karşılaştırılır (listeye giriş-çıkış etkisi ayıklanır).</p></div>
   <div class="card" style="margin-top:12px"><h3>Tüm adaylar <small>${R.aday.length} sektör × tema · skor = ${R.hasCred ? `çekicilik ${BZ.skor.cekicilik} + kazanma gücü ${BZ.skor.kazanma} + ödül ${BZ.skor.odul}` : `çekicilik ${BZ.skor.cekicilik} + ödül ${BZ.skor.odul}`} ağırlıklı · tıklayın</small></h3>
    <div class="scroll" style="max-height:520px"><table class="t"><thead><tr><th>#</th><th>Sektör × tema</th><th>Kutu</th><th class="n">Skor</th><th class="n">Çekicilik</th>${R.hasCred ? '<th class="n">Kazanma</th>' : ''}<th class="n">Pazar</th><th class="n">İhtiyaç oranı</th><th class="n">Güçlü ihtiyaçlı firma</th>${R.hasCred ? '<th class="n">Referans iş</th><th class="n">Yeni / çapraz</th>' : '<th class="n">Hedef</th>'}<th class="n">Beklenen gelir</th></tr></thead><tbody>
    ${R.aday.map((c, i) => `<tr class="click" data-gh="${ghKey(c)}"><td class="src">${i + 1}</td><td><b>${esc(c.sek)}</b> × ${esc(GH_TEMA_AD(c.t))}${H.includes(c) ? ' ' + IC.star : ''}</td><td><span style="color:${ghKutu(c.kutu).renk};font-weight:600">${esc(ghKutu(c.kutu).ad)}</span></td><td class="n"><b>${c.skor}</b></td><td class="n">${c.cek}</td>${R.hasCred ? `<td class="n">${c.kaz}</td>` : ''}<td class="n">${c.pazar ?? '–'}</td><td class="n">${fmtPct(c.yog)}</td><td class="n">${c.guclu.length}</td>${R.hasCred ? `<td class="n">${c.ref}</td><td class="n">${c.yeni.length} / ${c.capraz.length}</td>` : `<td class="n">${c.yeni.length}</td>`}<td class="n">${usdGoster(c.odul)}</td></tr>`).join('')}</tbody></table></div></div>
   <div class="card" style="margin-top:12px"><h3>Yöntem — mantık ve varsayımlar</h3><div class="small" style="line-height:1.55">
    <p><b>Neden sektör × tema?</b> "Otomotiv büyüyor" bir pazar gözlemidir; satılabilir değildir. "Otomotivde ihracatçı firmalar AB karbon düzenlemesine maruz ve EY'nin bu temada referansı var" ise satılabilir bir tezdir. Bu yüzden her aday bir sektör ile bir ihtiyaç temasının kesişimidir.</p>
    <p><b>Çekicilik (0–100)</b> = USD büyüme ${BZ.cekicilik.usdBuyume} + büyüyen firma oranı ${BZ.cekicilik.genislik} + ciro payı ${BZ.cekicilik.olcek} + FAVÖK marjı değişimi ${BZ.cekicilik.karlilik} + ihtiyaç yoğunluğu ${BZ.cekicilik.ihtiyac} ağırlıklı. Her ölçü sektörler arası sıraya (yüzdelik) çevrilir; böylece farklı birimler karşılaştırılabilir ve uç değerler sonucu bozmaz.</p>
    <p><b>Kazanma gücü (0–100)</b> = EY penetrasyonu ${BZ.kazanma.penetrasyon} + bu sektör×temadaki referans iş sayısı ${BZ.kazanma.temaReferansi} + sektördeki fırsat kazanma oranı ${BZ.kazanma.kazanmaOrani} ağırlıklı. Bir bileşen hesaplanamazsa ağırlığı diğerlerine dağılır.</p>
    <p><b>İhtiyaç sinyali</b>, İhtiyaç kurallarındaki (js/kurallar.js) puanın "Güçlü" eşiğini (${IHTIYAC.GUCLU}) geçmesidir: ihracat yoğunluğu ve SKDM/CBAM kapsamı, hızlı büyüme ile istihdam artışı, düşen FAVÖK marjı, zarar, aile şirketi/ölçek gibi veriden çıkan işaretler. Bunlar <i>hipotezdir</i>; sektör liderleriyle doğrulanmalıdır.</p>
    <p><b>Ödül</b> = yeni müşteri hedefi × medyan iş × ${fmtPct(BZ.odul.kazanmaOlasiligi.yeniMusteri)} + çapraz satış hedefi × medyan iş × ${fmtPct(BZ.odul.kazanmaOlasiligi.caprazSatis)}. Medyan iş büyüklüğü: ${TEMALAR.map(t => `${esc(GH_TEMA_AD(t))} ${usdGoster(R.medIs[t])} (${esc(R.medKay[t])})`).join(' · ')}.</p>
    <p><b>Nihai skor</b> = çekicilik ${BZ.skor.cekicilik} + kazanma gücü ${BZ.skor.kazanma} + ödül (beklenen gelir sırası) ${BZ.skor.odul} ağırlıklı. Ödülün skora girmesi, hızlı büyüyen ama birkaç firmalık nişlerin büyüme alanı seçilmesini önler.</p>
    <p><b>Seçim:</b> "Hücum et" kutusundan en yüksek skorlu ${BZ.esik.buyumeAlaniSayisi} aday (aynı sektörden en fazla ${BZ.esik.sektorBasinaEnFazla}), artı "İnşa et" kutusundan ${BZ.esik.yatirimBahsi} yatırım bahsi. Bir adayın listelenmesi için sektörde en az ${BZ.esik.minFirma} güçlü ihtiyaçlı firma, seçilmesi için en az ${BZ.esik.secimMinHedef} hedef firma gerekir.</p>
    <p><b>Sınırlar:</b> ISO listeleri yalnızca sanayi firmalarıdır (hizmet, perakende, finans yok); sonuçlar "sanayide büyüme alanları" olarak okunmalıdır. Kurlar yıllık ortalama yaklaşık değerlerdir. Ağırlık, eşik ve kurlar js/buyume_kurallari.js dosyasından değiştirilir.</p></div></div>`;
}

// Matrisin eksenleri ve temaların (büyüme / verimlilik vb.) neye göre belirlendiği
function ghMatrisAciklama() {
  const BZ = BUYUME, W1 = BZ.cekicilik, W2 = BZ.kazanma;
  return `<details style="margin-top:10px" open><summary><b>Matris neye göre?</b> <span class="small muted">eksenler, bileşenler ve temaların tanımı</span></summary><div class="small" style="line-height:1.55">
   <table class="t" style="margin-top:6px"><thead><tr><th>Eksen</th><th>Bileşen</th><th>Neyi ölçer, nasıl hesaplanır?</th><th class="n">Ağırlık</th></tr></thead><tbody>
    <tr><td rowspan="5"><b>Dikey: Çekicilik</b><div class="src">pazar + ihtiyaç</div></td><td>USD büyüme</td><td>Sektörde iki yılda da listede olan aynı firmaların cirosunun USD bazında yıllık bileşik büyümesi (enflasyon ve listeye giriş-çıkış etkisi ayıklanır).</td><td class="n">${W1.usdBuyume}</td></tr>
    <tr><td>Büyümenin genişliği</td><td>Bu firmaların kaçının USD bazında büyüdüğü (büyüme birkaç devden mi, sektörün genelinden mi geliyor?).</td><td class="n">${W1.genislik}</td></tr>
    <tr><td>Ölçek</td><td>Sektörün toplam ciro içindeki payı.</td><td class="n">${W1.olcek}</td></tr>
    <tr><td>Kârlılık eğilimi</td><td>FAVÖK marjının baz yıla göre değişimi (iyileşen marj = harcama kapasitesi).</td><td class="n">${W1.karlilik}</td></tr>
    <tr><td>İhtiyaç yoğunluğu</td><td>Sektör firmalarının yüzde kaçında o temada <b>güçlü</b> (≥ ${IHTIYAC.GUCLU} puan) ihtiyaç sinyali olduğu.</td><td class="n">${W1.ihtiyac}</td></tr>
    <tr><td rowspan="3"><b>Yatay: Kazanma gücü</b><div class="src">EY konumu</div></td><td>Penetrasyon</td><td>Sektördeki isimli ISO firmalarından EY ile kazanılmış işi olanların oranı.</td><td class="n">${W2.penetrasyon}</td></tr>
    <tr><td>Tema referansı</td><td>Bu sektörde, bu temada EY'nin yaptığı iş sayısı (credential'daki engagement adları/SMU'dan etiketlenir).</td><td class="n">${W2.temaReferansi}</td></tr>
    <tr><td>Kazanma oranı</td><td>Sektördeki açık fırsatlardan kazanıma dönüşenlerin oranı (en az 3 kapanmış fırsat gerekir).</td><td class="n">${W2.kazanmaOrani}</td></tr>
    <tr><td><b>Kabarcık</b></td><td>Beklenen gelir</td><td>Yeni müşteri hedefi × medyan iş × ${fmtPct(BZ.odul.kazanmaOlasiligi.yeniMusteri)} + çapraz satış hedefi × medyan iş × ${fmtPct(BZ.odul.kazanmaOlasiligi.caprazSatis)}.</td><td class="n">–</td></tr></tbody></table>
   <p>Her bileşen önce sektörler/adaylar arası <b>sıra yüzdeliğine</b> (0–100; o değerden düşük kalanların oranı, eşitler alttan sayılır) çevrilir, sonra ağırlıklı ortalaması alınır; böylece %, TL ve adet gibi farklı birimler karşılaştırılabilir. Eşik: çekicilik ≥ ${BZ.esik.cekicilik} ve kazanma gücü ≥ ${BZ.esik.kazanma}.</p>
   <p><b>Temalar ne demek?</b> Her tema bir ihtiyaç grubudur; firma puanı aşağıdaki veri kurallarının toplamıdır (js/kurallar.js):</p>
   <table class="t"><tbody>${TEMALAR.map(t => `<tr><td style="width:210px"><b>${esc(GH_TEMA_AD(t))}</b></td><td>${kuralOzeti(t).map(([l, p]) => `${esc(l)} <b>+${p}</b>`).join(' · ')}</td></tr>`).join('')}</tbody></table>
   <p class="muted">Örn. <b>Dönüşüm (büyüme / verimlilik)</b>: hızlı büyüyen (ciro YBBO'su en üst dilimde), sırada hızla yükselen, FAVÖK marjı düşen veya zarar eden firmalar — hızlı büyümeyi taşıyacak süreç/sistem ihtiyacı ya da verimlilik baskısı.</p></div></details>`;
}
function ghDetay(key) {
  const [sek, t] = key.split('|'), R = buyumeHesapla(), c = R.tumu.find(x => x.sek === sek && x.t === t); if (!c) return;
  if (c.cek == null) { c.cek = '–'; c.kaz = null; c.kutu = 'izle'; }
  const K = ghKutu(c.kutu), y = R.y, b = R.b, hz = ghHizmetler(t), SG = segments();
  const satir = (f, tip) => { const r1 = f.by[y], r0 = f.by[b], g = SG.get(f.id)[t], u = r0 && r0.ns > 0 && r1.ns > 0 && R.k0 && R.k1 ? cagr(r0.ns / R.k0, r1.ns / R.k1, R.n) : null;
    return `<tr><td><a href="#" data-fid="${f.id}">${esc(f.name)}</a>${eyPill(f.id)}</td><td class="small">${esc(f.il || '')}</td><td class="n">${fmtTL(r1.ns)}</td><td class="n">${u != null ? fmtPct(u) : '–'}</td><td class="n">${g.s}</td><td class="small">${esc(g.why.slice(0, 2).join(' · '))}</td><td class="small">${tip}</td></tr>`; };
  const L = c.yeni.map(f => [f, 'Yeni müşteri']).concat(R.hasCred ? c.capraz.map(f => [f, 'Çapraz satış']) : []).sort((p, q) => (q[0].by[y].ns || 0) - (p[0].by[y].ns || 0));
  $('#mbody').innerHTML = `<h2 style="margin-right:30px">${esc(sek)} × ${esc(GH_TEMA_AD(t))} <span class="pill" style="background:${K.renk};color:#fff">${esc(K.ad)}</span></h2>
   <div class="kpis"><div class="kpi"><div class="l">Çekicilik</div><div class="v">${c.cek}</div><div class="d">pazar ${c.pazar ?? '–'} · ihtiyaç ${c.pIht ?? '–'}</div></div>
    ${R.hasCred ? `<div class="kpi"><div class="l">Kazanma gücü</div><div class="v">${c.kaz ?? '–'}</div><div class="d">penetrasyon ${fmtPct(c.a.pen)} · ${c.ref} referans</div></div>` : ''}
    <div class="kpi"><div class="l">USD büyüme</div><div class="v">${c.a.usdG != null ? fmtPct(c.a.usdG) : '–'}</div><div class="d">yıllık, ${b}→${y}</div></div>
    <div class="kpi"><div class="l">Güçlü ihtiyaç</div><div class="v">${c.guclu.length}</div><div class="d">firma oranı ${fmtPct(c.yog)}</div></div>
    <div class="kpi hl"><div class="l">Beklenen gelir</div><div class="v" style="font-size:18px">${usdGoster(c.odul)}</div><div class="d">adreslenebilir ${usdGoster(c.adres)}</div></div></div>
   <div class="note"><b>Tez.</b> ${ghTez(c, R)}<br><b>Önerilen hamle:</b> ${esc(K.hamle)}</div>
   <div class="toolbar"><button class="b pri" data-sodak="${esc(sek)}" data-sodakkapv="" data-sodakt="${t}">Sektör panelini aç (bu temaya süzülü) ${IC.ok}</button></div>
   <div class="card" style="margin-top:8px"><h3>Puan kırılımı <small>bu adayın matristeki yeri neden burada?</small></h3>
    <table class="t"><thead><tr><th>Eksen</th><th>Bileşen</th><th class="n">Değer</th><th class="n">Sıra yüzdeliği (0–100)</th><th class="n">Ağırlık</th></tr></thead><tbody>
    ${[['Çekicilik', 'USD büyüme (aynı firmalar)', c.a.usdG != null ? fmtP(c.a.usdG) : '–', c.a.p.usdG, BUYUME.cekicilik.usdBuyume], ['Çekicilik', 'Büyüyen firma oranı', c.a.genislik != null ? fmtPct(c.a.genislik) : '–', c.a.p.genislik, BUYUME.cekicilik.genislik],
       ['Çekicilik', 'Ciro payı', fmtPct(c.a.pay), c.a.p.pay, BUYUME.cekicilik.olcek], ['Çekicilik', 'FAVÖK marjı değişimi', c.a.marjD != null ? (c.a.marjD >= 0 ? '+' : '') + NF1.format(c.a.marjD * 100) + ' puan' : '–', c.a.p.marjD, BUYUME.cekicilik.karlilik],
       ['Çekicilik', 'İhtiyaç yoğunluğu', fmtPct(c.yog) + ` (${c.guclu.length} firma)`, c.pIht, BUYUME.cekicilik.ihtiyac],
       ...(R.hasCred ? [['Kazanma', 'Penetrasyon', fmtPct(c.a.pen), c.a.p.pen, BUYUME.kazanma.penetrasyon], ['Kazanma', 'Tema referansı', c.ref + ' iş', c.pRef, BUYUME.kazanma.temaReferansi], ['Kazanma', 'Kazanma oranı', c.a.kazOran != null ? fmtPct(c.a.kazOran) : 'az veri', c.a.p.kazOran, BUYUME.kazanma.kazanmaOrani]] : []),
       ['Ödül', 'Beklenen gelir', usdGoster(c.odul), c.pOdul, (BUYUME.skor || {}).odul]].map(([e, b, v, p, w]) => `<tr><td class="small">${e}</td><td>${b}</td><td class="n">${v}</td><td class="n"><b>${p ?? '–'}</b></td><td class="n">${w}</td></tr>`).join('')}
    <tr style="font-weight:600;background:#fafafa"><td colspan="3">Sonuç: çekicilik ${c.cek ?? '–'}${R.hasCred ? ` · kazanma gücü ${c.kaz ?? '–'}` : ''} · skor ${c.skor ?? '–'}</td><td colspan="2" class="n">${esc(K.ad)}</td></tr></tbody></table>
    <p class="src"><b>${esc(GH_TEMA_AD(t))}</b> sinyali şu kurallarla puanlanır: ${kuralOzeti(t).map(([l, p]) => `${esc(l)} +${p}`).join(' · ')} (güçlü ≥ ${IHTIYAC.GUCLU}).</p></div>
   <div class="grid3" style="margin-top:10px"><div class="card"><h3>En sık ihtiyaç sinyalleri</h3><ul class="small">${c.neden.map(([k, v]) => `<li>${esc(k)} <b>(${v} firma)</b></li>`).join('') || '<li>–</li>'}</ul></div>
    <div class="card"><h3>Teklif (hizmet kataloğu)</h3><ul class="small">${hz.map(h => `<li>${esc(h.ad)} <span class="muted">(${esc(h.sl)})</span></li>`).join('') || '<li>–</li>'}</ul></div>
    <div class="card"><h3>Ödül hesabı</h3><p class="small">${c.yeni.length} yeni müşteri × ${usdGoster(c.med)} × ${fmtPct(BUYUME.odul.kazanmaOlasiligi.yeniMusteri)}${R.hasCred ? ` + ${c.capraz.length} çapraz satış × ${usdGoster(c.med)} × ${fmtPct(BUYUME.odul.kazanmaOlasiligi.caprazSatis)}` : ''} = <b>${usdGoster(c.odul)}</b><br><span class="src">Medyan iş: ${esc(c.medKay)}</span></p></div></div>
   <h3 style="margin-top:12px">Hedef firma listesi <small>${L.length} firma · ciroya göre · <a href="#" data-ghk="${ghKey(c)}">Excel'e aktar</a></small></h3>
   <div class="scroll" style="max-height:380px"><table class="t"><thead><tr><th>Firma</th><th>İl</th><th class="n">Ciro ${y}</th><th class="n">USD büyüme</th><th class="n">İhtiyaç puanı</th><th>Neden</th><th>Hedef tipi</th></tr></thead><tbody>${L.map(([f, tip]) => satir(f, tip)).join('') || '<tr><td colspan="7" class="empty">Hedef firma yok.</td></tr>'}</tbody></table></div>`;
  $('#modal').style.display = 'flex';
}

function ghExport(hedefKey) {
  const R = buyumeHesapla(), SG = segments(), y = R.y, pbx = v => Math.round(v);
  const hedefler = c => c.yeni.map(f => [f, 'Yeni müşteri']).concat(c.capraz.map(f => [f, 'Çapraz satış'])).map(([f, tip]) => ({'Büyüme alanı': `${c.sek} × ${GH_TEMA_AD(c.t)}`, 'Firma': f.name, 'İl': f.il || '', [`Ciro ${y} (TL)`]: f.by[y].ns, 'İhtiyaç puanı': SG.get(f.id)[c.t].s, 'Neden': SG.get(f.id)[c.t].why.join(' · '), 'Hedef tipi': tip}));
  if (hedefKey) { const [s, t] = hedefKey.split('|'), c = R.tumu.find(x => x.sek === s && x.t === t); if (c) xlsxOut(`hedef_firmalar_${today()}.xlsx`, [['Hedefler', hedefler(c)]]); return; }
  const ad = c => ({'Sektör': c.sek, 'Tema': GH_TEMA_AD(c.t), 'Kutu': ghKutu(c.kutu).ad, 'Seçim': c.rol === 'buyume' ? 'Büyüme alanı' : c.rol === 'bahis' ? 'Yatırım bahsi' : '', 'Skor': c.skor, 'Çekicilik': c.cek, 'Kazanma gücü': c.kaz, 'Pazar puanı': c.pazar,
    'USD büyüme (yıllık)': c.a.usdG, 'İhtiyaç oranı': c.yog, 'Güçlü ihtiyaçlı firma': c.guclu.length, 'Referans iş': c.ref, 'Yeni müşteri hedefi': c.yeni.length, 'Çapraz satış hedefi': c.capraz.length,
    'Medyan iş (USD)': pbx(c.med), 'Adreslenebilir (USD)': pbx(c.adres), 'Beklenen gelir (USD)': pbx(c.odul), 'Tez': ghTez(c, R).replace(/<[^>]+>/g, '')});
  xlsxOut(`buyume_alanlari_${R.b}_${R.y}_${today()}.xlsx`, [['Büyüme alanları', R.secili.map(ad)], ['Tüm adaylar', R.aday.map(ad)],
    ['Pazar (sektör)', R.sektorler.map(a => ({'Sektör': a.k, 'Firma': a.firms.length, 'Ciro payı': a.pay, 'TL büyüme': a.tlG, 'USD büyüme': a.usdG, 'USD büyüyen firma oranı': a.genislik, 'FAVÖK marjı Δ': a.marjD, 'İstihdam büyümesi': a.empG, 'EY penetrasyonu': R.hasCred ? a.pen : null, 'Fırsat kazanma oranı': a.kazOran}))],
    ['Hedef firmalar', R.secili.flatMap(hedefler)],
    ['Yöntem', [{'Alan': 'Dönem', 'Değer': `${R.b} → ${R.y}`}, {'Alan': 'Kur (TL/USD)', 'Değer': `${R.b}: ${R.k0} · ${R.y}: ${R.k1}`}, {'Alan': 'Çekicilik ağırlıkları', 'Değer': JSON.stringify(BUYUME.cekicilik)}, {'Alan': 'Kazanma ağırlıkları', 'Değer': JSON.stringify(BUYUME.kazanma)}, {'Alan': 'Kazanma olasılıkları', 'Değer': JSON.stringify(BUYUME.odul.kazanmaOlasiligi)}, {'Alan': 'Credential', 'Değer': R.hasCred ? 'yüklü' : 'yok (kazanma gücü hesaplanmadı)'}]]]);
}


// =========================================================================
// HARİTA ▸ KAPSAM × SEKTÖR POTANSİYELİ
// Seçili kapsamda (İstanbul dışı, Marmara dışı, bölge, grup veya tıklanan il) EY sektörlerinin büyüklüğü,
// EY erişimi (Türkiye ortalamasıyla karşılaştırmalı) ve erişilmemiş potansiyel.
// Potansiyel: her firma için en güçlü ihtiyaç teması; EY'siz firma → yeni müşteri, EY müşterisi ama o temada iş yok → çapraz satış.
// Tutar = medyan iş büyüklüğü (tema) × kazanma olasılığı (js/buyume_kurallari.js ▸ odul).
// =========================================================================
function kapsamKapsam(kapK) {
  const il = (S.ui.hsev || 'il') === 'il' ? S.ui.il : null;
  if (il) return {fn: r => r.il === il, ad: il, il};
  const ad = (kapsamlar().find(x => x[0] === kapK) || ['', 'Tüm Türkiye'])[1];
  return {fn: kapsamFn(kapK), ad, il: null};
}
function firmaPotansiyel(f, SG, M, eng) { // en güçlü ihtiyaç teması ve potansiyel tipi
  const g = SG.get(f.id); if (!g) return null;
  const temalar = TEMALAR.filter(t => g[t].s >= IHTIYAC.GUCLU).sort((p, q) => g[q].s - g[p].s); if (!temalar.length) return null;
  const P = BUYUME.odul.kazanmaOlasiligi, ey = eyHas(f.id);
  if (!ey) return {t: temalar[0], tip: 'Yeni müşteri', v: M.medIs[temalar[0]] * P.yeniMusteri, s: g[temalar[0]].s, why: g[temalar[0]].why[0] || ''};
  const eksik = temalar.filter(t => !(eng.get(f.id) || new Set()).has(TEMA_TAG[t])); if (!eksik.length) return null;
  return {t: eksik[0], tip: 'Çapraz satış', v: M.medIs[eksik[0]] * P.caprazSatis, s: g[eksik[0]].s, why: g[eksik[0]].why[0] || ''};
}
function kapsamSektorHesapla(kapK) {
  const y = S.ui.year, b = S.ui.base, n = y - b, K = kapsamKapsam(kapK), SG = segments(), M = ghMedIs(), k0 = usdKur(b), k1 = usdKur(y), hasCred = S.creds.length > 0;
  const eng = new Map(); for (const [fid, e] of S.firmEY.entries()) { const st = new Set(); for (const r of e.engs) if (r.tekrar !== 'kopya') for (const t of tagEng(r).tem) st.add(t); eng.set(fid, st); }
  const tum = rowsOf(y), kap = K.fn ? tum.filter(K.fn) : tum, m = new Map(), tr = new Map();
  const get = (mm, k) => { let a = mm.get(k); if (!a) mm.set(k, a = {k, n: 0, isimsiz: 0, ns: 0, firms: [], ey: 0, eyNs: 0, us0: 0, us1: 0, same: 0, pot: [], potV: 0, guclu: 0}); return a; };
  for (const r of tum) { const f = S.firms.get(r.id), k = f ? f.eySek : 'İsimsiz firmalar'; const a = get(tr, k); a.n++; a.ns += r.ns || 0; if (f) { a.firms.push(f); if (eyHas(f.id)) a.ey++; } }
  let isimsizTop = 0;
  for (const r of kap) {
    const f = S.firms.get(r.id); if (!f) { isimsizTop++; continue; } if (isHaric(f.id)) continue;
    const a = get(m, f.eySek); a.n++; a.ns += r.ns || 0; a.firms.push(f);
    if (eyHas(f.id)) { a.ey++; a.eyNs += r.ns || 0; }
    const r0 = f.by[b]; if (r0 && r0.ns > 0 && r.ns > 0 && k0 && k1 && n > 0) { a.same++; a.us0 += r0.ns / k0; a.us1 += r.ns / k1; }
    const g = SG.get(f.id); if (g && TEMALAR.some(t => g[t].s >= IHTIYAC.GUCLU)) a.guclu++;
    const p = firmaPotansiyel(f, SG, M, eng); if (p) { a.pot.push({f, ...p}); a.potV += p.v; }
  }
  const nsTop = sum([...m.values()].map(a => a.ns)), nsTR = sum(tum.map(r => r.ns || 0));
  const S_ = [...m.values()].map(a => { const t = tr.get(a.k) || {n: 0, ns: 0, ey: 0, firms: []};
    return Object.assign(a, {pay: nsTop ? a.ns / nsTop : 0, sekPayTR: t.ns ? a.ns / t.ns : 0, pen: a.firms.length ? a.ey / a.firms.length : 0, penNs: a.ns ? a.eyNs / a.ns : 0,
      penTR: t.firms.length ? t.ey / t.firms.length : 0, usdG: a.same >= 3 ? cagr(a.us0, a.us1, n) : null, yeni: a.pot.filter(p => p.tip === 'Yeni müşteri').length, capraz: a.pot.filter(p => p.tip === 'Çapraz satış').length}); })
    .sort((p, q) => q.potV - p.potV || q.ns - p.ns);
  const nF = sum(S_.map(a => a.firms.length)), nEY = sum(S_.map(a => a.ey));
  const trF = sum([...tr.values()].map(a => a.firms.length)), trEY = sum([...tr.values()].map(a => a.ey));
  return {K, y, b, S_, nsTop, nsTR, nF, nEY, pen: nF ? nEY / nF : 0, penTR: trF ? trEY / trF : 0, isimsizTop, potTop: sum(S_.map(a => a.potV)), hasCred, M};
}
function kapsamSektorBolumu(kapK) {
  const R = kapsamSektorHesapla(kapK), K = R.K, fp = v => usdGoster(v);
  if (!R.S_.length) return '';
  const top3 = R.S_.filter(a => a.potV > 0).slice(0, 3), alt = R.hasCred ? R.S_.filter(a => a.firms.length >= 5).sort((p, q) => (p.pen - p.penTR) - (q.pen - q.penTR))[0] : null;
  const Y = [];
  Y.push(`<b>${esc(K.ad)}</b>, ${R.y} listelerindeki sanayi cirosunun <b>${fmtPct(R.nsTR ? R.nsTop / R.nsTR : 0)}</b>'ini oluşturuyor (${fmtN(R.nF)} isimli firma${R.isimsizTop ? ` + ${R.isimsizTop} adını açıklamayan` : ''}).`);
  if (R.hasCred) Y.push(`EY bu firmaların <b>${fmtPct(R.pen)}</b>'ine erişiyor (${fmtN(R.nEY)} / ${fmtN(R.nF)}); Türkiye geneli ${fmtPct(R.penTR)}.`);
  if (top3.length) Y.push(`Erişilmemiş potansiyelin en büyük olduğu sektörler: ${top3.map(a => `<b>${esc(a.k)}</b> (${a.yeni} yeni${R.hasCred ? ` + ${a.capraz} çapraz` : ''} · ${fp(a.potV)})`).join(', ')}. Toplam tahmini potansiyel ≈ <b>${fp(R.potTop)}</b>.`);
  if (alt && alt.pen < alt.penTR) Y.push(`Erişimin Türkiye ortalamasının en çok altında kaldığı sektör: <b>${esc(alt.k)}</b> (${fmtPct(alt.pen)} vs Türkiye ${fmtPct(alt.penTR)}).`);
  const kontrol = konumKontrol(K);
  return `<div class="card" style="margin-top:12px"><h3>Sektör potansiyeli — ${esc(K.ad)} <small>${R.y} · ${K.il ? 'tıklanan il' : 'kapsam seçicisi'} · satıra tıklayınca firmalar açılır</small></h3>
   <div class="note">${Y.join(' ')}</div>
   <div class="scroll"><table class="t"><thead><tr><th style="min-width:190px">${sekSisAd()}</th><th class="n">Firma</th><th class="n">Ciro ${R.y}</th><th class="n" title="Kapsamın toplam cirosundaki pay">Kapsam payı</th><th class="n" title="Sektörün Türkiye cirosunun ne kadarı bu kapsamda">Sektörün TR'deki payı</th><th class="n">USD büyüme</th>${R.hasCred ? '<th class="n">EY erişimi</th><th class="n" title="EY ilişkili firmaların ciro payı">Ciro erişimi</th><th class="n">TR erişimi</th>' : ''}<th class="n">Güçlü ihtiyaç</th><th class="n">Yeni hedef</th>${R.hasCred ? '<th class="n">Çapraz hedef</th>' : ''}<th class="n">Potansiyel</th></tr></thead><tbody>
   ${R.S_.map(a => `<tr class="click" data-ksek="${esc(a.k)}"><td><b>${esc(a.k)}</b></td><td class="n">${a.firms.length}</td><td class="n" style="white-space:nowrap">${fmtTL(a.ns)}</td><td class="n">${fmtPct(a.pay)}</td><td class="n">${fmtPct(a.sekPayTR)}</td><td class="n">${a.usdG != null ? fmtPct(a.usdG) : '–'}</td>
     ${R.hasCred ? `<td class="n" style="white-space:nowrap;color:${a.pen < a.penTR ? '#B9251C' : '#168A52'}"><b>${a.ey}/${a.firms.length}</b> · ${fmtPct(a.pen)}</td><td class="n">${fmtPct(a.penNs)}</td><td class="n">${fmtPct(a.penTR)}</td>` : ''}
     <td class="n">${a.guclu}</td><td class="n">${a.yeni}</td>${R.hasCred ? `<td class="n">${a.capraz}</td>` : ''}<td class="n"><b>${fp(a.potV)}</b></td></tr>`).join('')}
   <tr><td><b>Toplam</b></td><td class="n"><b>${R.nF}</b></td><td class="n" style="white-space:nowrap"><b>${fmtTL(R.nsTop)}</b></td><td class="n">100%</td><td class="n">${fmtPct(R.nsTR ? R.nsTop / R.nsTR : 0)}</td><td></td>${R.hasCred ? `<td class="n" style="white-space:nowrap"><b>${R.nEY}/${R.nF}</b> · ${fmtPct(R.pen)}</td><td></td><td class="n">${fmtPct(R.penTR)}</td>` : ''}<td class="n">${sum(R.S_.map(a => a.guclu))}</td><td class="n">${sum(R.S_.map(a => a.yeni))}</td>${R.hasCred ? `<td class="n">${sum(R.S_.map(a => a.capraz))}</td>` : ''}<td class="n"><b>${fp(R.potTop)}</b></td></tr></tbody></table></div>
   <p class="src">Erişim paydası isimli firmalardır (ISO'nun adını açıklamayan firmalar credential ile eşleşemez). TR erişimi: sektörün tüm Türkiye'deki EY erişimi; EY erişimi kırmızıysa bu kapsamda Türkiye ortalamasının altında, yeşilse üstünde. Potansiyel: her firmanın en güçlü ihtiyaç teması × medyan iş × kazanma olasılığı (yeni ${fmtPct(BUYUME.odul.kazanmaOlasiligi.yeniMusteri)}, çapraz ${fmtPct(BUYUME.odul.kazanmaOlasiligi.caprazSatis)}); varsayımlar js/buyume_kurallari.js. ${pbSec()}</p>
   ${kontrol}</div>`;
}
function kapsamSektorModal(sek) {
  const R = kapsamSektorHesapla(S.ui.hkap || ''), a = R.S_.find(x => x.k === sek); if (!a) return; const y = R.y, b = R.b, k0 = usdKur(b), k1 = usdKur(y);
  const pot = new Map(a.pot.map(p => [p.f.id, p]));
  const L = a.firms.slice().sort((p, q) => (pot.has(q.id) ? pot.get(q.id).v : -1) - (pot.has(p.id) ? pot.get(p.id).v : -1) || (q.by[y].ns || 0) - (p.by[y].ns || 0));
  $('#mbody').innerHTML = `<h2 style="margin-right:30px">${esc(sek)} — ${esc(R.K.ad)}</h2>
   <div class="kpis"><div class="kpi"><div class="l">Firma</div><div class="v">${a.firms.length}</div><div class="d">ciro ${fmtTL(a.ns)}</div></div>
    ${R.hasCred ? `<div class="kpi"><div class="l">EY erişimi</div><div class="v">${a.ey} / ${a.firms.length}</div><div class="d">${fmtPct(a.pen)} · Türkiye ${fmtPct(a.penTR)}</div></div>` : ''}
    <div class="kpi"><div class="l">Hedef</div><div class="v">${a.yeni + a.capraz}</div><div class="d">${a.yeni} yeni${R.hasCred ? ` · ${a.capraz} çapraz` : ''}</div></div>
    <div class="kpi hl"><div class="l">Tahmini potansiyel</div><div class="v" style="font-size:18px">${usdGoster(a.potV)}</div></div></div>
   <div class="scroll" style="max-height:520px"><table class="t"><thead><tr><th>Firma</th><th>İl</th><th class="n">Sıra</th><th class="n">Ciro ${y}</th><th class="n">USD büyüme</th><th>EY</th><th>Potansiyel</th><th>En güçlü ihtiyaç</th><th class="n">Tutar</th></tr></thead><tbody>
   ${L.map(f => { const r1 = f.by[y], r0 = f.by[b], p = pot.get(f.id), u = r0 && r0.ns > 0 && r1.ns > 0 && k0 && k1 ? cagr(r0.ns / k0, r1.ns / k1, y - b) : null;
     return `<tr><td><a href="#" data-fid="${f.id}">${esc(f.name)}</a>${konumNot(f, r1)}</td><td class="small">${esc(f.il || '')}</td><td class="n">${r1.cr}</td><td class="n">${fmtTL(r1.ns)}</td><td class="n">${u != null ? fmtPct(u) : '–'}</td><td>${eyPill(f.id)}</td>
       <td class="small">${p ? esc(p.tip) : '<span class="muted">–</span>'}</td><td class="small">${p ? `<b>${esc(GH_TEMA_AD(p.t))}</b> (${p.s})<div class="src">${esc(p.why)}</div>` : ''}</td><td class="n">${p ? usdGoster(p.v) : ''}</td></tr>`; }).join('')}</tbody></table></div>`;
  $('#modal').style.display = 'flex';
}
// ----- Konum kontrolü: ISO'daki merkez ili ile kayıtlı olunan oda ili farklı olan firmalar -----
const odaIli = r => r && r.oda ? ilFromOda(r.oda) : null;
const konumNot = (f, r) => { const o = odaIli(r); return o && f.il && o !== f.il ? `<div class="src" title="ISO merkez ili ${esc(f.il)}; kayıtlı oda ${esc(r.oda)}">${IC.flag} oda: ${esc(o)}</div>` : ''; };
function konumKontrol(K) {
  const y = S.ui.year, A = [], B = [];
  for (const r of rowsOf(y)) { const f = S.firms.get(r.id); if (!f) continue; const o = odaIli(r); if (!o || !f.il || o === f.il) continue;
    const ici = K.fn ? K.fn(r) : true, odaIci = K.fn ? K.fn(Object.assign({}, r, {il: o})) : true;
    if (ici && !odaIci) A.push([f, r, o]); else if (!ici && odaIci) B.push([f, r, o]); else if (!K.fn) A.push([f, r, o]); }
  if (!A.length && !B.length) return '';
  const tablo = L => `<table class="t"><thead><tr><th>Firma</th><th>ISO merkez ili</th><th>Kayıtlı oda (ili)</th><th class="n">Ciro ${y}</th><th>EY</th></tr></thead><tbody>${L.sort((p, q) => (q[1].ns || 0) - (p[1].ns || 0)).map(([f, r, o]) => `<tr><td><a href="#" data-fid="${f.id}">${esc(f.name)}</a></td><td>${esc(f.il)}${S.ov[f.id] && S.ov[f.id].il ? ' <span class="pill p-yok">elle</span>' : ''}</td><td class="small">${esc(r.oda)} <b>(${esc(o)})</b></td><td class="n">${fmtTL(r.ns)}</td><td>${eyPill(f.id)}</td></tr>`).join('')}</tbody></table>`;
  return `<details style="margin-top:10px"><summary><b>Konum kontrolü</b> — merkez ili ile oda ili farklı ${A.length + B.length} firma <span class="small muted">(ör. merkezi Ankara'da, üretimi/oda kaydı başka ilde olan firmalar)</span></summary>
   <p class="small">Uygulama ISO'nun verdiği <b>merkez adresi ilini</b> kullanır. Bazı firmaların üretimi ve oda kaydı başka ildedir (ör. Arca Savunma: merkez Ankara/Çankaya, fabrika ve oda kaydı Sungurlu/Çorum). İl düzeltmek için firmayı açıp <b>Düzenle ▸ İl (düzeltme)</b> alanını değiştirin; değişiklik harita, sektör ve büyüme hesaplarına yansır ve ortak çalışma geçmişine yazılır.</p>
   ${A.length ? `<h4>${K.fn ? `Kapsamda sayılan ama oda kaydı kapsam dışında olan (${A.length})` : `Tüm firmalar (${A.length})`}</h4><div class="scroll" style="max-height:300px">${tablo(A)}</div>` : ''}
   ${B.length ? `<h4>Kapsam dışında sayılan ama oda kaydı kapsamda olan (${B.length})</h4><div class="scroll" style="max-height:300px">${tablo(B)}</div>` : ''}</details>`;
}

// Puan dökümü: her bileşen sektörler/adaylar arası yüzdelik (0–100) × ağırlık. Kartta "neden bu alan?" sorusunun cevabı.
function ghPuanDokum(c, R) {
  const W1 = BUYUME.cekicilik, W2 = BUYUME.kazanma, WS = BUYUME.skor, P = BUYUME.odul.kazanmaOlasiligi, y = v => v == null ? '–' : NF0.format(v);
  const sat = (ad, p, w, ham) => `<tr><td>${ad}${ham ? `<div class="src">${ham}</div>` : ''}</td><td class="n">${y(p)}</td><td class="n">%${w}</td></tr>`;
  return `<details class="gh-dokum" onclick="event.stopPropagation()"><summary class="small"><b>Neden bu alan? Puan dökümü</b></summary>
   <table class="t small" style="margin-top:4px"><thead><tr><th>Bileşen</th><th class="n">Yüzdelik</th><th class="n">Ağırlık</th></tr></thead><tbody>
   <tr><td colspan="3"><b>Çekicilik ${y(c.cek)}</b></td></tr>
   ${sat('USD büyüme (aynı firmalar)', c.a.p.usdG, W1.usdBuyume, c.a.usdG != null ? 'yıllık ' + fmtP(c.a.usdG) : '')}${sat('Büyüyen firma oranı', c.a.p.genislik, W1.genislik)}${sat('Sektörün ciro payı', c.a.p.pay, W1.olcek)}${sat('FAVÖK marjı değişimi', c.a.p.marjD, W1.karlilik)}
   ${sat('Güçlü ihtiyaç yoğunluğu', c.pIht, W1.ihtiyac, `${fmtN(c.guclu.length)} / ${fmtN(c.a.firms.length)} firma (${fmtPct(c.yog)})`)}
   ${R.hasCred ? `<tr><td colspan="3"><b>Kazanma gücü ${y(c.kaz)}</b></td></tr>${sat('EY penetrasyonu', c.a.p.pen, W2.penetrasyon)}${sat('Bu temada referans iş', c.pRef, W2.temaReferansi, fmtN(c.ref) + ' iş')}${sat('Fırsat kazanma oranı', c.a.p.kazOran, W2.kazanmaOrani)}` : ''}
   <tr><td colspan="3"><b>Ödül ${usdGoster(c.odul)}</b> <span class="src">${fmtN(c.yeni.length)} yeni × ${usdGoster(c.med)} × ${fmtPct(P.yeniMusteri)}${R.hasCred ? ` + ${fmtN(c.capraz.length)} çapraz × ${usdGoster(c.med)} × ${fmtPct(P.caprazSatis)}` : ''} · iş büyüklüğü: ${esc(c.medKay || '')}</span></td></tr>
   </tbody></table>
   <div class="src">Skor ${y(c.skor)} = çekicilik ×%${WS.cekicilik}${R.hasCred ? ` + kazanma gücü ×%${WS.kazanma}` : ''} + ödül yüzdeliği ×%${WS.odul}. Yüzdelik: bu adayın değeri diğer adayların yüzde kaçından yüksek. Kutu: çekicilik ≥ ${BUYUME.esik.cekicilik}${R.hasCred ? ` ve kazanma gücü ≥ ${BUYUME.esik.kazanma}` : ''} → Hücum et.</div></details>`;
}
