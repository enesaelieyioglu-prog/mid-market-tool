/* EY Opportunities — 11_giris_sektorler_ozet.js
   Giriş portalı, Sektörler sayfası, Özet sayfası.
   Bu dosya js/app/ altındaki parçalardan biridir; parçalar index.html'deki sırayla yüklenir ve ortak değişkenleri paylaşır. */
'use strict';
// =========================================================================
// GİRİŞ PORTALI — service line odağı ve hizmet kataloğu
// =========================================================================
function slOzet(sl) {
  const H = HIZMET.serviceLines[sl], temalar = [...new Set(H.hizmetler.flatMap(h => h.temalar))], SG = segments(), y = S.ui.year, slSet = S.slFirms[sl] || new Set();
  const eng = S.creds.filter(r => slOf(r) === sl), won = eng.filter(r => isKazanim(r) && r.tekrar !== 'kopya'), opp = eng.filter(r => !isKazanim(r));
  let pot = 0; for (const f of S.firms.values()) { const r = f.by[y]; if (!r || !inList(r) || isHaric(f.id) || slSet.has(f.id)) continue; const g = SG.get(f.id); if (g && temalar.some(t => g[t].s >= IHTIYAC.GUCLU)) pot++; }
  return {H, firma: slSet.size, eng: won.length, opp: opp.length, pot, temalar};
}
function hizmetPot(sl, h) { const SG = segments(), y = S.ui.year, slSet = S.slFirms[sl] || new Set(); if (!h.temalar.length) return null; let n = 0;
  for (const f of S.firms.values()) { const r = f.by[y]; if (!r || !inList(r) || isHaric(f.id) || slSet.has(f.id)) continue; const g = SG.get(f.id); if (g && h.temalar.some(t => g[t].s >= IHTIYAC.GUCLU)) n++; } return n; }
function renderGiris() {
  if (typeof HIZMET === 'undefined') { $('#view').innerHTML = '<div class="empty">js/hizmet_katalogu.js yüklenemedi.</div>'; return; }
  const sec = S.ui.gsl || (odak() !== 'Tümü' ? odak() : HIZMET.varsayilanOdak || SLS()[0]), O = Object.fromEntries(SLS().map(k => [k, slOzet(k)]));
  const H = HIZMET.serviceLines[sec], engBy = {}; for (const r of S.creds) if (slOf(r) === sec) for (const k of hizmetBul(r)) engBy[k] = (engBy[k] || 0) + 1;
  $('#view').innerHTML = `<div class="portal-hero"><h1>Mid Market Tool</h1><p>Kendi mid market tanımınızla ISO 500 ve İkinci 500 firmalarının büyümesini, ihtiyaçlarını ve EY'nin bu firmalardaki varlığını service line odağında gösterir. Bir service line seçerek girin: tüm sayfalar (EY erişimi, fırsatlar, partner performansı) o service line'ın credential'larına göre hesaplanır. Odak istenildiği an üst çubuktan değiştirilebilir.</p></div>
  ${katmanPaneli('Katmanlar')}
  ${turkiyePayiKarti()}
  ${statuPaneli()}
  <div class="sl-grid">${SLS().map((k, i) => { const o = O[k]; return `<div class="sl-card ${i === 0 ? 'ana' : ''} ${k === sec ? 'on' : ''}" style="--slc:${o.H.renk}" data-gsl="${k}">
    <h3>${esc(o.H.ad)} ${k === odak() ? '<span class="pill p-akt">aktif odak</span>' : ''}</h3><div class="tr">${esc(o.H.baslik)} · ${o.H.hizmetler.length} hizmet</div><p>${esc(o.H.aciklama)}</p>
    <div class="m"><div><b>${S.creds.length ? fmtN(o.firma) : '–'}</b>ISO firmasında ilişki</div><div><b>${S.creds.length ? fmtN(o.eng) : '–'}</b>kazanılmış iş</div><div><b>${S.creds.length ? fmtN(o.opp) : '–'}</b>açık fırsat</div><div><b>${fmtN(o.pot)}</b>potansiyel firma*</div></div>
    <button class="b ${k === odak() ? '' : 'pri'}" data-odak="${k}">${k === odak() ? 'Özete git' : esc(o.H.ad) + ' odağıyla gir'} ${IC.ok}</button></div>`; }).join('')}</div>
  <div class="toolbar"><span class="small muted">Odak: <b>${esc(odak() === 'Tümü' ? 'Tüm EY' : odak())}</b></span>${odak() !== 'Tümü' ? '<button class="b sm" data-odak="Tümü">Tüm EY (odaksız) görünüm</button>' : ''}${sayfaAcik('sektorler') ? `<button class="b sm" data-go="sektorler">Sektör tanımları ${IC.ok}</button>` : ''}</div>
  <div class="card"><h3>${esc(H.ad)} hizmetleri <small>satıra tıklayınca o hizmete uygun firmalar açılır · kurallar js/hizmet_katalogu.js</small></h3>
  <table class="t"><thead><tr><th style="width:28%">Hizmet</th><th>Açıklama</th><th>İlgili ihtiyaç</th><th class="n">Potansiyel firma*</th><th class="n">Credential'da iş</th><th></th></tr></thead><tbody>
  ${H.hizmetler.map((h, i) => { const p = hizmetPot(sec, h); return `<tr class="click" data-hizmet-go="${sec}|${i}"><td><b>${esc(h.ad)}</b></td><td class="small">${esc(h.aciklama)}</td><td class="small">${h.temalar.map(t => esc(IHTIYAC[t].ad)).join(', ') || '<span class="muted">genel</span>'}</td><td class="n">${p == null ? '–' : fmtN(p)}</td><td class="n">${engBy[sec + '|' + i] || ''}</td><td><span class="small">Firmalar →</span></td></tr>`; }).join('')}</tbody></table>
  <p class="src">* Potansiyel firma: ${S.ui.year} listesinde, ${esc(H.ad)} ile EY ilişkisi olmayan ve hizmetin ilgili ihtiyaç temasında "Güçlü" sinyal taşıyan firmalar (EY'nin başka service line'da çalıştığı firmalar dahil — çapraz satış). Credential'da iş: engagement adı/SMU'da hizmetin anahtar kelimeleri geçen kayıtlar.</p></div>`;
}

