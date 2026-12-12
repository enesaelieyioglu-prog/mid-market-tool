/* Mid Market Tool — 12k_odak.js
   ODAK PUANI: odaklanılacak firmaları ve sektörleri şeffaf bir formülle sıralar.
   Her ölçüt, aktif tanım + seçili liste içindeki firmalar arasında yüzdelik sıraya (0–100) çevrilir;
   odak puanı = Σ (ağırlık × ölçüt puanı) / Σ ağırlık. Verisi olmayan ölçüt 50 (nötr) sayılır ve satırda işaretlenir.
   Sektör puanı = sektördeki firmaların ortalama odak puanı; ayrıca en iyi %25'e giren firma sayısı gösterilir.
   Ağırlıklar bu bilgisayarda saklanır ('odakAgirlik'). */
'use strict';

const ODAK_OLCUT = [
  {k: 'buyukluk', ad: 'Büyüklük', acik: 'Net satış (USD)', v: 30},
  {k: 'buyume', ad: 'Büyüme', acik: 'Net satış yıllık bileşik büyüme, USD (baz → seçili yıl)', v: 25},
  {k: 'istihdam', ad: 'İstihdam artışı', acik: 'Çalışan sayısı değişimi (baz → seçili yıl)', v: 10},
  {k: 'ihracat', ad: 'İhracat yoğunluğu', acik: 'İhracat / net satış', v: 10},
  {k: 'karlilik', ad: 'Kârlılık', acik: 'FAVÖK marjı', v: 5},
  {k: 'ihtiyac', ad: 'İhtiyaç sinyali', acik: 'En güçlü ihtiyaç teması puanı (ESG, organizasyon, yönetişim, dönüşüm, ihracat)', v: 10},
  {k: 'eybosluk', ad: 'EY boşluğu', acik: 'EY ilişkisi yoksa 100, varsa 0 (credential yüklüyse anlamlıdır)', v: 10}
];
const ODAK = {w: null};
async function odakYukle() { ODAK.w = (await IDB.get('odakAgirlik')) || Object.fromEntries(ODAK_OLCUT.map(o => [o.k, o.v])); }
const odakYuzdelik = vals => { const s = vals.filter(v => v != null && isFinite(v)).sort((a, b) => a - b); const n = s.length;
  return v => { if (v == null || !isFinite(v) || !n) return null; let lo = 0, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (s[m] < v) lo = m + 1; else hi = m; } let e = lo; while (e < n && s[e] === v) e++; return n === 1 ? 100 : ((lo + e - 1) / 2) / (n - 1) * 100; }; };

function odakHesapla() {
  const y = S.ui.year, b = S.ui.base, n = y - b, k0 = usdKur(b), k1 = usdKur(y), SG = segments();
  const F = [];
  for (const f of S.firms.values()) { const r = f.by[y]; if (!r || !inList(r) || isHaric(f.id)) continue; const r0 = f.by[b];
    const ns1 = r.ns && k1 ? r.ns / k1 : null, ns0 = r0 && r0.ns && k0 ? r0.ns / k0 : null;
    const g = SG.get(f.id);
    F.push({f, r, ham: {
      buyukluk: ns1, buyume: n > 0 ? cagr(ns0, ns1, n) : null,
      istihdam: r0 && r0.emp > 0 && r.emp > 0 ? r.emp / r0.emp - 1 : null,
      ihracat: r.ihr != null && ns1 ? Math.min(1.5, r.ihr * 1e3 / ns1) : null,
      karlilik: r.favok != null && r.ns > 0 ? r.favok / r.ns : null,
      ihtiyac: g ? Math.max(...TEMALAR.map(t => (g[t] && g[t].s) || 0)) : null,
      eybosluk: S.creds.length ? (eyHas(f.id) ? 0 : 100) : null}}); }
  const P = Object.fromEntries(ODAK_OLCUT.map(o => [o.k, o.k === 'eybosluk' || o.k === 'ihtiyac' ? (v => v) : odakYuzdelik(F.map(x => x.ham[o.k]))]));
  const W = ODAK.w, wt = sum(ODAK_OLCUT.map(o => W[o.k] || 0)) || 1;
  for (const x of F) { x.p = {}; x.eksik = []; let t = 0;
    for (const o of ODAK_OLCUT) { let v = P[o.k](x.ham[o.k]); if (v == null) { v = 50; if (W[o.k]) x.eksik.push(o.ad); } x.p[o.k] = v; t += (W[o.k] || 0) * v; }
    x.puan = t / wt; }
  F.sort((a, c) => c.puan - a.puan);
  const esik = F.length ? F[Math.floor(F.length * 0.25)]?.puan ?? 0 : 0;
  const sek = {}; for (const x of F) { const k = x.f.eySek || 'Sınıflandırılmamış'; const a = sek[k] || (sek[k] = {k, n: 0, t: 0, ust: 0, ns: 0}); a.n++; a.t += x.puan; a.ns += x.r.ns || 0; if (x.puan >= esik) a.ust++; }
  const sektorler = Object.values(sek).map(a => Object.assign(a, {ort: a.t / a.n})).sort((a, c) => c.ort - a.ort);
  return {F, sektorler, esik, wt};
}

