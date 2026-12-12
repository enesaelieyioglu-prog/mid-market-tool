/* EY Opportunities — 08_duzenleme_grafikler.js
   Elle düzenleme ve tasnif ayarları, SVG grafik çizicileri (CH), sektör metrikleri.
   Bu dosya js/app/ altındaki parçalardan biridir; parçalar index.html'deki sırayla yüklenir ve ortak değişkenleri paylaşır. */
'use strict';
// =========================================================================
// ELLE DÜZENLEME: firma bazında değişiklikler ve tasnif ayarları
// =========================================================================
const SEKTOR_BASE = JSON.parse(JSON.stringify(SEKTOR));
function applyAyar() {
  const B = JSON.parse(JSON.stringify(SEKTOR_BASE)), A = S.ayar || {};
  SEKTOR.liderler = A.liderler ? {...B.liderler, ...Object.fromEntries(Object.entries(A.liderler).map(([k, v]) => [yeniSek(k), v]))} : B.liderler;
  for (const k of A.sekSil || []) delete SEKTOR.liderler[k];
  SEKTOR.nace = {...B.nace, ...Object.fromEntries(Object.entries(A.nace || {}).map(([k, v]) => [k, [yeniSek(v[0]), v[1]]]))};
  SEKTOR.isicKural = B.isicKural; SEKTOR.isimKural = B.isimKural;
  bolgeUygula();
  SEKTOR.cekirdek = A.cekirdek ? JSON.parse(JSON.stringify(A.cekirdek)) : B.cekirdek;
  SEKTOR.ofis = {varsayilanBolge: {...B.ofis.varsayilanBolge, ...((A.ofis || {}).varsayilanBolge || {})}, ilIstisna: {...B.ofis.ilIstisna, ...((A.ofis || {}).ilIstisna || {})}};
}
const ofisListesi = () => [...new Set([...Object.values(SEKTOR.ofis.varsayilanBolge), ...Object.values(SEKTOR.ofis.ilIstisna), ...((S.ayar.ofisler) || [])])].sort((a, b) => a.localeCompare(b, 'tr'));
const sektorListesi = () => Object.keys(SEKTOR.liderler).filter(k => k !== 'Kamu Sektörü');
const partnerAyar = () => Array.isArray(S.ayar.partnerler) ? S.ayar.partnerler : (SEKTOR_BASE.partnerler || []);
const partnerListesi = () => [...new Set([...partnerAyar(), ...S.creds.map(r => r.partner).filter(Boolean), ...Object.values(S.ov).map(o => o.partner).filter(Boolean)])].sort((a, b) => a.localeCompare(b, 'tr'));
const yeniSek = s => ((SEKTOR_BASE.eskiAdlar || {})[s]) || s;
function applyOv(f) {
  const o = S.ov[f.id]; f.eyKayOrj = f.eyKay;
  if (!o) return;
  if (o.sek) { o.sek = yeniSek(o.sek); const auto = f.eySek; f.eySek = o.sek; f.eyAlt = o.alt != null ? o.alt : (o.sek === auto ? f.eyAlt : ''); f.eyLider = SEKTOR.liderler[o.sek] || ''; f.eyKay = 'Elle düzenlendi'; }
  if (o.ofis) f.ofis = o.ofis;
  if (o.bolgeG) f.bolgeG = o.bolgeG;
  if (o.il) f.ilKay = 'Elle düzeltildi';
}
async function saveOv(fid, patch) {
  const eski = {...(S.ov[fid] || {})};
  const o = Object.assign({}, S.ov[fid] || {}, patch);
  for (const k of Object.keys(o)) if (o[k] === '' || o[k] == null || o[k] === false) delete o[k];
  delete o.at;
  for (const k of new Set([...Object.keys(eski), ...Object.keys(o)])) if (k !== 'at') logChange('ov', fid, k, eski[k] ?? null, o[k] ?? null);
  if (Object.keys(o).length) { o.at = new Date().toISOString(); S.ov[fid] = o; } else delete S.ov[fid];
  await IDB.set('ov', S.ov);
}
async function saveAyar() { ayarLog(); await IDB.set('ayar', S.ayar); applyAyar(); buildModel(); recomputeMatches(); }
function ayarLog() { const prev = S._ayarPrev || {}; for (const k of new Set([...Object.keys(prev), ...Object.keys(S.ayar)])) logChange('ayar', k, '', prev[k] ?? null, S.ayar[k] ?? null); S._ayarPrev = JSON.parse(JSON.stringify(S.ayar)); }
function rebuildFirm(fid) { buildModel(); recomputeMatches(); }

