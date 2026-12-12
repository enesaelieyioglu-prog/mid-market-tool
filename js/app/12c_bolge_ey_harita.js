/* =========================================================================
   12c — HARİTA EKLERİ: Bölge büyümesi (YBBO) ve EY gelişim haritası
   - bolgeBuyumeBolumu(): makro bölge / coğrafi bölge / bölge grubu bazında YBBO (TL, USD, aynı firmalar),
     ihracat ve istihdam büyümesi, Türkiye payı değişimi, EY erişimi + otomatik yorum
   - eyGelisimBolumu(): ikinci harita — illeri EY gelişim sınıfına (Gelişim alanı / Kale / Koru / Fırsatçı),
     tahmini potansiyele, erişime veya baskın potansiyel sektörüne göre boyar; il tablosu ve
     ve sektör odakları listesi (tıklayınca 12d_sektor_odak.js ▸ sektorOdakModal açılır)
   Potansiyel yöntemi Büyüme Alanları ile aynıdır (firmaPotansiyel, js/buyume_kurallari.js).
   ========================================================================= */
const EY_SINIF = {
  gelisim: {ad: 'Gelişim alanı', renk: '#FF9831', acik: 'Potansiyel yüksek, EY erişimi Türkiye ortalamasının altında → öncelikli büyüme ili'},
  kale: {ad: 'Kale (genişlet)', renk: '#168A52', acik: 'Potansiyel yüksek ve EY güçlü → mevcut ilişkilerden çapraz satış ve referansla genişle'},
  koru: {ad: 'Koru', renk: '#2457A6', acik: 'EY güçlü, kalan potansiyel sınırlı → ilişkileri koru, yenile'},
  firsat: {ad: 'Fırsatçı', renk: '#C9CAD3', acik: 'Potansiyel ve erişim düşük → fırsat geldikçe değerlendir'},
  az: {ad: 'Az firma (<5)', renk: '#EFEFF3', acik: 'Sınıflandırma için yeterli firma yok'}
};
const fpu = v => usdGoster(v);
// firma → EY'nin iş yaptığı tema etiketleri (mükerrer kayıtlar hariç)
function ghEngMap() { const eng = new Map(); for (const [fid, e] of S.firmEY.entries()) { const st = new Set(); for (const r of e.engs) if (r.tekrar !== 'kopya') for (const t of tagEng(r).tem) st.add(t); eng.set(fid, st); } return eng; }

