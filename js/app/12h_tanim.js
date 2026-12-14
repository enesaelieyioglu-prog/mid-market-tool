/* Mid Market Tool — 12h_tanim.js
   Mid market TANIMI: kullanıcının kendi kurduğu ve kaydettiği firma filtreleri (net satış, çalışan, ihracat, FAVÖK marjı,
   sahiplik, halka açıklık, EY sektörü, bölge grubu). Aktif tanım tüm sayfalardaki firma setini daraltır (inList üzerinden).
   Tanımlar bu bilgisayarda IndexedDB'de ('tanimlar') saklanır. */
'use strict';

// Para birimi: TL (nominal) veya USD (yıllık ortalama kur, js/buyume_kurallari.js → usdTryOrtalama)
const TN_BIRIM = {TL: 'mn TL', USD: 'mn $'};
const TN_SAYISAL = [
  {k: 'ns', ad: 'Net satış', para: true, ipucu: 'Yıllık net satışlar'},
  {k: 'emp', ad: 'Çalışan sayısı', birim: 'kişi', ipucu: 'Ücretle çalışanlar ortalaması'},
  {k: 'ihr', ad: 'İhracat', birim: 'mn $', ipucu: 'Yıllık ihracat'},
  {k: 'fm', ad: 'FAVÖK marjı', birim: '%', ipucu: 'FAVÖK / net satış; verisi olmayan firmalar elenir'}
];
const TN_SAHIP = ['Yerli özel', 'Yabancı ortaklı', 'Kamu'];
const tnBos = () => ({id: 'T' + Date.now().toString(36), ad: 'Yeni tanım', birim: 'TL', ns: [null, null], emp: [null, null], ihr: [null, null], fm: [null, null],
  sahip: [], halka: '', denetim: '', sek: [], grup: [], odaTur: [], oda: []});
// Tek bir İSO satırının (o yılın) değeri; para alanları seçili birimde, milyon cinsinden
function tnDeger(r, k, birim) {
  if (k === 'ns') { if (r.ns == null) return null; const tl = r.ns / 1e6; if (birim === 'USD') { const kur = BUYUME.usdTryOrtalama[r.y]; return kur ? tl / kur : null; } return tl; }
  if (k === 'emp') return r.emp;
  if (k === 'ihr') return r.ihr == null ? null : r.ihr / 1e3; // veri bin $ → mn $
  if (k === 'fm') return r.favok != null && r.ns > 0 ? r.favok / r.ns * 100 : null;
  return null;
}
function tnUyar(t, r) {
  if (!t) return true;
  for (const {k} of TN_SAYISAL) { const [lo, hi] = t[k] || []; if (lo == null && hi == null) continue;
    const v = tnDeger(r, k, t.birim); if (v == null) return false; if (lo != null && v < lo) return false; if (hi != null && v > hi) return false; }
  const oT = t.odaTur || [], oL = t.oda || [];
  if (oT.length && !oT.includes(odaTuru(r.oda))) return false;
  if (oL.length && !oL.includes(r.oda)) return false;
  if (t.sahip.length || t.halka || t.denetim || t.sek.length || t.grup.length) {
    const f = S.firms.get(r.id); if (!f) return false;
    if (t.denetim && alanAktif() !== 'borsa' && !S.ui.statu && !ST_SAY) { const st = sirketStatu(f, r.y); if (t.denetim === 'tabiKesin' ? (st.halka || st.den !== 'tabi') : st.grup !== 'tabi') return false; }
    const own = (r.kamu >= 50) ? 'Kamu' : (r.yab > 0 ? 'Yabancı ortaklı' : 'Yerli özel');
    if (t.sahip.length && !t.sahip.includes(own)) return false;
    if (t.halka === 'evet' && !(r.halka > 0)) return false; if (t.halka === 'hayir' && r.halka > 0) return false;
    if (t.sek.length && !t.sek.includes(f.eySek)) return false;
    if (t.grup.length && !t.grup.includes(f.bolgeG)) return false;
  }
  return true;
}
const TN = {liste: [], aktif: null, v: 0, taslak: null};
const tnAktif = () => TN.liste.find(t => t.id === TN.aktif) || null;
function tanimUygun(r) { const t = tnAktif(); return !t || tnUyar(t, r); }
async function tnKaydet() { await IDB.set('tanimlar', {liste: TN.liste, aktif: TN.aktif, v2: true, v3: true}); TN.v++; }
async function tnYukle() { const d = (await IDB.get('tanimlar')) || {}; TN.liste = d.liste || []; TN.aktif = d.aktif || null;
  if (!TN.liste.length) { // ilk açılışta örnek bir başlangıç tanımı (kullanıcı değiştirebilir / silebilir)
    TN.liste = [Object.assign(tnBos(), {id: 'Tornek', ad: 'Örnek: 250–1.000 çalışan', emp: [250, 1000]})]; }
  // 2. sürüm: hazır tanım = KGK/TTK eşiklerine göre bağımsız denetime tabi, halka açık olmayan firmalar (listede hazır, aktif değil).
  // Tanım genelden özele gidilirken kullanıcı açınca uygulanır: varsayılan görünüm filtresizdir.
  if (!d.v3) { if (!TN.liste.some(t => t.id === 'Tdenetim')) TN.liste.unshift(Object.assign(tnBos(), {id: 'Tdenetim', ad: 'Denetime tabi, halka açık değil', denetim: 'tabi'}));
    if (!d.v2 || TN.aktif === 'Tdenetim') TN.aktif = null; await IDB.set('tanimlar', {liste: TN.liste, aktif: TN.aktif, v2: true, v3: true}); } }
