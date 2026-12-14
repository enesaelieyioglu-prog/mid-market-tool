/* EY Opportunities — 12f_roller_oneriler.js
   Sektör ve firma rolleri (Lokomotif · Yükselen · Olgun · Baskı altında · Yeni giren),
   Sektörler sayfası ve Firma önerileri sayfası. Güncel gündem: js/sektor_gundem.js (SEKTOR_GUNDEM).
   Bu dosya js/app/ altındaki parçalardan biridir; parçalar index.html'deki sırayla yüklenir ve ortak değişkenleri paylaşır. */
'use strict';
// ---------- roller ----------
const ROL = {
  lok: {ad: 'Lokomotif', kural: 'Büyük ve hızlı büyüyor', ihtiyac: 'Ölçek ve hız birlikte: kapasite, organizasyon, yönetişim, sürdürülebilirlik raporlaması.', temalar: ['organizasyon', 'yonetisim', 'surdurulebilirlik']},
  yuk: {ad: 'Yükselen', kural: 'Küçük ama hızlı büyüyor', ihtiyac: 'Ölçeklenme: süreç, sistem, kurumsallaşma, ihracat yapılanması.', temalar: ['organizasyon', 'donusum', 'ihracat']},
  olg: {ad: 'Olgun', kural: 'Büyük, büyümesi yavaş', ihtiyac: 'Verimlilik, maliyet ve portföy dönüşümü; yeni büyüme alanı arayışı.', temalar: ['donusum', 'surdurulebilirlik']},
  bas: {ad: 'Baskı altında', kural: 'Küçük ve yavaş ya da küçülüyor', ihtiyac: 'Maliyet, nakit ve yeniden yapılanma; seçici yaklaşım.', temalar: ['donusum']},
  yen: {ad: 'Yeni giren', kural: 'Karşılaştırma yılında veri yok', ihtiyac: 'Listeye yeni girdi: ilk temas ve tanışma için uygun.', temalar: ['yonetisim', 'organizasyon']}
};
const ROL_SIRA = ['lok', 'yuk', 'olg', 'bas', 'yen'];
const ROL_RENK = {lok: '#2E2E38', yuk: '#168A52', olg: '#A7A7B7', bas: '#B3261E', yen: '#2457A6'};
const rolPill = k => k && ROL[k] ? `<span class="rol rol-${k}" title="${esc(ROL[k].kural)}"><i></i>${ROL[k].ad}</span>` : '<span class="small" style="color:var(--mut)">az veri</span>';
const RA = () => Object.assign({firmaHizliYuzdelik: 0.75, sektorMinFirma: 5, sektorMinAyniFirma: 3}, (typeof BUYUME !== 'undefined' && BUYUME.roller) || {});
const DIM_AD = {eySek: 'EY sektörü', eyAlt: 'Alt sektör', isic: 'İSO sektörü'};
const dimDeger = (f, dim) => dim === 'eyAlt' ? (f.eyAlt ? f.eySek + ' › ' + f.eyAlt : '') : f[dim] || '';
const dimKisa = (k, dim) => dim === 'eyAlt' ? k.split(' › ').pop() : k;

let ROLC = {key: null};
function firmaRolleri() {
  const y = S.ui.year, b = S.ui.base, n = y - b, k0 = usdKur(b), k1 = usdKur(y);
  const key = [y, b, alanAktif(), JSON.stringify(S.gor.katman || {}), S.ui.kapsam, S.ui.statu, TN.aktif, TN.v, S.rows.length, S.extraV, Object.keys(S.ov).length].join('|');
  if (ROLC.key === key) return ROLC;
  const m = new Map(), gs = [];
  for (const f of S.firms.values()) {
    const r1 = f.by[y]; if (!r1 || !inList(r1) || isHaric(f.id)) continue; const r0 = f.by[b];
    const g = r0 && r0.ns > 0 && r1.ns > 0 && n > 0 && k0 && k1 ? cagr(r0.ns / k0, r1.ns / k1, n) : null;
    m.set(f.id, {g, buyuk: r1.l === 0}); if (g != null) gs.push(g);
  }
  gs.sort((p, q) => p - q);
  const q = gs.length ? gs[Math.min(gs.length - 1, Math.floor(gs.length * RA().firmaHizliYuzdelik))] : Infinity;
  for (const v of m.values()) v.rol = v.g == null ? 'yen' : v.g >= q ? (v.buyuk ? 'lok' : 'yuk') : (v.buyuk ? 'olg' : 'bas');
  ROLC = {key, m, q, y, b, n};
  return ROLC;
}
const firmaRol = fid => { const x = firmaRolleri().m.get(fid); return x ? x.rol : null; };

