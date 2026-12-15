/* EY Opportunities — 04_harita_firmalar_cred.js
   Harita sekmesi, Firmalar sekmesi, firma detay penceresi, EY Credentials sekmesi.
   Bu dosya js/app/ altındaki parçalardan biridir; parçalar index.html'deki sırayla yüklenir ve ortak değişkenleri paylaşır. */
'use strict';
// ---------- HARİTA sekmesi ----------
const METRICS = {
  n: {l: 'Firma sayısı', f: g => g.n},
  dn: {l: 'Firma sayısı değişimi (baz yıla göre)', f: g => g.dn, div: true},
  ns: {l: 'Net satışlar', f: g => g.ns},
  nsg: {l: 'Net satış YBBO (nominal TL)', f: g => g.nsCagr, min: 5},
  usdg: {l: 'Net satış YBBO (USD, aynı firmalar)', f: g => g.sameNs >= 5 ? g.sameUsdCagr : null, div: true},
  ihg: {l: 'İhracat YBBO ($)', f: g => g.ihrCagr, div: true, min: 5},
  ds: {l: 'Türkiye net satış payı değişimi (puan)', f: g => g.dShare, div: true},
  emp: {l: 'Ücretli çalışan (açıklanan)', f: g => g.a.emp},
  empg: {l: 'Aynı firmalarda çalışan değişimi (%)', f: g => g.sameN >= 5 ? g.empChg : null, div: true},
  ey: {l: 'EY ilişkili firma sayısı', f: g => g.ey},
  eyr: {l: 'EY erişim oranı', f: g => g.eyr},
  gap: {l: 'EY ilişkisi olmayan firma', f: g => g.track - g.ey}
};
for (const t of TEMALAR) METRICS['seg_' + t] = {l: 'İhtiyaç: ' + IHTIYAC[t].ad + ' (güçlü firma sayısı)', f: g => g.seg ? g.seg[t] : 0};
function colorScale(v, max, div) {
  if (v == null || max <= 0) return '#ececf1';
  if (div && max > 0) { /* ıraksak ölçek */ }
  if (div) { const t = Math.min(1, Math.abs(v) / max); return v >= 0 ? `rgb(${Math.round(236 - 214 * t)},${Math.round(240 - 102 * t)},${Math.round(236 - 154 * t)})` : `rgb(${Math.round(244 - 65 * t)},${Math.round(236 - 198 * t)},${Math.round(236 - 206 * t)})`; }
  const t = Math.sqrt(Math.min(1, v / max)); if (v === 0) return '#ececf1';
  const c1 = [255, 248, 179], c2 = [255, 230, 0], c3 = [22, 29, 35]; // EY sarısı → EY koyu
  const [a, b, u] = t < 0.5 ? [c1, c2, t / 0.5] : [c2, c3, (t - 0.5) / 0.5];
  return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * u)).join(',')})`;
}
function renderHarita() {
  const y = S.ui.year, b = S.ui.base, met = METRICS[S.ui.metric], sv = S.ui.hsev || 'il', SV = HSEV[sv], kapK = S.ui.hkap || '', kap = kapsamFn(kapK);
  const kapAd = (kapsamlar().find(x => x[0] === kapK) || ['', 'Tüm Türkiye'])[1];
  const A = ilAgg(y, SV.k, kap), B = ilAgg(b, SV.k, kap), GR = ilGrowth(y, b, SV.k, kap);
  if (sv !== 'il') S.ui.il = null;
  const vals = MAP.map(c => { if (!kapsamIl(kapK, c.name)) return null; const g = GR.get(SV.p(c.name)); if (!g) return null; if (met.min && g.n < met.min) return null; const v = met.f(g); return v == null || !isFinite(v) ? null : v; });
  const max = Math.max(...vals.map(v => Math.abs(v || 0)), 0);
  const tot = rowsOf(y, kap), totB = rowsOf(b, kap), totAll = rowsOf(y);
  const track = tot.filter(r => !String(r.id).startsWith('G'));
  const nEY = track.filter(r => eyHas(r.id)).length, isimsiz = tot.length - track.length;
  let h = `<h2>Türkiye haritası — ${esc(alanBaslik())}</h2>
  ${nasilKutusu(['<b>Gösterge</b> seçin (firma sayısı, büyüme, USD YBBO, EY erişimi…); <b>Seviye</b> ile il / coğrafi bölge / bölge grubu arasında geçin.', '<b>Kapsam</b> düğmeleriyle İstanbul dışı, Marmara dışı veya bir grubu seçin; tüm tablolar o kapsama göre hesaplanır.', 'Bir ile tıklayın: sağ panelde firmalar ve EY durumları, aşağıda o ilin sektör potansiyeli açılır.', 'Aşağı inin: <b>Bölge büyümesi (YBBO)</b> → <b>Sektör potansiyeli</b> → <b>EY gelişim haritası</b> ve <b>Sektör odakları</b> (sektöre tıklayınca odak paneli) → il tablosu.'])}
  <p class="sub">${sv === 'il' ? 'İl bazında firma sayısı, büyüme ve EY erişimi. Bir ile tıklayın: sağda ildeki firmalar ve EY durumları listelenir.' : `${esc(SV.ad)} bazında toplu görünüm: her il bağlı olduğu ${sv === 'bolge' ? 'coğrafi bölgenin' : 'bölge grubunun'} değeriyle boyanır. Bir ile tıklayınca o ${sv === 'bolge' ? 'bölgenin' : 'grubun'} illerine inilir.`} Gösterim ve kapsam haritanın üstündeki düğmelerden seçilir. ${S.creds.length ? '' : '<b>Henüz credential yüklenmedi</b> — EY göstergeleri için <a href="#" data-go="cred">EY Credentials</a> sekmesinden dosya yükleyin.'}</p>
  ${toolbarYears(true)}
  <div class="toolbar"><div class="tabs2" style="margin:0">${Object.entries(HSEV).map(([k, v]) => `<button class="${sv === k ? 'on' : ''}" data-hsev="${k}">${v.ad}</button>`).join('')}</div>
   <label style="flex-direction:row;align-items:center;gap:6px">Kapsam<select data-ui="hkap">${kapsamlar().map(([k, l]) => `<option value="${esc(k)}" ${k === kapK ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
   <div class="tabs2" style="margin:0">${[['', 'Tümü'], ['istDisi', 'İstanbul dışı'], ['mar', 'Marmara'], ['marDisi', 'Marmara dışı'], ['g:Çekirdek Marmara', 'Çekirdek Marmara'], ['g:Diğer bölgeler', 'Çekirdek dışı']].map(([k, l]) => `<button class="${kapK === k ? 'on' : ''}" data-hkap="${esc(k)}">${l}</button>`).join('')}</div></div>
  <div class="kpis">
   <div class="kpi hl"><div class="l">Firma (${y}) · ${esc(kapAd)}</div><div class="v">${fmtN(tot.length)}</div><div class="d">${isimsiz ? `${isimsiz}'i adını açıklamayan firma · ` : ''}${kapK ? 'Türkiye\'nin ' + fmtPct(tot.length / (totAll.length || 1)) + '\'i · net satış payı ' + fmtPct(sum(tot.map(r => r.ns)) / (sum(totAll.map(r => r.ns)) || 1)) : listeEtiketi()}</div></div>
   <div class="kpi"><div class="l">Net satış (${y})</div><div class="v">${fmtTL(sum(tot.map(r => r.ns)))}</div><div class="d">${(() => { const B = new Map(totB.filter(r => r.ns > 0).map(r => [r.id, r.ns])), ay = tot.filter(r => r.ns > 0 && B.has(r.id)), g = ay.length ? sum(ay.map(r => r.ns)) / sum(ay.map(r => B.get(r.id))) - 1 : null;
      return `${b} → ${y}, aynı ${fmtN(ay.length)} firma: ${fmtP(g)} (nominal)<br><span title="İki yılın listeleri farklı kaynak kapsamında olabilir">tüm liste: ${fmtP(sum(tot.map(r => r.ns)) / sum(totB.map(r => r.ns)) - 1)}</span>`; })()}</div></div>
   ${(() => { const T = !kapK && turkiyePayi(y); return T ? `<div class="kpi"><div class="l">Türkiye içindeki payı (${y})</div><div class="v">${fmtPct(T.pay)}</div><div class="d">${esc(T.refAd)} ${fmtTL(T.ref)} · TÜİK</div></div>` : ''; })()}
   <div class="kpi"><div class="l">EY ilişkili firma</div><div class="v">${S.creds.length ? fmtN(nEY) : '–'}</div><div class="d">${S.creds.length ? fmtPct(nEY / (track.length || 1)) + ` erişim · ${fmtN(nEY)} / ${fmtN(track.length)} isimli firma` : 'credential yok'}</div></div>
   <div class="kpi"><div class="l">EY ilişkisi olmayan</div><div class="v">${S.creds.length ? fmtN(track.length - nEY) : '–'}</div><div class="d">${y} listesinde</div></div>
  </div>
  <div class="row"><div class="card mapwrap"><h3>${esc(met.l)} <small>${y}${met.div ? ' vs ' + b : ''} · ${esc(listeEtiketi())}</small></h3>
   <svg class="map" viewBox="15 140 1020 455" id="svgmap">${MAP.map((c, i) => `<path d="${c.path}" data-il="${esc(c.name)}" fill="${kapsamIl(kapK, c.name) ? colorScale(vals[i], max, met.div) : '#f7f7f9'}" class="${S.ui.il === c.name ? 'sel' : ''}" ${kapsamIl(kapK, c.name) ? '' : 'style="opacity:.55"'}></path>`).join('')}
   ${MAP.map((c, i) => { if (sv !== 'il') return ''; const a = A.get(c.name); if (!(a && a.n >= 8)) return ''; const m = colorScale(vals[i], max, met.div).match(/\d+/g); const lum = m ? (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) : 255; return `<text x="${c.cx}" y="${c.cy + 3}" text-anchor="middle" style="fill:${lum < 120 ? '#fff' : '#222'}">${a.n}</text>`; }).join('')}</svg>
   <div class="legend"><span>${met.div ? 'Azalış' : 'Düşük'}</span><span class="bar" style="background:linear-gradient(90deg,${met.div ? '#b32620,#ececf1,#168a52' : '#fff8b3,#ffe600,#161d23'})"></span><span>${met.div ? 'Artış' : 'Yüksek'}</span><span style="margin-left:10px">${sv === 'il' ? `Haritadaki sayılar: ${y} firma sayısı (8+ olan iller)` : 'İller bağlı oldukları ' + (sv === 'bolge' ? 'bölgenin' : 'grubun') + ' değeriyle boyanmıştır'}${sv === 'grup' && SEKTOR.cekirdek.ilceler.Kocaeli ? ' · Kocaeli: Gebze bölgesi ilçeleri Çekirdek Marmara, diğer ilçeler grup dışı' : ''}${kapK ? ' · soluk iller kapsam dışı' : ''}</span></div>
   <div class="tip" id="tip"></div></div>
   <div class="side">${S.ui.il ? ilPanel(S.ui.il, A.get(S.ui.il), B.get(S.ui.il), GR.get(S.ui.il)) : ilRanking(A, B, sv)}</div></div>
   ${bolgeBuyumeBolumu()}
   ${kapsamSektorBolumu(kapK, kapAd)}
   ${eyGelisimBolumu()}
   ${ilTable(GR, sv)}`;
  $('#view').innerHTML = h;
  const svg = $('#svgmap'), tip = $('#tip');
  svg.addEventListener('mousemove', e => { const p = e.target.closest('path'); if (!p) { tip.style.display = 'none'; return; }
    const il0 = p.dataset.il, il = SV.p(il0), a = A.get(il), bb = B.get(il), r = svg.parentElement.getBoundingClientRect();
    const g = GR.get(il);
    tip.innerHTML = `<b>${esc(il)}</b>${sv !== 'il' ? ' <span style="opacity:.7">(' + esc(il0) + ')</span>' : ''}${kapsamIl(kapK, il0) ? '' : ' · kapsam dışı'}<br>Firma ${y}: ${a ? a.n : 0}${a && a.n > a.firms.length ? ` (${a.n - a.firms.length} isimsiz)` : ''} · ${b}: ${bb ? bb.n : 0}<br>Net satış: ${a ? fmtTL(a.ns) : '–'}${g ? ` · YBBO ${fmtP(g.nsCagr)}` : ''}${g && g.sameUsdCagr != null ? `<br>USD YBBO (aynı firmalar): ${fmtP(g.sameUsdCagr)}` : ''}<br>Türkiye payı: ${g ? fmtPct(g.share) + ' (' + (g.dShare >= 0 ? '+' : '') + NF1.format(g.dShare * 100) + ' puan)' : '–'}<br>İhracat YBBO ($): ${g ? fmtP(g.ihrCagr) : '–'}<br>Aynı firmalarda çalışan: ${g && g.sameN ? fmtP(g.empChg) + ' (' + g.sameN + ' firma)' : '–'}${S.creds.length ? `<br>EY ilişkili: ${a ? a.ey : 0} / ${a ? a.firms.length : 0} isimli firma` : ''}`;
    tip.style.display = 'block'; tip.style.left = (e.clientX - r.left + 14) + 'px'; tip.style.top = (e.clientY - r.top + 10) + 'px'; });
  svg.addEventListener('mouseleave', () => tip.style.display = 'none');
  svg.addEventListener('click', e => { const p = e.target.closest('path'); if (!p) return;
    if (sv !== 'il') { S.ui.hkap = sv === 'bolge' ? (MAPREG[p.dataset.il] === 'Marmara' ? 'mar' : 'b:' + MAPREG[p.dataset.il]) : 'g:' + bolgeGrubu(p.dataset.il, ''); S.ui.hsev = 'il'; S.ui.il = null; render(); return; }
    S.ui.il = S.ui.il === p.dataset.il ? null : p.dataset.il; render(); });
}
function toolbarYears(withMetric) {
  // Yıl, karşılaştırma yılı ve liste seçimi üst çubukta (donemSecici); burada yalnızca sayfaya özel seçimler kalır
  if (!withMetric) return '';
  const o = (v, c) => `<option value="${v}" ${c ? 'selected' : ''}>${v}</option>`;
  return `<div class="toolbar">
   <label>Yıl<select data-ui="year">${S.years.map(v => o(v, v === S.ui.year)).join('')}</select></label>
   <label>Karşılaştırma yılı<select data-ui="base">${S.years.map(v => o(v, v === S.ui.base)).join('')}</select></label>
   <label>Harita göstergesi<select data-ui="metric">${Object.entries(METRICS).map(([k, m]) => `<option value="${k}" ${k === S.ui.metric ? 'selected' : ''}>${m.l}</option>`).join('')}</select></label>
   ${S.ui.il ? `<button class="b sm" data-act="clearil">${IC.x} ${esc(S.ui.il)} seçimini kaldır</button>` : ''}</div>`;
}
function ilTable(GR, sv = 'il') { const lbl = sv === 'il' ? 'İl' : sv === 'bolge' ? 'Coğrafi bölge' : 'Bölge grubu';
  const y = S.ui.year, b = S.ui.base;
  let rows = [...GR.values()].filter(g => g.n > 0 || g.b.n > 0);
  if (!S.ui.sort.il) S.ui.sort.il = {c: 'n', d: -1};
  rows = sortRows(rows, 'il', {il: g => g.il, n: g => g.n, dn: g => g.dn, ns: g => g.ns, nsg: g => g.n >= 5 ? g.nsCagr : null, share: g => g.share, ds: g => g.dShare,
    ihg: g => g.n >= 5 ? g.ihrCagr : null, emp: g => g.sameN >= 5 ? g.empChg : null, sns: g => g.sameNs >= 5 ? g.sameNsCagr : null, usd: g => g.sameNs >= 5 ? g.sameUsdCagr : null, ey: g => g.eyr});
  const pp = v => v == null ? '–' : (v >= 0 ? '+' : '') + NF1.format(v * 100) + ' puan';
  return `<div class="card" style="margin-top:14px"><h3>${lbl} sıralaması ve büyüme <small>${b} → ${y} · ${y - b} yıllık · başlığa tıklayarak sıralayın · ${sv === 'il' ? 'satıra tıklayınca il detayı açılır' : 'satıra tıklayınca illerine inilir'}</small></h3>
  <div class="scroll" style="max-height:520px"><table class="t"><thead><tr><th>#</th>${th('il', 'il', lbl)}${th('il', 'n', 'Firma ' + y, 1)}${th('il', 'dn', 'Δ firma', 1)}${th('il', 'ns', 'Net satış ' + y, 1)}${th('il', 'nsg', 'Net satış YBBO', 1)}${th('il', 'sns', 'Aynı firmalarda satış YBBO', 1)}${th('il', 'usd', 'Aynı firmalarda USD YBBO', 1)}${th('il', 'share', 'Türkiye payı', 1)}${th('il', 'ds', 'Pay değişimi', 1)}${th('il', 'ihg', 'İhracat YBBO ($)', 1)}${th('il', 'emp', 'Aynı firmalarda çalışan', 1)}${S.creds.length ? th('il', 'ey', 'EY erişimi', 1) : ''}</tr></thead><tbody>
  ${rows.map((g, i) => `<tr class="click" ${sv === 'il' ? `data-il="${esc(g.il)}"` : `data-hdrill="${sv}|${esc(g.il)}"`}><td class="muted">${i + 1}</td><td><b>${esc(g.il)}</b></td><td class="n">${g.n}</td><td class="n">${g.dn > 0 ? '+' : ''}${g.dn}</td><td class="n">${fmtTL(g.ns)}</td><td class="n">${g.n >= 5 ? fmtP(g.nsCagr) : '<span class="muted">az firma</span>'}</td><td class="n">${g.sameNs >= 5 ? fmtP(g.sameNsCagr) + '<div class="src">' + g.sameNs + ' firma</div>' : '–'}</td><td class="n"><b style="color:${g.sameUsdCagr > 0 ? 'var(--ok)' : g.sameUsdCagr < 0 ? 'var(--bad)' : 'inherit'}">${g.sameNs >= 5 && g.sameUsdCagr != null ? fmtP(g.sameUsdCagr) : '–'}</b></td><td class="n">${fmtPct(g.share)}</td><td class="n" style="color:${g.dShare > 0 ? 'var(--ok)' : g.dShare < 0 ? 'var(--bad)' : 'inherit'}">${pp(g.dShare)}</td><td class="n">${g.n >= 5 ? fmtP(g.ihrCagr) : '–'}</td><td class="n">${g.sameN >= 5 ? fmtP(g.empChg) + '<div class="src">' + g.sameN + ' firma · ' + fmtN(g.e0) + ' → ' + fmtN(g.e1) + '</div>' : '–'}</td>${S.creds.length ? `<td class="n">${g.eyr == null ? '–' : fmtPct(g.eyr)}<div class="src">${g.ey}/${g.track}</div></td>` : ''}</tr>`).join('')}
  </tbody></table></div>
  <p class="src"><b>YBBO</b> = yıllık bileşik büyüme oranı = (${y} / ${b})^(1/${y - b}) − 1. <b>Net satış YBBO</b> ildeki listedeki tüm firmaların toplamıdır (listeye giren/çıkan firmalar dahil). <b>Aynı firmalarda</b> sütunları yalnızca iki yılda da listede olan ve veriyi açıklayan firmaları karşılaştırır — gerçek büyümeyi daha iyi gösterir. TL tutarlar nominaldir (enflasyon dahil); <b>USD YBBO</b> TL ciroyu yıllık ortalama USD/TRY kuruyla çevirir (js/buyume_kurallari.js) ve enflasyon etkisini büyük ölçüde ayıklar. Reel karşılaştırma için Türkiye payı değişimi ve $ bazında ihracat YBBO'su daha anlamlıdır. 5'ten az firmalı illerde oranlar gösterilmez (tek firmanın etkisi çok büyük olur).</p></div>`;
}
// Aktif tanım her yıl kendi TL değerleriyle uygulanır: enflasyon yüzünden eski yıllarda eşiği geçen firma azdır.
// Bu yüzden tanım açıkken il sayısındaki değişim, tanımsız (seçili alan + liste) karşılaştırmayla yan yana gösterilir.
function tanimsiz(fn) { const a = TN.aktif; TN.aktif = null; try { return fn(); } finally { TN.aktif = a; } }
function ilRanking(A, B, sv = 'il') { const lbl = sv === 'il' ? 'İl' : sv === 'bolge' ? 'Coğrafi bölge' : 'Bölge grubu';
  const tn = tnAktif(), SVk = HSEV[sv] && HSEV[sv].k, kap = kapsamFn(S.ui.hkap || ''), LA = tn ? tanimsiz(() => ilAgg(S.ui.year, SVk, kap)) : null, LB = tn ? tanimsiz(() => ilAgg(S.ui.base, SVk, kap)) : null;
  const dl = il => { const a = LA.get(il), b = LB.get(il), d = (a ? a.n : 0) - (b ? b.n : 0); return `<td class="n muted" title="Tanım uygulanmadan, seçili alan ve listelerde: ${b ? b.n : 0} → ${a ? a.n : 0}">${d > 0 ? '+' : ''}${d}</td>`; };
  const rows = [...A.entries()].sort((a, b) => b[1].n - a[1].n);
  return `<div class="card"><h3>${lbl} sıralaması <small>${sv === 'il' ? 'tıklayınca il detayı açılır' : 'tıklayınca illerine inilir'}</small></h3><div class="scroll" style="max-height:600px"><table class="t"><thead><tr><th>${lbl}</th><th class="n">Firma ${S.ui.year}</th><th class="n" title="Tanıma uyan firma sayısındaki değişim">Δ ${S.ui.base}</th>${tn ? `<th class="n" title="Tanım uygulanmadan, seçili alan ve listelerdeki firma sayısı değişimi">Δ liste</th>` : ''}<th class="n">Net satış</th><th class="n">Çalışan*</th>${S.creds.length ? '<th class="n">EY</th>' : ''}</tr></thead><tbody>
  ${rows.map(([il, a]) => { const b = B.get(il); return `<tr class="click" ${sv === 'il' ? `data-il="${esc(il)}"` : `data-hdrill="${sv}|${esc(il)}"`}><td>${esc(il)}</td><td class="n">${a.n}</td><td class="n">${(a.n - (b ? b.n : 0)) > 0 ? '+' : ''}${a.n - (b ? b.n : 0)}</td>${tn ? dl(il) : ''}<td class="n">${fmtTL(a.ns)}</td><td class="n">${fmtN(a.emp)}</td>${S.creds.length ? `<td class="n">${a.ey}/${a.firms.length}</td>` : ''}</tr>`; }).join('')}
  </tbody></table></div><p class="src">* Yalnızca çalışan sayısını açıklayan firmaların toplamı. TL tutarlar nominaldir.${(() => { const ilk = alanAktif() !== 'sanayi' ? alanIlkYil() : null; return ilk && S.ui.base < ilk ? ` <b style="color:var(--bad)">Dikkat: baz yılı ${S.ui.base}, ama seçili listelerin bazıları ${ilk}'ten başlıyor (KAP finansalları). Δ sütunu gerçek değişimden çok kaynak kapsamı farkını gösterir; baz yılını ${ilk} yapın.</b>` : ''; })()}${tn ? ` <b>Δ ${S.ui.base}</b> “${esc(tn.ad)}” tanımına uyan firma sayısının değişimidir. Tanımdaki TL eşikleri her yıl aynı nominal değerle uygulandığı için enflasyon yüzünden ${S.ui.base}'de eşiği geçen firma daha azdır; bu sütun artışı abartır. <b>Δ liste</b> tanım uygulanmadan seçili alan ve listelerdeki gerçek değişimi gösterir.` : ''}</p></div>`;
}
function ilPanel(il, a, b, g) {
  const y = S.ui.year, by = S.ui.base;
  if (!a) return `<div class="card"><h3>${esc(il)}</h3><div class="empty">${y} yılında bu ilde listede firma yok.</div></div>`;
  // aynı firmalarla çalışan değişimi
  let n = 0, e0 = 0, e1 = 0;
  for (const f of S.firms.values()) { if (f.il !== il) continue; const r0 = f.by[by], r1 = f.by[y]; if (r0 && r1 && r0.emp > 0 && r1.emp > 0 && inList(r1)) { n++; e0 += r0.emp; e1 += r1.emp; } }
  const firms = a.firms.slice().sort((p, q) => p.cr - q.cr);
  return `<div class="card"><h3>${esc(il)} <small>${y} · baz ${by}</small></h3>
  <div class="kpis" style="grid-template-columns:repeat(2,1fr)">
   <div class="kpi"><div class="l">Firma sayısı</div><div class="v">${a.n}</div><div class="d">${a.n > a.firms.length ? `${a.n - a.firms.length}'i isimsiz (ISO adını açıklamamış) · ` : ''}${by}: ${b ? b.n : 0} (${(a.n - (b ? b.n : 0)) >= 0 ? '+' : ''}${a.n - (b ? b.n : 0)})</div></div>
   <div class="kpi"><div class="l">Net satış (nominal)</div><div class="v">${fmtTL(a.ns)}</div><div class="d">${by}'e göre ${b ? fmtP(a.ns / b.ns - 1) : '–'} · YBBO ${g ? fmtP(g.nsCagr) : '–'}</div></div>
   <div class="kpi"><div class="l">Türkiye payı</div><div class="v">${g ? fmtPct(g.share) : '–'}</div><div class="d">${g ? (g.dShare >= 0 ? '+' : '') + NF1.format(g.dShare * 100) + ' puan (' + by + '→' + y + ')' : ''}</div></div>
   <div class="kpi"><div class="l">İhracat YBBO ($)</div><div class="v">${g ? fmtP(g.ihrCagr) : '–'}</div><div class="d">${g ? fmtUSD(g.ihr) + ' (' + y + ')' : ''}</div></div>
   <div class="kpi"><div class="l">Aynı firmalarda çalışan</div><div class="v">${n ? fmtP(e1 / e0 - 1) : '–'}</div><div class="d">${n} firma · ${fmtN(e0)} → ${fmtN(e1)}${n && y > by ? ' · YBBO ' + fmtP(cagr(e0, e1, y - by)) : ''}</div></div>
   <div class="kpi"><div class="l">EY ilişkisi</div><div class="v">${S.creds.length ? a.ey + ' / ' + a.firms.length : '–'}</div><div class="d">${S.creds.length ? fmtPct(a.ey / (a.firms.length || 1)) + ' erişim · payda isimli firmalar' : 'credential yüklenmedi'}</div></div>
  </div>
  <div class="scroll" style="max-height:430px"><table class="t"><thead><tr><th>Firma</th><th class="n">Sıra</th><th class="n">Δ sıra</th><th class="n">Net satış</th><th class="n">Çalışan</th><th>EY</th></tr></thead><tbody>
  ${firms.map(r => { const f = S.firms.get(r.id), r0 = f.by[by]; const d = r0 ? r0.cr - r.cr : null;
    return `<tr class="click" data-fid="${r.id}"><td>${esc(r.nm)}<div class="src">${esc(f.isic)}</div>${konumNot(f, r)}</td><td class="n">${r.cr}</td><td class="n">${d == null ? '<span class="muted">yeni</span>' : (d > 0 ? '▲' + d : d < 0 ? '▼' + (-d) : '–')}</td><td class="n">${fmtTL(r.ns)}</td><td class="n">${fmtN(r.emp)}</td><td>${eyPill(r.id)}</td></tr>`; }).join('')}
  </tbody></table></div><p class="src">Sıra: 1–500 ISO 500, 501–1000 İkinci 500. ▲ = baz yıla göre yükseliş.</p></div>`;
}

// ---------- FİRMALAR sekmesi ----------
function firmRows() {
  const y = S.ui.year, by = S.ui.base, q = trl(S.ui.q || ''), fs = S.ui.fsec || '', fil = S.ui.fil || '', fey = S.ui.fey || '', fes = S.ui.fes || '', fal = S.ui.fal || '', fbg = S.ui.fbg || '', fof = S.ui.fof || '';
  const out = [];
  for (const f of S.firms.values()) {
    const r = f.by[y]; if (!r || !inList(r)) continue;
    if (isHaric(f.id) && !S.ui.showHaric) continue; if (S.ui.fhedef && !(S.ov[f.id] && S.ov[f.id].hedef)) continue;
    if (fil && f.il !== fil) continue; if (fs && f.isic !== fs) continue; if (!fskUygun(f) || !sirUygun(r)) continue;
    if (fey && eyStatus(f.id) !== fey) continue;
    if (fes && (fes === 'Kamu Sektörü' ? !f.kamuK : f.eySek !== fes)) continue; if (fal && f.eyAlt !== fal) continue; if (fbg && f.bolgeG !== fbg) continue; if (fof && f.ofis !== fof) continue;
    if (q && !f.names.some(n => trl(n).includes(q))) continue;
    const r0 = f.by[by], n = y - by;
    out.push({f, r, r0, d: r0 ? r0.cr - r.cr : null, g: r0 ? cagr(r0.ns, r.ns, n) : null, de: r0 && r0.emp > 0 && r.emp > 0 ? r.emp - r0.emp : null});
  }
  return out;
}
function sortRows(rows, key, getters) { const s = S.ui.sort[key]; if (!s) return rows; const g = getters[s.c]; if (!g) return rows;
  return rows.sort((a, b) => { const x = g(a), z = g(b); if (x == null && z == null) return 0; if (x == null) return 1; if (z == null) return -1; return (x < z ? -1 : x > z ? 1 : 0) * s.d; }); }
function th(key, c, label, num) { const s = S.ui.sort[key]; const ar = s && s.c === c ? (s.d > 0 ? ' ▲' : ' ▼') : ''; return `<th class="${num ? 'n' : ''}" data-sort="${key}|${c}">${label}${ar}</th>`; }
function filterBar() {
  const ils = [...new Set([...S.firms.values()].map(f => f.il).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
  return `<div class="fo-ana">${sektorSecici()}${siraSecici()}<label class="fo-ara"><span class="fsk-l">Ara (eski unvanlar dahil)</span><input type="search" data-ui="q" value="${esc(S.ui.q || '')}" placeholder="firma adı…"></label></div>
  <div class="toolbar fo-ek">
   <label>İl<select data-ui="fil"><option value="">Tümü</option>${ils.map(i => `<option ${i === S.ui.fil ? 'selected' : ''}>${esc(i)}</option>`).join('')}</select></label>
   <label>${sekSisAd()}<select data-ui="fes" style="max-width:240px"><option value="">Tümü</option>${[...Object.keys(SEKTOR.liderler).filter(k => [...S.firms.values()].some(f => f.eySek === k || (k === 'Kamu Sektörü' && f.kamuK)))].map(i => `<option ${i === S.ui.fes ? 'selected' : ''}>${esc(i)}</option>`).join('')}</select></label>
   ${S.ui.fes && S.ui.fes !== 'Kamu Sektörü' ? `<label>Alt sektör<select data-ui="fal" style="max-width:220px"><option value="">Tümü</option>${[...new Set([...S.firms.values()].filter(f => f.eySek === S.ui.fes).map(f => f.eyAlt).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr')).map(i => `<option ${i === S.ui.fal ? 'selected' : ''}>${esc(i)}</option>`).join('')}</select></label>` : ''}
   <label>Bölge grubu<select data-ui="fbg"><option value="">Tümü</option>${grupListesi().map(i => `<option ${i === S.ui.fbg ? 'selected' : ''} value="${esc(i)}">${i === 'Diğer bölgeler' ? 'Çekirdek Marmara dışı' : esc(i)}</option>`).join('')}</select></label>
   <label>EY ofisi<select data-ui="fof"><option value="">Tümü</option>${['Ankara', 'İzmir', 'Adana', 'Bursa', 'İstanbul'].map(i => `<option ${i === S.ui.fof ? 'selected' : ''}>${i}</option>`).join('')}</select></label>
   <label class="small" style="flex-direction:row;align-items:center;gap:4px;align-self:flex-end"><input type="checkbox" data-chk="fhedef" ${S.ui.fhedef ? 'checked' : ''}> Sadece hedef listesi ★</label>
   <label class="small" style="flex-direction:row;align-items:center;gap:4px;align-self:flex-end"><input type="checkbox" data-chk="showHaric" ${S.ui.showHaric ? 'checked' : ''}> Analiz dışını da göster</label>
   <label>EY durumu<select data-ui="fey"><option value="">Tümü</option><option value="aktif" ${S.ui.fey === 'aktif' ? 'selected' : ''}>EY · aktif</option><option value="gecmis" ${S.ui.fey === 'gecmis' ? 'selected' : ''}>EY · geçmiş</option><option value="yok" ${S.ui.fey === 'yok' ? 'selected' : ''}>EY yok</option></select></label></div>`;
}
const FIRMA_G = {ad: x => x.f.name, il: x => x.f.il, sira: x => x.r.cr, d: x => x.d, ns: x => x.r.ns, g: x => x.g, emp: x => x.r.emp, de: x => x.de, ey: x => eyStatus(x.f.id)};
function renderFirmalar() {
  const y = S.ui.year, by = S.ui.base;
  let rows = firmRows();
  if (!S.ui.sort.firm) S.ui.sort.firm = {c: 'sira', d: 1};
  rows = sortRows(rows, 'firm', FIRMA_G);
  const LIM = 2500;
  $('#view').innerHTML = `<h2>Firmalar</h2><p class="sub">${y} listesindeki firmalar. Bir firmaya tıklayın: yıllara göre veriler, kaynaklar ve EY engagement geçmişi açılır.</p>
  ${toolbarYears(false)}
  ${filterBar()}
  ${sektorCipleri()}
  ${firmaOzet(rows)}
  <div class="fo-bar"><span class="muted small">${fmtN(rows.length)} firma${rows.length > LIM ? ` · ilk ${fmtN(LIM)} gösteriliyor, Excel'e tümü aktarılır` : ''}</span>
   ${S.sel.size ? `<button class="b" data-calsec title="Seçili firmaları odak çalışma alanına ekler">+ Odak alanına ekle (${S.sel.size})</button>` : ''}
   <button class="b pri" data-fxl title="Görünen listenin (ya da seçili firmaların) bütün yıllardaki verisini Excel'e aktarır">⤓ Excel'e aktar · ${S.sel.size ? S.sel.size + ' seçili' : 'tüm veri'}</button></div>
  <div id="bulkwrap">${topluBar()}</div>
  <div class="scroll" style="max-height:640px"><table class="t firma-t"><thead><tr><th style="width:22px"><input type="checkbox" id="selAll" title="Görünen tümünü seç"></th>${th('firm', 'ad', 'Firma')}${th('firm', 'il', 'İl')}<th style="min-width:200px">Liste · ${sekSisAd()}</th>${th('firm', 'sira', 'Sıra ' + y, 1)}${th('firm', 'd', 'Δ sıra (' + by + ')', 1)}${th('firm', 'ns', 'Net satış ' + y, 1)}${th('firm', 'g', 'YBBO ' + by + '→' + y, 1)}${th('firm', 'emp', 'Çalışan ' + y, 1)}${th('firm', 'de', 'Δ çalışan', 1)}${th('firm', 'ey', 'EY')}</tr></thead><tbody>
  ${rows.slice(0, LIM).map(x => `<tr class="click${isHaric(x.f.id) ? ' haric' : ''}" data-fid="${x.f.id}"><td>${selBox(x.f.id)}</td><td>${esc(x.f.name)} ${statuPill(sirketStatu(x.f, y))}${bagimsizlikPill(x.f.id)}${x.f.names.length > 1 ? '<div class="src">eski: ' + esc(x.f.names.slice(0, -1).join(' | ')) + '</div>' : ''}</td><td>${esc(x.f.il || '–')}<div class="src">${esc(x.f.ofis)} ofisi</div></td><td>${listPill(x.r.l)}<div class="src">${esc(x.r.l === 2 && x.f.tur ? x.f.tur : x.f.eySek)}</div></td><td class="n">${x.r.cr}</td><td class="n">${x.d == null ? '<span class="muted">yeni</span>' : x.d > 0 ? '▲' + x.d : x.d < 0 ? '▼' + (-x.d) : '–'}</td><td class="n">${fmtTL(x.r.ns)}</td><td class="n">${fmtP(x.g)}</td><td class="n">${fmtN(x.r.emp)}</td><td class="n">${x.de == null ? '–' : (x.de > 0 ? '+' : '') + fmtN(x.de)}</td><td>${eyPill(x.f.id)}</td></tr>`).join('')}
  </tbody></table></div><p class="src">YBBO: yıllık bileşik büyüme (nominal TL). Δ çalışan yalnızca iki yılda da açıklayan firmalar için. Boş (–) = veri açıklanmamış.</p>`;
}

// ---------- firma detay ----------
function firmModal(fid) {
  const f = S.firms.get(fid); if (!f) return;
  const ys = S.years;
  const nsMax = Math.max(...ys.map(y => f.by[y] ? f.by[y].ns || 0 : 0), 1), emMax = Math.max(...ys.map(y => f.by[y] ? f.by[y].emp || 0 : 0), 1);
  const bars = (key, max, fmt) => `<div class="bars">${ys.map(y => { const v = f.by[y] ? f.by[y][key] : null; return `<div style="height:${v ? Math.max(3, v / max * 80) : 0}px;${v ? '' : 'background:transparent'}"><span>${v ? fmt(v) : ''}</span></div>`; }).join('')}</div><div class="bars-l">${ys.map(y => `<div>${y}</div>`).join('')}</div>`;
  const e = S.firmEY.get(fid);
  const clientsLinked = S.clients.filter(c => linkedFid(c) === fid);
  const pending = S.clients.filter(c => { const r = S.clientRes.get(c.key); return r && r.st === 'inceleme' && r.fid === fid; });
  $('#mbody').innerHTML = `<h2 style="margin-right:30px">${esc(f.name)} ${eyPill(fid)}</h2>
  <p class="sub">${esc(f.il || '–')}${f.ilce ? ' / ' + esc(f.ilce) : ''} · ${esc(f.isic)} · NACE ${esc(f.nace || '–')} · ${esc(f.oda || '')} · ${esc(f.own)}${f.halka ? ' · halka açık' : ''}${f.web ? ' · ' + esc(f.web) : ''}<br>
  <b>EY sektörü:</b> ${esc(f.eySek)}${f.eyAlt ? ' ▸ ' + esc(f.eyAlt) : ''}${f.eyLider ? ' · lider: ' + esc(f.eyLider) : ''}${f.kamuK ? ' · <b>Kamu katmanı</b> (' + esc(SEKTOR.liderler['Kamu Sektörü']) + ')' : ''} · EY ofisi: ${esc(f.ofis)} · ${esc(f.bolgeG)} <span class="src">(tasnif: ${esc(f.eyKay)})</span><br>
  Firma ID: ${esc(f.id)}${f.names.length > 1 ? ' · Önceki unvanlar: ' + esc(f.names.slice(0, -1).join(' | ')) : ''}</p>
  ${bagimsizlikUyari(fid)}
  ${typeof calismaKarti === 'function' ? calismaKarti(fid) : ''}
  <div class="grid2"><div class="card"><h3>Net satışlar <small>nominal</small></h3>${bars('ns', nsMax, v => NF0.format(v / 1e9) + ' mlr')}</div>
  <div class="card"><h3>Ücretli çalışan <small>açıklanan</small></h3>${bars('emp', emMax, fmtN)}</div></div>
  <div class="card" style="margin-top:12px"><h3>Yıllara göre İSO verisi</h3><div class="scroll"><table class="t"><thead><tr><th>Yıl</th><th>Liste</th><th class="n">Sıra</th><th class="n">Net satış</th><th class="n">Brüt katma değer</th><th class="n">Vergi öncesi kâr</th><th class="n">FAVÖK</th><th class="n">İhracat</th><th class="n">Çalışan</th><th>Kaynak</th></tr></thead><tbody>
  ${ys.map(y => { const r = f.by[y]; if (!r) return `<tr><td>${y}</td><td colspan="9" class="muted">Listede değil</td></tr>`;
    return `<tr><td>${y}</td><td>${listPill(r.l)}</td><td class="n">${r.rk}</td><td class="n">${fmtTL(r.ns)}</td><td class="n">${fmtTL(r.bkd)}</td><td class="n">${fmtTL(r.vok)}</td><td class="n">${fmtTL(r.favok)}</td><td class="n">${fmtUSD(r.ihr)}</td><td class="n">${fmtN(r.emp)}</td><td class="src">${esc(r.src)}${r.origin === 'yüklendi' ? ' (yüklendi)' : ''}${r.ilsrc === 2 ? ' · il odadan tahmin' : ''}</td></tr>`; }).join('')}
  </tbody></table></div></div>
  ${typeof denetimKarti === 'function' ? denetimKarti(fid) : ''}
  ${(() => { const g = segments().get(fid); const X = S.extra[fid] || {}; if (!g) return `<div class="card" style="margin-top:12px"><h3>İhtiyaç sinyalleri</h3><div class="muted small">Firma ${S.ui.year} listesinde olmadığı için hesaplanmadı.</div></div>`;
    return `<div class="card" style="margin-top:12px"><h3>İhtiyaç sinyalleri <small>${S.ui.base} → ${S.ui.year} · kurallar js/kurallar.js${X.kurulus ? ' · kuruluş ' + X.kurulus : ''}${X.grup ? ' · grup: ' + esc(X.grup) : ''}</small></h3>
    <div class="grid2" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr))">${TEMALAR.map(t => `<div class="kpi"><div class="l">${IHTIYAC[t].ad}</div><div style="margin:4px 0">${segPill(g[t].s)}</div><ul class="small" style="margin:4px 0 0 16px;padding:0;color:var(--ink2)">${g[t].why.map(w => '<li>' + esc(w) + '</li>').join('') || '<li class="muted">Sinyal yok</li>'}</ul></div>`).join('')}</div></div>`; })()}
  ${statuKarti(fid)}
  ${typeof hariciKarti === 'function' ? hariciKarti(fid) : ''}
  ${kisiKarti(fid)}
  ${duzenleKarti(f)}
  <div class="card" style="margin-top:12px"><h3>EY engagement geçmişi <small>${e ? e.engs.length + ' engagement · son FY ' + e.lastFY + ' · ' + [...e.sls].join(', ') : 'eşleşmiş kazanılmış engagement yok'}</small></h3>
  ${e ? `<div style="margin-bottom:6px">${Object.entries(e.kat).map(([k, v]) => katPill(k) + ' ' + v).join(' &nbsp; ')}</div>` : ''}
  ${clientsLinked.length ? clientsLinked.map(c => { const r = S.clientRes.get(c.key); return `<div class="small" style="margin-bottom:6px">Credential müşterisi: <a href="#" data-client="${esc(c.key)}"><b>${esc(c.name)}</b></a>${c.accounts.size ? ' · Account: ' + esc([...c.accounts].join(', ')) : ''} — <span class="muted">${esc(r.how)}</span> <button class="b sm no" data-unlink="${esc(c.key)}">Eşleşmeyi kaldır</button></div>`; }).join('') : ''}
  ${pending.length ? `<div class="note">Bu firma için onay bekleyen eşleşme var: ${pending.map(c => '<b>' + esc(c.name) + '</b>').join(', ')} — <a href="#" data-go="eslestirme">Eşleştirme</a> sekmesinden onaylayın.</div>` : ''}
  ${e ? (() => { const y = firmYorum(fid); return `<div class="note" style="background:#f3f6fb;border-color:#c9d6ea"><b>Otomatik yorum:</b> ${esc(y.metin)}${y.sin.length ? '<ul style="margin:6px 0 0 16px;padding:0">' + y.sin.map(x => `<li>${sinyalPill(x.k)} ${esc(x.t)}</li>`).join('') + '</ul>' : ''}<div class="src" style="margin-top:4px">Kurallar: js/yorum_kurallari.js (etiketler) ve js/kurallar.js (ihtiyaç). Yorum, engagement adı/service line kelimelerine ve İSO verisine dayanır.</div></div>`; })() : ''}
  ${e ? `<div class="scroll" style="max-height:320px"><table class="t"><thead><tr><th>FY</th><th>Engagement</th><th>Kategori</th><th>Etiketler</th><th>Service line</th><th>Sub SL / SMU</th>${pc('<th>Partner</th><th>Manager</th>')}<th>Durum tarihi</th>${degerVar() ? '<th>Eff close</th><th class="n">Contracted value</th>' : ''}<th>Kaynak</th></tr></thead><tbody>
  ${e.engs.slice().sort((a, b) => (b.fy || 0) - (a.fy || 0)).map(r => `<tr><td>${r.fy || '–'}</td><td>${esc(r.ename)}<div class="src">${esc(r.eid || '')}</div></td><td>${(r.kat || ['Genel']).map(katPill).join(' ')}${r.tekrar === 'yillik' ? ' <span class="pill p-gec">yıllık tekrar</span>' : ''}${r.oppIdi ? ' <span class="pill p-akt">fırsattan dönüştü</span>' : ''}</td><td>${tagPills(tagEng(r))}</td><td>${esc(r.sl)}</td><td>${esc(r.ssl)}</td>${pc(`<td>${esc(r.partner)}</td><td>${esc(r.manager)}</td>`)}<td>${esc(r.statusDate || '')}</td>${degerVar() ? `<td>${esc((r.closeDate ? r.closeDate.split('-').reverse().join('.') : ''))}</td><td class="n">${r.value != null ? fmtPara(r.value) : ''}</td>` : ''}<td class="src">${esc(r.src)}</td></tr>`).join('')}
  ${degerVar() ? `<tr><td colspan="2"><b>Toplam contracted value</b></td><td colspan="${P() ? 7 : 5}"></td><td></td><td class="n"><b>${fmtPara(sum(e.engs.map(r => r.value || 0)))}</b></td><td></td></tr>` : ''}</tbody></table></div>` : '<div class="muted small">EY Credentials sekmesinden dosya yükleyin; eşleşen engagement\'lar burada görünür.</div>'}</div>
  ${S.firmOpp.has(fid) ? (() => { const o = S.firmOpp.get(fid); return `<div class="card" style="margin-top:12px;border-color:#F0C98A;background:#FFFAF0"><h3>Açık fırsatlar (Open Opportunities) <small>${o.engs.length} kayıt · EY ilişkisi sayılmaz, pipeline olarak izlenir</small></h3>
  <table class="t"><thead><tr><th>FY</th><th>Fırsat</th><th>Service line</th><th>Sub SL / SMU</th>${pc('<th>Partner</th>')}<th>Durum tarihi</th>${degerVar() ? '<th>Eff close</th><th class="n">Contracted value</th>' : ''}<th>Kaynak</th></tr></thead><tbody>${o.engs.slice().sort((a, b) => (b.fy || 0) - (a.fy || 0)).map(r => `<tr><td>${r.fy || '–'}</td><td>${esc(r.ename)}<div class="src">${esc(r.eid || '')}</div></td><td>${esc(r.sl)}</td><td>${esc(r.ssl)}</td>${pc(`<td>${esc(r.partner)}</td>`)}<td>${esc(r.statusDate || '')}</td>${degerVar() ? `<td>${esc((r.closeDate ? r.closeDate.split('-').reverse().join('.') : ''))}${r.closeDate ? '<div class="src">' + esc(kapDurum(r)) + '</div>' : ''}</td><td class="n">${r.value != null ? fmtPara(r.value) : ''}</td>` : ''}<td class="src">${esc(r.src)}</td></tr>`).join('')}</tbody></table>${degerVar() ? `<p class="small">Açık pipeline: <b>${fmtPara(sum(o.engs.filter(r => r.sonuc === 'acik').map(r => r.value || 0)))}</b></p>` : ''}</div>`; })() : ''}`;
  $('#modal').style.display = 'flex';
}

// ---------- EY CREDENTIALS sekmesi ----------
function renderCred() {
  const maxFY = credMaxFY();
  const sl = {}; for (const r of S.creds) { const k = r.sl || '(boş)'; sl[k] = (sl[k] || 0) + 1; }
  const st = {onay: 0, otomatik: 0, inceleme: 0, yok: 0, isodisi: 0}; for (const r of S.clientRes.values()) st[r.st]++;
  $('#view').innerHTML = `<h2>EY Credentials</h2>
  <p class="sub">Credential Excel dosyalarınızı buraya yükleyin. Dosyalar <b>yalnızca bu bilgisayarda</b> işlenir ve tarayıcının yerel deposunda saklanır; hiçbir yere gönderilmez. Yeni dosya eklendikçe kayıtlar Engagement ID ile birleştirilir (aynı engagement tekrar gelirse en güncel durum tarihi esas alınır).</p>
  ${credLinkKutu()}
  <div class="drop" id="dropCred"><b>Credential Excel dosyası seçin veya buraya sürükleyin</b><br><span class="small muted">Excel'de <b>Brand New Win – Won Opportunities · Recurring Expansion Won Opportunities · Recurring · Expansion · Multiple Services · Open Opportunities</b> sayfaları (aynı sütun yapısında) varsa her sayfa kendi kategorisiyle okunur; tek sayfada "Category" sütunu da kullanılabilir.<br>Beklenen sütunlar: FY · Engagement ID · Engagement Status Change Date · Engagement Name · Engagement Partner · Engagement Manager · Client · Account · Client Sector · Engagement Service Line · Engagement Sub Service Line/SMU · <b>Eff Close Date · Contracted Value</b> (değer ve kapanış tarihi analizleri için; para birimi ve kurlar Ayarlar ▸ Kur'da)</span><input type="file" id="fCred" accept=".xlsx,.xls,.xlsm,.csv" multiple hidden></div>
  ${S.creds.length ? `<div class="kpis" style="margin-top:14px">
   <div class="kpi hl"><div class="l">Engagement</div><div class="v">${fmtN(S.creds.length)}</div><div class="d">${S.credFiles.length} dosya</div></div>
   <div class="kpi"><div class="l">Farklı müşteri</div><div class="v">${fmtN(S.clients.length)}</div><div class="d">FY ${Math.min(...S.creds.map(r => r.fy || 9999))}–${maxFY}</div></div>
   <div class="kpi"><div class="l">ISO firmasıyla eşleşen</div><div class="v">${fmtN(st.onay + st.otomatik)}</div><div class="d">${st.otomatik} otomatik · ${st.onay} onaylı</div></div>
   <div class="kpi"><div class="l">Onay bekleyen</div><div class="v" style="color:var(--warn)">${fmtN(st.inceleme)}</div><div class="d"><a href="#" data-go="eslestirme">Eşleştirme ekranına git ${IC.ok}</a></div></div>
   <div class="kpi"><div class="l">ISO dışı / eşleşmeyen</div><div class="v">${fmtN(st.yok + st.isodisi)}</div><div class="d">ISO listelerinde olmayan müşteriler</div></div>
  </div>
  ${katBolumu()}
  <div class="grid2"><div class="card"><h3>Service line dağılımı</h3><table class="t"><tbody>${Object.entries(sl).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<tr><td>${esc(k)}</td><td class="n">${fmtN(v)}</td></tr>`).join('')}</tbody></table></div>
  <div class="card"><h3>Yüklenen dosyalar</h3><table class="t"><thead><tr><th>Dosya</th><th>Tarih</th><th class="n">Satır</th><th class="n">Yeni</th><th class="n">Güncellenen</th></tr></thead><tbody>${S.credFiles.map(m => `<tr><td>${esc(m.name)}<div class="src">tanınan sütunlar: ${m.cols.length}${m.sayfalar ? ' · sayfalar: ' + m.sayfalar.map(p => esc(p.sayfa) + ' → ' + esc(katKisa(p.kat)) + ' (' + p.n + ')').join(', ') : ''}</div></td><td>${m.at.slice(0, 16).replace('T', ' ')}</td><td class="n">${m.n}</td><td class="n">${m.nNew}</td><td class="n">${m.nUpd}</td></tr>`).join('')}</tbody></table>
  <p class="src">Tüm credential verisini silmek için Veri Yönetimi sekmesini kullanın.</p></div></div>
  <div class="card" style="margin-top:12px"><h3>Müşteriler <small>credential'daki her müşteri ve ISO eşleşmesi</small></h3><div class="scroll"><table class="t"><thead><tr><th>Client</th><th>Account</th><th>Sektör</th><th class="n">Engagement</th><th class="n">Son FY</th><th>Service line'lar</th><th>ISO eşleşmesi</th></tr></thead><tbody>
  ${S.clients.slice().sort((a, b) => b.engs.length - a.engs.length).map(c => { const r = S.clientRes.get(c.key), f = r.fid ? S.firms.get(r.fid) : null;
    return `<tr class="click" data-client="${esc(c.key)}"><td><b>${esc(c.name)}</b></td><td>${esc([...c.accounts].join(', '))}</td><td>${esc([...c.sectors].join(', '))}</td><td class="n">${c.engs.length}</td><td class="n">${c.lastFY || '–'}</td><td class="small">${esc([...c.sls].join(', '))}</td><td>${stPill(r.st)} ${f ? `<a href="#" data-fid="${f.id}">${esc(f.name)}</a>` : ''}</td></tr>`; }).join('')}
  </tbody></table></div></div>
  ${credYorumBolumu()}` : `<div class="empty">Henüz credential yüklenmedi.<br><br><button class="b" data-act="template">Boş credential şablonunu indir</button></div>`}`;
  bindDrop('dropCred', 'fCred', async files => { for (const f of files) { try { const r = await loadCredFile(f); toast(`${f.name}: ${r.n} satır · ${r.nNew} yeni · ${r.nUpd} güncellendi · ` + Object.entries(r.katSay).map(([k, v]) => katKisa(k) + ' ' + v).join(', '), 6000); } catch (e) { toast('Hata: ' + e.message, 7000); } } render(); });
}