const ODAK_RENK = {buyukluk: '#23232C', buyume: '#2457A6', istihdam: '#0F6E8C', ihracat: '#C27C0E', karlilik: '#147A4A', ihtiyac: '#7A4FB5', eybosluk: '#B3261E'};
function renderOdak() {
  if (!ODAK.w) { odakYukle().then(render); return; }
  const {F, sektorler, wt} = odakHesapla(), W = ODAK.w, U = S.ui.odak || (S.ui.odak = {sek: ''});
  const L = F.filter(x => !U.sek || x.f.eySek === U.sek);
  const smx = Math.max(1, ...sektorler.map(s => s.ort));
  const katki = x => ODAK_OLCUT.map(o => { const w = (W[o.k] || 0) * x.p[o.k] / wt; return w > 0 ? `<i style="width:${w.toFixed(2)}%;background:${ODAK_RENK[o.k]}" title="${esc(o.ad)}: ${NF1.format(w)} puan"></i>` : ''; }).join('');
  $('#view').innerHTML = `<div class="page-head"><div><h2>Odak puanı</h2><p class="sub">Odaklanılacak firmaları ve sektörleri ağırlıklarını sizin belirlediğiniz bir formülle sıralar. Aktif tanım, yıl ve liste seçimine göre hesaplanır; ağırlığı değiştirince sıralama anında güncellenir.</p></div><button class="b" data-odakexcel>Excel'e aktar</button></div>
  <div class="odak-grid">
    <section class="card odak-agirlik" aria-label="Ağırlıklar">
      <h3>Ağırlıklar <small>toplam ${fmtN(wt)}</small></h3>
      ${ODAK_OLCUT.map(o => `<div class="odak-w"><div class="odak-w-ust"><span><i style="background:${ODAK_RENK[o.k]}"></i>${esc(o.ad)}</span><b>${fmtPct((W[o.k] || 0) / wt)}</b></div>
        <input type="range" min="0" max="50" step="1" value="${W[o.k] || 0}" data-odakw="${o.k}" aria-label="${esc(o.ad)} ağırlığı"><div class="tn-ipucu">${esc(o.acik)}</div></div>`).join('')}
      <div class="odak-formul">Odak puanı = Σ (ağırlık × ölçüt puanı) ÷ Σ ağırlık. Her ölçüt puanı, firmanın bu set içindeki yüzdelik sırasıdır (0–100). Eksik veri 50 sayılır.</div>
      <button class="b sm" data-odaksifirla>Varsayılan ağırlıklar</button>
    </section>
    <div class="odak-sag">
      <section class="card"><h3>Sektörler <small>ortalama odak puanı · ${sekSisAd()} · tıklayınca firmalar süzülür</small></h3>
        <div class="odak-sek">${sektorler.map(s => `<button class="odak-s ${U.sek === s.k ? 'on' : ''}" data-odaksek="${esc(s.k)}"><span class="odak-s-ad">${esc(s.k)}</span><span class="odak-s-b"><i style="width:${(s.ort / smx * 100).toFixed(1)}%"></i></span><b>${NF1.format(s.ort)}</b><span class="odak-s-n">${fmtN(s.n)} firma · ${fmtN(s.ust)} en iyi %25'te</span></button>`).join('')}</div>
      </section>
      <section class="card"><h3>Firmalar <small>${U.sek ? esc(U.sek) + ' · ' : ''}${fmtN(L.length)} firma · çubuk = ölçütlerin puana katkısı</small>${U.sek ? ` <button class="b sm" data-odaksek="${esc(U.sek)}">Tüm sektörler</button>` : ''}</h3>
        <div class="scroll" style="max-height:620px"><table class="t"><thead><tr><th class="n">#</th><th>Firma</th><th>${sekSisAd()}</th><th class="n">Net satış</th><th style="min-width:220px">Odak puanı</th></tr></thead><tbody>
        ${L.slice(0, 300).map((x, i) => `<tr class="click" data-fid="${esc(x.f.id)}"><td class="n muted">${i + 1}</td><td><div class="ilg-ad">${esc(x.f.name)}</div><div class="src">${esc(x.f.il || '')}${x.eksik.length ? ' · eksik: ' + esc(x.eksik.join(', ')) : ''}</div></td><td class="small">${esc(x.f.eySek || '')}</td><td class="n">${fmtTL(x.r.ns)}</td><td><div class="odak-p"><span class="odak-katki">${katki(x)}</span><b>${NF1.format(x.puan)}</b></div></td></tr>`).join('')}
        </tbody></table></div></section>
    </div>
  </div>`;
}
document.addEventListener('input', e => { const k = e.target.dataset.odakw; if (!k) return; ODAK.w[k] = +e.target.value; clearTimeout(ODAK.t); ODAK.t = setTimeout(() => { IDB.set('odakAgirlik', ODAK.w); const sy = window.scrollY; render(); window.scrollTo(0, sy); const el = $(`[data-odakw="${k}"]`); if (el) el.focus(); }, 120); });
document.addEventListener('click', async e => { const q = s => e.target.closest(s); let el;
  if ((el = q('[data-odaksek]'))) { const U = S.ui.odak; U.sek = U.sek === el.dataset.odaksek ? '' : el.dataset.odaksek; render(); return; }
  if (q('[data-odaksifirla]')) { ODAK.w = Object.fromEntries(ODAK_OLCUT.map(o => [o.k, o.v])); await IDB.set('odakAgirlik', ODAK.w); render(); return; }
  if (q('[data-odakexcel]')) { const {F, sektorler} = odakHesapla();
    xlsxOut(`odak_puani_${today()}.xlsx`, [['Firmalar', F.map((x, i) => Object.assign({'Sıra': i + 1, 'Firma': x.f.name, 'İl': x.f.il || '', [sekSisAd()]: x.f.eySek || '', 'Net satış (TL)': x.r.ns, 'Odak puanı': +x.puan.toFixed(1)},
      Object.fromEntries(ODAK_OLCUT.map(o => [o.ad + ' (0-100)', +x.p[o.k].toFixed(1)])), {'Eksik veri': x.eksik.join(', ')}))],
      ['Sektörler', sektorler.map(s => ({[sekSisAd()]: s.k, 'Firma': s.n, 'Ortalama odak puanı': +s.ort.toFixed(1), 'En iyi %25 içindeki firma': s.ust}))],
      ['Ağırlıklar', ODAK_OLCUT.map(o => ({'Ölçüt': o.ad, 'Açıklama': o.acik, 'Ağırlık': ODAK.w[o.k] || 0}))]]); }
});