// sektör rolleri: büyük = satış payı ≥ sektörlerin medyan payı; hızlı = aynı firmaların USD YBBO'su ≥ Türkiye (aynı firmalar)
function sektorRolleri(dim = 'eySek', kapFn = null) {
  const y = S.ui.year, b = S.ui.base, n = y - b, k0 = usdKur(b), k1 = usdKur(y), FR = firmaRolleri(), R = RA(), eng = new Map();
  const g = new Map(); let us0 = 0, us1 = 0, nsT = 0;
  for (const f of S.firms.values()) {
    const r1 = f.by[y]; if (!r1 || !inList(r1) || isHaric(f.id) || (kapFn && !kapFn(r1))) continue;
    const k = dimDeger(f, dim); if (!k || k === '—' || /Sınıflandırılmamış/.test(k)) continue;
    let a = g.get(k); if (!a) g.set(k, a = {k, firms: [], ns: 0, us0: 0, us1: 0, same: 0, ey: 0, mix: {lok: 0, yuk: 0, olg: 0, bas: 0, yen: 0}});
    a.firms.push(f); a.ns += r1.ns || 0; nsT += r1.ns || 0; if (eyHas(f.id)) a.ey++;
    const fr = FR.m.get(f.id); if (fr) a.mix[fr.rol]++;
    const r0 = f.by[b]; if (r0 && r0.ns > 0 && r1.ns > 0 && n > 0 && k0 && k1) { a.same++; a.us0 += r0.ns / k0; a.us1 += r1.ns / k1; us0 += r0.ns / k0; us1 += r1.ns / k1; }
  }
  const trG = cagr(us0, us1, n), A = [...g.values()];
  for (const a of A) { a.pay = nsT ? a.ns / nsT : 0; a.usdG = a.same >= R.sektorMinAyniFirma ? cagr(a.us0, a.us1, n) : null; a.pen = a.firms.length ? a.ey / a.firms.length : 0; a.yeterli = a.firms.length >= R.sektorMinFirma && a.usdG != null; }
  const Y = A.filter(a => a.yeterli), medPay = medyan(Y.map(a => a.pay)) || 0;
  for (const a of A) { a.buyuk = a.pay >= medPay; a.hizli = a.usdG != null && trG != null && a.usdG >= trG; a.rol = a.yeterli ? (a.hizli ? (a.buyuk ? 'lok' : 'yuk') : (a.buyuk ? 'olg' : 'bas')) : null;
    a.gundem = gundemSektor(a.firms); }
  A.sort((p, q) => (ROL_SIRA.indexOf(p.rol || 'zz') - ROL_SIRA.indexOf(q.rol || 'zz')) || q.ns - p.ns);
  return {A, trG, medPay, nsT, dim, y, b};
}

