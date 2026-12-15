/* =========================================================================
   FİRMA SEÇİCİ — Firmalar sayfası için
   - Sektör seçici: hizmet türleri (otel, hastane, bilişim…), İSO sanayi sektörleri (ISIC)
     ve EY / Turquality sektörleri tek panelde, aranabilir, çoklu seçim (S.ui.fsk)
   - Sıra aralığı: birleşik sıra (1–500 İSO 500, 501–1000 İkinci 500; 1000 üstü diğer listeler)
   - Excel: görünen (filtrelenmiş) ya da seçili firmaların tüm yıllardaki verisi
   ========================================================================= */
const FSK_GRUP = [
  {k: 'h', ad: 'Hizmet ve diğer listeler', acik: 'Otel, hastane, bilişim, ticaret… (İSO dışı kaynaklar)'},
  {k: 'i', ad: 'Sanayi sektörleri (İSO)', acik: 'İSO 500 / İkinci 500, ISIC sektör adlarıyla'},
  {k: 'e', ad: 'EY / Turquality sektörleri', acik: 'Üst çubuktaki sektör sistemine göre'}
];
const fskHizmet = f => { const ys = Object.keys(f.by); const r = f.by[ys[ys.length - 1]]; return r && r.l === 2; };
function fskAnahtarlar(f) {
  const k = [];
  if (fskHizmet(f)) k.push('h:' + (f.tur || 'Diğer hizmet')); else if (f.isic && f.isic !== '—') k.push('i:' + f.isic);
  if (f.eySek) k.push('e:' + f.eySek);
  return k;
}
const fskSet = () => new Set(Array.isArray(S.ui.fsk) ? S.ui.fsk : []);
function fskUygun(f) { const s = fskSet(); if (!s.size) return true; return fskAnahtarlar(f).some(k => s.has(k)); }
function sirUygun(r) {
  const a = +S.ui.sMin || 0, b = +S.ui.sMax || 0; if (!a && !b) return true;
  return r.cr != null && (!a || r.cr >= a) && (!b || r.cr <= b);
}
const fskAd = k => k.slice(2);