async function tnAktifEt(id) { TN.aktif = id || null; await tnKaydet(); render(); toast(id ? `Aktif tanım: ${tnAktif().ad}` : 'Tanım filtresi kapatıldı; tüm firmalar gösteriliyor.'); }

// Üst çubuktaki tanım seçicisi
function tanimSecici() {
  const t = tnAktif();
  return `<label class="tsec" title="Aktif mid market tanımı: tüm sayfalardaki firma setini daraltır">
    <span class="tsec-l">Tanım</span>
    <select data-tanimsec>${['<option value="">Tüm firmalar (filtresiz)</option>', ...TN.liste.map(x => `<option value="${esc(x.id)}" ${x.id === TN.aktif ? 'selected' : ''}>${esc(x.ad)}</option>`)].join('')}</select>
  </label>${t ? `<span class="tsec-n" title="Seçili yılda tanıma uyan firma">${fmtN(S.rows.filter(r => r.y === S.ui.year && !String(r.id).startsWith('G') && listeKapsam(r) && tnUyar(t, r)).length)} firma</span>` : ''}`;
}

// Üst çubuktaki dönem seçicisi: yıl, karşılaştırma (baz) yılı, liste — tüm sayfalar için ortak
function donemSecici() {
  const o = (v, c) => `<option value="${v}" ${c ? 'selected' : ''}>${v}</option>`;
  return `${alanSecici()}<div class="donem" role="group" aria-label="Dönem ve liste">
    <label><span>Yıl</span><select data-ui="year">${S.years.map(v => o(v, v === S.ui.year)).join('')}</select></label>
    <label><span>Baz</span><select data-ui="base">${S.years.map(v => o(v, v === S.ui.base)).join('')}</select></label>
    <label><span>Sektör</span><select data-seksis><option value="ey" ${S.gor.sekSis !== 'tq' ? 'selected' : ''}>EY</option><option value="tq" ${S.gor.sekSis === 'tq' ? 'selected' : ''}>Turquality</option></select></label>
    ${listeSecici()}
    ${statuSecici()}
  </div>`;
}