// ---------------------------------------------------------------- BÖLGE BÜYÜMESİ
function bolgeGruplari(mod) {
  if (mod === 'bolge') return [...new Set(Object.values(MAPREG))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'tr')).map(g => ({ad: g, f: r => MAPREG[r.il] === g, kap: g === 'Marmara' ? 'mar' : 'b:' + g}));
  if (mod === 'grup') return grupListesi().map(g => ({ad: g, f: r => rowGrup(r) === g, kap: 'g:' + g}));
  return [{ad: 'İstanbul', f: r => r.il === 'İstanbul', kap: 'ist'}, {ad: 'Marmara (İstanbul hariç)', f: r => MAPREG[r.il] === 'Marmara' && r.il !== 'İstanbul', kap: null},
    {ad: 'Marmara dışı (Anadolu)', f: r => MAPREG[r.il] !== 'Marmara', kap: 'marDisi'}, {ad: 'İstanbul dışı (toplam)', f: r => r.il !== 'İstanbul', kap: 'istDisi', toplam: true}];
}
function bolgeBuyumeHesapla(mod) {
  const y = S.ui.year, b = S.ui.base, n = y - b, k0 = usdKur(b), k1 = usdKur(y), G = bolgeGruplari(mod), TR = {ad: 'Türkiye', f: () => true, kap: ''};
  const Ry = rowsOf(y), Rb = rowsOf(b), totY = sum(Ry.map(r => r.ns || 0)), totB = sum(Rb.map(r => r.ns || 0));
  const hesap = g => {
    const ay = Ry.filter(g.f), ab = Rb.filter(g.f), nsY = sum(ay.map(r => r.ns || 0)), nsB = sum(ab.map(r => r.ns || 0)), ihY = sum(ay.map(r => r.ihr || 0)), ihB = sum(ab.map(r => r.ihr || 0));
    let sn = 0, s0 = 0, s1 = 0, u0 = 0, u1 = 0, en = 0, e0 = 0, e1 = 0, xn = 0, x0 = 0, x1 = 0;
    for (const f of S.firms.values()) { const r0 = f.by[b], r1 = f.by[y]; if (!r0 || !r1 || !inList(r1) || isHaric(f.id) || !g.f(r1)) continue;
      if (r0.ns > 0 && r1.ns > 0) { sn++; s0 += r0.ns; s1 += r1.ns; if (k0 && k1) { u0 += r0.ns / k0; u1 += r1.ns / k1; } }
      if (r0.emp > 0 && r1.emp > 0) { en++; e0 += r0.emp; e1 += r1.emp; }
      if (r0.ihr > 0 && r1.ihr > 0) { xn++; x0 += r0.ihr; x1 += r1.ihr; } }
    const isimli = ay.filter(r => !String(r.id).startsWith('G')), ey = isimli.filter(r => eyHas(r.id)).length;
    return {...g, nY: ay.length, nB: ab.length, nsY, nsB, nsG: n > 0 && nsB ? cagr(nsB, nsY, n) : null, usdG: n > 0 && nsB && k0 && k1 ? cagr(nsB / k0, nsY / k1, n) : null,
      sameN: sn, sameUsdG: n > 0 && u0 ? cagr(u0, u1, n) : null, sameTlG: n > 0 && s0 ? cagr(s0, s1, n) : null, ihrG: n > 0 && ihB ? cagr(ihB, ihY, n) : null, ihY, sameIhrG: n > 0 && x0 ? cagr(x0, x1, n) : null,
      empN: en, empG: n > 0 && e0 ? cagr(e0, e1, n) : null, e0, e1, pay: totY ? nsY / totY : 0, dPay: (totY ? nsY / totY : 0) - (totB ? nsB / totB : 0), ey, isimli: isimli.length, pen: isimli.length ? ey / isimli.length : null};
  };
  return {y, b, n, k0, k1, rows: G.map(hesap), tr: hesap(TR)};
}
function bolgeBuyumeBolumu() {
  const mod = S.ui.bbk || 'makro', R = bolgeBuyumeHesapla(mod), T = R.tr, hasCred = S.creds.length > 0;
  if (!(R.n > 0)) return '';
  const pp = v => v == null ? '–' : (v >= 0 ? '+' : '') + NF1.format(v * 100) + ' puan', renk = v => v > 0 ? 'var(--ok)' : v < 0 ? 'var(--bad)' : 'inherit';
  const ok = R.rows.filter(g => g.sameN >= 5 && g.sameUsdG != null && !g.toplam), hiz = ok.slice().sort((p, q) => q.sameUsdG - p.sameUsdG), payK = R.rows.filter(g => !g.toplam).sort((p, q) => q.dPay - p.dPay);
  const Y = [];
  if (hiz.length) Y.push(`Aynı firmalar karşılaştırıldığında USD bazında en hızlı büyüyen: <b>${esc(hiz[0].ad)}</b> (yıllık ${fmtP(hiz[0].sameUsdG)}; Türkiye ${fmtP(T.sameUsdG)})${hiz.length > 1 ? `, en yavaş: <b>${esc(hiz[hiz.length - 1].ad)}</b> (${fmtP(hiz[hiz.length - 1].sameUsdG)})` : ''}.`);
  if (payK.length && payK[0].dPay > 0) Y.push(`Türkiye sanayi cirosundaki payını en çok artıran: <b>${esc(payK[0].ad)}</b> (${pp(payK[0].dPay)}, ${R.b}→${R.y})${payK[payK.length - 1].dPay < 0 ? `; en çok kaybeden: <b>${esc(payK[payK.length - 1].ad)}</b> (${pp(payK[payK.length - 1].dPay)})` : ''}.`);
  if (mod === 'makro') { const ist = R.rows[0], an = R.rows[2]; if (ist.sameUsdG != null && an.sameUsdG != null) Y.push(`Anadolu (Marmara dışı) ${an.sameUsdG > ist.sameUsdG ? '<b>İstanbul\'dan hızlı</b>' : 'İstanbul\'dan yavaş'} büyüyor: ${fmtP(an.sameUsdG)} vs ${fmtP(ist.sameUsdG)}.${hasCred && an.pen != null && ist.pen != null ? ` EY erişimi Anadolu'da ${fmtPct(an.pen)}, İstanbul'da ${fmtPct(ist.pen)}.` : ''}`); }
  const ihr = ok.filter(g => g.sameIhrG != null).sort((p, q) => q.sameIhrG - p.sameIhrG)[0]; if (ihr) Y.push(`İhracatı (aynı firmalar, $) en hızlı artan: <b>${esc(ihr.ad)}</b> (yıllık ${fmtP(ihr.sameIhrG)}).`);
  const satir = (g, tr) => `<tr ${g.toplam ? 'style="border-top:2px solid #ddd;font-style:italic"' : ''} ${g.kap != null && !tr ? `class="click" data-hkap="${esc(g.kap)}" title="Haritada bu kapsamı aç"` : ''} ${tr ? 'style="font-weight:600;background:#fafafa"' : ''}><td>${tr ? '<b>Türkiye</b>' : `<b>${esc(g.ad)}</b>`}</td><td class="n">${g.nY}<div class="src">${R.b}: ${g.nB}</div></td><td class="n" style="white-space:nowrap">${fmtTL(g.nsY)}</td>
    <td class="n">${fmtPct(g.pay)}<div class="src" style="color:${renk(g.dPay)}">${tr ? '' : pp(g.dPay)}</div></td><td class="n">${fmtP(g.nsG)}</td><td class="n">${fmtP(g.usdG)}</td>
    <td class="n"><b style="color:${renk(g.sameUsdG)}">${g.sameN >= 5 ? fmtP(g.sameUsdG) : '–'}</b><div class="src">${g.sameN} firma</div></td><td class="n">${g.sameN >= 5 ? fmtP(g.sameTlG) : '–'}</td>
    <td class="n">${fmtP(g.ihrG)}<div class="src">aynı firmalar ${g.sameIhrG != null ? fmtP(g.sameIhrG) : '–'}</div></td><td class="n">${g.empN >= 5 ? fmtP(g.empG) : '–'}<div class="src">${g.empN} firma</div></td>
    ${hasCred ? `<td class="n">${g.pen != null ? fmtPct(g.pen) : '–'}<div class="src">${g.ey}/${g.isimli}</div></td>` : ''}</tr>`;
  return `<div class="card" style="margin-top:12px"><h3>Bölge büyümesi (YBBO) <small>${R.b} → ${R.y} · ${R.n} yıl · satıra tıklayınca harita o kapsama geçer</small></h3>
   <div class="toolbar"><div class="tabs2" style="margin:0">${[['makro', 'İstanbul / Marmara / Anadolu'], ['bolge', 'Coğrafi bölgeler'], ['grup', 'Bölge grupları']].map(([k, l]) => `<button class="${mod === k ? 'on' : ''}" data-bbk="${k}">${l}</button>`).join('')}</div><button class="b" data-act="bolgeExport">Excel'e aktar</button></div>
   ${Y.length ? `<div class="note">${Y.join(' ')}</div>` : ''}
   <div>
    <div class="scroll"><table class="t"><thead><tr><th style="min-width:150px">Bölge</th><th class="n">Firma ${R.y}</th><th class="n">Net satış ${R.y}</th><th class="n">Türkiye payı</th><th class="n" title="Listedeki tüm firmalar, nominal TL">YBBO TL</th><th class="n" title="Listedeki tüm firmalar, yıllık ortalama kurla USD">YBBO USD</th><th class="n" title="Yalnızca iki yılda da listede olan firmalar — asıl büyüme ölçüsü">YBBO USD (aynı firmalar)</th><th class="n">YBBO TL (aynı firmalar)</th><th class="n">İhracat YBBO ($)</th><th class="n">Çalışan YBBO</th>${hasCred ? '<th class="n">EY erişimi</th>' : ''}</tr></thead>
     <tbody>${R.rows.map(g => satir(g)).join('')}${satir(T, true)}</tbody></table></div>
    <div style="margin-top:10px;max-width:640px"><div class="small muted" style="margin-bottom:4px">YBBO USD (aynı firmalar)</div>${CH.hbar(ok.slice().sort((p, q) => q.sameUsdG - p.sameUsdG).map(g => ({l: g.ad, v: g.sameUsdG, c: g.sameUsdG >= (T.sameUsdG ?? 0) ? '#168A52' : '#9FA0AD', sub: `${g.sameN} firma`})).concat(T.sameUsdG != null ? [{l: 'Türkiye', v: T.sameUsdG, c: '#161D23'}] : []), {w: 620, lw: 200, fmt: v => fmtP(v)})}
     <div class="src">Yeşil: Türkiye ortalamasının üstünde.</div></div></div>
   <p class="src"><b>YBBO</b> = (son yıl / baz yıl)^(1/yıl sayısı) − 1. TL tutarlar enflasyon içerir; <b>USD (aynı firmalar)</b> sütunu iki yılda da listede olan firmaların cirosunu yıllık ortalama USD/TRY kuruyla (${R.b}: ${R.k0 ?? '?'} · ${R.y}: ${R.k1 ?? '?'}; js/buyume_kurallari.js) çevirir; listeye giriş-çıkış ve enflasyon etkisini ayıkladığı için asıl karşılaştırma ölçüsüdür. 5'ten az firmalı bölgelerde oran gösterilmez.</p></div>`;
}
function bolgeExport() {
  const out = [];
  for (const [m, ad] of [['makro', 'İst-Marmara-Anadolu'], ['bolge', 'Coğrafi bölge'], ['grup', 'Bölge grubu']]) { const R = bolgeBuyumeHesapla(m);
    out.push([ad, R.rows.concat([R.tr]).map(g => ({'Bölge': g.ad, [`Firma ${R.y}`]: g.nY, [`Firma ${R.b}`]: g.nB, [`Net satış ${R.y} (TL)`]: g.nsY, 'Türkiye payı': g.pay, 'Pay değişimi (puan)': g.dPay * 100,
      'YBBO TL': g.nsG, 'YBBO USD': g.usdG, 'YBBO USD (aynı firmalar)': g.sameUsdG, 'YBBO TL (aynı firmalar)': g.sameTlG, 'Aynı firma sayısı': g.sameN, 'İhracat YBBO ($)': g.ihrG, 'İhracat YBBO aynı firmalar ($)': g.sameIhrG,
      'Çalışan YBBO (aynı firmalar)': g.empG, 'EY erişimi': S.creds.length ? g.pen : null, 'EY ilişkili / isimli firma': S.creds.length ? `${g.ey}/${g.isimli}` : ''}))]); }
  xlsxOut(`bolge_buyume_${S.ui.base}_${S.ui.year}_${today()}.xlsx`, out);
}