// ---------- gündem ----------
const GUNDEM = () => (typeof SEKTOR_GUNDEM !== 'undefined' && SEKTOR_GUNDEM.kayitlar) || [];
const ETKI_AD = {firsat: 'Talep artıyor', baski: 'Baskı', duzenleme: 'Yeni yükümlülük'};
function gundemFirma(f, sadeceOzel = false) {
  const y = S.ui.year, r1 = f.by[y] || {};
  return GUNDEM().filter(G => { const K = G.kapsam || {};
    const es = K.hepsi ? !sadeceOzel : ((K.sek || []).includes(f.eySek) || (K.alt || []).includes(f.eyAlt) || (K.isic || []).includes(f.isic));
    if (!es) return false;
    if (G.kosul === 'ihracatci') return r1.ihr > 0;
    if (G.kosul === 'buyuk') return typeof tsrsCheck === 'function' ? tsrsCheck(f, y, IHTIYAC.surdurulebilirlik.tsrs).ok : true;
    return true; });
}
function gundemSektor(firms) { const say = new Map(); for (const f of firms) for (const G of gundemFirma(f, true)) say.set(G.id, (say.get(G.id) || 0) + 1); return [...say.entries()].map(([id, c]) => ({G: GUNDEM().find(x => x.id === id), c})).sort((p, q) => (q.G.agirlik || 1) - (p.G.agirlik || 1) || q.c - p.c); }
const gundemKart = (G, c) => `<div class="gnd"><div class="gnd-h"><b>${esc(G.baslik)}</b><span class="pill ${G.etki === 'firsat' ? 'p-akt' : G.etki === 'baski' ? 'p-gec' : 'p-ins'}">${ETKI_AD[G.etki] || ''}</span>${c ? `<span class="small" style="color:var(--mut)">${c} firma</span>` : ''}</div><p>${esc(G.ozet)}</p><div class="src">${(G.kaynak || []).map(k => `<a href="${esc(k.url)}" target="_blank" rel="noopener">${esc(k.ad)}</a>`).join(' · ')}${G.tarih ? ' · ' + esc(G.tarih) : ''}</div></div>`;