// ---------- sayfa ----------
const tnAralikMetni = (t, k) => { let [lo, hi] = t[k] || []; if (k !== 'fm' && lo != null && lo <= 0) lo = null; const d = TN_SAYISAL.find(x => x.k === k); const b = d.para ? TN_BIRIM[t.birim] : d.birim;
  if (lo == null && hi == null) return null; if (lo != null && hi != null) return `${fmtN(lo)}–${fmtN(hi)} ${b}`; return lo != null ? `≥ ${fmtN(lo)} ${b}` : `≤ ${fmtN(hi)} ${b}`; };
function tnOzet(t) { const p = TN_SAYISAL.map(d => { const m = tnAralikMetni(t, d.k); return m ? `${d.ad} ${m}` : null; }).filter(Boolean);
  if (t.denetim) p.push(t.denetim === 'tabiKesin' ? 'Kesin denetime tabi, halka açık değil' : 'Denetime tabi, halka açık değil'); if (t.sahip.length) p.push(t.sahip.join(' / ')); if (t.halka) p.push(t.halka === 'evet' ? 'Halka açık' : 'Halka açık değil');
  if (t.sek.length) p.push(t.sek.length === 1 ? t.sek[0] : t.sek.length + ' sektör'); if (t.grup.length) p.push(t.grup.join(' / '));
  if ((t.odaTur || []).length) p.push(t.odaTur.join(' / ')); if ((t.oda || []).length) p.push(t.oda.length === 1 ? t.oda[0] : t.oda.length + ' oda');
  return p.length ? p.join(' · ') : 'Ölçüt yok (tüm firmalar)'; }

// Bant şeridi: seçili yıldaki tüm firmaların net satış dağılımı (log ölçek), tanım bandı vurgulu
function tnSerit(t, y) {
  const rows = S.rows.filter(r => r.y === y && !String(r.id).startsWith('G') && listeKapsam(r)); const vals = rows.map(r => ({r, v: tnDeger(r, 'ns', t.birim)})).filter(x => x.v > 0);
  if (!vals.length) return '';
  const lmin = Math.log10(Math.min(...vals.map(x => x.v))), lmax = Math.log10(Math.max(...vals.map(x => x.v)));
  const W = 760, H = 96, L = 8, R = 8, X = v => L + (Math.log10(v) - lmin) / (lmax - lmin || 1) * (W - L - R);
  const nb = 60, bins = Array.from({length: nb}, () => ({a: 0, b: 0}));
  for (const x of vals) { const i = Math.min(nb - 1, Math.floor((Math.log10(x.v) - lmin) / (lmax - lmin || 1) * nb)); tnUyar(t, x.r) ? bins[i].a++ : bins[i].b++; }
  const mx = Math.max(...bins.map(b => b.a + b.b)), bw = (W - L - R) / nb;
  const [lo, hi] = t.ns; const x0 = lo != null ? Math.max(L, X(lo)) : L, x1 = hi != null ? Math.min(W - R, X(hi)) : W - R;
  // eksen etiketleri: önce 10'un kuvvetleri, araya sığarsa 2× ve 5× (etiketler arası en az 64px)
  const ticks = []; const sig = v => Math.log10(v) >= lmin && Math.log10(v) <= lmax && ticks.every(u => Math.abs(X(u) - X(v)) >= 64);
  for (const m of [1, 5, 2]) for (let e = Math.floor(lmin); e <= Math.ceil(lmax); e++) { const v = m * Math.pow(10, e); if (sig(v)) ticks.push(v); }
  const tf = v => v >= 1e6 ? fmtN(v / 1e6) + ' trn' : v >= 1000 ? fmtN(v / 1000) + ' mlr' : v >= 1 ? fmtN(v) + ' mn' : fmtN(v * 1000) + ' bin';
  return `<svg class="serit" viewBox="0 0 ${W} ${H + 22}" role="img" aria-label="Net satış dağılımı ve tanım bandı">
    ${(lo != null || hi != null) ? `<rect x="${x0}" y="0" width="${Math.max(0, x1 - x0)}" height="${H}" class="serit-bant"/>` : ''}
    ${bins.map((b, i) => { const hb = (b.a + b.b) / mx * (H - 6), ha = b.a / mx * (H - 6); return `<rect x="${L + i * bw + 1}" y="${H - hb}" width="${bw - 2}" height="${hb - ha}" class="serit-dis"/><rect x="${L + i * bw + 1}" y="${H - ha}" width="${bw - 2}" height="${ha}" class="serit-ic"/>`; }).join('')}
    <line x1="${L}" x2="${W - R}" y1="${H}" y2="${H}" class="serit-eksen"/>
    ${ticks.map(v => `<text x="${X(v)}" y="${H + 16}" text-anchor="middle">${tf(v)}</text>`).join('')}
  </svg>`;
}

