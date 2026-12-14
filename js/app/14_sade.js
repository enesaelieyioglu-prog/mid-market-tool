/* =========================================================================
   SADE SÜRÜM — sade.html bu dosyayı yükler (index.html yüklemez).
   Aynı veri, aynı hesaplar, aynı ayarlar (IndexedDB ortak); yalnızca daha az ekran:
   Pano · Firmalar · Odak listesi · İl görünümü · Veri ve katmanlar.
   ========================================================================= */
const SADE = true;
S.ui.tab = 'pano';
document.body.classList.add('sade');

function sadeSektorler() {
  const y = S.ui.year, b = S.ui.base, n = y - b, k0 = usdKur(b), k1 = usdKur(y), m = new Map();
  for (const f of S.firms.values()) { const r = f.by[y]; if (!r || !inList(r) || isHaric(f.id)) continue;
    const k = f.eySek; if (!k || k === '—' || k === 'Sınıflandırılmamış') continue;
    const a = m.get(k) || {k, n: 0, ns: 0, u0: 0, u1: 0, same: 0, buy: 0}; m.set(k, a); a.n++; a.ns += r.ns || 0;
    const r0 = f.by[b]; if (n > 0 && r0 && r0.ns > 0 && r.ns > 0 && k0 && k1) { const u0 = r0.ns / k0, u1 = r.ns / k1; a.u0 += u0; a.u1 += u1; a.same++; if (u1 > u0) a.buy++; } }
  return [...m.values()].filter(a => a.n >= 5).map(a => Object.assign(a, {g: a.u0 > 0 && n > 0 ? Math.pow(a.u1 / a.u0, 1 / n) - 1 : null, pay: a.same ? a.buy / a.same : null}))
    .sort((p, q) => (q.g ?? -9) - (p.g ?? -9));
}
function sadeTemalar() {
  const y = S.ui.year, SG = segments(), say = Object.fromEntries(TEMALAR.map(t => [t, 0])); let N = 0;
  for (const f of S.firms.values()) { const r = f.by[y]; if (!r || !inList(r) || isHaric(f.id)) continue; N++; const g = SG.get(f.id); if (!g) continue;
    for (const t of TEMALAR) if (g[t] && g[t].s >= IHTIYAC.GUCLU) say[t]++; }
  return {N, say};
}
function renderPano() {
  if (!ODAK.w) { odakYukle().then(render); return; }
  const y = S.ui.year, b = S.ui.base, k1 = usdKur(y), k0 = usdKur(b);
  const rows = []; for (const f of S.firms.values()) { const r = f.by[y]; if (r && inList(r) && !isHaric(f.id)) rows.push({f, r}); }
  const ns = sum(rows.map(x => x.r.ns || 0)), emp = sum(rows.map(x => x.r.emp || 0));
  const gs = rows.map(({f, r}) => { const r0 = f.by[b]; return r0 && r0.ns > 0 && r.ns > 0 && k0 && k1 && y > b ? Math.pow((r.ns / k1) / (r0.ns / k0), 1 / (y - b)) - 1 : null; }).filter(v => v != null).sort((p, q) => p - q);
  const medG = gs.length ? gs[Math.floor(gs.length / 2)] : null;
  const SK = sadeSektorler(), smx = Math.max(0.01, ...SK.map(s => Math.abs(s.g || 0)));
  const {N, say} = sadeTemalar(), tmx = Math.max(1, ...Object.values(say));
  const {F} = odakHesapla(), top = F.slice(0, 12);
  const tn = (typeof TN !== 'undefined' && TN.aktif) ? (TN.liste.find(t => t.id === TN.aktif) || {}).ad : null;
  const eyN = S.creds.length ? rows.filter(x => eyHas(x.f.id)).length : null;
  const yuzde = v => v == null ? '–' : (v > 0 ? '+' : '') + NF1.format(v * 100) + '%';
  $('#view').innerHTML = `<div class="sp-hero"><div><div class="sp-ust">${esc(tn || 'Tüm firmalar')} · ${y}</div><h1>Mid market görünümü</h1>
     <p>Tanımı, yılı ve kapsamı üst çubuktan değiştirin; bütün rakamlar ona göre yeniden hesaplanır.</p></div>
     <div class="sp-hero-b"><button class="b" data-go="tanim">Mid market tanımı</button><button class="b yel" data-go="firmalar">Firma listesi ${IC.ok}</button></div></div>
  <div class="sp-kpi">
    <div><b>${fmtN(rows.length)}</b><span>firma</span></div>
    <div><b>${k1 ? fmtUSD(ns / k1 / 1e3) : fmtTL(ns)}</b><span>toplam net satış ${k1 ? '· ' + fmtTL(ns) : ''}</span></div>
    <div><b>${yuzde(medG)}</b><span>medyan yıllık büyüme, USD (${b}→${y})</span></div>
    <div><b>${eyN == null ? fmtN(emp) : fmtN(eyN)}</b><span>${eyN == null ? 'çalışan (açıklayanlar)' : 'firmada EY ilişkisi var'}</span></div>
  </div>
  ${statuPaneli()}
  ${turkiyePayiKarti()}
  <div class="sp-grid">
    <section class="sp-kart"><header><h2>Büyüyen sektörler</h2><span>USD bazında yıllık büyüme, aynı firmalar · tıklayınca firmalar açılır</span></header>
      <div class="sp-sek">${SK.filter(s => s.g != null).slice(0, 9).map(s => `<button class="sp-s" data-sadesek="${esc(s.k)}"><span class="sp-s-ad">${esc(s.k)}<i>${fmtN(s.n)} firma${s.pay != null ? ' · %' + Math.round(s.pay * 100) + ' büyüdü' : ''}</i></span>
        <span class="sp-s-bar"><i class="${(s.g || 0) < 0 ? 'neg' : ''}" style="width:${(Math.abs(s.g || 0) / smx * 100).toFixed(1)}%"></i></span><b class="${(s.g || 0) < 0 ? 'neg' : ''}">${yuzde(s.g)}</b></button>`).join('') || '<p class="muted">Bu seçimde sektör yok.</p>'}</div></section>
    <section class="sp-kart"><header><h2>İhtiyaç sinyalleri</h2><span>güçlü sinyal veren firma sayısı · ${fmtN(N)} firma içinde</span></header>
      <div class="sp-tema">${TEMALAR.map(t => `<div class="sp-t"><span>${esc(IHTIYAC[t].ad)}${t === 'yonetisim' && !say[t] ? '<i class="sp-ip">kuruluş yılı girilince hesaplanır</i>' : ''}</span><span class="sp-s-bar"><i style="width:${(say[t] / tmx * 100).toFixed(1)}%"></i></span><b>${fmtN(say[t])}</b></div>`).join('')}</div>
      <p class="sp-not">Sinyaller kamuya açık verilerden kurallarla hesaplanır (js/kurallar.js): sektör, ihracat, çalışan, büyüme, kârlılık.</p></section>
  </div>
  <section class="sp-kart"><header><h2>Öne çıkan firmalar</h2><span>odak puanına göre ilk 12 · satıra tıklayınca firma kartı açılır</span><button class="b sm" data-go="odak">Tüm liste ${IC.ok}</button></header>
    <table class="t sp-t-tab"><thead><tr><th>#</th><th>Firma</th><th>Sektör</th><th class="n">Net satış ${y}</th><th class="n">Büyüme (USD)</th><th class="n">Odak puanı</th></tr></thead><tbody>
    ${top.map((x, i) => `<tr class="click" data-fid="${esc(x.f.id)}"><td class="muted">${i + 1}</td><td><b>${esc(x.f.name)}</b><div class="src">${esc(x.f.il || '')}</div></td><td class="small">${esc(x.r.l === 2 && x.f.tur ? x.f.tur : x.f.eySek || '')}</td>
      <td class="n">${fmtTL(x.r.ns)}</td><td class="n">${yuzde(x.ham.buyume)}</td><td class="n"><span class="sp-puan">${NF1.format(x.puan)}</span></td></tr>`).join('')}</tbody></table></section>
  <p class="sp-alt">Daha fazla analiz (Fırsatlar, Büyüme alanları, Denetçiler, EY credential eşleştirme…) için <a href="index.html">kapsamlı sürüm</a>. İki sürüm aynı veriyi ve ayarları kullanır.</p>`;
}
VIEWS.pano = renderPano;
document.addEventListener('click', e => {
  const s = e.target.closest('[data-sadesek]'); if (!s) return;
  S.ui.fsk = ['e:' + s.dataset.sadesek]; S.ui.sMin = S.ui.sMax = ''; S.ui.tab = 'firmalar'; render(); window.scrollTo(0, 0);
});