function fskSecenekler() { // görünen yıl + liste/kapsam/tanım evreninde, sektör seçimi hariç diğer filtrelerden bağımsız sayım
  const y = S.ui.year, say = new Map();
  for (const f of S.firms.values()) { const r = f.by[y]; if (!r || !inList(r)) continue; for (const k of fskAnahtarlar(f)) say.set(k, (say.get(k) || 0) + 1); }
  return FSK_GRUP.map(g => ({...g, ogeler: [...say].filter(([k]) => k[0] === g.k).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr'))}));
}
function sektorSecici() {
  const s = fskSet(), G = fskSecenekler();
  const etiket = !s.size ? 'Tüm sektörler' : s.size === 1 ? fskAd([...s][0]) : `${s.size} sektör seçili`;
  return `<details class="fsk" ${S.ui.fskAcik ? 'open' : ''}><summary><span class="fsk-l">Sektör</span><span class="fsk-v">${esc(etiket)}</span><span class="fsk-c">▾</span></summary>
   <div class="fsk-p"><div class="fsk-ust"><input type="search" data-fskara placeholder="Sektör ara: otel, gıda, hastane…" autocomplete="off">
     <button class="b sm" data-fskhepsi="">Temizle</button></div>
    <div class="fsk-gr">${G.map(g => `<section class="fsk-g"><header><b>${esc(g.ad)}</b><span>${esc(g.k === 'e' ? sekSisAd() : g.acik)}</span>
      ${g.ogeler.length ? `<button class="lnk" data-fskhepsi="${g.k}">grubun tümü</button>` : ''}</header>
      ${g.ogeler.map(([k, n]) => `<label class="fsk-o" data-fsko="${esc(trl(fskAd(k)))}"><input type="checkbox" data-fsk="${esc(k)}" ${s.has(k) ? 'checked' : ''}><span>${esc(fskAd(k))}</span><i>${n}</i></label>`).join('') || '<p class="muted small">Bu evrende kayıt yok.</p>'}</section>`).join('')}</div></div></details>`;
}
function sektorCipleri() {
  const s = fskSet(); const a = +S.ui.sMin || 0, b = +S.ui.sMax || 0;
  const c = [...s].map(k => `<button class="cip" data-fskx="${esc(k)}" title="Kaldır">${esc(fskAd(k))} <b>×</b></button>`);
  if (a || b) c.push(`<button class="cip" data-srng="" title="Kaldır">Sıra ${a || 1}–${b || '…'} <b>×</b></button>`);
  return c.length ? `<div class="cipler">${c.join('')}<button class="lnk" data-fsktum>Tüm filtreleri temizle</button></div>` : '';
}
function siraSecici() {
  const a = S.ui.sMin || '', b = S.ui.sMax || '';
  const on = (x, z) => String(a) === String(x) && String(b) === String(z) ? ' on' : '';
  return `<div class="srng"><span class="fsk-l">Sıra aralığı</span><div class="srng-r"><div class="srng-i"><input type="number" min="1" data-ui="sMin" value="${esc(a)}" placeholder="1"><span>–</span><input type="number" min="1" data-ui="sMax" value="${esc(b)}" placeholder="son"></div>
   <div class="srng-h"><button class="${on(1, 500)}" data-srng="1|500">1–500</button><button class="${on(501, 1000)}" data-srng="501|1000">501–1000</button><button class="${on(1, 1000)}" data-srng="1|1000">1–1000</button><button class="${on('', '')}" data-srng="">Tümü</button></div></div></div>`;
}
function firmaOzet(rows) {
  const ns = rows.reduce((t, x) => t + (x.r.ns || 0), 0), emp = rows.reduce((t, x) => t + (x.r.emp || 0), 0);
  const gs = rows.map(x => x.g).filter(v => v != null && isFinite(v)).sort((p, q) => p - q), med = gs.length ? gs[Math.floor(gs.length / 2)] : null;
  const hz = rows.filter(x => x.r.l === 2).length, k1 = usdKur(S.ui.year);
  return `<div class="kpis fo-k"><div class="kpi hl"><div class="l">Firma</div><div class="v">${fmtN(rows.length)}</div><div class="d">${fmtN(rows.length - hz)} İSO · ${fmtN(hz)} diğer liste</div></div>
   <div class="kpi"><div class="l">Toplam net satış ${S.ui.year}</div><div class="v">${fmtTL(ns)}</div><div class="d">${k1 ? '≈ ' + fmtUSD(ns / k1 / 1e3) : ''}</div></div>
   <div class="kpi"><div class="l">Medyan büyüme</div><div class="v">${fmtP(med)}</div><div class="d">YBBO ${S.ui.base}→${S.ui.year}, nominal TL</div></div>
   <div class="kpi"><div class="l">Toplam çalışan</div><div class="v">${fmtN(emp)}</div><div class="d">açıklayan firmalar</div></div></div>`;
}

// ---------- Excel: tüm veri ----------
const FX_ALAN = [['cr', 'Sıra'], ['ns', 'Net satış (TL)'], ['ps', 'Üretimden satış (TL)'], ['bkd', 'Brüt katma değer (TL)'], ['favok', 'FAVÖK (TL)'], ['vok', 'Vergi öncesi kâr (TL)'],
  ['akt', 'Aktif (TL)'], ['oz', 'Özkaynak (TL)'], ['ihr', 'İhracat (bin $)'], ['emp', 'Çalışan'], ['kamu', 'Kamu payı %'], ['yab', 'Yabancı payı %'], ['halka', 'Halka açık pay %']];
const FX_HAR = [['ciro', 'Ciro (TL)'], ['ciroOnceki', 'Önceki yıl ciro (TL)'], ['favok', 'FAVÖK (TL)'], ['esas_faaliyet_kari', 'Esas faaliyet kârı (TL)'], ['kar', 'Vergi öncesi kâr (TL)'],
  ['net_kar', 'Net kâr (TL)'], ['aktif', 'Aktif (TL)'], ['ozkaynak', 'Özkaynak (TL)'], ['calisan', 'Çalışan'], ['ihr', 'İhracat'], ['sira', 'Listedeki sıra']];
function firmaExcel() {
  const secili = S.sel.size > 0, rows = secili ? [...S.sel].map(id => S.firms.get(id)).filter(Boolean).map(f => ({f, r: f.by[S.ui.year] || f.by[Object.keys(f.by).pop()]})) : sortRows(firmRows(), 'firm', FIRMA_G);
  if (!rows.length) { toast('Aktarılacak firma yok.'); return; }
  const ys = S.years, SG = segments(), dnV = typeof dnFirma === 'function';
  const temaAd = t => (IHTIYAC[t] && IHTIYAC[t].ad) || t;
  const A = [], B = [], C = [];
  for (const {f, r} of rows) {
    const g = SG.get(f.id), d = dnV ? dnFirma(f.id) : null, dr = d && d.r, st = sirketStatu(f, S.ui.year);
    const o = {'Firma': f.name, 'Eski unvanlar': f.names.slice(0, -1).join(' | '), 'İl': f.il || '', 'İlçe': f.ilce || '', 'Liste': LISTNAME[r.l] || '', [`Sıra ${S.ui.year}`]: r.cr,
      'Kapsam': r.hz || r.l === 2 ? 'Hizmet / diğer' : 'Sanayi', 'Hizmet türü': fskHizmet(f) ? (f.tur || '') : '', 'Sektör (ISIC)': f.isic || '', 'NACE': f.nace || '',
      'EY sektörü': f.eySekEY || f.eySek || '', 'EY alt sektör': f.eyAltEY || f.eyAlt || '', 'Turquality sektörü': f.tqSek || '', 'Sahiplik': f.own || '', 'Halka açık': st.halka ? 'Evet' : 'Hayır', 'Halka açıklık kaynağı': st.halka || '', 'Bağımsız denetim (tahmini)': ST_KISA[st.den], 'Denetim gerekçesi': st.neden,
      'Oda': f.oda || '', 'Web': f.web || '', 'Denetçi': dr ? dr.denetci || '' : '', 'Denetçi grubu': dr ? dr.denetci_grup || '' : '', 'EY durumu': eyStatus(f.id),
      'En güçlü ihtiyaç': g && g.best ? temaAd(g.best) : '', 'İhtiyaç puanı': g && g.best ? g[g.best].s : null};
    for (const y of ys) { const q = f.by[y]; o[`Net satış ${y}`] = q ? q.ns : null; o[`Sıra ${y} `] = q ? q.cr : null; o[`Çalışan ${y}`] = q ? q.emp : null; o[`İhracat ${y} (bin $)`] = q ? q.ihr : null; o[`FAVÖK ${y}`] = q ? q.favok : null; }
    A.push(o);
    for (const y of ys) { const q = f.by[y]; if (!q) continue; const l = {'Firma': f.name, 'Yıl': y, 'Liste': LISTNAME[q.l] || '', 'Unvan (o yıl)': q.nm || f.name};
      for (const [k, ad] of FX_ALAN) l[ad] = q[k] ?? null; B.push(l); }
    for (const k of (f.harici || [])) for (const [y, v] of Object.entries(k.yillar || {})) { const l = {'Firma': f.name, 'Kaynak': k.kaynak || '', 'Kaynaktaki ad': k.ad || '', 'Yıl': +y};
      for (const [kk, ad] of FX_HAR) l[ad] = v[kk] ?? null; C.push(l); }
  }
  const sh = [['Firmalar', A], ['Yıllık veri', B]]; if (C.length) sh.push(['Diğer kaynaklar', C]);
  sh.push(['Filtreler', [{'Alan': 'Kaynak', 'Değer': secili ? `${rows.length} seçili firma` : 'Firmalar sayfasındaki görünen liste'}, {'Alan': 'Yıl / baz', 'Değer': `${S.ui.year} / ${S.ui.base}`},
    {'Alan': 'Sektörler', 'Değer': [...fskSet()].map(fskAd).join(', ') || 'Tümü'}, {'Alan': 'Şirket türü', 'Değer': S.ui.statu ? ({halka: 'Halka açık', tabi: 'Denetime tabi, halka açık değil', tabiMuh: 'Muhtemelen denetime tabi', tabiKesin: 'Kesin denetime tabi, halka açık değil', diger: 'Diğer'})[S.ui.statu] : 'Tümü'}, {'Alan': 'Denetim eşikleri', 'Değer': 'aktif 500 mn TL, net satış 1 mlr TL, çalışan 150 · ' + DENETIM_ESIK.kaynak}, {'Alan': 'Sıra aralığı', 'Değer': (S.ui.sMin || S.ui.sMax) ? `${S.ui.sMin || 1}–${S.ui.sMax || 'son'}` : 'Tümü'},
    {'Alan': 'Tarih', 'Değer': today()}]]);
  xlsxOut(`MidMarket_firmalar_${today()}.xlsx`, sh);
  toast(`${rows.length} firma Excel'e aktarıldı (${B.length} yıllık satır${C.length ? ', ' + C.length + ' diğer kaynak satırı' : ''}).`);
}

// ---------- olaylar ----------
document.addEventListener('click', e => {
  const t = e.target;
  const fsk = document.querySelector('details.fsk');
  if (fsk && fsk.open && !t.closest('details.fsk')) { fsk.open = false; S.ui.fskAcik = false; }
  if (t.closest('details.fsk > summary')) { setTimeout(() => { const d = document.querySelector('details.fsk'); S.ui.fskAcik = !!(d && d.open); if (d && d.open) { const i = d.querySelector('[data-fskara]'); i && i.focus(); } }, 0); return; }
  const h = t.closest('[data-fskhepsi]'); if (h) { e.preventDefault(); const g = h.dataset.fskhepsi; if (!g) S.ui.fsk = [];
    else { const vis = [...document.querySelectorAll(`details.fsk [data-fsk^="${g}:"]`)].filter(i => i.closest('label').style.display !== 'none').map(i => i.dataset.fsk); S.ui.fsk = [...new Set([...fskSet(), ...vis])]; }
    S.ui.fskAcik = true; render(); return; }
  const x = t.closest('[data-fskx]'); if (x) { S.ui.fsk = [...fskSet()].filter(k => k !== x.dataset.fskx); render(); return; }
  const sr = t.closest('[data-srng]'); if (sr) { const [a, b] = (sr.dataset.srng || '|').split('|'); S.ui.sMin = a || ''; S.ui.sMax = b || ''; render(); return; }
  if (t.closest('[data-fsktum]')) { S.ui.fsk = []; S.ui.sMin = S.ui.sMax = ''; S.ui.q = ''; S.ui.fil = S.ui.fes = S.ui.fal = S.ui.fbg = S.ui.fof = S.ui.fey = S.ui.fsec = ''; render(); return; }
  if (t.closest('[data-fxl]')) { e.preventDefault(); firmaExcel(); return; }
});
document.addEventListener('change', e => {
  const k = e.target.dataset && e.target.dataset.fsk; if (!k) return;
  const s = fskSet(); e.target.checked ? s.add(k) : s.delete(k); S.ui.fsk = [...s]; S.ui.fskAcik = true;
  const ara = document.querySelector('[data-fskara]'), q = ara ? ara.value : '';
  render(); const i = document.querySelector('[data-fskara]'); if (i && q) { i.value = q; i.dispatchEvent(new Event('input', {bubbles: true})); }
});
document.addEventListener('input', e => {
  if (!e.target.hasAttribute || !e.target.hasAttribute('data-fskara')) return;
  const q = trl(e.target.value.trim());
  for (const l of document.querySelectorAll('details.fsk .fsk-o')) l.style.display = !q || l.dataset.fsko.includes(q) ? '' : 'none';
  for (const g of document.querySelectorAll('details.fsk .fsk-g')) g.style.display = [...g.querySelectorAll('.fsk-o')].some(l => l.style.display !== 'none') || !q ? '' : 'none';
});