// =========================================================================
// SVG GRAFİKLER (bağımsız, EY renkleri)
// =========================================================================
const PAL = ['#FFE600', '#161D23', '#747480', '#2457A6', '#168A52', '#B26A00', '#B3261E', '#9FA0AD', '#5B7DB1', '#C9B800'];
const CH = {
  // yatay çubuk: items [{l, v, sub, c}]
  hbar(items, o = {}) {
    const W = o.w || 520, bh = o.bh || 22, gap = 6, lw = o.lw || 190, n = items.length, H = n * (bh + gap) + 6;
    const vals = items.map(i => i.v || 0), mx = Math.max(o.max || 0, ...vals.map(Math.abs), 1e-9), mn = Math.min(0, ...vals);
    const x0 = lw + (mn < 0 ? (W - lw - 70) * (-mn / (mx - mn)) : 0), sc = (W - lw - 70) / (mx - (mn < 0 ? mn : 0));
    return `<svg class="ch" viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${W}px">${items.map((it, i) => { const y = 3 + i * (bh + gap), v = it.v || 0, w = Math.abs(v) * sc, x = v >= 0 ? x0 : x0 - w;
      return `<g ${it.attr || ''}><title>${esc(it.l)}: ${esc((o.fmt || fmtN)(v))}${it.sub ? ' · ' + esc(it.sub) : ''}</title><text x="${lw - 6}" y="${y + bh / 2 + 4}" text-anchor="end" class="chl">${esc(it.l.length > 30 ? it.l.slice(0, 29) + '…' : it.l)}</text>
      <rect x="${x}" y="${y}" width="${Math.max(1, w)}" height="${bh}" rx="3" fill="${it.c || (v < 0 ? '#B3261E' : o.c || '#161D23')}"/><text x="${v >= 0 ? x + w + 5 : x0 + 5}" y="${y + bh / 2 + 4}" text-anchor="start" class="chv">${esc((o.fmt || fmtN)(v))}</text></g>`; }).join('')}
      ${mn < 0 ? `<line x1="${x0}" x2="${x0}" y1="0" y2="${H}" stroke="#9FA0AD"/>` : ''}</svg>`;
  },
  // dikey (yığılmış) sütun: cats [..], series [{n, v:[..], c}]
  vbar(cats, series, o = {}) {
    const W = o.w || 560, H = o.h || 240, L = 44, Bm = 34, T = 10, iw = W - L - 10, ih = H - T - Bm;
    const tot = cats.map((_, i) => series.reduce((s, se) => s + (se.v[i] || 0), 0)), mx = Math.max(...tot, 1e-9);
    const bw = iw / cats.length * 0.62, ticks = [0, 0.25, 0.5, 0.75, 1];
    return `<svg class="ch" viewBox="0 0 ${W} ${H + (series.length > 1 ? 22 : 0)}" style="width:100%;max-width:${W}px">
      ${ticks.map(t => `<line x1="${L}" x2="${W - 10}" y1="${T + ih * (1 - t)}" y2="${T + ih * (1 - t)}" stroke="#ececf1"/><text x="${L - 6}" y="${T + ih * (1 - t) + 4}" text-anchor="end" class="cht">${esc((o.fmt || fmtN)(mx * t))}</text>`).join('')}
      ${cats.map((c, i) => { let acc = 0; const x = L + iw / cats.length * (i + 0.19);
        return series.map((se, j) => { const v = se.v[i] || 0, h = v / mx * ih, y = T + ih - (acc + v) / mx * ih; acc += v;
          return v ? `<rect x="${x}" y="${y}" width="${bw}" height="${Math.max(0, h)}" fill="${se.c || PAL[j % PAL.length]}"><title>${esc(c)} · ${esc(se.n)}: ${esc((o.fmt || fmtN)(v))}</title></rect>` : ''; }).join('')
          + `<text x="${x + bw / 2}" y="${H - Bm + 14}" text-anchor="middle" class="cht">${esc(c)}</text>${o.top !== false ? `<text x="${x + bw / 2}" y="${T + ih - tot[i] / mx * ih - 4}" text-anchor="middle" class="chv">${esc((o.fmt || fmtN)(tot[i]))}</text>` : ''}`; }).join('')}
      ${series.length > 1 ? `<g transform="translate(${L},${H + 4})">${series.map((se, j) => `<rect x="${j * 130}" y="2" width="10" height="10" fill="${se.c || PAL[j % PAL.length]}"/><text x="${j * 130 + 14}" y="11" class="cht">${esc(se.n.length > 20 ? se.n.slice(0, 19) + '…' : se.n)}</text>`).join('')}</g>` : ''}</svg>`;
  },
  // çizgi: cats, series [{n, v:[..], c}]
  line(cats, series, o = {}) {
    const W = o.w || 560, H = o.h || 220, L = 48, T = 12, Bm = 28, iw = W - L - 16, ih = H - T - Bm;
    const all = series.flatMap(s => s.v.filter(v => v != null)), mx = Math.max(...all, 1e-9), mn = Math.min(0, ...all);
    const X = i => L + (cats.length > 1 ? iw * i / (cats.length - 1) : iw / 2), Y = v => T + ih - (v - mn) / (mx - mn) * ih;
    return `<svg class="ch" viewBox="0 0 ${W} ${H + (series.length > 1 ? 22 : 0)}" style="width:100%;max-width:${W}px">
      ${[0, .5, 1].map(t => `<line x1="${L}" x2="${W - 16}" y1="${Y(mn + (mx - mn) * t)}" y2="${Y(mn + (mx - mn) * t)}" stroke="#ececf1"/><text x="${L - 6}" y="${Y(mn + (mx - mn) * t) + 4}" text-anchor="end" class="cht">${esc((o.fmt || fmtN)(mn + (mx - mn) * t))}</text>`).join('')}
      ${cats.map((c, i) => `<text x="${X(i)}" y="${H - 8}" text-anchor="middle" class="cht">${esc(c)}</text>`).join('')}
      ${series.map((se, j) => { const pts = se.v.map((v, i) => v == null ? null : [X(i), Y(v)]).filter(Boolean); const col = se.c || PAL[(j + 1) % PAL.length];
        return `<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="2.5"/>${se.v.map((v, i) => v == null ? '' : `<circle cx="${X(i)}" cy="${Y(v)}" r="3.5" fill="${col}"><title>${esc(se.n)} ${esc(cats[i])}: ${esc((o.fmt || fmtN)(v))}</title></circle>`).join('')}`; }).join('')}
      ${series.length > 1 ? `<g transform="translate(${L},${H + 4})">${series.map((se, j) => `<rect x="${j * 150}" y="2" width="10" height="10" fill="${se.c || PAL[(j + 1) % PAL.length]}"/><text x="${j * 150 + 14}" y="11" class="cht">${esc(se.n.length > 22 ? se.n.slice(0, 21) + '…' : se.n)}</text>`).join('')}</g>` : ''}</svg>`;
  },
  // kabarcık / kuadrant: pts [{x, y, r, l, c}]
  bubble(pts, o = {}) {
    const W = o.w || 640, H = o.h || 380, L = 54, T = 16, R = 20, Bm = 40, iw = W - L - R, ih = H - T - Bm;
    const xs = pts.map(p => p.x), ys = pts.map(p => p.y);
    const xmn = Math.min(0, ...xs), xmx = o.xmax ?? (Math.max(...xs, o.xmid ?? -Infinity) * 1.08 || 1), ymn = 0, ymx = o.ymax ?? Math.max(...ys, o.ymid ?? 0, 0.05) * 1.15; // eşik çizgisi her zaman eksen içinde kalsın
    const X = v => L + (v - xmn) / (xmx - xmn) * iw, Y = v => T + ih - (v - ymn) / (ymx - ymn) * ih;
    const rmx = Math.max(...pts.map(p => p.r || 1), 1e-9);
    const qx = o.xmid != null ? X(o.xmid) : null, qy = o.ymid != null ? Y(o.ymid) : null;
    return `<svg class="ch" viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${W}px">
      ${qx != null ? `<rect x="${qx}" y="${T}" width="${L + iw - qx}" height="${qy - T}" fill="#e3f5ea" opacity=".55"/><rect x="${qx}" y="${qy}" width="${L + iw - qx}" height="${T + ih - qy}" fill="#FFF6B3" opacity=".7"/>
        <line x1="${qx}" x2="${qx}" y1="${T}" y2="${T + ih}" stroke="#9FA0AD" stroke-dasharray="4 3"/><line x1="${L}" x2="${L + iw}" y1="${qy}" y2="${qy}" stroke="#9FA0AD" stroke-dasharray="4 3"/>
        ${(o.q || []).map(([t, x, y, a]) => `<text x="${x === 'r' ? L + iw - 6 : L + 6}" y="${y === 't' ? T + 14 : T + ih - 8}" text-anchor="${x === 'r' ? 'end' : 'start'}" class="chq" style="paint-order:stroke;stroke:#fff;stroke-width:4px">${esc(t)}</text>`).join('')}` : ''}
      <line x1="${L}" x2="${L + iw}" y1="${T + ih}" y2="${T + ih}" stroke="#9FA0AD"/><line x1="${L}" x2="${L}" y1="${T}" y2="${T + ih}" stroke="#9FA0AD"/>
      ${[0, .25, .5, .75, 1].map(t => `<text x="${L - 6}" y="${Y(ymn + (ymx - ymn) * t) + 4}" text-anchor="end" class="cht">${esc((o.yfmt || fmtPct)(ymn + (ymx - ymn) * t))}</text><text x="${X(xmn + (xmx - xmn) * t)}" y="${T + ih + 16}" text-anchor="middle" class="cht">${esc((o.xfmt || fmtPct)(xmn + (xmx - xmn) * t))}</text>`).join('')}
      <text x="${L + iw / 2}" y="${H - 4}" text-anchor="middle" class="chax">${esc(o.xl || '')}</text><text x="12" y="${T + ih / 2}" text-anchor="middle" class="chax" transform="rotate(-90 12 ${T + ih / 2})">${esc(o.yl || '')}</text>
      ${(() => { const placed = []; return pts.slice().sort((a, b) => (b.r || 0) - (a.r || 0)).map(p => { const r = 6 + 26 * Math.sqrt((p.r || 0) / rmx), cx = X(p.x), cy = Y(p.y);
        let ly = cy - r - 4; if (placed.some(q => Math.abs(q[0] - cx) < 130 && Math.abs(q[1] - ly) < 13) || ly < T + 18) ly = cy + r + 12; if (placed.some(q => Math.abs(q[0] - cx) < 130 && Math.abs(q[1] - ly) < 13)) ly += 13; placed.push([cx, ly]);
        return `<g ${p.attr || ''}><title>${esc(p.l)} — ${esc(o.xl || 'x')}: ${esc((o.xfmt || fmtPct)(p.x))} · ${esc(o.yl || 'y')}: ${esc((o.yfmt || fmtPct)(p.y))}${p.t ? ' · ' + esc(p.t) : ''}</title><circle cx="${cx}" cy="${cy}" r="${r}" fill="${p.c || '#161D23'}" fill-opacity=".78" stroke="#fff"/>
        <text x="${cx}" y="${ly}" text-anchor="middle" class="chb">${esc(p.l.length > 26 ? p.l.slice(0, 25) + '…' : p.l)}</text></g>`; }).join(''); })()}</svg>`;
  },
  donut(items, o = {}) {
    const W = o.w || 320, r = 70, cx = 90, cy = 90, tot = items.reduce((s, i) => s + (i.v || 0), 0) || 1; let a0 = -Math.PI / 2;
    const arcs = items.map((it, j) => { const a1 = a0 + 2 * Math.PI * (it.v || 0) / tot, lg = a1 - a0 > Math.PI ? 1 : 0;
      const p = `M${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)} A${r},${r} 0 ${lg} 1 ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)} L${cx + 42 * Math.cos(a1)},${cy + 42 * Math.sin(a1)} A42,42 0 ${lg} 0 ${cx + 42 * Math.cos(a0)},${cy + 42 * Math.sin(a0)}Z`;
      a0 = a1; return `<path d="${p}" fill="${it.c || PAL[j % PAL.length]}"><title>${esc(it.l)}: ${fmtN(it.v)} (${fmtPct(it.v / tot)})</title></path>`; });
    return `<svg class="ch" viewBox="0 0 ${W} ${Math.max(180, items.length * 18 + 10)}" style="width:100%;max-width:${W}px">${items.length === 1 ? `<circle cx="${cx}" cy="${cy}" r="56" fill="none" stroke="${items[0].c || PAL[0]}" stroke-width="28"/>` : arcs.join('')}
      <text x="${cx}" y="${cy + 5}" text-anchor="middle" class="chv" style="font-size:14px">${fmtN(tot)}</text>
      ${items.map((it, j) => `<rect x="185" y="${8 + j * 18}" width="10" height="10" fill="${it.c || PAL[j % PAL.length]}"/><text x="199" y="${17 + j * 18}" class="cht">${esc(it.l.length > 18 ? it.l.slice(0, 17) + '…' : it.l)} (${fmtN(it.v)})</text>`).join('')}</svg>`;
  }
};
const SEKRENK = {'İleri Üretim, Otomotiv ve Mobilite': '#161D23', 'Havacılık ve Savunma Sanayii': '#5B2C83', 'Tüketici Ürünleri ve Perakende': '#C9B800', 'Enerji ve Kaynaklar': '#2457A6', 'Sağlık ve Yaşam Bilimleri': '#168A52', 'Teknoloji, Medya ve Telekom': '#B26A00', 'Gayrimenkul, İnşaat ve Turizm': '#8C5A3C', 'Finansal Hizmetler': '#0F6E8C', 'Özel Sermaye ve Yatırım Fonları': '#747480'};
const sekRenk = s => SEKRENK[s] || PAL[(Object.keys(SEKTOR.liderler).indexOf(s) + 3) % PAL.length];