// ---------- SEKTÖRLER sayfası ----------
function renderSektorler() {
  const U = S.ui, dim = U.rolDim || 'eySek', R = sektorRolleri(dim), y = U.year, b = U.base, hasEY = S.creds.length || Object.values(S.ov).some(o => o.ey), sel = U.rolSel || '';
  const kume = k => R.A.filter(a => a.rol === k);
  const quad = ['yuk', 'lok', 'bas', 'olg'].map(k => { const L = kume(k);
    return `<div class="q${sel === k ? ' on' : ''}" data-rolq="${k}"><h4>${rolPill(k)}<span class="small" style="color:var(--mut);font-weight:400">${L.length} ${dim === 'eyAlt' ? 'alt sektör' : 'sektör'}</span></h4><p>${ROL[k].kural}. ${ROL[k].ihtiyac}</p>
      <div class="lst">${L.slice(0, 6).map(a => `<span class="chip" data-onrsek="${esc(dim)}|${esc(a.k)}" title="Firma önerilerini aç">${esc(dimKisa(a.k, dim))}</span>`).join('') || '<span class="small" style="color:var(--mut)">—</span>'}${L.length > 6 ? `<span class="small" style="color:var(--mut)"> +${L.length - 6}</span>` : ''}</div></div>`; }).join('');
  const satir = R.A.filter(a => !sel || a.rol === sel);
  const tot = a => a.firms.length || 1, bar = a => `<div class="seg-bar" title="${ROL_SIRA.map(k => ROL[k].ad + ': ' + a.mix[k]).join(' · ')}">${ROL_SIRA.map(k => a.mix[k] ? `<i style="width:${a.mix[k] / tot(a) * 100}%;background:${ROL_RENK[k]}"></i>` : '').join('')}</div>`;
  const A = SEKTOR_BASE.aciklamalar || {}, altSay = {};
  for (const f of S.firms.values()) if (f.by[y] && inList(f.by[y]) && !isHaric(f.id)) { const k = f.eySek + '|' + f.eyAlt; altSay[k] = (altSay[k] || 0) + 1; }
  const seks = [...new Set([...Object.keys(SEKTOR.liderler), ...Object.keys(A)])];
  $('#view').innerHTML = `<h2>Sektörler</h2><p class="sub">Sektörler büyüklük ve büyüme hızına göre dört role ayrılır. Bir sektöre tıklayınca o sektör için firma önerileri açılır.</p>${toolbarYears(false)}
  <div class="toolbar" style="margin:4px 0 10px"><span class="small" style="color:var(--mut)">Kırılım</span>${Object.entries(DIM_AD).map(([k, l]) => `<button class="b sm${dim === k ? ' on' : ''}" data-roldim="${k}">${l}</button>`).join('')}
   <details class="nasil" style="margin-left:auto"><summary>Roller nasıl belirleniyor?</summary><div class="small" style="max-width:560px;line-height:1.55">
   <p><b>Büyük</b>: sektörün ${y} net satış payı, sektörlerin medyan payına (%${NF1.format(R.medPay * 100)}) eşit ya da üstünde.<br><b>Hızlı</b>: aynı firmaların USD bazında yıllık büyümesi (${b}→${y}) Türkiye ortalamasına (${fmtP(R.trG)}) eşit ya da üstünde. USD'ye çevirmek enflasyon etkisini ayıklar.</p>
   <p>Firma rolleri Gaziantep çalışmasındaki kuralla aynı: ISO 500 = büyük, İkinci 500 = küçük; hızlı = USD YBBO firmaların en hızlı %${Math.round((1 - RA().firmaHizliYuzdelik) * 100)}'inde (eşik ${fmtP(firmaRolleri().q)}). Karşılaştırma yılında verisi olmayan firma "Yeni giren"dir.</p>
   <p>En az ${RA().sektorMinFirma} firması olan sektörler sınıflanır. Eşikler: js/buyume_kurallari.js ▸ roller.</p></div></details></div>
  <div class="quad">${quad}</div>
  <div class="card" style="margin-top:12px"><h3>${sel ? rolPill(sel) + ' ' : ''}${DIM_AD[dim]} listesi <small>${satir.length} kalem · USD büyüme ${b}→${y}</small>${sel ? ` <button class="b sm" data-rolq="">Filtreyi kaldır ${IC.x}</button>` : ''}</h3>
  <table class="t"><thead><tr><th>${DIM_AD[dim]}</th><th>Rol</th><th class="n">Firma</th><th class="n">Satış payı</th><th class="n">USD YBBO</th><th>Firma rolleri</th><th class="n">EY erişimi</th><th>Güncel gündem</th><th></th></tr></thead><tbody>
  ${satir.map(a => `<tr><td><b>${esc(dimKisa(a.k, dim))}</b>${dim === 'eyAlt' ? `<div class="small" style="color:var(--mut)">${esc(a.k.split(' › ')[0])}</div>` : ''}</td><td>${rolPill(a.rol)}</td><td class="n">${a.firms.length}</td><td class="n">${fmtPct(a.pay)}</td><td class="n">${fmtP(a.usdG)}</td><td>${bar(a)}</td><td class="n">${hasEY ? fmtPct(a.pen) : '–'}</td>
    <td class="small">${a.gundem.slice(0, 2).map(x => esc(x.G.baslik)).join('<br>') || '<span style="color:var(--mut)">—</span>'}</td><td style="white-space:nowrap"><button class="b sm pri" data-onrsek="${esc(dim)}|${esc(a.k)}">Öneriler ${IC.ok}</button></td></tr>`).join('')}</tbody></table>
  <p class="src">Firma rolleri çubuğu: ${ROL_SIRA.map(k => `<span style="display:inline-flex;align-items:center;gap:4px;margin-right:10px"><i style="width:9px;height:9px;border-radius:50%;background:${ROL_RENK[k]};display:inline-block"></i>${ROL[k].ad}</span>`).join('')}</p></div>
  <details class="card" style="margin-top:12px"><summary><b>Sektör tanımları, liderler ve alt sektörler</b> <span class="small" style="color:var(--mut)">EY Türkiye sektör kırılımı · js/sektor_tasnifi.js</span></summary>
  <div class="sek-grid" style="margin-top:10px">${seks.map(k => { const d = A[k] || {}; const alts = [...new Set([...(d.alt || []), ...Object.keys(altSay).filter(x => x.startsWith(k + '|')).map(x => x.split('|')[1]).filter(Boolean)])];
    return `<div class="sek-card"><h3><span class="dot" style="background:${sekRenk(k)}"></span>${esc(k)}</h3><div class="ld">Sektör lideri: ${esc(SEKTOR.liderler[k] || '—')}</div>
    <p>${esc(d.kisa || '')}</p>${alts.length ? `<div>${alts.map(x => `<span class="chip" data-sek-go="${esc(k)}|${esc(x)}">${esc(x)} <b>${altSay[k + '|' + x] || 0}</b></span>`).join('')}</div>` : ''}
    ${d.kapsam ? `<p class="src">Kapsam: ${esc(d.kapsam)}</p>` : ''}<div class="toolbar" style="margin:6px 0 0"><button class="b sm" data-sek-go="${esc(k)}|">Firmalar ${IC.ok}</button><button class="b sm" data-onrsek="eySek|${esc(k)}">Öneriler ${IC.ok}</button></div></div>`; }).join('')}</div></details>`;
}