// SEKTÖRLER sayfası: 12f_roller_oneriler.js (roller + öneriler)

// =========================================================================
// ÖZET SAYFASI (bölümler Ayarlar ▸ Sayfa görünümü'nden açılıp kapatılır)
// =========================================================================
const OZET_BOLUM = [['kpi', 'Ana göstergeler'], ['mesaj', 'Ana mesajlar'], ['sektor', 'Sektör: büyüme × EY erişimi'], ['il', 'İl sıralaması (ilk 10)'], ['firsat', 'Öncelikli fırsatlar'], ['acik', 'Açık fırsatlar (pipeline)'], ['partner', 'Partner performansı'], ['cred', 'Credential kategorileri']];
function renderOzet() {
  const y = S.ui.year, b = S.ui.base, n = y - b, on = k => !S.gor.ozetGizli.includes(k), git = (t, l) => sayfaAcik(t) ? `<a href="#" data-go="${t}" class="small noprint">${l} ${IC.ok}</a>` : '';
  const all = sektorMetrik('_yok_')[0] || {}, M = sektorMetrik('eySek').filter(a => a.k !== '—' && a.k !== 'Sınıflandırılmamış' && a.n1 >= 3);
  const hasEY = S.creds.length || Object.values(S.ov).some(o => o.ey), penAvg = all.pen || 0;
  const medG = (() => { const g = M.map(a => a.ybbo).filter(v => v != null).sort((p, q) => p - q); return g.length ? g[Math.floor(g.length / 2)] : 0; })();
  const under = M.filter(a => a.ybbo != null && a.ybbo >= medG && a.pen < penAvg).sort((p, q) => q.ns1 * (penAvg - q.pen) - p.ns1 * (penAvg - p.pen));
  const fast = M.filter(a => a.ybbo != null).sort((p, q) => q.ybbo - p.ybbo).slice(0, 3);
  const perf = S.creds.length ? partnerPerf().filter(a => a.top.kayit) : [];
  const tek = sum(perf.map(a => a.top.tekil)), opp = sum(perf.map(a => a.top.opp)), don = sum(perf.map(a => a.top.donustu)), kapali = sum(perf.map(a => a.top.donustu + a.top.acik + a.top.eski));
  const uyuyan = [...S.firmEY.values()].filter(e => e.status === 'gecmis').length;
  const DV = degerVar(), tekR = S.creds.filter(r => r.tekrar !== 'kopya'), vW = sum(tekR.filter(r => isKazanim(r)).map(r => r.value || 0)), acR = tekR.filter(r => !isKazanim(r) && r.sonuc === 'acik'),
    vA = sum(acR.map(r => r.value || 0)), yakR = acR.filter(r => r.closeDate && r.closeDate >= bugun() && (new Date(r.closeDate) - new Date(bugun())) / 864e5 <= DEG().gun), gecR = acR.filter(r => r.closeDate && r.closeDate < bugun());
  const parts = [];
  if (on('kpi')) parts.push(`<div class="kpis">
    <div class="kpi hl"><div class="l">Firma (${y})</div><div class="v">${fmtN(all.n1)}</div><div class="d">unvanı açıklanan ISO firması</div></div>
    <div class="kpi"><div class="l">Net satış YBBO ${b}→${y}</div><div class="v">${fmtP(all.ybbo)}</div><div class="d">aynı firmalarda ${fmtP(all.ybboSame)}</div></div>
    <div class="kpi"><div class="l">Aynı firmalarda çalışan</div><div class="v">${fmtP(all.empChg)}</div><div class="d">${fmtN(all.en)} firma</div></div>
    <div class="kpi"><div class="l">EY erişimi</div><div class="v">${hasEY ? fmtPct(all.pen) : '–'}</div><div class="d">${hasEY ? fmtN(all.ey) + ' / ' + fmtN(all.track) + ' firma · satışın ' + fmtPct(all.penNs) + '\'i' : 'credential yok'}</div></div>
    <div class="kpi"><div class="l">Güçlü ihtiyaç + EY yok</div><div class="v">${fmtN(all.strong)}</div><div class="d">fırsat havuzu</div></div>
    ${S.creds.length ? `<div class="kpi"><div class="l">Kazanılmış tekil iş</div><div class="v">${fmtN(tek)}</div><div class="d">${P() ? perf.length + ' partner · ' : ''}${uyuyan} uyuyan müşteri</div></div>
    <div class="kpi"><div class="l">Açık fırsat</div><div class="v">${fmtN(opp)}</div><div class="d">${S.firmOpp.size} ISO firması · dönüşüm ${kapali ? fmtPct(don / kapali) : '–'}</div></div>` : ''}
    ${DV ? `<div class="kpi"><div class="l">Kazanılan contracted value</div><div class="v" style="font-size:18px">${fmtPara(vW)}</div><div class="d">mükerrerler hariç · ${PB()}</div></div>
    <div class="kpi"><div class="l">Açık pipeline</div><div class="v" style="font-size:18px">${fmtPara(vA)}</div><div class="d">${yakR.length} fırsat ${DEG().gun} gün içinde kapanıyor (${fmtPara(sum(yakR.map(r => r.value || 0)))})</div></div>` : ''}</div>`);
  if (on('mesaj')) { const m = [];
    m.push(`${b}–${y} döneminde ${alanFirmaMetni()} net satışları yıllık <b>${fmtP(all.ybbo)}</b> büyüdü (nominal); aynı firmalarda istihdam <b>${fmtP(all.empChg)}</b> değişti.`);
    if (fast.length) m.push(`En hızlı büyüyen EY sektörleri: ${fast.map(a => `<b>${esc(a.k)}</b> (${fmtP(a.ybbo)})`).join(', ')}.`);
    if (DV && (vW || vA)) m.push(`Credential'da kazanılmış işlerin contracted value toplamı <b>${fmtPara(vW)}</b>; açık pipeline <b>${fmtPara(vA)}</b>${yakR.length ? `, bunun ${fmtPara(sum(yakR.map(r => r.value || 0)))}'lik kısmı (${yakR.length} fırsat) önümüzdeki ${DEG().gun} gün içinde kapanacak` : ''}${gecR.length ? `; ${gecR.length} açık fırsatın Eff Close Date'i geçmiş, güncellenmeli` : ''}.`);
    if (hasEY) { m.push(`EY bu firmaların <b>${fmtPct(penAvg)}</b>'ine erişiyor.`);
      if (under.length) m.push(`<b>Büyüyen ama yeterince giremediğimiz sektörler:</b> ${under.slice(0, 3).map(a => `${esc(a.k)} (büyüme ${fmtP(a.ybbo)}, erişim ${fmtPct(a.pen)}, ${a.track - a.ey} firma dışarıda)`).join('; ')}.`); }
    if (S.creds.length && opp) m.push(`Credential'da <b>${opp}</b> açık fırsat var; kapanan fırsatların ${kapali ? fmtPct(don / kapali) : '–'}'i kazanılan işe dönüştü.`);
    if (uyuyan) m.push(`<b>${uyuyan}</b> eski EY müşterisinde son 2 FY'dir iş yok (uyuyan müşteri).`);
    parts.push(`<div class="card note2"><h3>Ana mesajlar ${git('hikaye', 'Hikaye')}</h3><ul class="anl">${m.map(t => `<li>${t}</li>`).join('')}</ul></div>`); }
  const row2 = [];
  if (on('sektor')) row2.push(`<div class="card"><h3>Sektör: büyüme × EY erişimi <small>${b}→${y}</small> ${git('hikaye', 'Detay')}</h3><table class="t"><thead><tr><th>${sekSisAd()}</th><th class="n">Firma</th><th class="n">YBBO</th><th class="n">Pay Δ</th><th class="n">EY erişimi</th><th class="n">Güçlü ihtiyaç + EY yok</th></tr></thead><tbody>
    ${M.map(a => `<tr class="${under.includes(a) ? 'hl-row' : ''}"><td><span class="dot" style="background:${sekRenk(a.k)}"></span>${esc(a.k)}${under.includes(a) ? ' <span class="pill p-ins">öncelik</span>' : ''}</td><td class="n">${a.n1}</td><td class="n">${fmtP(a.ybbo)}</td><td class="n">${a.dShare >= 0 ? '+' : ''}${NF1.format(a.dShare * 100)}</td><td class="n">${hasEY ? fmtPct(a.pen) : '–'}</td><td class="n">${a.strong}</td></tr>`).join('')}</tbody></table></div>`);
  if (on('il')) { const G = [...ilGrowth(y, b).values()].filter(g => g.il !== 'Belirsiz' && g.n > 0).sort((p, q) => q.ns - p.ns).slice(0, 10);
    row2.push(`<div class="card"><h3>İl sıralaması <small>net satışa göre ilk 10</small> ${git('harita', 'Harita')}</h3><table class="t"><thead><tr><th>İl</th><th class="n">Firma</th><th class="n">YBBO</th><th class="n">Pay Δ (puan)</th><th class="n">Çalışan Δ</th><th class="n">EY erişimi</th></tr></thead><tbody>
    ${G.map(g => `<tr><td><b>${esc(g.il)}</b></td><td class="n">${g.n}</td><td class="n">${g.n >= 5 ? fmtP(g.nsCagr) : '–'}</td><td class="n">${g.dShare >= 0 ? '+' : ''}${NF1.format(g.dShare * 100)}</td><td class="n">${g.sameN >= 5 ? fmtP(g.empChg) : '–'}</td><td class="n">${hasEY && g.eyr != null ? fmtPct(g.eyr) : '–'}</td></tr>`).join('')}</tbody></table></div>`); }
  if (row2.length) parts.push(`<div class="grid2" style="margin-top:12px">${row2.join('')}</div>`);
  const row3 = [];
  if (on('firsat')) { const SG = segments(); const rows = [...S.firms.values()].filter(f => f.by[y] && inList(f.by[y]) && !isHaric(f.id) && !eyHas(f.id)).map(f => { const r = f.by[y], r0 = f.by[b], g = SG.get(f.id); const d = r0 ? r0.cr - r.cr : 0, de = r0 && r0.emp > 0 && r.emp > 0 ? r.emp - r0.emp : 0;
      return {f, r, g, sc: (1001 - r.cr) / 1000 * 0.5 + Math.max(0, Math.min(1, d / 300)) * 0.3 + (de > 0 ? Math.min(1, de / 2000) : 0) * 0.2 + (g && TEMALAR.some(t => g[t].s >= IHTIYAC.GUCLU) ? 0.1 : 0)}; }).sort((p, q) => q.sc - p.sc).slice(0, 12);
    row3.push(`<div class="card"><h3>Öncelikli fırsatlar <small>EY ilişkisi yok · büyüklük, yükseliş, istihdam ve güçlü ihtiyaç</small> ${git('firsatlar', 'Tüm liste')}</h3><table class="t"><thead><tr><th>Firma</th><th>İl</th><th>${sekSisAd()}</th><th class="n">Sıra</th><th>En güçlü ihtiyaç</th></tr></thead><tbody>
    ${rows.map(x => `<tr class="click" data-fid="${x.f.id}"><td>${esc(x.f.name)}${S.ov[x.f.id] && S.ov[x.f.id].hedef ? ' ' + IC.star : ''}</td><td>${esc(x.f.il || '')}</td><td class="small">${esc(x.f.eySek)}</td><td class="n">${x.r.cr}</td><td class="small">${x.g ? esc(IHTIYAC[x.g.best].ad) : ''}</td></tr>`).join('')}</tbody></table></div>`); }
  if (on('acik') && S.firmOpp.size) { const rows = [...S.firmOpp.entries()].map(([fid, o]) => ({f: S.firms.get(fid), o})).filter(x => x.f).sort((p, q) => (p.f.by[y] ? p.f.by[y].cr : 9999) - (q.f.by[y] ? q.f.by[y].cr : 9999)).slice(0, 12);
    row3.push(`<div class="card"><h3>Açık fırsatlar <small>credential ▸ Open Opportunities, ISO firmaları</small> ${git('firsatlar', 'Tüm liste')}</h3><table class="t"><thead><tr><th>Firma</th><th>Fırsat</th>${pc('<th>Partner</th>')}<th>EY</th></tr></thead><tbody>
    ${rows.map(x => `<tr class="click" data-fid="${x.f.id}"><td>${esc(x.f.name)}</td><td class="small">${esc(x.o.engs.map(r => r.ename).slice(0, 2).join(' | '))}</td>${pc(`<td class="small">${esc([...x.o.partners].join(', '))}</td>`)}<td>${eyHas(x.f.id) ? '<span class="pill p-akt">müşteri</span>' : '<span class="pill p-yok">yeni</span>'}</td></tr>`).join('')}</tbody></table></div>`); }
  if (row3.length) parts.push(`<div class="grid2" style="margin-top:12px">${row3.join('')}</div>`);
  const row4 = [];
  if (P() && on('partner') && perf.length) row4.push(`<div class="card"><h3>Partner performansı <small>tüm FY'lar · mükerrerler hariç</small> ${git('partner', 'Partner sayfası')}</h3><table class="t"><thead><tr><th>Partner</th><th class="n">Tekil iş</th><th class="n">Yeni iş</th><th class="n">Yıllık tekrar</th><th class="n">Yeni müşteri</th><th class="n">Açık fırsat</th><th class="n">Dönüşüm</th></tr></thead><tbody>
    ${perf.slice(0, 10).map(a => `<tr><td><b>${esc(a.p)}</b></td><td class="n">${a.top.tekil}</td><td class="n">${a.top.ilk}</td><td class="n">${a.top.yillik}</td><td class="n">${a.top.yeniMus.size}</td><td class="n">${a.top.opp || ''}</td><td class="n">${donPct(a.top)}</td></tr>`).join('')}</tbody></table></div>`);
  if (on('cred') && S.creds.length) { const say = {}; S.creds.forEach(r => (r.kat || ['Genel']).forEach(k => say[k] = (say[k] || 0) + 1));
    const renk = {'Brand New Win': '#2DB757', 'Recurring': '#161D23', 'Expansion': '#188CE5', 'Multiple Services': '#9C82D4', 'Recurring / Expansion': '#3D6B8C', 'Open Opportunity': '#FF9831', 'Genel': '#A7A7B7'};
    row4.push(`<div class="card"><h3>Credential kategorileri <small>${fmtN(S.creds.length)} kayıt</small> ${git('cred', 'Credentials')}</h3>${CH.donut(Object.entries(say).sort((p, q) => q[1] - p[1]).map(([k, v]) => ({l: katKisa(k), v, c: renk[k]})))}</div>`); }
  if (row4.length) parts.push(`<div class="grid2" style="margin-top:12px">${row4.join('')}</div>`);
  $('#view').innerHTML = `<div class="hk"><div class="row" style="justify-content:space-between;align-items:flex-end"><div><h2>Özet</h2><p class="sub">Tek sayfada durum: büyüme, EY erişimi, fırsatlar ve partner performansı. Bölümleri Ayarlar ▸ Sayfa görünümü'nden açıp kapatabilirsiniz.</p></div>
   <div class="toolbar noprint">${sayfaAcik('ayarlar') ? '<button class="b" data-go="ayarlar" data-atab-go="sayfalar">Bölümleri düzenle</button>' : ''}<button class="b" data-act="print">Yazdır / PDF</button></div></div>
   <div class="noprint">${toolbarYears(false)}</div>${parts.join('') || '<div class="empty">Tüm özet bölümleri gizli. Ayarlar ▸ Sayfa görünümü\'nden açın.</div>'}</div>`;
}
