/* EY Opportunities — 09_hikaye.js
   Hikaye sayfası ve sektör gelişim paneli.
   Bu dosya js/app/ altındaki parçalardan biridir; parçalar index.html'deki sırayla yüklenir ve ortak değişkenleri paylaşır. */
'use strict';
// =========================================================================
// HİKAYE SAYFASI
// =========================================================================
// ---------- Hikaye: sektör gelişim detayı ("nereye gidebilir") ----------
function hikayeDetay(a, lvl, ctx) {
  const y = S.ui.year, b = S.ui.base, n = y - b, SG = segments(), hasEY = ctx.hasEY, F = a.firms;
  const sekOf = f => lvl === 'eySek' ? a.k : f.eySek;
  const gr = F.filter(f => f.by[b] && f.by[y].ns > 0 && f.by[b].ns > 0).map(f => ({f, d: f.by[y].ns - f.by[b].ns, g: cagr(f.by[b].ns, f.by[y].ns, n), up: f.by[b].cr - f.by[y].cr})), dTop = sum(gr.map(x => x.d));
  const surukleyen = gr.slice().sort((p, q) => q.d - p.d).slice(0, 5), yukselen = gr.filter(x => x.up > 0).sort((p, q) => q.up - p.up).slice(0, 5);
  const yeni = F.filter(f => !f.by[b]).sort((p, q) => p.by[y].cr - q.by[y].cr);
  const tema = TEMALAR.map(t => ({t, s: F.filter(f => { const g = SG.get(f.id); return g && g[t].s >= IHTIYAC.GUCLU; }), gap: F.filter(f => { const g = SG.get(f.id); return g && g[t].s >= IHTIYAC.GUCLU && !eyHas(f.id); })})).sort((p, q) => q.gap.length - p.gap.length);
  const slList = odak() === 'Tümü' ? SLS() : [odak()];
  const hz = slList.flatMap(sl => HIZMET.serviceLines[sl].hizmetler.map((h, i) => ({sl, i, h, n: h.temalar.length ? F.filter(f => { const g = SG.get(f.id); return g && !(S.slFirms[sl] || new Set()).has(f.id) && h.temalar.some(t => g[t].s >= IHTIYAC.GUCLU); }).length : 0}))).filter(x => x.n).sort((p, q) => q.n - p.n).slice(0, 6);
  const alt = lvl === 'eySek' ? (() => { const m = new Map(); for (const f of F) { const k = f.eyAlt || '—'; let x = m.get(k); if (!x) m.set(k, x = {k, n: 0, ey: 0, s0: 0, s1: 0, gap: 0}); x.n++; if (eyHas(f.id)) x.ey++; if (f.by[b] && f.by[b].ns > 0 && f.by[y].ns > 0) { x.s0 += f.by[b].ns; x.s1 += f.by[y].ns; } const g = SG.get(f.id); if (g && !eyHas(f.id) && TEMALAR.some(t => g[t].s >= IHTIYAC.GUCLU)) x.gap++; } return [...m.values()].sort((p, q) => q.s1 - p.s1); })() : [];
  const ilM = sayac(F, f => f.il || 'Belirsiz').slice(0, 8), opp = F.filter(f => S.firmOpp.has(f.id));
  const pe = hasEY ? (a.pen >= ctx.penAvg ? `EY erişimi %${NF1.format(a.pen * 100)} ile Türkiye ortalamasının (%${NF1.format(ctx.penAvg * 100)}) üzerinde` : `EY erişimi %${NF1.format(a.pen * 100)} ile Türkiye ortalamasının (%${NF1.format(ctx.penAvg * 100)}) <b>altında</b>`) : '';
  const anlati = [
    `<b>${esc(a.k)}</b> ${b}–${y} döneminde net satışta yıllık <b>${fmtP(a.ybbo)}</b> büyüdü (aynı firmalarda ${fmtP(a.ybboSame)}; Türkiye ortancası ${fmtP(ctx.medG)}). Türkiye 1000 içindeki payı ${a.dShare >= 0 ? '+' : ''}${NF1.format(a.dShare * 100)} puan değişti; listede ${a.n1} firma var (${a.dn >= 0 ? '+' : ''}${a.dn}).`,
    surukleyen.length ? `Büyümeyi en çok <b>${surukleyen.slice(0, 3).map(x => esc(x.f.name.split(' ').slice(0, 3).join(' '))).join(', ')}</b> sürükledi (sektördeki toplam satış artışındaki payları: %${NF0.format(sum(surukleyen.slice(0, 3).map(x => x.d)) / (dTop || 1) * 100)}).` : '',
    yeni.length ? `${b}'den bu yana listeye <b>${yeni.length} yeni firma</b> girdi.` : '',
    a.empChg != null ? `Aynı firmalarda istihdam ${fmtP(a.empChg)} değişti${a.empChg > 0.1 ? ' — ölçeklenme ve organizasyonel yapılanma ihtiyacı' : ''}.` : '',
    pe ? pe + '.' : '',
    tema[0] && tema[0].gap.length ? `En yaygın açık ihtiyaç: <b>${esc(IHTIYAC[tema[0].t].ad)}</b> (${tema[0].gap.length} firma EY ilişkisi olmadan güçlü sinyal taşıyor)${tema[1] && tema[1].gap.length ? `, ardından ${esc(IHTIYAC[tema[1].t].ad)} (${tema[1].gap.length})` : ''}.` : '',
    hz.length ? `<b>Gelişim yönü:</b> ${esc(odak() === 'Tümü' ? 'EY' : odak())} için öncelikli giriş hizmetleri ${hz.slice(0, 3).map(x => `<b>${esc(x.h.ad)}</b> (${x.n} firma)`).join(', ')}.` : ''].filter(Boolean);
  const satir = (x, ek) => `<tr class="click" data-fid="${x.f.id}"><td>${esc(x.f.name)}</td><td class="small">${esc(x.f.il || '')}</td><td class="n">${x.f.by[y].cr}</td>${ek}<td>${eyPill(x.f.id)}</td></tr>`;
  return `<div class="card" id="hsekDetay" style="margin-top:12px"><h3 style="font-size:16px"><span class="dot" style="background:${sekRenk(lvl === 'eySek' ? a.k : (F[0] || {}).eySek)}"></span>${esc(a.k)} — gelişim ve fırsat görünümü <button class="b sm noprint" data-act="hsekKapat" style="float:right">Kapat</button></h3>
   <div class="kpis"><div class="kpi hl"><div class="l">Firma ${y}</div><div class="v">${a.n1}</div><div class="d">${a.dn >= 0 ? '+' : ''}${a.dn} (${b}'e göre) · ${yeni.length} yeni giren</div></div>
    <div class="kpi"><div class="l">Net satış YBBO</div><div class="v">${fmtP(a.ybbo)}</div><div class="d">aynı firmalarda ${fmtP(a.ybboSame)}</div></div><div class="kpi"><div class="l">Pay Δ</div><div class="v">${a.dShare >= 0 ? '+' : ''}${NF1.format(a.dShare * 100)}</div><div class="d">puan · pay ${fmtPct(a.share)}</div></div>
    <div class="kpi"><div class="l">İhracat YBBO ($)</div><div class="v">${fmtP(a.ihrG)}</div><div class="d">çalışan ${fmtP(a.empChg)}</div></div><div class="kpi"><div class="l">EY erişimi</div><div class="v">${hasEY ? fmtPct(a.pen) : '–'}</div><div class="d">${a.ey}/${a.track} · satışın ${hasEY ? fmtPct(a.penNs) : '–'}'i</div></div>
    <div class="kpi"><div class="l">Güçlü ihtiyaç + EY yok</div><div class="v">${a.strong}</div><div class="d">${opp.length} firmada açık fırsat</div></div></div>
   <div class="note note2" style="background:#fff"><b>Yorum</b><ul class="anl">${anlati.map(t => `<li>${t}</li>`).join('')}</ul></div>
   <div class="grid2">
    <div class="card"><h3>Nereye gidebiliriz? <small>${esc(odak() === 'Tümü' ? 'tüm service line\'lar' : odak())} hizmetleri · ilgili ihtiyacı güçlü, bu SL ile ilişkisi olmayan firma sayısı · tıklayınca liste</small></h3>
     ${hz.length ? `<div class="blist">${hz.map(x => `<div class="bl click" data-hzsek="${esc(x.sl + '|' + x.i + '|' + (lvl === 'eySek' ? a.k : ''))}" title="${esc(x.h.aciklama)}"><span class="bl-l">${esc(x.h.ad)}${odak() === 'Tümü' ? ` <small class="muted">${esc(x.sl)}</small>` : ''}</span><span class="bl-b"><i style="width:${(x.n / hz[0].n * 100).toFixed(0)}%;background:#C9B800"></i></span><span class="bl-v">${x.n}</span></div>`).join('')}</div>` : '<div class="muted small">Eşleşen hizmet yok.</div>'}
     <h3 style="margin-top:12px">İhtiyaç profili <small>güçlü sinyal: toplam / EY yok</small></h3>
     <div class="blist">${tema.map(x => `<div class="bl"><span class="bl-l">${esc(IHTIYAC[x.t].ad)}</span><span class="bl-b" style="position:relative"><i style="width:${(x.s.length / Math.max(1, a.n1) * 100).toFixed(0)}%;background:#9FA0AD"></i><i style="position:absolute;top:0;left:0;height:100%;width:${(x.gap.length / Math.max(1, a.n1) * 100).toFixed(0)}%;background:#FF9831"></i></span><span class="bl-v">${x.s.length} / <b>${x.gap.length}</b></span></div>`).join('')}</div></div>
    <div class="card"><h3>Büyümeyi sürükleyenler <small>Δ net satış ${b}→${y}</small></h3><table class="t"><thead><tr><th>Firma</th><th>İl</th><th class="n">Sıra</th><th class="n">Δ satış</th><th class="n">YBBO</th><th>EY</th></tr></thead><tbody>${surukleyen.map(x => satir(x, `<td class="n">${fmtTL(x.d)}</td><td class="n">${fmtP(x.g)}</td>`)).join('') || '<tr><td class="muted" colspan="6">–</td></tr>'}</tbody></table>
     <h3 style="margin-top:12px">En çok yükselenler <small>sıra</small></h3><table class="t"><tbody>${yukselen.map(x => satir(x, `<td class="n">▲${x.up}</td><td class="n">${fmtP(x.g)}</td>`)).join('') || '<tr><td class="muted">–</td></tr>'}</tbody></table>
     ${yeni.length ? `<h3 style="margin-top:12px">Listeye yeni girenler <small>${yeni.length}</small></h3><div>${yeni.slice(0, 10).map(f => `<span class="chip" data-fid="${f.id}">${esc(f.name.split(' ').slice(0, 3).join(' '))} <b>${f.by[y].cr}</b></span>`).join('')}</div>` : ''}</div></div>
   <div class="grid2" style="margin-top:12px">
    ${alt.length ? `<div class="card"><h3>Alt sektör kırılımı <small>tıklayınca Firmalar o filtreyle açılır</small></h3><table class="t"><thead><tr><th>Alt sektör</th><th class="n">Firma</th><th class="n">YBBO*</th><th class="n">EY erişimi</th><th class="n">Güçlü ihtiyaç + EY yok</th></tr></thead><tbody>${alt.map(x => `<tr class="click" data-sek-go="${esc(a.k + '|' + (x.k === '—' ? '' : x.k))}"><td>${esc(x.k)}</td><td class="n">${x.n}</td><td class="n">${fmtP(n > 0 && x.s0 ? cagr(x.s0, x.s1, n) : null)}</td><td class="n">${hasEY ? fmtPct(x.ey / x.n) : '–'}</td><td class="n">${x.gap}</td></tr>`).join('')}</tbody></table><p class="src">* İki yılda da listede olan firmalar.</p></div>` : ''}
    <div class="card"><h3>İllere göre <small>ilk 8</small></h3>${barList(ilM.map(([l, v]) => ({l, v, c: '#2457A6'})), null)}${opp.length ? `<h3 style="margin-top:12px">Açık fırsat olan firmalar <small>${opp.length}</small></h3><div>${opp.slice(0, 12).map(f => `<span class="chip" data-fid="${f.id}">${esc(f.name.split(' ').slice(0, 3).join(' '))}</span>`).join('')}</div>` : ''}</div></div>
   <div class="card" style="margin-top:12px"><h3>İlk temas listesi — EY ilişkisi olmayan, güçlü ihtiyaçlı firmalar <small>${a.gap.length} firma · sıraya göre</small></h3><div class="scroll" style="max-height:360px"><table class="t"><thead><tr><th>Firma</th><th>İl</th><th>EY ofisi</th><th class="n">Sıra</th><th class="n">YBBO</th><th>En güçlü ihtiyaç</th><th>Gerekçe</th>${pc('<th>Sorumlu partner</th>')}</tr></thead><tbody>
    ${a.gap.slice(0, 60).map(f => { const g = SG.get(f.id), r1 = f.by[y], r0 = f.by[b]; return `<tr class="click" data-fid="${f.id}"><td>${esc(f.name)}${S.firmOpp.has(f.id) ? ' <span class="pill p-ins">açık fırsat</span>' : ''}</td><td>${esc(f.il || '')}</td><td>${esc(f.ofis)}</td><td class="n">${r1.cr}</td><td class="n">${r0 ? fmtP(cagr(r0.ns, r1.ns, n)) : 'yeni'}</td><td class="small">${esc(IHTIYAC[g.best].ad)} (${g[g.best].s})</td><td class="small">${esc(g[g.best].why.slice(0, 2).join(' · '))}</td>${pc(`<td class="small">${esc((S.ov[f.id] || {}).partner || '')}</td>`)}</tr>`; }).join('')}</tbody></table></div></div></div>`;
}
function renderHikaye() {
  const y = S.ui.year, b = S.ui.base, n = y - b, lvl = S.ui.hlvl || 'eySek';
  const M = sektorMetrik(lvl).filter(a => a.k !== '—' && a.k !== 'Sınıflandırılmamış');
  const all = sektorMetrik('_yok_')[0] || {pen: 0, ybbo: 0};
  const hasEY = S.creds.length || Object.values(S.ov).some(o => o.ey);
  const medG = (() => { const g = M.map(a => a.ybbo).filter(v => v != null).sort((p, q) => p - q); return g.length ? g[Math.floor(g.length / 2)] : 0; })();
  const penAvg = all.pen;
  const big = M.filter(a => a.n1 >= (lvl === 'eySek' ? 3 : 5));
  const under = big.filter(a => a.ybbo != null && a.ybbo >= medG && a.pen < penAvg).sort((p, q) => (q.ns1 * (penAvg - q.pen)) - (p.ns1 * (penAvg - p.pen)));
  const fast = big.filter(a => a.ybbo != null).sort((p, q) => q.ybbo - p.ybbo).slice(0, 3);
  const shareUp = big.slice().sort((p, q) => q.dShare - p.dShare).slice(0, 3);
  const strongHold = big.filter(a => a.pen >= penAvg && a.ybbo >= medG);
  const ofM = sektorMetrik('ofis').filter(a => a.k !== 'Belirsiz');
  const tr = engTrend(lvl);
  const skl = k => `<a href="#" data-hsek="${esc(k)}"><b>${esc(k)}</b></a>`;
  const anl = [];
  anl.push(`<b>${b}–${y} döneminde</b> ISO 500 ve İkinci 500 firmalarının net satışları yıllık ortalama <b>${fmtP(all.ybbo)}</b> büyüdü (nominal). En hızlı büyüyen ${lvl === 'eySek' ? 'sektörler' : 'alt sektörler'}: ${fast.map(a => `${skl(a.k)} (${fmtP(a.ybbo)})`).join(', ')}.`);
  anl.push(`Türkiye 1000 içindeki payını en çok artıranlar: ${shareUp.map(a => `${skl(a.k)} (${a.dShare >= 0 ? '+' : ''}${NF1.format(a.dShare * 100)} puan)`).join(', ')}.`);
  if (hasEY) {
    anl.push(`EY'nin ${y} listesindeki firmalara erişimi ortalama <b>${fmtPct(penAvg)}</b> (firma bazında).`);
    if (under.length) anl.push(`<b>Büyüyen ama yeterince giremediğimiz alanlar:</b> ${under.slice(0, 4).map(a => `${skl(a.k)} (büyüme ${fmtP(a.ybbo)}, EY erişimi ${fmtPct(a.pen)}, ${a.track - a.ey} firmaya erişilmemiş)`).join('; ')}.`);
    if (strongHold.length) anl.push(`Güçlü olduğumuz büyüyen alanlar: ${strongHold.slice(0, 3).map(a => `${skl(a.k)} (${fmtPct(a.pen)})`).join(', ')} — buralarda derinleşme ve çapraz satış.`);
    const SGh = segments(); for (const a of (under.length ? under : big.slice().sort((p, q) => (q.ybbo || 0) - (p.ybbo || 0))).slice(0, 3)) { const tm = TEMALAR.map(t => [t, a.gap.filter(f => { const g = SGh.get(f.id); return g && g[t].s >= IHTIYAC.GUCLU; }).length]).sort((p, q) => q[1] - p[1])[0];
      const hzl = (odak() === 'Tümü' ? SLS() : [odak()]).flatMap(sl => HIZMET.serviceLines[sl].hizmetler.filter(h => h.temalar.includes(tm[0])).map(h => h.ad)).slice(0, 2);
      if (tm && tm[1]) anl.push(`<b>Gelişim yönü — ${skl(a.k)}:</b> en yaygın açık ihtiyaç ${esc(IHTIYAC[tm[0]].ad)} (${tm[1]} firma)${hzl.length ? '; giriş hizmeti: ' + hzl.map(esc).join(', ') : ''}. <a href="#" data-hsek="${esc(a.k)}">Detay ${IC.ok}</a>`); }
    const gapN = sum(under.map(a => a.strong)); if (gapN) anl.push(`Bu alanlarda EY ilişkisi olmayan ve en az bir temada <b>güçlü ihtiyaç</b> sinyali taşıyan <b>${gapN} firma</b> var — ilk temas listesi aşağıda.`);
  } else anl.push('<span class="muted">EY erişim göstergeleri için credential yükleyin veya firmalarda "EY erişimi"ni elle işaretleyin (Firma detayı ▸ Düzenle ya da Firmalar ▸ toplu düzenleme).</span>');
  const sel = S.ui.hsek ? M.find(a => a.k === S.ui.hsek) : null;
  $('#view').innerHTML = `<div class="hk">
  <div class="row" style="justify-content:space-between;align-items:flex-end"><div><h2>Hikaye: sektörler büyüdü — EY nerede?</h2><p class="sub">Son ${n} yılda sektörlerin büyümesi, payı ve istihdamı ile EY'nin bu sektörlerdeki erişimi. Analiz dışı bırakılan firmalar hariçtir; elle yapılan sektör ve EY erişimi değişiklikleri dahildir.</p></div>
   <div class="toolbar noprint"><div class="tabs2" style="margin:0"><button class="${lvl === 'eySek' ? 'on' : ''}" data-hlvl="eySek">${sekSisAd()}</button><button class="${lvl === 'eyAlt' ? 'on' : ''}" data-hlvl="eyAlt">Alt sektör</button></div><button class="b" data-act="print">Yazdır / PDF</button></div></div>
  <div class="noprint">${toolbarYears(false)}</div>
  <div class="kpis">
   <div class="kpi hl"><div class="l">Net satış YBBO ${b}→${y}</div><div class="v">${fmtP(all.ybbo)}</div><div class="d">aynı firmalarda ${fmtP(all.ybboSame)}</div></div>
   <div class="kpi"><div class="l">Aynı firmalarda çalışan</div><div class="v">${fmtP(all.empChg)}</div><div class="d">${all.en} firma</div></div>
   <div class="kpi"><div class="l">EY erişimi (firma)</div><div class="v">${hasEY ? fmtPct(all.pen) : '–'}</div><div class="d">${hasEY ? all.ey + ' / ' + all.track : 'veri yok'}</div></div>
   <div class="kpi"><div class="l">EY erişimi (net satış)</div><div class="v">${hasEY ? fmtPct(all.penNs) : '–'}</div><div class="d">EY ilişkili firmaların satış payı</div></div>
   <div class="kpi"><div class="l">Güçlü ihtiyaç + EY yok</div><div class="v">${fmtN(all.strong)}</div><div class="d">fırsat havuzu</div></div>
  </div>
  <div class="card note2"><h3>Ana mesajlar</h3><ul class="anl">${anl.map(t => `<li>${t}</li>`).join('')}</ul></div>
  <div class="grid2" style="margin-top:12px">
   <div class="card"><h3>Büyüme × EY erişimi <small>kabarcık = ${y} net satış · kesikli çizgiler: ortanca büyüme ve ortalama erişim</small></h3>
    ${CH.bubble(big.map(a => ({x: a.ybbo || 0, y: a.pen, r: a.ns1, l: a.k, attr: `data-hsek="${esc(a.k)}" style="cursor:pointer"`, c: lvl === 'eySek' ? sekRenk(a.k) : sekRenk(([...S.firms.values()].find(f => f.eyAlt === a.k) || {}).eySek), t: `${a.n1} firma · ${a.ey} EY`})), {xl: `Net satış YBBO ${b}→${y}`, yl: 'EY erişimi (firma %)', xmid: medG, ymid: penAvg, q: [['Büyüyen · düşük erişim → ÖNCELİK', 'r', 'b'], ['Büyüyen · güçlü konum', 'r', 't']]})}
    <p class="src">Sağ alt bölge (sarı): ortancanın üzerinde büyüyen ama EY erişimi ortalamanın altında kalan alanlar.</p></div>
   <div class="card"><h3>Türkiye 1000 içindeki pay değişimi <small>${b}→${y}, puan</small></h3>${CH.hbar(big.slice().sort((p, q) => q.dShare - p.dShare).map(a => ({l: a.k, attr: `data-hsek="${esc(a.k)}" style="cursor:pointer"`, v: a.dShare * 100, c: a.dShare >= 0 ? '#168A52' : '#B3261E'})), {fmt: v => (v >= 0 ? '+' : '') + NF1.format(v), lw: 210})}
    <h3 style="margin-top:14px">Aynı firmalarda çalışan değişimi</h3>${CH.hbar(big.filter(a => a.empChg != null).sort((p, q) => q.empChg - p.empChg).map(a => ({l: a.k, attr: `data-hsek="${esc(a.k)}" style="cursor:pointer"`, v: a.empChg * 100, sub: a.en + ' firma'})), {fmt: v => (v >= 0 ? '+' : '') + NF1.format(v) + '%', lw: 210, c: '#2457A6'})}</div>
  </div>
  <div class="card" style="margin-top:12px"><h3>${lvl === 'eySek' ? 'Sektör' : 'Alt sektör'} tablosu <small>satıra tıklayınca erişilmemiş firmalar açılır</small></h3><div class="scroll" style="max-height:460px"><table class="t"><thead><tr><th>${lvl === 'eySek' ? sekSisAd() : 'Alt sektör'}</th>${lvl === 'eySek' ? '<th>Lider</th>' : ''}<th class="n">Firma ${y}</th><th class="n">Δ firma</th><th class="n">Net satış ${y}</th><th class="n">YBBO</th><th class="n">Aynı firmalarda YBBO</th><th class="n">Pay</th><th class="n">Pay Δ</th><th class="n">İhracat YBBO ($)</th><th class="n">Çalışan Δ</th><th class="n">EY erişimi</th><th class="n">EY satış kapsamı</th><th class="n">Güçlü ihtiyaç + EY yok</th></tr></thead><tbody>
  ${M.map(a => `<tr class="click ${under.includes(a) ? 'hl-row' : ''}" data-hsek="${esc(a.k)}"><td><span class="dot" style="background:${lvl === 'eySek' ? sekRenk(a.k) : '#9FA0AD'}"></span><b>${esc(a.k)}</b>${under.includes(a) ? ' <span class="pill p-ins">öncelik</span>' : ''}</td>${lvl === 'eySek' ? `<td class="small">${esc(SEKTOR.liderler[a.k] || '')}</td>` : ''}<td class="n">${a.n1}</td><td class="n">${a.dn > 0 ? '+' : ''}${a.dn}</td><td class="n">${fmtTL(a.ns1)}</td><td class="n">${fmtP(a.ybbo)}</td><td class="n">${fmtP(a.ybboSame)}</td><td class="n">${fmtPct(a.share)}</td><td class="n" style="color:${a.dShare >= 0 ? 'var(--ok)' : 'var(--bad)'}">${a.dShare >= 0 ? '+' : ''}${NF1.format(a.dShare * 100)}</td><td class="n">${fmtP(a.ihrG)}</td><td class="n">${fmtP(a.empChg)}</td><td class="n">${hasEY ? fmtPct(a.pen) + `<div class="src">${a.ey}/${a.track}</div>` : '–'}</td><td class="n">${hasEY ? fmtPct(a.penNs) : '–'}</td><td class="n"><b>${a.strong}</b></td></tr>`).join('')}</tbody></table></div></div>
  ${sel ? hikayeDetay(sel, lvl, {hasEY, penAvg, medG}) : ''}
  <div class="grid2" style="margin-top:12px">
   <div class="card"><h3>EY ofislerine göre <small>firma sayısı (koyu) ve EY ilişkili (sarı)</small></h3>${CH.vbar(ofM.map(a => a.k), [{n: 'EY ilişkili', v: ofM.map(a => a.ey), c: '#FFE600'}, {n: 'Erişilmemiş', v: ofM.map(a => a.track - a.ey), c: '#161D23'}], {h: 220})}
    <table class="t" style="margin-top:6px"><thead><tr><th>Ofis</th><th class="n">Firma</th><th class="n">YBBO</th><th class="n">EY erişimi</th><th class="n">Güçlü ihtiyaç + EY yok</th></tr></thead><tbody>${ofM.map(a => `<tr><td>${esc(a.k)}</td><td class="n">${a.n1}</td><td class="n">${fmtP(a.ybbo)}</td><td class="n">${hasEY ? fmtPct(a.pen) : '–'}</td><td class="n">${a.strong}</td></tr>`).join('')}</tbody></table></div>
   <div class="card"><h3>EY engagement trendi <small>eşleşen ISO firmalarında, FY bazında</small></h3>${tr.fys.length ? CH.vbar(tr.fys.map(f => 'FY' + String(f).slice(2)), Object.keys(tr.m).sort((p, q) => sum(Object.values(tr.m[q])) - sum(Object.values(tr.m[p]))).slice(0, 6).map(k => ({n: k, v: tr.fys.map(f => tr.m[k][f] || 0), c: lvl === 'eySek' ? sekRenk(k) : undefined})), {h: 230}) : '<div class="empty">Credential yüklenmedi.</div>'}
    <p class="src">Credential'daki FY bilgisine göre; birden fazla sektörde iş yapan firma kendi EY sektörüne sayılır.</p></div>
  </div></div>${hikayeKat()}`;
}
function hikayeKat() {
  const kats = KATLAR().map(c => c.ad); if (!S.creds.some(r => (r.kat || []).some(k => kats.includes(k)))) return '';
  const m = {}; for (const [fid, x] of [...S.firmEY.entries(), ...S.firmOpp.entries()]) { const f = S.firms.get(fid); if (!f || isHaric(fid)) continue;
    for (const r of x.engs) for (const k of r.kat || []) { if (!kats.includes(k)) continue; const a = m[f.eySek] = m[f.eySek] || {}; a[k] = (a[k] || 0) + 1; } }
  const seks = Object.keys(m).sort((p, q) => sum(Object.values(m[q])) - sum(Object.values(m[p]))); if (!seks.length) return '';
  const renk = {'Brand New Win': '#2DB757', 'Recurring': '#161D23', 'Expansion': '#188CE5', 'Multiple Services': '#9C82D4', 'Recurring / Expansion': '#3D6B8C', 'Open Opportunity': '#FF9831'};
  const yeni = seks.map(k => ({k, bnw: m[k]['Brand New Win'] || 0, opp: m[k]['Open Opportunity'] || 0, rec: (m[k]['Recurring'] || 0) + (m[k]['Recurring / Expansion'] || 0)}));
  const azYeni = yeni.filter(a => a.rec > 0 && a.bnw === 0).map(a => a.k), acik = yeni.filter(a => a.opp).sort((p, q) => q.opp - p.opp).slice(0, 3).map(a => a.k + ' (' + a.opp + ')');
  return `<div class="card" style="margin-top:12px"><h3>Kazanım tipi × EY sektörü <small>ISO firmalarıyla eşleşen credential kayıtları · Brand New Win / Recurring / Expansion / Multiple Services / Open Opportunity</small></h3>
  ${CH.vbar(seks.map(k => k.length > 16 ? k.slice(0, 15) + '…' : k), kats.filter(k => seks.some(s => m[s][k])).map(k => ({n: katKisa(k), v: seks.map(s => m[s][k] || 0), c: renk[k]})), {h: 250})}
  <p class="small">${azYeni.length ? `<b>Yalnızca tekrarlayan işle beslenen, yeni müşteri kazanılamamış sektörler:</b> ${esc(azYeni.join(', '))}. ` : ''}${acik.length ? `<b>Açık fırsatın en yoğun olduğu sektörler:</b> ${esc(acik.join(', '))}.` : ''}</p></div>`;
}