// ---------- FİRMA ÖNERİLERİ ----------
const EY_TIP = {yeni: ['Yeni müşteri', 70], capraz: ['Çapraz satış', 90], uyuyan: ['Yeniden kazanım', 85], derin: ['Derinleştirme', 30], acik: ['Açık fırsat var', 50]};
function hizmetSec(t, Gs) {
  const sl = odak(), L = sl === 'Tümü' ? Object.values(HIZMET.serviceLines) : [HIZMET.serviceLines[sl]].filter(Boolean);
  const gAd = new Set(Gs.filter(G => (G.temalar || []).includes(t)).flatMap(G => G.hizmetler || []));
  const C = L.flatMap(l => l.hizmetler.map(h => ({ad: h.ad, sl: l.ad, puan: ((h.temalar || []).includes(t) ? 2 : 0) + (gAd.has(h.ad) ? 3 : 0)}))).filter(h => h.puan > 0).sort((p, q) => q.puan - p.puan);
  return C.slice(0, 2);
}
function oneriHesapla(o) {
  const y = S.ui.year, SG = segments(), FR = firmaRolleri(), eng = ghEngMap(), M = ghMedIs(), kapFn = o.kap ? kapsamFn(o.kap) : null;
  const firms = [...S.firms.values()].filter(f => { const r = f.by[y]; return r && inList(r) && !isHaric(f.id) && (!kapFn || kapFn(r)) && (!o.sek || dimDeger(f, o.dim) === o.sek); });
  const nsArr = firms.map(f => f.by[y].ns || 0), MOM = {lok: 100, yuk: 85, olg: 45, bas: 30, yen: 40}, out = [];
  for (const f of firms) {
    const g = SG.get(f.id); if (!g) continue; const fr = FR.m.get(f.id) || {}, rol = fr.rol, Gs = gundemFirma(f);
    // tema seçimi: ihtiyaç puanı + gündem desteği + rol uyumu
    let best = null;
    for (const t of TEMALAR) { const gd = Gs.filter(G => (G.temalar || []).includes(t)), gb = Math.min(30, sum(gd.map(G => (G.agirlik || 1) * 8))), rb = rol && ROL[rol].temalar.includes(t) ? 10 : 0;
      const v = Math.min(100, g[t].s * 0.7 + gb + rb); if (!best || v > best.v) best = {t, v, gd, gb, rb}; }
    if (!best || best.v < 25) continue;
    const st = eyStatus(f.id), temali = (eng.get(f.id) || new Set()).has(TEMA_TAG[best.t]);
    const tip = S.firmOpp.has(f.id) ? 'acik' : st === 'yok' ? 'yeni' : st === 'gecmis' ? 'uyuyan' : temali ? 'derin' : 'capraz';
    if (o.tip && o.tip !== tip) continue;
    const olc = yuzdelik(nsArr, f.by[y].ns || 0) ?? 50, mom = MOM[rol] ?? 40, eyp = EY_TIP[tip][1];
    const skor = Math.round(best.v * 0.4 + olc * 0.2 + mom * 0.15 + eyp * 0.25 + (S.ov[f.id] && S.ov[f.id].hedef ? 5 : 0));
    out.push({f, g, rol, fr, t: best.t, best, tip, skor, par: {ihtiyac: Math.round(best.v), olcek: olc, momentum: mom, ey: eyp}, hz: hizmetSec(best.t, best.gd.length ? best.gd : Gs), Gs, medIs: M.medIs[best.t]});
  }
  out.sort((p, q) => q.skor - p.skor);
  return {liste: out, n: firms.length};
}
function ilkAdim(x) {
  const h = x.hz[0] ? x.hz[0].ad : GH_TEMA_AD(x.t), e = S.firmEY.get(x.f.id), o = S.firmOpp.get(x.f.id), gd = x.best.gd[0];
  const kanca = gd ? `"${gd.baslik}" gündemiyle` : `${GH_TEMA_AD(x.t)} ihtiyacıyla`;
  if (x.tip === 'acik') return `Açık fırsatı takip edin${o && P() && o.partners.size ? ' (' + esc([...o.partners].join(', ')) + ')' : ''}; ${esc(h)} kapsamını teklife ekleyin.`;
  if (x.tip === 'uyuyan') return `Eski ilişkiyi yeniden açın (son iş FY${e ? e.lastFY : '–'}${e && P() && e.partners.size ? ', ' + esc([...e.partners][0]) : ''}); ${esc(kanca)} ${esc(h)} önerin.`;
  if (x.tip === 'capraz') return `Mevcut ilişki üzerinden${e && P() && e.partners.size ? ' (' + esc([...e.partners][0]) + ')' : ''} ${esc(kanca)} ${esc(h)} için kısa bir ön değerlendirme önerin.`;
  if (x.tip === 'derin') return `Bu temada zaten iş var; kapsamı genişletmek için ${esc(h)} ile devam edin.`;
  return `${esc(kanca)} tanışma toplantısı; ${esc(h)} için 2–3 haftalık hızlı tespit çalışması önerin.`;
}
function renderOneriler() {
  const U = S.ui, o = U.onr = Object.assign({dim: 'eySek', sek: '', kap: '', tip: '', n: 20}, U.onr || {}), y = U.year, b = U.base;
  const SR = sektorRolleri(o.dim), secA = SR.A.find(a => a.k === o.sek), R = oneriHesapla(o), L = R.liste.slice(0, o.n), hasCred = S.creds.length > 0;
  const tipSay = {}; for (const x of R.liste) tipSay[x.tip] = (tipSay[x.tip] || 0) + 1;
  const sekOpt = SR.A.map(a => `<option value="${esc(a.k)}"${a.k === o.sek ? ' selected' : ''}>${esc(dimKisa(a.k, o.dim))}${o.dim === 'eyAlt' ? ' — ' + esc(a.k.split(' › ')[0]) : ''}${a.rol ? ' · ' + ROL[a.rol].ad : ''} (${a.firms.length})</option>`).join('');
  const kart = (x, i) => { const r = x.f.by[y];
    const neden = [...x.g[x.t].why.filter(w => !/bilinmiyor|yok veya|doğrulanamadı/.test(w)).slice(0, 2).map(esc),
      x.rol ? `${ROL[x.rol].ad}: ${x.fr.buyuk ? 'ISO 500' : 'İkinci 500'}${x.fr.g != null ? `, USD bazında yıllık ${fmtP(x.fr.g)} (${b}→${y})` : ', ' + b + ' verisi yok'}` : '',
      ...x.best.gd.slice(0, 2).map(G => `<b>${esc(G.baslik)}</b> <span class="small" style="color:var(--mut)">(${esc((G.kaynak || [])[0] ? G.kaynak[0].ad : '')}${G.tarih ? ', ' + esc(G.tarih) : ''})</span>`)].filter(Boolean);
    return `<div class="oneri"><div class="no">${i + 1}</div><div><h4><a href="#" data-fid="${x.f.id}">${esc(x.f.name)}</a> ${rolPill(x.rol)} ${hasCred ? eyPill(x.f.id) : ''}</h4>
      <div class="meta">${esc(x.f.il || '')} · ${esc(x.f.eyAlt || x.f.eySek || '')} · sıra ${r.cr} · ciro ${fmtTL(r.ns)}${r.emp ? ' · ' + fmtN(r.emp) + ' çalışan' : ''}</div>
      <div class="why"><b>Neden şimdi:</b><ul class="anl" style="margin:2px 0 0">${neden.map(t => `<li>${t}</li>`).join('')}</ul></div>
      <div class="act"><b>Öneri:</b> ${x.hz.length ? x.hz.map(h => `<b>${esc(h.ad)}</b> <span class="small" style="color:var(--mut)">${esc(h.sl)}</span>`).join(' · ') : esc(GH_TEMA_AD(x.t))}<br><b>İlk adım:</b> ${ilkAdim(x)}</div></div>
      <div class="sc"><div class="skor">${x.skor}<small> / 100</small></div><span class="pill ${x.tip === 'yeni' ? 'p-yok' : x.tip === 'acik' ? 'p-ins' : 'p-akt'}">${EY_TIP[x.tip][0]}</span><span class="small" style="color:var(--mut)">${esc(GH_TEMA_AD(x.t))}</span>
      <span class="small" style="color:var(--mut)" title="İhtiyaç %40 · Ölçek %20 · Momentum %15 · EY konumu %25">İht ${x.par.ihtiyac} · Ölç ${x.par.olcek} · Mom ${x.par.momentum} · EY ${x.par.ey}</span>
      ${x.medIs ? `<span class="small" style="color:var(--mut)">tipik iş ≈ ${usdGoster(x.medIs)}</span>` : ''}</div></div>`; };
  $('#view').innerHTML = `<div class="row" style="justify-content:space-between;align-items:flex-end"><div><h2>Firma önerileri</h2><p class="sub">Bir sektör seçin: firmalar ihtiyaç sinyali, güncel sektör gündemi, büyüme rolü ve EY konumuna göre sıralanır. Her kartta neden ve ilk adım yazar.</p></div>
   <div class="toolbar noprint"><button class="b" data-onrxl="1">Excel'e aktar</button></div></div>${toolbarYears(false)}
  <div class="fbar" style="margin:4px 0 12px"><div class="toolbar">
   <label class="small">Kırılım <select data-onr="dim">${Object.entries(DIM_AD).map(([k, l]) => `<option value="${k}"${o.dim === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
   <label class="small">Sektör <select data-onr="sek" style="max-width:340px"><option value="">Tüm sektörler</option>${sekOpt}</select></label>
   <label class="small">Bölge <select data-onr="kap">${kapsamlar().map(([k, l]) => `<option value="${esc(k)}"${o.kap === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
   <label class="small">EY konumu <select data-onr="tip"><option value="">Tümü</option>${Object.entries(EY_TIP).map(([k, [l]]) => `<option value="${k}"${o.tip === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label></div></div>
  ${secA ? `<div class="card" style="margin-bottom:12px"><h3>${esc(dimKisa(secA.k, o.dim))} ${rolPill(secA.rol)} <small>${secA.firms.length} firma · satış payı ${fmtPct(secA.pay)} · USD YBBO ${fmtP(secA.usdG)} (Türkiye ${fmtP(SR.trG)})${hasCred ? ' · EY erişimi ' + fmtPct(secA.pen) : ''}</small></h3>
    ${secA.rol ? `<p class="small" style="margin:0 0 8px">${ROL[secA.rol].ihtiyac}</p>` : ''}
    ${secA.gundem.length ? `<div class="gnd-grid">${secA.gundem.map(x => gundemKart(x.G, x.c)).join('')}</div>` : '<p class="small" style="color:var(--mut)">Bu sektör için kayıtlı özel gündem yok; genel gündem (finansman, TSRS) firma kartlarında görünür. Eklemek için js/sektor_gundem.js.</p>'}</div>` : ''}
  <div class="sonuc"><span class="n1">${fmtN(R.liste.length)} öneri</span><span class="small">${fmtN(R.n)} firma tarandı</span>${Object.entries(tipSay).map(([k, v]) => `<span class="pill ${k === 'yeni' ? 'p-yok' : k === 'acik' ? 'p-ins' : 'p-akt'}">${EY_TIP[k][0]} ${v}</span>`).join('')}
   <span class="ipucu">Puan = ihtiyaç %40 (tema puanı + gündem + rol uyumu) · ölçek %20 · momentum %15 · EY konumu %25.${hasCred ? '' : ' Credential yüklenmediği için tüm firmalar "Yeni müşteri" görünür.'}</span></div>
  ${L.length ? L.map(kart).join('') : '<div class="empty">Bu seçimde öneri yok. Sektörü veya bölgeyi genişletin.</div>'}
  ${R.liste.length > o.n ? `<div style="text-align:center;margin:12px 0"><button class="b" data-onrmore="1">Sonraki 20 (${R.liste.length - o.n} kaldı)</button></div>` : ''}
  <details class="card" style="margin-top:12px"><summary><b>Tüm güncel gündem</b> <span class="small" style="color:var(--mut)">${GUNDEM().length} kayıt · ${esc((typeof SEKTOR_GUNDEM !== 'undefined' && SEKTOR_GUNDEM.guncelleme) || '')} · js/sektor_gundem.js</span></summary><div class="gnd-grid" style="margin-top:10px">${GUNDEM().map(G => gundemKart(G)).join('')}</div></details>`;
}
function oneriExcel() {
  const o = S.ui.onr || {dim: 'eySek'}, R = oneriHesapla(o), y = S.ui.year;
  const rows = R.liste.map((x, i) => Object.assign({'Sıra': i + 1, 'Firma': x.f.name, 'İl': x.f.il || '', 'EY sektörü': x.f.eySek || '', 'Alt sektör': x.f.eyAlt || '', 'İSO sektörü': x.f.isic || '', 'Rol': x.rol ? ROL[x.rol].ad : '',
    'Öneri puanı': x.skor, 'İhtiyaç': x.par.ihtiyac, 'Ölçek': x.par.olcek, 'Momentum': x.par.momentum, 'EY konumu puanı': x.par.ey, 'EY konumu': EY_TIP[x.tip][0], 'Tema': GH_TEMA_AD(x.t),
    'Önerilen hizmet': x.hz.map(h => h.ad + ' (' + h.sl + ')').join('; '), 'Gündem': x.best.gd.map(G => G.baslik).join('; '), 'Gerekçe': x.g[x.t].why.slice(0, 3).join(' | '),
    'İlk adım': ilkAdim(x).replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&amp;/g, '&'), [`Sıra ${y}`]: x.f.by[y].cr, [`Net satış ${y}`]: x.f.by[y].ns}, P() ? {'Partner': [...((S.firmEY.get(x.f.id) || {}).partners || [])].join(', ')} : {}));
  const sek = o.sek ? '_' + dimKisa(o.sek, o.dim).replace(/[^\wçğıöşüÇĞİÖŞÜ]+/g, '_').slice(0, 30) : '';
  xlsxOut(`Firma_Onerileri${sek}_${y}.xlsx`, [['Öneriler', rows], ['Gündem', GUNDEM().map(G => ({'Başlık': G.baslik, 'Etki': ETKI_AD[G.etki], 'Özet': G.ozet, 'Tarih': G.tarih, 'Kaynak': (G.kaynak || []).map(k => k.ad + ' ' + k.url).join(' | ')}))]]);
}

// ---------- olaylar ----------
document.addEventListener('click', e => {
  const t = e.target;
  const os = t.closest('[data-onrsek]'); if (os) { e.preventDefault(); const i = os.dataset.onrsek.indexOf('|'); S.ui.onr = Object.assign({}, S.ui.onr || {}, {dim: os.dataset.onrsek.slice(0, i), sek: os.dataset.onrsek.slice(i + 1), n: 20}); S.ui.tab = 'oneriler'; render(); window.scrollTo(0, 0); return; }
  const rq = t.closest('[data-rolq]'); if (rq && !t.closest('[data-onrsek]')) { S.ui.rolSel = S.ui.rolSel === rq.dataset.rolq ? '' : rq.dataset.rolq; render(); return; }
  const rd = t.closest('[data-roldim]'); if (rd) { S.ui.rolDim = rd.dataset.roldim; S.ui.rolSel = ''; render(); return; }
  if (t.closest('[data-onrmore]')) { S.ui.onr.n += 20; render(); return; }
  if (t.closest('[data-onrxl]')) { oneriExcel(); return; }
});
document.addEventListener('change', e => {
  const s = e.target.closest && e.target.closest('select[data-onr]'); if (!s) return;
  const k = s.dataset.onr; S.ui.onr = Object.assign({}, S.ui.onr || {}, {[k]: s.value, n: 20}); if (k === 'dim') S.ui.onr.sek = ''; render();
});
