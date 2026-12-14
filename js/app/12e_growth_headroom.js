/* =========================================================================
   12e — GROWTH HEADROOM sayfası
   "Nerede, ne kadar büyüme alanımız var?" sorusunu tek ekranda cevaplar.
   - Kapsam: Tüm Türkiye / İstanbul dışı / Marmara dışı / bölge / bölge grubu
   - Ölçü: tahmini potansiyel ($), EY'nin olmadığı firmaların satışı veya çalışanı, EY'siz firma sayısı
   - Kapsam özeti (Türkiye payı, büyüme, EY erişimi, erişilmemiş satış/çalışan), il haritası ve il tablosu
   - Her growth headroom ayrı kart: sektör × ihtiyaç teması VEYA il × sektör
   Headroom = EY'nin henüz olmadığı (veya o temada iş yapmadığı) ama veride ihtiyaç sinyali taşıyan firmalar.
   ========================================================================= */
const HR_OLCU = {pot: {l: 'Tahmini potansiyel ($)', f: a => a.pot, fmt: v => usdGoster(v)}, nsYok: {l: "EY'nin olmadığı firmaların satışı", f: a => a.nsYok, fmt: v => fmtTL(v)},
  empYok: {l: "EY'nin olmadığı firmaların çalışanı", f: a => a.empYok, fmt: v => fmtN(v) + ' kişi'}, nYok: {l: "EY'nin olmadığı firma sayısı", f: a => a.nYok, fmt: v => fmtN(v) + ' firma'}};