// =========================================================================
// SEKTÖR METRİKLERİ (hikaye ve partner sayfaları)
// =========================================================================
function sektorMetrik(key = 'eySek') {
  const y = S.ui.year, b = S.ui.base, n = y - b, m = new Map();
  const get = k => { let a = m.get(k); if (!a) { a = {k, n1: 0, n0: 0, ns1: 0, ns0: 0, e0: 0, e1: 0, en: 0, s0: 0, s1: 0, sn: 0, ey: 0, eyNs: 0, track: 0, ihr1: 0, ihr0: 0, gap: [], strong: 0, firms: []}; m.set(k, a); } return a; };
  const SG = segments();
  for (const f of S.firms.values()) {
    if (isHaric(f.id)) continue; const r1 = f.by[y], r0 = f.by[b]; const k = f[key] || '—';
    if (r1 && inList(r1)) { const a = get(k); a.n1++; a.ns1 += r1.ns || 0; a.ihr1 += r1.ihr || 0; a.track++; a.firms.push(f);
      if (eyHas(f.id)) { a.ey++; a.eyNs += r1.ns || 0; } else { const g = SG.get(f.id); if (g && TEMALAR.some(t => g[t].s >= IHTIYAC.GUCLU)) { a.strong++; a.gap.push(f); } } }
    if (r0 && inList(r0)) { const a = get(k); a.n0++; a.ns0 += r0.ns || 0; a.ihr0 += r0.ihr || 0; }
    if (r1 && r0 && inList(r1)) { const a = get(k); if (r0.emp > 0 && r1.emp > 0) { a.en++; a.e0 += r0.emp; a.e1 += r1.emp; } if (r0.ns > 0 && r1.ns > 0) { a.sn++; a.s0 += r0.ns; a.s1 += r1.ns; } }
  }
  const t1 = sum([...m.values()].map(a => a.ns1)), t0 = sum([...m.values()].map(a => a.ns0));
  for (const a of m.values()) { a.ybbo = n > 0 ? cagr(a.ns0, a.ns1, n) : null; a.ybboSame = n > 0 && a.sn ? cagr(a.s0, a.s1, n) : null; a.share = t1 ? a.ns1 / t1 : 0; a.dShare = a.share - (t0 ? a.ns0 / t0 : 0);
    a.empChg = a.en >= 3 ? a.e1 / a.e0 - 1 : null; a.pen = a.track ? a.ey / a.track : 0; a.penNs = a.ns1 ? a.eyNs / a.ns1 : 0; a.ihrG = n > 0 ? cagr(a.ihr0, a.ihr1, n) : null; a.dn = a.n1 - a.n0;
    a.gap.sort((p, q) => p.by[y].cr - q.by[y].cr); }
  return [...m.values()].filter(a => a.n1 > 0).sort((p, q) => q.ns1 - p.ns1);
}
function engTrend(key = 'eySek') { // FY × sektör engagement sayısı (eşleşen ISO firmaları)
  const fys = [...new Set(S.creds.map(r => r.fy).filter(Boolean))].sort(), m = {};
  for (const [fid, e] of S.firmEY.entries()) { const f = S.firms.get(fid); if (!f || isHaric(fid)) continue; for (const r of e.engs) { if (!r.fy) continue; const k = f[key] || '—'; m[k] = m[k] || {}; m[k][r.fy] = (m[k][r.fy] || 0) + 1; } }
  return {fys, m};
}
