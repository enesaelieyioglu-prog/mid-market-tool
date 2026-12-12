/* =========================================================================
   12d — SEKTÖR ODAK PANELİ
   Bir sektöre tıklanınca: odaklar (hangi ihtiyaç temalarına yüklenmeli), otomatik notlar,
   EY'nin OLDUĞU / OLMADIĞI firmalar ve "Bu analiz neye dayanıyor?" açıklaması.
   Kapsam: Tüm Türkiye, harita kapsamları (İstanbul dışı, Marmara dışı, bölge, grup) veya tek il.
   Kurallar ve eşikler js/kurallar.js (IHTIYAC) ve js/buyume_kurallari.js (BUYUME) dosyalarından okunur.
   ========================================================================= */
const TL_ = v => fmtTL(v);
// İhtiyaç kurallarının okunur özeti (kurallar.js'deki değerlerden üretilir; dosya değişirse açıklama da değişir)
function kuralOzeti(t) {
  const I = IHTIYAC[t] || {}, p = I.puan || {}, nb = v => NF0.format(v), L = [];
  if (t === 'surdurulebilirlik') L.push([`Enerji/emisyon yoğun sektör (${(I.yuksekEtkiSektor || []).length} ISIC sektörü)`, p.yuksekEtki], ['Orta etkili sektör', p.ortaEtki], ['AB karbon düzenlemesi (SKDM/CBAM) kapsamındaki sektörde ihracatçı', p.cbamIhracatci], [`İhracat ≥ ${nb((I.buyukIhracatBinDolar || 0) / 1000)} mn $ (tedarik zinciri baskısı)`, p.buyukIhracat], [`TSRS kapsamı (aktif ≥ ${nb((I.tsrs || {}).aktifTL / 1e9)} mlr TL, satış ≥ ${nb((I.tsrs || {}).netSatisTL / 1e9)} mlr TL, çalışan ≥ ${nb((I.tsrs || {}).calisan)}; 3'ten 2'si)`, p.tsrs]);
  else if (t === 'organizasyon') L.push([`Çalışan ≥ ${nb(I.buyukCalisan)}`, p.buyukCalisan], [`Çalışan ≥ ${nb(I.cokBuyukCalisan)} (ek)`, p.cokBuyukCalisan], [`Aynı firmada çalışan artışı ≥ %${Math.round(I.calisanArtisOrani * 100)} veya ≥ ${nb(I.calisanArtisKisi)} kişi`, p.calisanArtisi], [`Sırada ≥ ${I.siraYukselisi} basamak yükseliş`, p.siraYukselisi], ['İkinci 500\'den ISO 500\'e geçiş', p.listeAtlama]);
  else if (t === 'yonetisim') L.push([`Firma yaşı ≥ ${I.yasEsigi} (kuşak geçişi)`, p.yas30], [`Yaş ≥ ${I.yasliEsik} (ek)`, p.yas50], ['Özel sermaye / aile şirketi', p.aileOzel], ['Aile şirketi beyanı (ek bilgi)', p.aileBeyan], ['Halka açık', p.halkaAcik], [`Büyük ölçek (birleşik sıra ≤ ${I.buyukSira})`, p.buyukOlcek]);
  else if (t === 'donusum') L.push([`Net satış YBBO'su en üst %${Math.round((1 - I.ybboYuzdelik) * 100)}'de`, p.hizliBuyume], [`Sırada ≥ ${I.siraYukselisi} basamak yükseliş`, p.siraYukselisi], [`FAVÖK marjı ≥ ${Math.round(I.favokMarjDususPuan * 100)} puan düşüş`, p.marjDusus], ['Zarar', p.zarar]);
  else if (t === 'ihracat') L.push([`İhracat YBBO ($) ≥ %${Math.round(I.ihracatYbbo * 100)}`, p.ihracatBuyume], [`İhracat ≥ ${nb(I.anlamliIhracatBinDolar / 1000)} mn $`, p.anlamliIhracat], ['Yerli sermaye', p.yerliSermaye], [`Markalaşmaya uygun sektör (${(I.markaSektor || []).length} ISIC sektörü)`, p.markaSektor]);
  return L.filter(x => x[1]);
}
function sodakKapsam(kap) {
  if (kap && kap.startsWith('il:')) { const il = kap.slice(3); return {fn: r => r.il === il, ad: il}; }
  return {fn: kapsamFn(kap), ad: (kapsamlar().find(x => x[0] === kap) || ['', 'Tüm Türkiye'])[1]};
}
function sektorOdakHesapla(sek, kap) {
  const y = S.ui.year, b = S.ui.base, n = y - b, k0 = usdKur(b), k1 = usdKur(y), K = sodakKapsam(kap), SG = segments(), M = ghMedIs(), eng = ghEngMap(), hasCred = S.creds.length > 0;
  const tum = rowsOf(y).filter(r => { const f = S.firms.get(r.id); return f && !isHaric(f.id) && f.eySek === sek; });
  const sekTR = tum, kapR = K.fn ? tum.filter(K.fn) : tum;
  const F = kapR.map(r => { const f = S.firms.get(r.id), g = SG.get(f.id), r0 = f.by[b], st = eyStatus(f.id), ey = eyHas(f.id), yap = eng.get(f.id) || new Set();
    const guclu = g ? TEMALAR.filter(t => g[t].s >= IHTIYAC.GUCLU).sort((p, q) => g[q].s - g[p].s) : [];
    const e = S.firmEY.get(f.id), tip = e ? [...new Set(e.engs.filter(x => x.tekrar !== 'kopya').flatMap(x => tagEng(x).tem.concat(tagEng(x).tip)))].map(k => TAG_AD[k] || k) : [];
    return {f, r, g, ey, st, yap, guclu, eksik: guclu.filter(t => !yap.has(TEMA_TAG[t])), tip, e, opp: S.firmOpp.has(f.id), pot: firmaPotansiyel(f, SG, M, eng),
      usdG: r0 && r0.ns > 0 && r.ns > 0 && k0 && k1 && n > 0 ? cagr(r0.ns / k0, r.ns / k1, n) : null}; }).sort((p, q) => (q.r.ns || 0) - (p.r.ns || 0));
  const varF = F.filter(x => x.ey), yokF = F.filter(x => !x.ey), ns = sum(F.map(x => x.r.ns || 0)), nsTR = sum(sekTR.map(r => r.ns || 0));
  let u0 = 0, u1 = 0, sn = 0; for (const x of F) { const r0 = x.f.by[b]; if (r0 && r0.ns > 0 && x.r.ns > 0 && k0 && k1) { sn++; u0 += r0.ns / k0; u1 += x.r.ns / k1; } }
  const tumIsimli = rowsOf(y).filter(r => S.firms.get(r.id) && !isHaric(r.id)), penTum = tumIsimli.length ? tumIsimli.filter(r => eyHas(r.id)).length / tumIsimli.length : 0;
  const tema = TEMALAR.map(t => { const G = F.filter(x => x.guclu.includes(t)), neden = {};
      for (const x of G) for (const w of x.g[t].why) { const k = nedenKisa(w); if (k) neden[k] = (neden[k] || 0) + 1; }
      const refF = F.filter(x => x.yap.has(TEMA_TAG[t]));
      return {t, ad: GH_TEMA_AD(t), G, gucluN: G.length, oran: F.length ? G.length / F.length : 0, varN: G.filter(x => x.ey).length, yokN: G.filter(x => !x.ey).length, refN: refF.length,
        caprazN: G.filter(x => x.ey && !x.yap.has(TEMA_TAG[t])).length, potV: sum(F.filter(x => x.pot && x.pot.t === t).map(x => x.pot.v)), med: M.medIs[t], medKay: M.medKay[t],
        neden: Object.entries(neden).sort((p, q) => q[1] - p[1]).slice(0, 4), hizmet: ghHizmetler(t).slice(0, 4)}; })
    .sort((p, q) => q.potV - p.potV || q.gucluN - p.gucluN);
  tema.forEach((x, i) => x.sira = x.gucluN >= 2 && i < 3 ? i + 1 : null);
  const ilSay = {}; for (const x of F) { const k = x.f.il || '–'; const a = ilSay[k] = ilSay[k] || {n: 0, ey: 0, pot: 0}; a.n++; if (x.ey) a.ey++; if (x.pot) a.pot += x.pot.v; }
  return {sek, kap, K, y, b, F, varF, yokF, ns, nsTR, usdG: sn >= 3 ? cagr(u0, u1, n) : null, sameN: sn, pen: F.length ? varF.length / F.length : 0, penTum, tema, potV: sum(F.map(x => x.pot ? x.pot.v : 0)),
    iller: Object.entries(ilSay).sort((p, q) => q[1].pot - p[1].pot), hasCred, top5: F.length ? sum(F.slice(0, 5).map(x => x.r.ns || 0)) / (ns || 1) : 0, M, k0, k1};
}
function sektorOdakNotlar(R) {
  const N = [], od = R.tema.filter(x => x.sira), aktif = R.varF.filter(x => x.st === 'aktif').length, gecmis = R.varF.filter(x => x.st === 'gecmis');
  N.push(`<b>Büyüklük ve büyüme.</b> ${esc(R.K.ad)} kapsamında ${R.F.length} firma, ${R.y} cirosu ${TL_(R.ns)}${R.K.fn ? ` (sektörün Türkiye cirosundaki payı ${fmtPct(R.nsTR ? R.ns / R.nsTR : 0)})` : ''}. ${R.usdG != null ? `Aynı ${R.sameN} firmanın cirosu USD bazında yıllık <b>${fmtP(R.usdG)}</b> değişti (${R.b}→${R.y}).` : ''} ${R.F.length > 5 ? `En büyük 5 firmanın ciro payı ${fmtPct(R.top5)}${R.top5 > 0.6 ? ' — sektör birkaç büyük oyuncuda yoğunlaşmış, hesap bazlı (key account) yaklaşım uygun' : ''}.` : ''}`);
  if (R.hasCred) N.push(`<b>EY konumu.</b> EY var: <b>${R.varF.length}</b> firma (erişim ${fmtPct(R.pen)}; tüm sektörlerde ortalama ${fmtPct(R.penTum)}). EY yok: <b>${R.yokF.length}</b> firma. Aktif ilişki: ${aktif}${gecmis.length ? `; geçmişte kalmış ilişki: <b>${gecmis.length}</b> — yeniden aktive etmek yeni müşteri kazanmaktan daha kolaydır` : ''}.`);
  if (od.length) N.push(`<b>Önerilen odak.</b> ${od.map(x => `<b>${esc(x.ad)}</b> (${x.gucluN} firmada güçlü sinyal${x.neden[0] ? `; en sık neden: ${esc(x.neden[0][0])}` : ''})`).join(' ve ')}. ${R.hasCred && od[0] ? (od[0].refN ? `EY'nin ${esc(od[0].ad)} temasında bu sektörde ${od[0].refN} firmada referansı var; satış hikâyesi bu referanslarla kurulabilir.` : `EY'nin ${esc(od[0].ad)} temasında bu sektörde <b>henüz referansı yok</b> — ilk iş bir referans projesi olarak konumlanmalı.`) : ''}`);
  else N.push('<b>Önerilen odak.</b> Bu kapsamda güçlü ihtiyaç sinyali taşıyan firma çok az; sektör fırsatçı izlenmeli.');
  const ilk = R.yokF.filter(x => x.pot).sort((p, q) => q.pot.v - p.pot.v || (q.r.ns || 0) - (p.r.ns || 0)).slice(0, 5);
  if (ilk.length) N.push(`<b>${R.hasCred ? 'İlk temas (EY\'nin olmadığı)' : 'İlk temas listesi'}.</b> ${ilk.map(x => `${esc(x.f.name)} <span class="muted">(${esc(x.f.il || '')}, ${esc(GH_TEMA_AD(x.pot.t))})</span>`).join(', ')}.`);
  const cs = R.varF.filter(x => x.eksik.length).slice(0, 4);
  if (R.hasCred && cs.length) N.push(`<b>Çapraz satış (EY'nin olduğu).</b> ${cs.map(x => `${esc(x.f.name)} → ${x.eksik.slice(0, 2).map(t => esc(GH_TEMA_AD(t))).join(', ')}`).join('; ')}.`);
  if (!R.K.fn || !R.kap.startsWith('il:')) { const il = R.iller.filter(([, a]) => a.pot > 0).slice(0, 4); if (il.length) N.push(`<b>Coğrafya.</b> Potansiyel en çok ${il.map(([k, a]) => `${esc(k)} (${a.n} firma${R.hasCred ? `, EY ${a.ey}` : ''})`).join(', ')} illerinde.`); }
  return N;
}
function sektorOdakModal(sek, kap) {
  if (sek != null) S.ui.sodak = {sek, kap: kap ?? (S.ui.il ? 'il:' + S.ui.il : (S.ui.hkap || '')), t: '', sek2: 'yok'};
  const st = S.ui.sodak; if (!st) return; const R = sektorOdakHesapla(st.sek, st.kap), lider = (SEKTOR.liderler || {})[st.sek] || '', hasCred = R.hasCred, T = st.t;
  const filt = A => T ? A.filter(x => x.guclu.includes(T)) : A;
  const ilOps = [...new Set(rowsOf(R.y).map(r => S.firms.get(r.id)).filter(f => f && f.eySek === st.sek && f.il).map(f => f.il))].sort((a, b) => a.localeCompare(b, 'tr'));
  const sel = `<select data-sodakkap>${kapsamlar().map(([k, l]) => `<option value="${esc(k)}" ${st.kap === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}<optgroup label="İl">${ilOps.map(il => `<option value="il:${esc(il)}" ${st.kap === 'il:' + il ? 'selected' : ''}>${esc(il)}</option>`).join('')}</optgroup></select>`;
  const pill = x => x.st === 'aktif' ? '<span class="pill p-akt">EY · aktif</span>' : x.st === 'gecmis' ? '<span class="pill p-gec">EY · geçmiş</span>' : '<span class="pill p-yok">EY yok</span>';
  const temaChip = t => `<span class="pill" style="background:#f1f1f4;color:#333;margin:1px">${esc(IHTIYAC[t].kisa || GH_TEMA_AD(t))}</span>`;
  const odakKart = x => `<tr class="click ${T === x.t ? 'sel' : ''}" data-sotema="${x.t}" style="${T === x.t ? 'background:#fff8b3' : ''}"><td>${x.sira ? `<span class="pill" style="background:#161D23;color:#FFE600">Odak ${x.sira}</span> ` : ''}<b>${esc(x.ad)}</b>
      <div class="src">${x.neden.length ? 'Nedenler: ' + x.neden.map(([k, v]) => `${esc(k)} (${v})`).join(' · ') : 'güçlü sinyal yok'}</div>${x.hizmet.length ? `<div class="src">Teklif: ${x.hizmet.map(h => esc(h.ad)).join(' · ')}</div>` : ''}</td>
     <td class="n"><b>${x.gucluN}</b><div class="src">${fmtPct(x.oran)} firma</div></td>${hasCred ? `<td class="n" style="color:#168A52">${x.varN}</td><td class="n" style="color:#B9251C"><b>${x.yokN}</b></td><td class="n">${x.refN}<div class="src">firmada iş</div></td><td class="n">${x.caprazN}</td>` : `<td class="n">${x.yokN}</td>`}
     <td class="n"><b>${usdGoster(x.potV)}</b><div class="src">medyan iş ${usdGoster(x.med)}</div></td></tr>`;
  const varT = filt(R.varF), yokT = filt(R.yokF).slice().sort((p, q) => (q.pot ? q.pot.v : 0) - (p.pot ? p.pot.v : 0) || (q.r.ns || 0) - (p.r.ns || 0));
  const tabVar = `<table class="t"><thead><tr><th>Firma</th><th>İl</th><th class="n">Ciro ${R.y}</th><th>Durum</th><th>EY'nin yaptığı işler</th><th class="n">Son FY</th><th>Güçlü ihtiyaç</th><th>Çapraz satış (yapılmamış tema)</th>${pc('<th>Partner</th>')}</tr></thead><tbody>
    ${varT.map(x => `<tr><td><a href="#" data-fid="${x.f.id}"><b>${esc(x.f.name)}</b></a></td><td class="small">${esc(x.f.il || '')}</td><td class="n" style="white-space:nowrap">${TL_(x.r.ns)}</td><td>${pill(x)}</td><td class="small">${x.tip.slice(0, 4).map(esc).join(', ') || '–'}<div class="src">${x.e ? x.e.engs.length + ' iş' : ''}</div></td><td class="n">${x.e && x.e.lastFY ? 'FY' + String(x.e.lastFY).slice(2) : ''}</td>
      <td>${x.guclu.map(temaChip).join('') || '<span class="muted small">–</span>'}</td><td class="small">${x.eksik.length ? x.eksik.map(t => `<b>${esc(GH_TEMA_AD(t))}</b>`).join(', ') + `<div class="src">${esc(x.g[x.eksik[0]].why[0] || '')}</div>` : '<span class="muted">–</span>'}</td>${pc(`<td class="small">${esc([...(x.e ? x.e.partners : [])].slice(0, 2).join(', '))}</td>`)}</tr>`).join('') || `<tr><td colspan="9" class="empty">${T ? 'Bu odakta' : 'Bu kapsamda'} EY'nin olduğu firma yok.</td></tr>`}</tbody></table>`;
  const tabYok = `<table class="t"><thead><tr><th>Firma</th><th>İl</th><th class="n">Ciro ${R.y}</th><th class="n">USD YBBO</th><th>Güçlü ihtiyaç</th><th>Neden (veriden)</th><th class="n">Tahmini potansiyel</th><th>Not</th></tr></thead><tbody>
    ${yokT.map(x => `<tr><td><a href="#" data-fid="${x.f.id}"><b>${esc(x.f.name)}</b></a>${konumNot(x.f, x.r)}</td><td class="small">${esc(x.f.il || '')}</td><td class="n" style="white-space:nowrap">${TL_(x.r.ns)}</td><td class="n">${x.usdG != null ? fmtP(x.usdG) : '–'}</td>
      <td>${x.guclu.map(t => `${temaChip(t)}<span class="src">${x.g[t].s}</span>`).join(' ') || '<span class="muted small">güçlü sinyal yok</span>'}</td><td class="small">${x.pot ? esc(x.g[x.pot.t].why.slice(0, 2).join(' · ')) : ''}</td><td class="n">${x.pot ? usdGoster(x.pot.v) : ''}</td><td>${x.opp ? '<span class="pill p-ins">açık fırsat var</span>' : ''}</td></tr>`).join('') || `<tr><td colspan="8" class="empty">${T ? 'Bu odakta' : 'Bu kapsamda'} EY'nin olmadığı firma yok.</td></tr>`}</tbody></table>`;
  const B = BUYUME.odul.kazanmaOlasiligi;
  const neye = `<details ${st.acik ? 'open' : ''} data-sodakdet style="margin-top:12px"><summary><b>Bu analiz neye dayanıyor?</b> <span class="small muted">veri, tanımlar, kurallar ve formüller</span></summary><div class="small" style="line-height:1.55;margin-top:6px">
    <p><b>Veri.</b> İSO 500 + İkinci 500, ${R.y} listeleri (baz yıl ${R.b}). Ciro = net satış (TL, nominal). ISO'nun adını açıklamadığı firmalar ve elle "hariç" işaretlenenler analiz dışıdır. İl = ISO'daki merkez adresi (bkz. Konum kontrolü).</p>
    <p><b>Sektör.</b> Firmanın İSO/ISIC sektörü EY sektörüne Ayarlar ▸ NACE → EY sektörü tablosuyla eşlenir; firma bazında elle düzeltme yapılabilir.</p>
    ${hasCred ? `<p><b>"EY var" tanımı.</b> Credential'da firmayla eşleşen en az bir <b>kazanılmış</b> iş (Brand New Win, Recurring, Expansion, Multiple Services…). Açık fırsatlar ilişki sayılmaz ("açık fırsat var" notuyla gösterilir). Son iki FY içinde iş varsa <b>aktif</b>, yoksa <b>geçmiş</b>. Eşleşmeler Eşleştirme sekmesinden onaylanır/düzeltilir.${odak() !== 'Tümü' ? ` Şu an service line odağı: <b>${esc(odak())}</b> (yalnızca bu hattaki işler sayılıyor).` : ''}</p>` : '<p><b>"EY var" tanımı.</b> Credential yüklenmediği için EY durumu hesaplanmadı.</p>'}
    <p><b>Güçlü ihtiyaç sinyali.</b> Her firma her tema için 0–100 puan alır; puan ≥ <b>${IHTIYAC.GUCLU}</b> ise "güçlü". Puanı oluşturan kurallar (js/kurallar.js):</p>
    <table class="t" style="max-width:900px"><tbody>${TEMALAR.map(t => `<tr><td style="width:190px"><b>${esc(GH_TEMA_AD(t))}</b></td><td class="small">${kuralOzeti(t).map(([l, p]) => `${esc(l)} <b>+${p}</b>`).join(' · ')}</td></tr>`).join('')}</tbody></table>
    <p><b>Odak sırası.</b> Temalar tahmini potansiyele, eşitlikte güçlü sinyalli firma sayısına göre sıralanır; en az 2 firmada sinyal olan ilk 3 tema "Odak" olarak işaretlenir.</p>
    <p><b>Tahmini potansiyel.</b> Her firma için tek fırsat sayılır: EY yoksa en güçlü ihtiyaç teması × medyan iş × ${fmtPct(B.yeniMusteri)} (yeni müşteri); EY varsa henüz iş yapılmamış en güçlü tema × medyan iş × ${fmtPct(B.caprazSatis)} (çapraz satış). Medyan iş: ${R.tema.map(x => `${esc(x.ad)} ${usdGoster(x.med)} (${esc(x.medKay)})`).join(' · ')}.</p>
    <p><b>USD büyüme.</b> İki yılda da listede olan aynı firmaların cirosu yıllık ortalama USD/TRY kuruyla çevrilir (${R.b}: ${R.k0 ?? '?'}, ${R.y}: ${R.k1 ?? '?'}; js/buyume_kurallari.js).</p>
    <p class="muted">Sinyaller veriden üretilen <b>hipotezlerdir</b>; firmayla görüşmeden önce sektör lideri ve ilişki sahibiyle doğrulanmalıdır.</p></div></details>`;
  $('#mbody').innerHTML = `<h2 style="margin-right:30px"><span class="dot" style="background:${sekRenk(st.sek)}"></span>${esc(st.sek)} <small>${lider ? 'Sektör lideri: ' + esc(lider) : ''}</small></h2>
   ${nasilKutusu(['<b>Kapsam</b>: Türkiye, İstanbul dışı, bölge veya tek il.', '<b>Notlar</b>: sektörün özeti ve önerilen hamleler.', '<b>Odaklar</b>: bir temaya tıklayın → alttaki firma listeleri o temaya süzülür.', '<b>EY\'nin olmadığı / olduğu firmalar</b> sekmeleri: kime yeni müşteri, kime çapraz satış.', 'En altta <b>Bu analiz neye dayanıyor?</b>: veri, kurallar ve formüller.'], 'Bu panel nasıl okunur?')}
   <div class="toolbar"><label>Kapsam${sel}</label>${pbSec()}<button class="b" data-sodakx="1">Excel'e aktar</button></div>
   <div class="kpis"><div class="kpi"><div class="l">Firma</div><div class="v">${R.F.length}</div><div class="d">ciro ${TL_(R.ns)}</div></div>
    ${hasCred ? `<div class="kpi"><div class="l">EY var</div><div class="v" style="color:#168A52">${R.varF.length}</div><div class="d">${fmtPct(R.pen)} · ort. ${fmtPct(R.penTum)}</div></div><div class="kpi"><div class="l">EY yok</div><div class="v" style="color:#B9251C">${R.yokF.length}</div><div class="d">güçlü ihtiyaçlı: ${R.yokF.filter(x => x.guclu.length).length}</div></div>` : ''}
    <div class="kpi"><div class="l">USD büyüme</div><div class="v">${R.usdG != null ? fmtP(R.usdG) : '–'}</div><div class="d">yıllık, aynı ${R.sameN} firma</div></div>
    <div class="kpi hl"><div class="l">Tahmini potansiyel</div><div class="v" style="font-size:18px">${usdGoster(R.potV)}</div></div></div>
   <div class="card" style="margin-top:10px"><h3>Notlar</h3><ul class="small" style="line-height:1.55">${sektorOdakNotlar(R).map(x => `<li>${x}</li>`).join('')}</ul></div>
   <div class="card" style="margin-top:10px"><h3>Odaklar <small>bir temaya tıklayınca aşağıdaki firma listeleri o temaya göre süzülür${T ? ' · <a href="#" data-sotema="">süzmeyi kaldır</a>' : ''}</small></h3>
    <table class="t"><thead><tr><th>İhtiyaç teması · neden · teklif</th><th class="n">Güçlü sinyal</th>${hasCred ? '<th class="n">EY var</th><th class="n">EY yok</th><th class="n">EY referansı</th><th class="n">Çapraz satış</th>' : '<th class="n">Hedef</th>'}<th class="n">Potansiyel</th></tr></thead><tbody>${R.tema.map(odakKart).join('')}</tbody></table></div>
   <div class="tabs2" style="margin-top:12px">${hasCred ? `<button class="${st.sek2 === 'yok' ? 'on' : ''}" data-sodaksek="yok">EY'nin olmadığı firmalar (${yokT.length})</button><button class="${st.sek2 === 'var' ? 'on' : ''}" data-sodaksek="var">EY'nin olduğu firmalar (${varT.length})</button>` : `<button class="on">Firmalar (${yokT.length})</button>`}${T ? `<span class="small muted" style="align-self:center;margin-left:8px">Süzme: <b>${esc(GH_TEMA_AD(T))}</b></span>` : ''}</div>
   <div class="scroll" style="max-height:460px">${hasCred && st.sek2 === 'var' ? tabVar : tabYok}</div>
   ${neye}`;
  $('#modal').style.display = 'flex';
}
function sektorOdakExport() {
  const st = S.ui.sodak; if (!st) return; const R = sektorOdakHesapla(st.sek, st.kap), y = R.y;
  const satir = x => ({'Firma': x.f.name, 'İl': x.f.il || '', [`Ciro ${y} (TL)`]: x.r.ns, 'USD YBBO': x.usdG, 'EY durumu': x.st === 'yok' ? 'EY yok' : x.st === 'aktif' ? 'EY aktif' : 'EY geçmiş',
    'EY\'nin yaptığı işler': x.tip.join(', '), 'Güçlü ihtiyaçlar': x.guclu.map(t => `${GH_TEMA_AD(t)} (${x.g[t].s})`).join(', '), 'Neden': x.pot ? x.g[x.pot.t].why.join(' · ') : '',
    'Önerilen fırsat': x.pot ? `${x.pot.tip}: ${GH_TEMA_AD(x.pot.t)}` : '', 'Tahmini potansiyel (USD)': x.pot ? Math.round(x.pot.v) : null, 'Açık fırsat': x.opp ? 'Evet' : '', ...(P() ? {'Partner': [...(x.e ? x.e.partners : [])].join(', ')} : {})});
  xlsxOut(`sektor_odak_${st.sek.split(' ')[0]}_${today()}.xlsx`, [
    ['Odaklar', R.tema.map(x => ({'Sıra': x.sira ? 'Odak ' + x.sira : '', 'Tema': x.ad, 'Güçlü sinyalli firma': x.gucluN, 'Oran': x.oran, 'EY var': x.varN, 'EY yok': x.yokN, 'EY referansı (firma)': x.refN, 'Çapraz satış': x.caprazN, 'Tahmini potansiyel (USD)': Math.round(x.potV), 'Medyan iş (USD)': Math.round(x.med), 'Nedenler': x.neden.map(([k, v]) => `${k} (${v})`).join(' · '), 'Teklif': x.hizmet.map(h => h.ad).join(' · ')}))],
    ['Notlar', sektorOdakNotlar(R).map(x => ({'Not': x.replace(/<[^>]+>/g, '')}))],
    ['EY olmayan', R.yokF.map(satir)], ['EY olan', R.varF.map(satir)],
    ['Yöntem', [{'Alan': 'Kapsam', 'Değer': R.K.ad}, {'Alan': 'Yıl', 'Değer': `${R.b} → ${R.y}`}, {'Alan': 'Güçlü sinyal eşiği', 'Değer': IHTIYAC.GUCLU}, ...TEMALAR.map(t => ({'Alan': 'Kural: ' + GH_TEMA_AD(t), 'Değer': kuralOzeti(t).map(([l, p]) => `${l} +${p}`).join(' · ')}))]]]);
}
// EY gelişim haritasının altındaki sektör listesi (matris yerine): tıklayınca odak paneli açılır
function sektorOdakListesi() {
  const hasCred = S.creds.length > 0, kap = S.ui.il ? 'il:' + S.ui.il : (S.ui.hkap || ''), K = sodakKapsam(kap);
  const seks = [...new Set(rowsOf(S.ui.year).map(r => S.firms.get(r.id)).filter(f => f && f.eySek && f.eySek !== 'Sınıflandırılmamış').map(f => f.eySek))];
  const L = seks.map(s => sektorOdakHesapla(s, kap)).filter(R => R.F.length).sort((p, q) => q.potV - p.potV);
  return `<h3 style="margin-top:14px">Sektör odakları — ${esc(K.ad)} <small>sektöre tıklayın: odaklar, notlar, EY'nin olduğu / olmadığı firmalar ve analizin dayanağı</small></h3>
   <div class="scroll"><table class="t"><thead><tr><th style="min-width:230px">EY sektörü · lider</th><th class="n">Firma</th>${hasCred ? '<th class="n">EY var</th><th class="n">EY yok</th>' : ''}<th class="n">USD büyüme</th><th>Odak 1</th><th>Odak 2</th><th class="n">Tahmini potansiyel</th><th></th></tr></thead><tbody>
   ${L.map(R => { const o = R.tema.filter(x => x.sira); const od = x => x ? `<b>${esc(x.ad)}</b><div class="src">${x.gucluN} firmada sinyal${hasCred ? ` · EY yok ${x.yokN}` : ''}</div>` : '<span class="muted">–</span>';
     return `<tr class="click" data-sodak="${esc(R.sek)}"><td><span class="dot" style="background:${sekRenk(R.sek)}"></span><b>${esc(R.sek)}</b><div class="src">${(SEKTOR.liderler || {})[R.sek] ? 'Lider: ' + esc(SEKTOR.liderler[R.sek]) : 'Lider atanmamış'}</div></td><td class="n">${R.F.length}</td>
     ${hasCred ? `<td class="n" style="color:#168A52"><b>${R.varF.length}</b><div class="src">${fmtPct(R.pen)}</div></td><td class="n" style="color:#B9251C"><b>${R.yokF.length}</b></td>` : ''}<td class="n">${R.usdG != null ? fmtP(R.usdG) : '–'}</td><td class="small">${od(o[0])}</td><td class="small">${od(o[1])}</td><td class="n"><b>${usdGoster(R.potV)}</b></td><td class="small"><a href="#">Aç ${IC.ok}</a></td></tr>`; }).join('')}</tbody></table></div>`;
}