function renderTanim() { $('#view').innerHTML = tanimHTML(); }
function tanimHTML() {
  if (!TN.taslak) { const a = tnAktif() || TN.liste[0]; TN.taslak = JSON.parse(JSON.stringify(a || tnBos())); }
  const t = TN.taslak, y = S.ui.year, ys = S.years, b = ys[ys.indexOf(y) - 1];
  const kayitli = TN.liste.find(x => x.id === t.id), degisti = kayitli && JSON.stringify(kayitli) !== JSON.stringify(t);
  const uyan = yy => S.rows.filter(r => r.y === yy && !String(r.id).startsWith('G') && listeKapsam(r) && tnUyar(t, r));
  const simdi = uyan(y), onceki = b ? uyan(b) : [], tum = S.rows.filter(r => r.y === y && !String(r.id).startsWith('G') && listeKapsam(r));
  const sNow = new Set(simdi.map(r => r.id)), sPrev = new Set(onceki.map(r => r.id));
  // segment hareketleri (önceki yıl → seçili yıl)
  const girenler = simdi.filter(r => !sPrev.has(r.id)), cikanlar = onceki.filter(r => !sNow.has(r.id));
  const cikisNeden = r => { const f = S.firms.get(r.id), r1 = f && f.by[y]; if (!r1) return 'Listeden çıktı';
    const [, hi] = t.ns, v = tnDeger(r1, 'ns', t.birim); if (hi != null && v > hi) return 'Üst segmente geçti';
    const [, he] = t.emp; if (he != null && r1.emp > he) return 'Üst segmente geçti'; return 'Ölçüt dışında kaldı'; };
  const ustegecen = cikanlar.filter(r => cikisNeden(r) === 'Üst segmente geçti');
  const sekOpts = [...new Set([...S.firms.values()].map(f => f.eySek).filter(Boolean))].sort((a, c) => a.localeCompare(c, 'tr'));
  const grpOpts = grupListesi(); t.odaTur = t.odaTur || []; t.oda = t.oda || [];
  const odaOpts = [...new Set(S.rows.map(r => r.oda).filter(o => o && o !== 'Kamu'))].sort((a, c) => a.localeCompare(c, 'tr'));
  const sayiAlan = d => { const [lo, hi] = t[d.k]; const b2 = d.para ? TN_BIRIM[t.birim] : d.birim;
    return `<div class="tn-alan"><div class="tn-ad">${esc(d.ad)} <span class="muted">${esc(b2)}</span></div>
      <div class="tn-aralik"><input type="number" inputmode="decimal" placeholder="en az" value="${lo ?? ''}" data-tn="${d.k}|0" aria-label="${esc(d.ad)} alt sınır"><span class="muted">–</span><input type="number" inputmode="decimal" placeholder="en çok" value="${hi ?? ''}" data-tn="${d.k}|1" aria-label="${esc(d.ad)} üst sınır"></div>
      <div class="tn-ipucu">${esc(d.ipucu)}</div></div>`; };
  const cokSec = (alan, opts) => `<div class="tn-chips">${opts.map(o => `<label class="chip ${t[alan].includes(o) ? 'on' : ''}"><input type="checkbox" data-tnc="${alan}" value="${esc(o)}" ${t[alan].includes(o) ? 'checked' : ''}>${esc(o)}</label>`).join('')}</div>`;
  const firmaTablo = (L, neden) => !L.length ? '<div class="tn-bos">Bu grupta firma yok.</div>' : `<div class="scroll short"><table class="t"><thead><tr><th>Firma</th><th>İl</th><th class="n">Net satış</th><th class="n">Çalışan</th>${neden ? '<th>Durum</th>' : ''}</tr></thead><tbody>${L.slice().sort((a, c) => (c.ns || 0) - (a.ns || 0)).slice(0, 200).map(r => { const f = S.firms.get(r.id), r1 = (f && f.by[y]) || r; return `<tr class="click" data-fid="${esc(r.id)}"><td>${esc(f ? f.name : r.nm)}</td><td>${esc(r1.il || '')}</td><td class="n">${fmtTL(r1.ns)}</td><td class="n">${fmtN(r1.emp)}</td>${neden ? `<td>${esc(cikisNeden(r))}</td>` : ''}</tr>`; }).join('')}</tbody></table></div>`;
  const yilSay = ys.map(yy => [yy, uyan(yy).length]);
  const mxy = Math.max(1, ...yilSay.map(z => z[1]));
  return `<div class="page-head"><div><h2>Mid market tanımı</h2><p class="sub">Ölçütleri girin, sonucu anında görün, tanımı kaydedip aktif yapın. Aktif tanım üst çubukta görünür ve tüm sayfalardaki firma setini daraltır.</p></div></div>
  <div class="tn-kayitlar" role="list">${TN.liste.map(x => `<button class="tn-k ${x.id === t.id ? 'on' : ''}" data-tnac="${esc(x.id)}" role="listitem"><span class="tn-k-ad">${esc(x.ad)}${x.id === TN.aktif ? ' <span class="pill p-akt">Aktif</span>' : ''}</span><span class="tn-k-oz">${esc(tnOzet(x))}</span></button>`).join('')}<button class="tn-k yeni" data-tnyeni>+ Yeni tanım</button></div>
  <div class="tn-grid">
    <section class="card tn-form" aria-label="Tanım ölçütleri">
      <div class="tn-alan"><div class="tn-ad">Tanım adı</div><input type="text" value="${esc(t.ad)}" data-tnad class="tn-adg"></div>
      <div class="tn-alan"><div class="tn-ad">Para birimi</div><div class="seg">${['TL', 'USD'].map(u => `<button class="${t.birim === u ? 'on' : ''}" data-tnbirim="${u}">${u === 'TL' ? 'TL (nominal)' : 'USD (yıllık ort. kur)'}</button>`).join('')}</div><div class="tn-ipucu">Yıllar arası karşılaştırmada USD, enflasyonun nominal TL'yi şişirmesini ayıklar.</div></div>
      ${TN_SAYISAL.map(sayiAlan).join('')}
      <div class="tn-alan"><div class="tn-ad">Sahiplik</div>${cokSec('sahip', TN_SAHIP)}</div>
      <div class="tn-alan"><div class="tn-ad">Bağımsız denetim</div><div class="seg">${[['', 'Fark etmez'], ['tabi', 'Denetime tabi, halka açık değil'], ['tabiKesin', 'Yalnız kesin olanlar']].map(([v, l]) => `<button class="${(t.denetim || '') === v ? 'on' : ''}" data-tndenetim="${v}">${l}</button>`).join('')}</div><div class="tn-ipucu">TTK eşikleri (aktif ${fmtN(DENETIM_ESIK.aktif / 1e6)} mn TL, net satış ${fmtN(DENETIM_ESIK.ciro / 1e9)} mlr TL, ${DENETIM_ESIK.calisan} çalışan) üçünden ikisi art arda iki yıl aşılmış. Kesin = iki yılın verisi tam.</div></div>
      <div class="tn-alan"><div class="tn-ad">Halka açıklık</div><div class="seg">${[['', 'Fark etmez'], ['evet', 'Halka açık'], ['hayir', 'Halka açık değil']].map(([v, l]) => `<button class="${t.halka === v ? 'on' : ''}" data-tnhalka="${v}">${l}</button>`).join('')}</div></div>
      <div class="tn-alan"><div class="tn-ad">${sekSisAd()} <span class="muted">seçilmezse tümü</span></div>${cokSec('sek', sekOpts)}</div>
      <div class="tn-alan"><div class="tn-ad">Bölge grubu <span class="muted">seçilmezse tümü</span></div>${cokSec('grup', grpOpts)}</div>
      <div class="tn-alan"><div class="tn-ad">Bağlı oda türü <span class="muted">seçilmezse tümü</span></div>${cokSec('odaTur', ODA_TURLERI)}</div>
      <div class="tn-alan"><div class="tn-ad">Bağlı oda <span class="muted">belirli odalar</span></div>
        <select data-tnodaekle><option value="">Oda ekle…</option>${odaOpts.filter(o => !t.oda.includes(o)).map(o => `<option>${esc(o)}</option>`).join('')}</select>
        ${t.oda.length ? `<div class="tn-chips" style="margin-top:8px">${t.oda.map(o => `<button class="chip on" data-tnodasil="${esc(o)}" title="Kaldır">${esc(o)} ${IC.x}</button>`).join('')}</div>` : ''}</div>
      <div class="tn-eylem">
        <button class="b pri" data-tnkaydet>${kayitli ? (degisti ? 'Değişiklikleri kaydet' : 'Kaydedildi') : 'Tanımı kaydet'}</button>
        ${kayitli && TN.aktif !== t.id ? `<button class="b yel" data-tnaktif="${esc(t.id)}">Aktif yap</button>` : ''}
        ${kayitli && TN.aktif === t.id ? `<button class="b" data-tnaktif="">Filtreyi kapat</button>` : ''}
        ${kayitli ? `<button class="b no" data-tnsil="${esc(t.id)}">Sil</button>` : ''}
      </div>
    </section>
    <section class="tn-sonuc" aria-label="Sonuç">
      <div class="card tn-hero">
        <div class="tn-sayi"><span class="tn-big">${fmtN(simdi.length)}</span><span class="tn-of">/ ${fmtN(tum.length)} firma · ${y}</span></div>
        <div class="tn-oz">${esc(tnOzet(t))}</div>
        <div class="tn-pay">Toplam net satışın <b>${fmtPct(sum(simdi.map(r => r.ns)) / (sum(tum.map(r => r.ns)) || 1))}</b>'i · toplam çalışanın <b>${fmtPct(sum(simdi.map(r => r.emp)) / (sum(tum.map(r => r.emp)) || 1))}</b>'i</div>
        ${tnSerit(t, y)}
        <div class="serit-lej"><span><i class="sw ic"></i>Tanıma uyan</span><span><i class="sw dis"></i>Uymayan</span>${(t.ns[0] != null || t.ns[1] != null) ? '<span><i class="sw bant"></i>Net satış bandı</span>' : ''}<span class="muted">Net satış, ${esc(TN_BIRIM[t.birim])}, log ölçek</span></div>
      </div>
      <div class="card"><h3>Yıllara göre tanıma uyan firma</h3><div class="tn-yillar">${yilSay.map(([yy, n]) => `<div class="tn-yil ${yy === y ? 'on' : ''}"><div class="tn-yil-b"><i style="height:${(n / mxy * 100).toFixed(1)}%"></i></div><div class="tn-yil-n">${fmtN(n)}</div><div class="tn-yil-y">${yy}</div></div>`).join('')}</div></div>
      ${b ? `<div class="card"><h3>Segment hareketleri <small>${b} → ${y}</small></h3>
        <div class="tn-hareket"><button class="${(S.ui.tnh || 'giren') === 'giren' ? 'on' : ''}" data-tnh="giren">Tanıma girenler <b>${fmtN(girenler.length)}</b></button><button class="${S.ui.tnh === 'cikan' ? 'on' : ''}" data-tnh="cikan">Tanımdan çıkanlar <b>${fmtN(cikanlar.length)}</b></button><button class="${S.ui.tnh === 'ust' ? 'on' : ''}" data-tnh="ust">Üst segmente geçenler <b>${fmtN(ustegecen.length)}</b></button></div>
        ${(S.ui.tnh || 'giren') === 'giren' ? firmaTablo(girenler) : S.ui.tnh === 'cikan' ? firmaTablo(cikanlar, true) : firmaTablo(ustegecen, true)}</div>` : ''}
    </section>
  </div>`;
}