// ---------------------------------------------------------------- EY GELİŞİM HARİTASI
function eyIlHesapla() {
  const y = S.ui.year, b = S.ui.base, n = y - b, k0 = usdKur(b), k1 = usdKur(y), SG = segments(), M = ghMedIs(), eng = ghEngMap(), hasCred = S.creds.length > 0;
  const iller = new Map(), get = il => { let a = iller.get(il); if (!a) iller.set(il, a = {il, n: 0, ey: 0, ns: 0, potV: 0, yeni: 0, capraz: 0, u0: 0, u1: 0, same: 0, sek: new Map(), partner: new Map()}); return a; };
  for (const r of rowsOf(y)) { const f = S.firms.get(r.id); if (!f || isHaric(f.id) || !f.il) continue; const a = get(f.il), sk = f.eySek || 'Sınıflandırılmamış';
    let s = a.sek.get(sk); if (!s) a.sek.set(sk, s = {k: sk, n: 0, ey: 0, potV: 0, yeni: 0, capraz: 0, ns: 0});
    a.n++; s.n++; a.ns += r.ns || 0; s.ns += r.ns || 0;
    if (eyHas(f.id)) { a.ey++; s.ey++; if (P()) { const e = S.firmEY.get(f.id); if (e) for (const p of new Set(e.engs.map(x => x.partner).filter(Boolean))) a.partner.set(p, (a.partner.get(p) || 0) + 1); } }
    const pt = firmaPotansiyel(f, SG, M, eng); if (pt) { a.potV += pt.v; s.potV += pt.v; if (pt.tip === 'Yeni müşteri') { a.yeni++; s.yeni++; } else { a.capraz++; s.capraz++; } }
    const r0 = f.by[b]; if (r0 && r0.ns > 0 && r.ns > 0 && k0 && k1 && n > 0) { a.same++; a.u0 += r0.ns / k0; a.u1 += r.ns / k1; } }
  const L = [...iller.values()], nTop = sum(L.map(a => a.n)), eyTop = sum(L.map(a => a.ey)), penTR = nTop ? eyTop / nTop : 0;
  const yeterli = L.filter(a => a.n >= 5), medPot = medyan(yeterli.map(a => a.potV)) || 0;
  for (const a of L) { a.pen = a.n ? a.ey / a.n : 0; a.usdG = a.same >= 5 ? cagr(a.u0, a.u1, n) : null; a.sekler = [...a.sek.values()].sort((p, q) => q.potV - p.potV || q.ns - p.ns);
    a.top = a.sekler[0] && a.sekler[0].potV > 0 ? a.sekler[0].k : (a.sekler[0] || {}).k; a.partnerler = [...a.partner.entries()].sort((p, q) => q[1] - p[1]).slice(0, 2).map(x => x[0]);
    a.sinif = a.n < 5 ? 'az' : !hasCred ? (a.potV >= medPot ? 'gelisim' : 'firsat') : a.potV >= medPot ? (a.pen < penTR ? 'gelisim' : 'kale') : (a.pen >= penTR ? 'koru' : 'firsat'); }
  // sektör × il matrisi
  const sekTop = new Map(); for (const a of L) for (const s of a.sekler) { let x = sekTop.get(s.k); if (!x) sekTop.set(s.k, x = {k: s.k, n: 0, ey: 0, potV: 0, iller: []}); x.n += s.n; x.ey += s.ey; x.potV += s.potV; x.iller.push({il: a.il, ...s}); }
  return {y, b, L: L.sort((p, q) => q.potV - p.potV), penTR, medPot, nTop, eyTop, potTop: sum(L.map(a => a.potV)), hasCred, sek: [...sekTop.values()].filter(x => x.k !== 'Sınıflandırılmamış').sort((p, q) => q.potV - p.potV)};
}
function eyGelisimBolumu() {
  const R = eyIlHesapla(), hasCred = R.hasCred, m = S.ui.eym || (hasCred ? 'sinif' : 'pot'), byIl = new Map(R.L.map(a => [a.il, a]));
  const lider = k => (SEKTOR.liderler || {})[k] || '';
  const MET = {sinif: hasCred ? 'EY gelişim sınıfı' : 'Potansiyel sınıfı', pot: 'Tahmini potansiyel ($)', sek: 'Baskın potansiyel sektörü', ...(hasCred ? {pen: 'EY erişimi', acik: 'EY ilişkisi olmayan firma'} : {})};
  const deger = a => !a ? null : m === 'pot' ? a.potV : m === 'pen' ? a.pen : m === 'acik' ? a.n - a.ey : null, mx = Math.max(0, ...R.L.map(a => deger(a) || 0));
  const fill = il => { const a = byIl.get(il); if (!a) return '#f7f7f9';
    if (m === 'sinif') return EY_SINIF[a.sinif].renk; if (m === 'sek') return a.potV > 0 ? sekRenk(a.top) : '#EFEFF3'; return colorScale(deger(a), mx, false); };
  const etiket = (c) => { const a = byIl.get(c.name); if (!a || a.n < 8) return ''; const t = m === 'pot' || m === 'sinif' || m === 'sek' ? (a.potV >= 1e6 ? NF1.format(a.potV / 1e6) + 'm' : Math.round(a.potV / 1e3) + 'k') : m === 'pen' ? Math.round(a.pen * 100) + '%' : String(a.n - a.ey);
    const cl = fill(c.name), rgb = cl.startsWith('#') ? [1, 3, 5].map(i => parseInt(cl.slice(i, i + 2), 16)) : (cl.match(/\d+/g) || [255, 255, 255]).map(Number); const lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
    return `<text x="${c.cx}" y="${c.cy + 3}" text-anchor="middle" style="fill:${lum < 120 ? '#fff' : '#222'};pointer-events:none">${t}</text>`; };
  const tip = a => `${a.il}: ${a.n} isimli firma${hasCred ? ` · EY ${a.ey} (${fmtPct(a.pen)}; TR ${fmtPct(R.penTR)})` : ''} · potansiyel ${fpu(a.potV)} (${a.yeni} yeni${hasCred ? ` + ${a.capraz} çapraz` : ''})${a.usdG != null ? ` · USD YBBO ${fmtP(a.usdG)}` : ''} · baskın sektör: ${a.top || '–'}${lider(a.top) ? ' (' + lider(a.top) + ')' : ''} · ${EY_SINIF[a.sinif].ad}`;
  const legend = m === 'sinif' ? Object.entries(EY_SINIF).filter(([k]) => hasCred || ['gelisim', 'firsat', 'az'].includes(k)).map(([k, s]) => `<span style="display:inline-flex;align-items:center;gap:4px;margin-right:10px"><i style="width:12px;height:12px;background:${s.renk};display:inline-block;border-radius:2px"></i>${esc(hasCred ? s.ad : k === 'gelisim' ? 'Yüksek potansiyel' : k === 'firsat' ? 'Düşük potansiyel' : s.ad)}</span>`).join('')
    : m === 'sek' ? R.sek.slice(0, 9).map(x => `<span style="display:inline-flex;align-items:center;gap:4px;margin-right:10px"><i style="width:12px;height:12px;background:${sekRenk(x.k)};display:inline-block;border-radius:2px"></i>${esc(x.k)}</span>`).join('')
    : `<span>Düşük</span><span class="bar" style="background:linear-gradient(90deg,#fff8b3,#ffe600,#161d23)"></span><span>Yüksek</span>`;
  const onc = R.L.filter(a => a.sinif === 'gelisim').slice(0, 8);
  const Y = [];
  Y.push(`Erişilmemiş toplam tahmini potansiyel ≈ <b>${fpu(R.potTop)}</b>${hasCred ? `; EY Türkiye genelinde isimli firmaların <b>${fmtPct(R.penTR)}</b>'ine erişiyor (${R.eyTop}/${R.nTop})` : ''}.`);
  if (onc.length) Y.push(`${hasCred ? 'Öncelikli gelişim illeri (yüksek potansiyel, ortalamanın altında erişim)' : 'En yüksek potansiyelli iller'}: ${onc.slice(0, 5).map(a => `<b>${esc(a.il)}</b> (${fpu(a.potV)}, ağırlıklı ${esc(a.top)})`).join(', ')}.`);
  if (hasCred) { const kale = R.L.filter(a => a.sinif === 'kale').slice(0, 3); if (kale.length) Y.push(`Kale iller (güçlü erişim + yüksek potansiyel, çapraz satış odaklı): ${kale.map(a => `<b>${esc(a.il)}</b>`).join(', ')}.`); }
  if (R.sek.length) Y.push(`Potansiyelin en büyük olduğu sektör <b>${esc(R.sek[0].k)}</b> (${fpu(R.sek[0].potV)}); en büyük olduğu il ${esc((R.sek[0].iller.sort((p, q) => q.potV - p.potV)[0] || {}).il || '–')}.`);
  return `<div class="card" style="margin-top:12px"><h3>EY gelişim haritası <small>${R.y} · hangi illerde ve hangi sektörlerde büyüyebiliriz? · ile tıklayınca o il açılır</small></h3>
   <div class="toolbar"><label>Harita<select data-ui="eym">${Object.entries(MET).map(([k, l]) => `<option value="${k}" ${m === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>${pbSec()}<button class="b" data-act="eyGelExport">Excel'e aktar</button></div>
   <div class="note">${Y.join(' ')}</div>
   <div class="row"><div class="card mapwrap" style="margin:0"><svg class="map" viewBox="15 140 1020 455">${MAP.map(c => { const a = byIl.get(c.name); return `<path d="${c.path}" fill="${fill(c.name)}" ${a ? `data-eyil="${esc(c.name)}" style="cursor:pointer"` : ''}><title>${esc(a ? tip(a) : c.name + ': listede firma yok')}</title></path>`; }).join('')}${MAP.map(etiket).join('')}</svg>
     <div class="legend" style="flex-wrap:wrap">${legend}<span style="margin-left:10px">${m === 'pen' ? 'Etiket: erişim %' : m === 'acik' ? 'Etiket: EY\'siz firma' : 'Etiket: tahmini potansiyel ($, 8+ firmalı iller)'}</span></div></div>
    <div class="side"><div class="card" style="margin:0"><h3>${hasCred ? 'Sınıflar' : 'Okuma'}</h3><ul class="small" style="padding-left:16px">${Object.entries(EY_SINIF).filter(([k]) => hasCred || k === 'az').map(([k, s]) => `<li><b style="color:${['#C9CAD3', '#EFEFF3'].includes(s.renk) ? '#777' : s.renk}">${esc(s.ad)}</b>: ${esc(s.acik)} <span class="muted">(${R.L.filter(a => a.sinif === k).length} il)</span></li>`).join('')}${hasCred ? '' : '<li>Credential yüklenince iller EY erişimine göre Gelişim alanı / Kale / Koru / Fırsatçı olarak sınıflanır.</li>'}</ul>
     <h3 style="margin-top:10px">${hasCred ? 'Öncelikli gelişim illeri' : 'En yüksek potansiyel'}</h3><table class="t"><tbody>${(onc.length ? onc : R.L.slice(0, 8)).map(a => `<tr class="click" data-eyil="${esc(a.il)}"><td><b>${esc(a.il)}</b><div class="src">${a.sekler.filter(s => s.potV).slice(0, 2).map(s => esc(s.k)).join(' · ')}</div></td><td class="n">${fpu(a.potV)}${hasCred ? `<div class="src">EY ${fmtPct(a.pen)}</div>` : ''}</td></tr>`).join('')}</tbody></table></div></div></div>
   ${sektorOdakListesi()}
   <details style="margin-top:10px"><summary><b>Tüm iller</b> — ${R.L.length} il, potansiyele göre sıralı</summary>
    <div class="scroll" style="max-height:480px"><table class="t"><thead><tr><th>İl</th><th>Bölge</th><th class="n">Firma</th>${hasCred ? '<th class="n">EY erişimi</th><th class="n">TR farkı</th>' : ''}<th class="n">USD YBBO</th><th class="n">Hedef</th><th class="n">Potansiyel</th><th>1. sektör (lider)</th><th>2. sektör</th><th>Sınıf</th>${pc('<th>İlişki partnerleri</th>')}</tr></thead><tbody>
    ${R.L.map(a => { const s2 = a.sekler.filter(s => s.potV)[1]; return `<tr class="click" data-eyil="${esc(a.il)}"><td><b>${esc(a.il)}</b></td><td class="small">${esc(MAPREG[a.il] || '')}</td><td class="n">${a.n}</td>${hasCred ? `<td class="n">${a.ey}/${a.n} · ${fmtPct(a.pen)}</td><td class="n" style="color:${a.pen >= R.penTR ? 'var(--ok)' : 'var(--bad)'}">${(a.pen - R.penTR >= 0 ? '+' : '') + NF1.format((a.pen - R.penTR) * 100)} puan</td>` : ''}
      <td class="n">${a.usdG != null ? fmtP(a.usdG) : '–'}</td><td class="n">${a.yeni + a.capraz}</td><td class="n"><b>${fpu(a.potV)}</b></td><td class="small">${esc(a.top || '–')}${lider(a.top) ? `<div class="src">${esc(lider(a.top))}</div>` : ''}</td><td class="small">${s2 ? esc(s2.k) : ''}</td>
      <td><span class="pill" style="background:${EY_SINIF[a.sinif].renk};color:${['gelisim', 'kale', 'koru'].includes(a.sinif) ? '#fff' : '#333'}">${esc(EY_SINIF[a.sinif].ad)}</span></td>${pc(`<td class="small">${a.partnerler.map(esc).join(', ')}</td>`)}</tr>`; }).join('')}</tbody></table></div></details>
   <p class="src">Sınıflar: potansiyel, en az 5 isimli firması olan illerin medyanıyla (${fpu(R.medPot)}); erişim, Türkiye ortalamasıyla (${fmtPct(R.penTR)}) karşılaştırılır. Potansiyel = her firmanın en güçlü ihtiyaç teması × medyan iş × kazanma olasılığı (Büyüme Alanları ile aynı yöntem). Sektör liderleri Ayarlar ▸ Sektörler ve liderler'den güncellenir. İller ISO merkez adresine göre sayılır (bkz. Konum kontrolü).</p></div>`;
}
function eyGelExport() {
  const R = eyIlHesapla(), lider = k => (SEKTOR.liderler || {})[k] || '';
  xlsxOut(`ey_gelisim_${R.y}_${today()}.xlsx`, [
    ['İller', R.L.map(a => ({'İl': a.il, 'Bölge': MAPREG[a.il] || '', 'İsimli firma': a.n, 'EY ilişkili': R.hasCred ? a.ey : null, 'EY erişimi': R.hasCred ? a.pen : null, 'Türkiye erişimi': R.hasCred ? R.penTR : null, 'USD YBBO (aynı firmalar)': a.usdG,
      'Yeni müşteri hedefi': a.yeni, 'Çapraz satış hedefi': a.capraz, 'Tahmini potansiyel (USD)': Math.round(a.potV), '1. sektör': a.top || '', '1. sektör lideri': lider(a.top), '2. sektör': (a.sekler.filter(s => s.potV)[1] || {}).k || '', 'Sınıf': EY_SINIF[a.sinif].ad, ...(P() ? {'İlişki partnerleri': a.partnerler.join(', ')} : {})}))],
    ['Sektör × il', R.sek.flatMap(x => x.iller.filter(z => z.n).map(z => ({'Sektör': x.k, 'Lider': lider(x.k), 'İl': z.il, 'Firma': z.n, 'EY ilişkili': R.hasCred ? z.ey : null, 'Yeni hedef': z.yeni, 'Çapraz hedef': z.capraz, 'Tahmini potansiyel (USD)': Math.round(z.potV)})))],
    ['Sektör özeti', R.sek.map(x => ({'Sektör': x.k, 'Lider': lider(x.k), 'Firma': x.n, 'EY ilişkili': R.hasCred ? x.ey : null, 'Tahmini potansiyel (USD)': Math.round(x.potV), 'En büyük 3 il': x.iller.slice().sort((p, q) => q.potV - p.potV).slice(0, 3).map(z => z.il).join(', ')}))]]);
}