function hrHesapla() {
  const kap = S.ui.hrk ?? 'istDisi', y = S.ui.year, b = S.ui.base, n = y - b, k0 = usdKur(b), k1 = usdKur(y), K = sodakKapsam(kap), SG = segments(), M = ghMedIs(), eng = ghEngMap(), P_ = BUYUME.odul.kazanmaOlasiligi, hasCred = S.creds.length > 0;
  const firmalar = rowsOf(y).map(r => ({r, f: S.firms.get(r.id)})).filter(x => x.f && !isHaric(x.f.id)).map(x => { const f = x.f, r = x.r, g = SG.get(f.id), yap = eng.get(f.id) || new Set(), ey = eyHas(f.id), r0 = f.by[b];
    return {f, r, g, ey, yap, ic: K.fn ? K.fn(r) : true, guclu: g ? TEMALAR.filter(t => g[t].s >= IHTIYAC.GUCLU) : [], pot: firmaPotansiyel(f, SG, M, eng), u0: r0 && r0.ns > 0 && r.ns > 0 && k0 && k1 ? r0.ns / k0 : 0, u1: r0 && r0.ns > 0 && r.ns > 0 && k0 && k1 ? r.ns / k1 : 0,
      e0: r0 && r0.emp > 0 && r.emp > 0 ? r0.emp : 0, e1: r0 && r0.emp > 0 && r.emp > 0 ? r.emp : 0}; });
  const ozet = A => { const yok = A.filter(x => !x.ey), u0 = sum(A.map(x => x.u0)), u1 = sum(A.map(x => x.u1)), e0 = sum(A.map(x => x.e0)), e1 = sum(A.map(x => x.e1));
    return {n: A.length, ns: sum(A.map(x => x.r.ns || 0)), emp: sum(A.map(x => x.r.emp || 0)), ihr: sum(A.map(x => x.r.ihr || 0)), ey: A.length - yok.length, nsEy: sum(A.filter(x => x.ey).map(x => x.r.ns || 0)),
      nYok: yok.length, nsYok: sum(yok.map(x => x.r.ns || 0)), empYok: sum(yok.map(x => x.r.emp || 0)), pot: sum(A.map(x => x.pot ? x.pot.v : 0)), usdG: u0 && n > 0 ? cagr(u0, u1, n) : null, empG: e0 && n > 0 ? cagr(e0, e1, n) : null, guclu: A.filter(x => x.guclu.length).length}; };
  const ic = firmalar.filter(x => x.ic), Z = ozet(ic), TR = ozet(firmalar), IST = ozet(firmalar.filter(x => x.r.il === 'İstanbul'));
  // il özetleri
  const ilMap = new Map(); for (const x of ic) { const k = x.f.il || '–'; if (!ilMap.has(k)) ilMap.set(k, []); ilMap.get(k).push(x); }
  const iller = [...ilMap.entries()].map(([il, A]) => { const o = ozet(A), sek = {}; for (const x of A) if (x.pot) sek[x.f.eySek] = (sek[x.f.eySek] || 0) + x.pot.v; return {il, ...o, sekler: Object.entries(sek).sort((p, q) => q[1] - p[1])}; });
  // headroom: sektör × tema
  const st = new Map();
  for (const x of ic) for (const t of x.guclu) { const tag = TEMA_TAG[t]; if (x.ey && x.yap.has(tag)) continue; const k = x.f.eySek + '|' + t;
    let a = st.get(k); if (!a) st.set(k, a = {tip: 'tema', sek: x.f.eySek, t, L: [], nYok: 0, nsYok: 0, empYok: 0, capraz: 0, pot: 0, il: {}, neden: {}}); a.L.push(x);
    if (!x.ey) { a.nYok++; a.nsYok += x.r.ns || 0; a.empYok += x.r.emp || 0; a.pot += M.medIs[t] * P_.yeniMusteri; } else { a.capraz++; a.pot += M.medIs[t] * P_.caprazSatis; }
    a.il[x.f.il] = (a.il[x.f.il] || 0) + 1; for (const w of x.g[t].why) { const kk = nedenKisa(w); if (kk) a.neden[kk] = (a.neden[kk] || 0) + 1; } }
  // headroom: il × sektör
  const is = new Map();
  for (const x of ic) { if (!x.pot) continue; const k = x.f.il + '|' + x.f.eySek; let a = is.get(k); if (!a) is.set(k, a = {tip: 'il', il: x.f.il, sek: x.f.eySek, L: [], nYok: 0, nsYok: 0, empYok: 0, capraz: 0, pot: 0, tema: {}}); a.L.push(x); a.pot += x.pot.v; a.tema[x.pot.t] = (a.tema[x.pot.t] || 0) + 1;
    if (!x.ey) { a.nYok++; a.nsYok += x.r.ns || 0; a.empYok += x.r.emp || 0; } else a.capraz++; }
  // aynı firmaların USD büyümesi (sektör bazında, kapsam içi)
  const sekG = {}; for (const x of ic) { const k = x.f.eySek; const a = sekG[k] = sekG[k] || {u0: 0, u1: 0, n: 0}; if (x.u0) { a.u0 += x.u0; a.u1 += x.u1; a.n++; } }
  const sg = k => sekG[k] && sekG[k].n >= 3 && n > 0 ? cagr(sekG[k].u0, sekG[k].u1, n) : null;
  return {kap, K, y, b, Z, TR, IST, iller, firmalar, hr: {tema: [...st.values()], il: [...is.values()]}, sg, hasCred, M};
}
function renderHeadroom() {
  const R = hrHesapla(), m = S.ui.hrm || 'pot', O = HR_OLCU[m], birim = S.ui.hrb || 'tema', Z = R.Z, TR = R.TR, hasCred = R.hasCred, selIl = S.ui.hril || '';
  const kaps = kapsamlar(), pay = (a, b) => b ? fmtPct(a / b) : '–';
  const iller = R.iller.slice().sort((p, q) => O.f(q) - O.f(p) || q.pot - p.pot), byIl = new Map(iller.map(a => [a.il, a])), mx = Math.max(0, ...iller.map(O.f));
  let H = R.hr[birim].filter(a => !selIl || (birim === 'il' ? a.il === selIl : a.L.some(x => x.f.il === selIl))).sort((p, q) => O.f(q) - O.f(p) || q.pot - p.pot);
  const Y = [];
  Y.push(`<b>${esc(R.K.ad)}</b>: ${fmtN(Z.n)} firma. Türkiye içindeki payı — satış <b>${pay(Z.ns, TR.ns)}</b>, çalışan <b>${pay(Z.emp, TR.emp)}</b>, ihracat ${pay(Z.ihr, TR.ihr)}.`);
  if (Z.usdG != null) Y.push(`Aynı firmaların cirosu USD bazında yıllık <b>${fmtP(Z.usdG)}</b> değişti (Türkiye ${fmtP(TR.usdG)}${R.kap !== 'ist' && R.IST.usdG != null ? `, İstanbul ${fmtP(R.IST.usdG)}` : ''}); çalışan ${fmtP(Z.empG)}.`);
  if (hasCred) Y.push(`EY erişimi: ${Z.ey}/${Z.n} firma (${pay(Z.ey, Z.n)}), satışın ${pay(Z.nsEy, Z.ns)} kadarı. <b>Erişilmemiş alan:</b> ${fmtN(Z.nYok)} firma, ${fmtTL(Z.nsYok)} satış, ${fmtN(Z.empYok)} çalışan.`);
  Y.push(`Tahmini potansiyel ≈ <b>${usdGoster(Z.pot)}</b>${R.kap ? ` (Türkiye toplamının ${pay(Z.pot, TR.pot)})` : ''}. ${O.l} ölçüsüne göre öne çıkan iller: ${iller.slice(0, 5).map(a => `<b>${esc(a.il)}</b> (${O.fmt(O.f(a))})`).join(', ')}.`);
  const fill = il => { const a = byIl.get(il); if (!a) return kapsamIl(R.kap, il) ? '#f7f7f9' : '#e2e2e8'; return colorScale(O.f(a), mx, false); };
  const lab = c => { const a = byIl.get(c.name); if (!a || a.n < 6) return ''; const v = O.f(a); const t = m === 'pot' ? (v >= 1e6 ? NF1.format(v / 1e6) + 'm' : Math.round(v / 1e3) + 'k') : m === 'nsYok' ? NF0.format(v / 1e9) : m === 'empYok' ? NF1.format(v / 1000) + 'b' : String(v);
    return `<text x="${c.cx}" y="${c.cy + 3}" text-anchor="middle" style="fill:${v / (mx || 1) > 0.55 ? '#fff' : '#222'};pointer-events:none">${t}</text>`; };
  const kart = (a, i) => { const lider = (SEKTOR.liderler || {})[a.sek] || '', g = R.sg(a.sek), L = a.L.slice().sort((p, q) => (q.r.ns || 0) - (p.r.ns || 0));
    const baslik = a.tip === 'tema' ? `${esc(a.sek)} × ${esc(GH_TEMA_AD(a.t))}` : `${esc(a.il)} · ${esc(a.sek)}`;
    const temaT = a.tip === 'tema' ? a.t : (Object.entries(a.tema).sort((p, q) => q[1] - p[1])[0] || [''])[0];
    const neden = a.tip === 'tema' ? Object.entries(a.neden).sort((p, q) => q[1] - p[1]).slice(0, 3) : Object.entries(a.tema).sort((p, q) => q[1] - p[1]).slice(0, 3).map(([t, v]) => [GH_TEMA_AD(t), v]);
    const ilL = a.tip === 'tema' ? Object.entries(a.il).sort((p, q) => q[1] - p[1]).slice(0, 4) : [];
    return `<div class="card">
     <h3 style="margin:0 0 2px"><span class="dot" style="background:${sekRenk(a.sek)}"></span>${i + 1}. ${baslik}</h3>
     <div class="small muted" style="margin-bottom:6px">${lider ? 'Sektör lideri: ' + esc(lider) : 'Sektör lideri atanmamış'}</div>
     <div class="kpis" style="margin:4px 0"><div class="kpi ${m === 'nYok' ? 'hl' : ''}"><div class="l">${hasCred ? 'EY yok' : 'Firma'}</div><div class="v" style="font-size:17px">${a.nYok}</div><div class="d">${hasCred ? `+ ${a.capraz} çapraz satış` : ''}</div></div>
      <div class="kpi ${m === 'nsYok' ? 'hl' : ''}"><div class="l">Satış</div><div class="v" style="font-size:15px">${fmtTL(a.nsYok)}</div></div>
      <div class="kpi ${m === 'empYok' ? 'hl' : ''}"><div class="l">Çalışan</div><div class="v" style="font-size:15px">${fmtN(a.empYok)}</div></div>
      <div class="kpi ${m === 'pot' ? 'hl' : ''}"><div class="l">Potansiyel</div><div class="v" style="font-size:15px">${usdGoster(a.pot)}</div></div></div>
     <div class="small"><b>${a.tip === 'tema' ? 'Neden (veriden)' : 'Ağırlıklı ihtiyaç'}:</b> ${neden.map(([k, v]) => `${esc(k)} (${v})`).join(' · ') || '–'}</div>
     <div class="small"><b>Sektör büyümesi:</b> ${g != null ? `USD bazında yıllık ${fmtP(g)} (aynı firmalar, kapsam içi)` : '–'}${ilL.length ? ` · <b>İller:</b> ${ilL.map(([k, v]) => `${esc(k)} (${v})`).join(', ')}` : ''}</div>
     <div class="small" style="margin-top:3px"><b>İlk firmalar:</b> ${L.slice(0, 4).map(x => `<a href="#" data-fid="${x.f.id}">${esc(x.f.name)}</a>${hasCred && x.ey ? ' <span class="pill p-akt" style="font-size:10px">EY</span>' : ''}`).join(', ')}</div>
     <div class="toolbar" style="margin-top:6px"><button class="b" data-sodak="${esc(a.sek)}" data-sodakkapv="${esc(a.tip === 'il' ? 'il:' + a.il : R.kap)}" data-sodakt="${temaT}">Sektör panelinde aç ${IC.ok}</button></div></div>`; };
  $('#view').innerHTML = `<h1>Growth Headroom <small>nerede, ne kadar büyüme alanımız var?</small></h1>
   <p class="lead"><b>Headroom</b> = EY'nin henüz olmadığı (ya da olduğu ama o ihtiyaç temasında iş yapmadığı) ve veride <b>güçlü ihtiyaç sinyali</b> taşıyan firmalar. Kapsamı ve ölçüyü seçin; il haritası, il sıralaması ve her headroom ayrı kart olarak güncellenir. Karttan sektör paneline geçip odakları ve firma listelerini görebilirsiniz.</p>
   ${nasilKutusu(['<b>Kapsam</b>: hangi coğrafyaya bakıyorsunuz? (varsayılan İstanbul dışı)', '<b>Ölçü</b>: büyüme alanını neyle ölçmek istiyorsunuz? Tahmini potansiyel ($), EY\'nin olmadığı firmaların satışı veya çalışanı.', '<b>Harita ve il sıralaması</b>: ölçüye göre en büyük iller. Bir ile tıklayınca kartlar o ile süzülür (tekrar tıklayınca kalkar).', '<b>Headroom kartları</b>: her kart ayrı bir büyüme alanı. Birim olarak sektör × ihtiyaç teması veya il × sektör seçilebilir.', 'Karttaki <b>Sektör panelinde aç</b> düğmesi: odaklar, EY\'nin olduğu / olmadığı firmalar ve hesabın dayanağı.'])}
   <div class="toolbar noprint"><label>Kapsam<select data-ui="hrk">${kaps.map(([k, l]) => `<option value="${esc(k)}" ${R.kap === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
    <label>Ölçü<select data-ui="hrm">${Object.entries(HR_OLCU).map(([k, o]) => `<option value="${k}" ${m === k ? 'selected' : ''}>${esc(o.l)}</option>`).join('')}</select></label>
    <label>Headroom birimi<select data-ui="hrb"><option value="tema" ${birim === 'tema' ? 'selected' : ''}>Sektör × ihtiyaç teması</option><option value="il" ${birim === 'il' ? 'selected' : ''}>İl × sektör</option></select></label>
    <label>Yıl<select data-ui="year">${S.years.map(x => `<option ${x === R.y ? 'selected' : ''}>${x}</option>`).join('')}</select></label><label>Baz<select data-ui="base">${S.years.map(x => `<option ${x === R.b ? 'selected' : ''}>${x}</option>`).join('')}</select></label>${pbSec()}
    <button class="b" data-act="hrExport">Excel'e aktar</button></div>
   <div class="kpis"><div class="kpi"><div class="l">Firma</div><div class="v">${fmtN(Z.n)}</div><div class="d">Türkiye payı ${pay(Z.n, TR.n)}</div></div>
    <div class="kpi"><div class="l">Satış ${R.y}</div><div class="v" style="font-size:17px">${fmtTL(Z.ns)}</div><div class="d">Türkiye payı ${pay(Z.ns, TR.ns)}</div></div>
    <div class="kpi"><div class="l">Çalışan</div><div class="v" style="font-size:17px">${fmtN(Z.emp)}</div><div class="d">Türkiye payı ${pay(Z.emp, TR.emp)}</div></div>
    <div class="kpi"><div class="l">USD büyüme (aynı firmalar)</div><div class="v">${fmtP(Z.usdG)}</div><div class="d">Türkiye ${fmtP(TR.usdG)}</div></div>
    ${hasCred ? `<div class="kpi"><div class="l">EY erişimi</div><div class="v">${pay(Z.ey, Z.n)}</div><div class="d">${Z.ey}/${Z.n} firma · satışın ${pay(Z.nsEy, Z.ns)}</div></div>
    <div class="kpi"><div class="l">Erişilmemiş satış</div><div class="v" style="font-size:17px">${fmtTL(Z.nsYok)}</div><div class="d">${fmtN(Z.nYok)} firma · ${fmtN(Z.empYok)} çalışan</div></div>` : ''}
    <div class="kpi hl"><div class="l">Tahmini potansiyel</div><div class="v" style="font-size:17px">${usdGoster(Z.pot)}</div><div class="d">${R.kap ? 'Türkiye payı ' + pay(Z.pot, TR.pot) : ''}</div></div></div>
   <div class="note">${Y.join(' ')}</div>
   ${typeof potAcilim === 'function' ? potAcilim(R) : ''}
   <div class="row"><div class="card mapwrap" style="margin:0"><h3>${esc(O.l)} — il bazında <small>gri: kapsam dışı · ile tıklayınca headroom kartları o ile süzülür</small></h3>
     <svg class="map" viewBox="15 140 1020 455">${MAP.map(c => { const a = byIl.get(c.name); return `<path d="${c.path}" fill="${fill(c.name)}" ${a ? `data-hril="${esc(c.name)}" style="cursor:pointer"` : ''} ${selIl === c.name ? 'stroke="#161D23" stroke-width="2.5"' : ''}><title>${esc(a ? `${a.il}: ${a.n} firma · satış ${fmtTL(a.ns)} · çalışan ${fmtN(a.emp)}${hasCred ? ` · EY ${a.ey}/${a.n} · EY'siz satış ${fmtTL(a.nsYok)}` : ''} · potansiyel ${usdGoster(a.pot)}${a.usdG != null ? ` · USD YBBO ${fmtP(a.usdG)}` : ''}` : c.name)}</title></path>`; }).join('')}${MAP.map(lab).join('')}</svg>
     <div class="legend"><span>Düşük</span><span class="bar" style="background:linear-gradient(90deg,#fff8b3,#ffe600,#161d23)"></span><span>Yüksek</span><span style="margin-left:10px">Etiket: ${m === 'pot' ? 'potansiyel ($)' : m === 'nsYok' ? 'satış (mlr TL)' : m === 'empYok' ? 'çalışan (bin)' : 'firma'} · 6+ firmalı iller</span></div></div>
    <div class="side"><div class="card" style="margin:0"><h3>İl sıralaması <small>${esc(O.l)}</small></h3><div class="scroll" style="max-height:420px"><table class="t"><tbody>
     ${iller.slice(0, 20).map((a, i) => `<tr class="click" data-hril="${esc(a.il)}" style="${selIl === a.il ? 'background:#fff8b3' : ''}"><td class="src">${i + 1}</td><td><b>${esc(a.il)}</b><div class="src">${a.sekler.slice(0, 2).map(([k]) => esc(k)).join(' · ')}</div></td><td class="n"><b>${O.fmt(O.f(a))}</b>${hasCred ? `<div class="src">EY ${a.ey}/${a.n}</div>` : ''}</td></tr>`).join('')}</tbody></table></div>
     ${selIl ? `<div class="toolbar"><button class="b" data-hril="${esc(selIl)}">${esc(selIl)} süzmesini kaldır</button></div>` : ''}</div></div></div>
   <h2 style="margin-top:16px">Growth headroom'lar ${selIl ? `<small>${esc(selIl)} içinde</small>` : ''} <small>${H.length} alan · ${esc(O.l)} ölçüsüne göre sıralı · her kart ayrı bir büyüme alanı</small></h2>
   <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:12px">${H.slice(0, 12).map(kart).join('') || '<div class="empty">Bu kapsamda headroom bulunamadı.</div>'}</div>
   ${H.length > 12 ? `<details style="margin-top:10px"><summary><b>Diğer ${H.length - 12} headroom</b></summary><div class="scroll" style="max-height:420px"><table class="t"><thead><tr><th>#</th><th>Alan</th><th class="n">${hasCred ? 'EY yok' : 'Firma'}</th>${hasCred ? '<th class="n">Çapraz</th>' : ''}<th class="n">Satış</th><th class="n">Çalışan</th><th class="n">Potansiyel</th><th></th></tr></thead><tbody>
    ${H.slice(12).map((a, i) => `<tr><td class="src">${i + 13}</td><td><b>${a.tip === 'tema' ? `${esc(a.sek)} × ${esc(GH_TEMA_AD(a.t))}` : `${esc(a.il)} · ${esc(a.sek)}`}</b></td><td class="n">${a.nYok}</td>${hasCred ? `<td class="n">${a.capraz}</td>` : ''}<td class="n">${fmtTL(a.nsYok)}</td><td class="n">${fmtN(a.empYok)}</td><td class="n">${usdGoster(a.pot)}</td><td><a href="#" data-sodak="${esc(a.sek)}" data-sodakkapv="${esc(a.tip === 'il' ? 'il:' + a.il : R.kap)}" data-sodakt="${a.tip === 'tema' ? a.t : ''}">Aç ${IC.ok}</a></td></tr>`).join('')}</tbody></table></div></details>` : ''}
   <div class="card" style="margin-top:14px"><h3>İller — ${esc(R.K.ad)} <small>${iller.length} il · ${esc(O.l)} ölçüsüne göre</small></h3><div class="scroll" style="max-height:460px"><table class="t"><thead><tr><th>İl</th><th>Bölge</th><th class="n">Firma</th><th class="n">Satış ${R.y}</th><th class="n">Çalışan</th><th class="n">İhracat ($)</th><th class="n">USD YBBO</th><th class="n">Çalışan YBBO</th>${hasCred ? '<th class="n">EY erişimi</th><th class="n">EY\'siz satış</th><th class="n">EY\'siz çalışan</th>' : ''}<th class="n">Güçlü ihtiyaçlı</th><th class="n">Potansiyel</th><th>Potansiyelli sektörler</th></tr></thead><tbody>
    ${iller.map(a => `<tr class="click" data-hril="${esc(a.il)}"><td><b>${esc(a.il)}</b></td><td class="small">${esc(MAPREG[a.il] || '')}</td><td class="n">${a.n}</td><td class="n" style="white-space:nowrap">${fmtTL(a.ns)}</td><td class="n">${fmtN(a.emp)}</td><td class="n">${fmtUSD(a.ihr)}</td><td class="n">${a.usdG != null ? fmtP(a.usdG) : '–'}</td><td class="n">${a.empG != null ? fmtP(a.empG) : '–'}</td>
     ${hasCred ? `<td class="n">${a.ey}/${a.n}<div class="src">satış ${pay(a.nsEy, a.ns)}</div></td><td class="n" style="white-space:nowrap">${fmtTL(a.nsYok)}</td><td class="n">${fmtN(a.empYok)}</td>` : ''}<td class="n">${a.guclu}</td><td class="n"><b>${usdGoster(a.pot)}</b></td><td class="small">${a.sekler.slice(0, 2).map(([k, v]) => `${esc(k)} <span class="muted">${usdGoster(v)}</span>`).join('<br>')}</td></tr>`).join('')}</tbody></table></div></div>
   <details class="card" style="margin-top:12px"><summary><b>Neye göre?</b> <span class="small muted">tanımlar ve hesap</span></summary><div class="small" style="line-height:1.55">
    <p><b>Kapsam</b> firmanın ISO merkez iline göre belirlenir (Harita ▸ Konum kontrolü). <b>Satış</b> = net satış (TL, nominal); <b>çalışan</b> = ISO'daki çalışan sayısı; <b>ihracat</b> = $.</p>
    <p><b>USD büyüme</b>: iki yılda da listede olan aynı firmaların cirosu yıllık ortalama USD/TRY kuruyla çevrilerek hesaplanan yıllık bileşik büyüme. <b>Çalışan YBBO</b> da aynı firmalarda hesaplanır.</p>
    ${hasCred ? '<p><b>EY\'siz satış / çalışan</b>: kapsamda EY ile kazanılmış işi olmayan isimli firmaların toplam satışı ve çalışanı — EY\'nin henüz dokunmadığı ekonomik büyüklük.</p>' : ''}
    <p><b>Headroom (sektör × tema)</b>: sektörde o temada güçlü sinyal (≥ ${IHTIYAC.GUCLU} puan) taşıyan, EY'nin olmadığı firmalar${hasCred ? ' + EY\'nin olduğu ama o temada iş yapmadığı firmalar (çapraz satış)' : ''}. Bir firma birden fazla temada sinyal taşıyorsa her temada sayılır. Satış/çalışan yalnızca EY'nin olmadığı firmaları toplar.</p>
    <p><b>Headroom (il × sektör)</b>: ildeki o sektörün potansiyelli firmaları; her firma en güçlü ihtiyacıyla bir kez sayılır.</p>
    <p><b>Tahmini potansiyel</b> = firma × tema medyan iş büyüklüğü × kazanma olasılığı (yeni müşteri ${fmtPct(BUYUME.odul.kazanmaOlasiligi.yeniMusteri)}, çapraz satış ${fmtPct(BUYUME.odul.kazanmaOlasiligi.caprazSatis)}); medyanlar: ${TEMALAR.map(t => `${esc(GH_TEMA_AD(t))} ${usdGoster(R.M.medIs[t])}`).join(' · ')}. Ayarlar: js/buyume_kurallari.js.</p>
    <p><b>İhtiyaç kuralları</b>: ${TEMALAR.map(t => `<b>${esc(GH_TEMA_AD(t))}</b> — ${kuralOzeti(t).map(([l, p]) => `${esc(l)} +${p}`).join(' · ')}`).join('<br>')}</p></div></details>`;
}
function hrExport() {
  const R = hrHesapla(), birimAd = a => a.tip === 'tema' ? `${a.sek} × ${GH_TEMA_AD(a.t)}` : `${a.il} · ${a.sek}`;
  const hr = A => A.slice().sort((p, q) => q.pot - p.pot).map(a => ({'Headroom': birimAd(a), 'Sektör': a.sek, 'Tema / il': a.tip === 'tema' ? GH_TEMA_AD(a.t) : a.il, "EY'siz firma": a.nYok, 'Çapraz satış': a.capraz, "EY'siz satış (TL)": a.nsYok, "EY'siz çalışan": a.empYok, 'Tahmini potansiyel (USD)': Math.round(a.pot), 'Firmalar': a.L.map(x => x.f.name).join('; ')}));
  xlsxOut(`growth_headroom_${(R.kap || 'TR').replace(/[^\wçğıöşü]/gi, '')}_${R.y}_${today()}.xlsx`, [
    ['İller', R.iller.sort((p, q) => q.pot - p.pot).map(a => ({'İl': a.il, 'Bölge': MAPREG[a.il] || '', 'Firma': a.n, [`Satış ${R.y} (TL)`]: a.ns, 'Çalışan': a.emp, 'İhracat ($)': a.ihr * 1000, 'USD YBBO': a.usdG, 'Çalışan YBBO': a.empG, 'EY ilişkili': R.hasCred ? a.ey : null, "EY'siz satış (TL)": a.nsYok, "EY'siz çalışan": a.empYok, 'Tahmini potansiyel (USD)': Math.round(a.pot), 'Potansiyelli sektörler': a.sekler.slice(0, 3).map(([k]) => k).join(', ')}))],
    ['Headroom sektör×tema', hr(R.hr.tema)], ['Headroom il×sektör', hr(R.hr.il)],
    ['Özet', [{'Alan': 'Kapsam', 'Değer': R.K.ad}, {'Alan': 'Firma', 'Değer': R.Z.n}, {'Alan': 'Satış (TL)', 'Değer': R.Z.ns}, {'Alan': 'Çalışan', 'Değer': R.Z.emp}, {'Alan': 'USD YBBO (aynı firmalar)', 'Değer': R.Z.usdG}, {'Alan': "EY'siz satış (TL)", 'Değer': R.Z.nsYok}, {'Alan': 'Tahmini potansiyel (USD)', 'Değer': Math.round(R.Z.pot)}]]]);
}

// "Tahmini potansiyel" rakamının açılımı: hangi firmadan, hangi temadan, hangi varsayımla
function potAcilim(R) {
  const P = BUYUME.odul.kazanmaOlasiligi, hasCred = S.creds.length > 0, A = {};
  const ic = (R.firmalar || []).filter(x => x.ic); let N = 0, Ng = 0;
  for (const x of ic) { N++; if (!x.pot) continue; Ng++; const k = x.pot.t + '|' + x.pot.tip; const a = A[k] || (A[k] = {t: x.pot.t, tip: x.pot.tip, n: 0, v: 0}); a.n++; a.v += x.pot.v; }
  const L = Object.values(A).sort((p, q) => q.v - p.v), top = sum(L.map(a => a.v));
  const kaynak = t => (R.M && R.M.medKay && R.M.medKay[t]) || (hasCred ? 'credential medyanı ya da varsayılan' : 'varsayılan (credential yok)');
  return `<details class="card" style="margin:10px 0" ${S.ui.potAc ? 'open' : ''}><summary><b>Tahmini potansiyel nasıl çıktı?</b> <span class="small muted">${fmtN(N)} firmanın ${fmtN(Ng)}'inde en az bir temada güçlü ihtiyaç var · toplam ${usdGoster(top)}</span></summary>
    <div class="small" style="line-height:1.55">
    <p><b>Formül:</b> her firma için yalnız <b>en güçlü ihtiyaç teması</b> alınır → o temanın <b>tipik iş büyüklüğü</b> × <b>kazanma olasılığı</b> (yeni müşteri ${fmtPct(P.yeniMusteri)}, EY müşterisine çapraz satış ${fmtPct(P.caprazSatis)}). Güçlü ihtiyaç sinyali olmayan firma 0 sayılır. Denetim ücreti bu hesapta <b>yoktur</b>; denetim için Denetim fırsatları sayfasına bakın.</p>
    ${hasCred ? '' : '<p class="note" style="margin:6px 0"><b>Credential yüklü değil:</b> bütün firmalar "EY yok" sayılıyor, iş büyüklükleri sabit varsayım. Rakam bir üst sınır gibi okunmalı.</p>'}
    <table class="t" style="max-width:820px"><thead><tr><th>Tema</th><th>Tip</th><th class="n">Firma</th><th class="n">Tipik iş</th><th class="n">Olasılık</th><th class="n">Katkı</th></tr></thead><tbody>
    ${L.map(a => `<tr><td>${esc(GH_TEMA_AD(a.t))}</td><td>${esc(a.tip)}</td><td class="n">${fmtN(a.n)}</td><td class="n">${usdGoster(R.M.medIs[a.t])}<div class="src">${esc(kaynak(a.t))}</div></td><td class="n">${fmtPct(a.tip === 'Yeni müşteri' ? P.yeniMusteri : P.caprazSatis)}</td><td class="n"><b>${usdGoster(a.v)}</b></td></tr>`).join('')}</tbody></table>
    <p class="src">Örnek: ${L[0] ? `${fmtN(L[0].n)} firma × ${usdGoster(R.M.medIs[L[0].t])} × ${fmtPct(L[0].tip === 'Yeni müşteri' ? P.yeniMusteri : P.caprazSatis)} = ${usdGoster(L[0].v)}` : '–'}. Varsayımlar js/buyume_kurallari.js dosyasında (odul.kazanmaOlasiligi, odul.varsayilanIsBuyuklugu).</p></div></details>`;
}