function katBolumu() {
  const fys = [...new Set(S.creds.map(r => r.fy).filter(Boolean))].sort(), kats = [...KATLAR().map(c => c.ad), 'Genel'];
  const say = {}, fy = {}; for (const r of S.creds) for (const k of r.kat || ['Genel']) { say[k] = (say[k] || 0) + 1; fy[k] = fy[k] || {}; fy[k][r.fy] = (fy[k][r.fy] || 0) + 1; }
  const var_ = kats.filter(k => say[k]); if (!var_.length || (var_.length === 1 && var_[0] === 'Genel')) return '';
  const renk = {'Brand New Win': '#2DB757', 'Recurring': '#161D23', 'Expansion': '#188CE5', 'Multiple Services': '#9C82D4', 'Recurring / Expansion': '#3D6B8C', 'Open Opportunity': '#FF9831', 'Genel': '#A7A7B7'};
  const isoOpp = S.firmOpp.size, oppSadece = [...S.firmOpp.keys()].filter(f => !S.firmEY.has(f)).length;
  return `<div class="card" style="margin-top:12px"><h3>Credential kategorileri <small>sayfa adından veya Category sütunundan · Open Opportunity EY ilişkisi sayılmaz</small></h3>
  <div class="kpis">${var_.map(k => `<div class="kpi${k === 'Open Opportunity' ? ' hl' : ''}"><div class="l">${esc(katKisa(k))}</div><div class="v">${fmtN(say[k])}</div><div class="d">${esc(k)}</div></div>`).join('')}
   <div class="kpi"><div class="l">Açık fırsatlı ISO firması</div><div class="v">${isoOpp}</div><div class="d">${oppSadece} tanesinde henüz EY ilişkisi yok · <a href="#" data-opp-go="acik">listeye git ${IC.ok}</a></div></div></div>
  <div class="grid2"><div class="card"><h3>FY × kategori</h3>${fys.length ? CH.vbar(fys.map(f => 'FY' + String(f).slice(2)), var_.map(k => ({n: katKisa(k), v: fys.map(f => (fy[k] || {})[f] || 0), c: renk[k] || '#747480'})), {h: 220}) : ''}</div>
  <div class="card"><h3>Kategori payı</h3>${CH.donut(var_.map(k => ({l: katKisa(k), v: say[k], c: renk[k]})))}</div></div></div>`;
}
function credYorumBolumu() {
  const maxFY = credMaxFY(), fys = [...new Set(S.creds.map(r => r.fy).filter(Boolean))].sort();
  const keys = [...Object.keys(YORUM.temalar), ...Object.keys(YORUM.hizmetTipleri)];
  const grid = {}; let bos = 0; const bosAd = {};
  for (const r of S.creds) { const g = tagEng(r); if (g.bos || g.yedek) { bos++; const k = (r.ename || '(adsız)').trim() + (g.yedek ? '  ⟶ yalnız service line\'dan: ' + TAG_AD[[...g.tem, ...g.tip][0]] : ''); bosAd[k] = (bosAd[k] || 0) + 1; }
    for (const k of [...g.tem, ...g.tip]) { grid[k] = grid[k] || {}; grid[k][r.fy] = (grid[k][r.fy] || 0) + 1; } }
  // müşteri yorumları: ISO firmaları (segmentli) + ISO dışı müşteriler
  const rows = [];
  for (const [fid, e] of S.firmEY.entries()) { const f = S.firms.get(fid); if (!f) continue; rows.push({ad: f.name, il: f.il, fid, y: firmYorum(fid), n: e.engs.length}); }
  for (const c of S.clients) if (!linkedFid(c)) rows.push({ad: c.name, il: '', fid: null, y: yorumla(c.engs, null), n: c.engs.length, iso: false});
  const sf = S.ui.sfil || '';
  const list = rows.filter(r => !sf || r.y.sin.some(x => x.k === sf)).sort((a, b) => b.y.sin.filter(x => x.k === 'firsat').length - a.y.sin.filter(x => x.k === 'firsat').length || b.n - a.n);
  const cnt = k => rows.filter(r => r.y.sin.some(x => x.k === k)).length;
  return `<div class="card" style="margin-top:12px"><h3>Otomatik yorumlar <small>credential yüklenince kendiliğinden çalışır · etiket kuralları js/yorum_kurallari.js</small></h3>
  <div class="tabs2"><button class="${!sf ? 'on' : ''}" data-sfil="">Tümü (${rows.length})</button>${Object.keys(SINYAL).map(k => `<button class="${sf === k ? 'on' : ''}" data-sfil="${k}">${SINYAL[k][0]} (${cnt(k)})</button>`).join('')}
  <button class="b sm" data-act="exportYorum" style="margin-left:auto">Yorumları Excel'e aktar</button></div>
  <div class="scroll" style="max-height:520px"><table class="t"><thead><tr><th style="width:22%">Müşteri</th><th>Yorum</th><th style="width:30%">Sinyaller</th></tr></thead><tbody>
  ${list.slice(0, 400).map(r => `<tr ${r.fid ? `class="click" data-fid="${r.fid}"` : ''}><td><b>${esc(r.ad)}</b><div class="src">${r.fid ? esc(r.il || '') + ' · ISO firması' : 'ISO dışı müşteri'}</div></td><td class="small">${esc(r.y.metin)}</td><td class="small">${r.y.sin.map(x => `<div style="margin-bottom:3px">${sinyalPill(x.k)} ${esc(x.t)}</div>`).join('') || '<span class="muted">—</span>'}</td></tr>`).join('')}
  </tbody></table></div></div>
  <div class="grid2" style="margin-top:12px"><div class="card"><h3>Engagement'ların tema dağılımı <small>FY bazında</small></h3><div class="scroll"><table class="t"><thead><tr><th>Etiket</th>${fys.map(y => `<th class="n">FY${String(y).slice(2)}</th>`).join('')}<th class="n">Toplam</th></tr></thead><tbody>
  ${keys.filter(k => grid[k]).map(k => `<tr><td>${esc(TAG_AD[k])}</td>${fys.map(y => `<td class="n">${grid[k][y] || ''}</td>`).join('')}<td class="n"><b>${sum(Object.values(grid[k]))}</b></td></tr>`).join('')}</tbody></table></div>
  <p class="src">Bir engagement birden fazla etiket alabilir (ör. "SAP ERP Internal Control Review" → Dijital + Yönetişim).</p></div>
  <div class="card"><h3>Sınıflandırılamayan engagement'lar <small>${bos} / ${S.creds.length}</small></h3>
  <p class="small muted">Bu adlarda tanınan bir anahtar kelime yok. Sık geçen kelimeleri js/yorum_kurallari.js'e eklerseniz etiketlenirler.</p>
  <div class="scroll" style="max-height:300px"><table class="t"><thead><tr><th>Engagement adı</th><th class="n">Adet</th></tr></thead><tbody>${Object.entries(bosAd).sort((a, b) => b[1] - a[1]).slice(0, 80).map(([k, n]) => `<tr><td class="small">${esc(k)}</td><td class="n">${n}</td></tr>`).join('') || '<tr><td colspan="2" class="muted">Hepsi sınıflandı.</td></tr>'}</tbody></table></div></div></div>`;
}
const stPill = st => ({onay: '<span class="pill p-akt">Onaylı</span>', otomatik: '<span class="pill p-akt">Otomatik</span>', inceleme: '<span class="pill p-ins">Onay bekliyor</span>', yok: '<span class="pill p-yok">Eşleşmedi</span>', isodisi: '<span class="pill p-yok">ISO dışı</span>'}[st]);
function bindDrop(dropId, inputId, cb) {
  const d = $('#' + dropId), inp = $('#' + inputId); if (!d) return;
  d.onclick = () => inp.click(); inp.onchange = () => { cb([...inp.files]); inp.value = ''; };
  d.ondragover = e => { e.preventDefault(); d.classList.add('over'); }; d.ondragleave = () => d.classList.remove('over');
  d.ondrop = e => { e.preventDefault(); d.classList.remove('over'); cb([...e.dataTransfer.files]); };
}