// ---------- olaylar ----------
document.addEventListener('change', async e => {
  const el = e.target;
  if (el.hasAttribute('data-tanimsec')) { await tnAktifEt(el.value); return; }
  if (el.hasAttribute('data-seksis')) { S.gor.sekSis = el.value; await IDB.set('gorunum', S.gor); buildModel(); recomputeMatches(); SEG.key = null; TN.v++; render(); toast(el.value === 'tq' ? 'Sektörler Turquality (ihracat) sınıflandırmasına göre gösteriliyor.' : 'Sektörler EY sınıflandırmasına göre gösteriliyor.'); return; }
  if (!TN.taslak) return; const t = TN.taslak;
  if (el.dataset.tn) { const [k, i] = el.dataset.tn.split('|'); let v = el.value === '' ? null : Number(el.value); if (v != null && (isNaN(v) || (k !== 'fm' && v < 0))) v = null; t[k][+i] = v; render(); return; }
  if (el.dataset.tnc) { const a = el.dataset.tnc; t[a] = el.checked ? [...new Set([...t[a], el.value])] : t[a].filter(x => x !== el.value); render(); return; }
  if (el.hasAttribute('data-tnodaekle')) { if (el.value) t.oda = [...new Set([...(t.oda || []), el.value])]; render(); return; }
  if (el.hasAttribute('data-tnad')) { t.ad = el.value.trim() || 'Adsız tanım'; render(); return; }
});
document.addEventListener('click', async e => {
  const q = s => e.target.closest(s);
  let el;
  if ((el = q('[data-tnbirim]'))) { const t = TN.taslak, yeni = el.dataset.tnbirim; if (t.birim !== yeni) { const kur = BUYUME.usdTryOrtalama[S.ui.year] || 1; t.ns = t.ns.map(v => v == null ? null : Math.round(yeni === 'USD' ? v / kur : v * kur)); t.birim = yeni; } render(); return; }
  if ((el = q('[data-tnodasil]'))) { TN.taslak.oda = TN.taslak.oda.filter(o => o !== el.dataset.tnodasil); render(); return; }
  if ((el = q('[data-tnhalka]'))) { TN.taslak.halka = el.dataset.tnhalka; render(); return; }
  if ((el = q('[data-tndenetim]'))) { TN.taslak.denetim = el.dataset.tndenetim; render(); return; }
  if ((el = q('[data-tnh]'))) { S.ui.tnh = el.dataset.tnh; render(); return; }
  if ((el = q('[data-tnac]'))) { TN.taslak = JSON.parse(JSON.stringify(TN.liste.find(x => x.id === el.dataset.tnac))); render(); return; }
  if (q('[data-tnyeni]')) { TN.taslak = tnBos(); render(); return; }
  if (q('[data-tnkaydet]')) { const t = JSON.parse(JSON.stringify(TN.taslak)); const i = TN.liste.findIndex(x => x.id === t.id); if (i >= 0) TN.liste[i] = t; else TN.liste.push(t); await tnKaydet(); render(); toast(`"${t.ad}" kaydedildi.`); return; }
  if ((el = q('[data-tnaktif]'))) { await tnAktifEt(el.dataset.tnaktif); return; }
  if ((el = q('[data-tnsil]'))) { const id = el.dataset.tnsil, t = TN.liste.find(x => x.id === id); if (!confirm(`"${t.ad}" tanımı silinsin mi?`)) return;
    TN.liste = TN.liste.filter(x => x.id !== id); if (TN.aktif === id) TN.aktif = null; TN.taslak = null; await tnKaydet(); render(); toast('Tanım silindi.'); return; }
});
