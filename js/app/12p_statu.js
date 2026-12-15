/* =========================================================================
   ŞİRKET TÜRÜ: halka açık / bağımsız denetime tabi (halka açık değil) / diğer
   Bağımsız denetim eşikleri (TTK 397, Cumhurbaşkanı Kararı 6434; değişiklik 11066, RG 17.03.2026,
   1.1.2026 ve sonrası hesap dönemleri, "diğer şirketler"):
     aktif toplamı 500 milyon TL · yıllık net satış hasılatı 1 milyar TL · çalışan 150 kişi
   Kural: art arda iki hesap döneminde bu üç ölçütten en az ikisi aşılırsa şirket denetime tabidir.
   Tahmin: seçili yıl ve bir önceki yıl için firmanın İSO / KAP / Capital verisindeki aktif, net satış
   ve çalışan değerleri eşiklerle karşılaştırılır. Önceki yıllara da güncel (en yüksek) eşikler
   uygulanır: bu eşiği aşan firma önceki yılların düşük eşiklerini de aşmıştır (ihtiyatlı tahmin).
   Eşikleri değiştirmek için DENETIM_ESIK'i düzenleyin.
   ========================================================================= */
const DENETIM_ESIK = {aktif: 500e6, ciro: 1e9, calisan: 150, kaynak: 'CBK 6434 (değişiklik: 11066, RG 17.03.2026), 1.1.2026 sonrası dönemler'};
const ST_AD = {halka: 'Halka açık', tabi: 'Denetime tabi · halka açık değil', diger: 'Diğer (eşik altı ya da veri yok)'};
const ST_KISA = {halka: 'Halka açık', tabi: 'Denetime tabi', muhtemel: 'Muhtemelen denetime tabi', alti: 'Eşik altı', belirsiz: 'Veri yetersiz'};
let ST_C = new WeakMap();

function halkaAcikMi(f) {
  if (f.halka) return 'İSO listesinde halka açık pay';
  if ((f.harici || []).some(k => k.kod)) return 'KAP\'ta borsa kodu var';
  if (typeof DN !== 'undefined' && typeof KATMAN_DENETIM !== 'undefined') { dnHazirla(); if (DN.fid.has(f.id)) return 'KAP BIST şirketleri listesinde'; }
  return '';
}
function yilDurumu(r) {
  const E = DENETIM_ESIK, O = [['aktif', r && r.akt, E.aktif, 'aktif'], ['ciro', r && r.ns, E.ciro, 'net satış'], ['calisan', r && r.emp, E.calisan, 'çalışan']];
  let asan = 0, bil = 0; const ac = [];
  for (const [k, v, e, ad] of O) { if (v == null || !isFinite(v)) { bil++; ac.push(`${ad} bilinmiyor`); continue; }
    if (v > e) { asan++; ac.push(`${ad} ${k === 'calisan' ? fmtN(v) : fmtTL(v)} > ${k === 'calisan' ? fmtN(e) : fmtTL(e)}`); } else ac.push(`${ad} ${k === 'calisan' ? fmtN(v) : fmtTL(v)} ≤ ${k === 'calisan' ? fmtN(e) : fmtTL(e)}`); }
  return {d: !r ? 'yok' : asan >= 2 ? 'asti' : asan + bil < 2 ? 'asmadi' : 'belirsiz', asan, bil, ac};
}
function sirketStatu(f, y) {
  y = y || S.ui.year; let c = ST_C.get(f); if (c && c.y === y) return c.v;
  const h = halkaAcikMi(f), a = yilDurumu(f.by[y]), b = yilDurumu(f.by[y - 1]);
  const den = a.d === 'asti' && b.d === 'asti' ? 'tabi' : (a.d === 'asmadi' || b.d === 'asmadi') ? 'alti' : (a.d === 'asti' || b.d === 'asti') ? 'muhtemel' : 'belirsiz';
  const grup = h ? 'halka' : (den === 'tabi' || den === 'muhtemel') ? 'tabi' : 'diger';
  const neden = `${y - 1}: ${b.d === 'yok' ? 'veri yok' : b.ac.join(', ')} · ${y}: ${a.d === 'yok' ? 'veri yok' : a.ac.join(', ')}`;
  const v = {halka: h, den, grup, neden}; ST_C.set(f, {y, v}); return v;
}
function statuUygun(r) {
  const s = S.ui.statu; if (!s) return true; const f = S.firms.get(r.id); if (!f) return true;
  const st = sirketStatu(f, r.y); return s === 'tabiKesin' ? !st.halka && st.den === 'tabi' : s === 'tabiMuh' ? !st.halka && st.den === 'muhtemel' : st.grup === s;
}
function statuSecici() {
  const o = (v, l) => `<option value="${v}" ${(S.ui.statu || '') === v ? 'selected' : ''}>${l}</option>`;
  const t = 'Bağımsız denetime tabi olma tahmini (TTK eşikleri: aktif 500 mn TL, net satış 1 mlr TL, çalışan 150; üçünden ikisi). '
    + 'KESİN: eşikler art arda iki yıl aşılmış, denetim zorunlu. MUHTEMELEN: yalnız bir yılda aşılmış ya da veri eksik (çoğunlukla yalnız ciro var), denetime girmek üzere ya da teyit gerekir.';
  return `<label><span>Şirket</span><select data-ui="statu" title="${esc(t)}">${o('', 'Tümü')}${o('halka', 'Halka açık')}${o('tabiKesin', 'Denetime tabi (kesin)')}${o('tabiMuh', 'Muhtemelen denetime tabi')}${o('tabi', 'Denetime tabi: kesin + muhtemelen')}${o('diger', 'Diğer')}</select></label>`;
}
const statuPill = st => st.halka ? `<span class="pill st-h" title="${esc(st.halka)}">Halka açık</span>`
  : st.den === 'tabi' ? `<span class="pill st-t" title="${esc(st.neden)}">Denetime tabi</span>` : st.den === 'muhtemel' ? `<span class="pill st-m" title="${esc(st.neden)}">Muhtemelen tabi</span>` : '';
let ST_SAY = false; // sayım sırasında tanımın 'denetime tabi' ölçütü uygulanmaz: panel her grubun gerçek sayısını gösterir
function statuSayilari() {
  const y = S.ui.year, n = {halka: 0, tabi: 0, tabiKesin: 0, diger: 0}, eski = S.ui.statu; S.ui.statu = ''; ST_SAY = true;
  for (const f of S.firms.values()) { const r = f.by[y]; if (!r || !inList(r) || isHaric(f.id)) continue; const st = sirketStatu(f, y); n[st.grup]++; if (!st.halka && st.den === 'tabi') n.tabiKesin++; }
  ST_SAY = false; n.tum = 0; for (const f of S.firms.values()) { const r = f.by[y]; if (r && inList(r) && !isHaric(f.id)) n.tum++; }
  S.ui.statu = eski; return n;
}
function statuKarti(fid) {
  const f = S.firms.get(fid); if (!f) return ''; const st = sirketStatu(f, S.ui.year);
  return `<div class="card st-kart"><h3>Şirket türü <small>bağımsız denetim tahmini · ${esc(DENETIM_ESIK.kaynak)}</small></h3>
    <p>${st.halka ? `<b>Halka açık</b> (${esc(st.halka)}). ` : '<b>Halka açık değil</b> (KAP ve İSO verisinde borsa kaydı yok). '}
    Bağımsız denetim: <b>${esc(ST_KISA[st.den])}</b>.</p><p class="small muted">${esc(st.neden)}. Kural: art arda iki yılda aktif 500 mn TL, net satış 1 mlr TL, çalışan 150 ölçütlerinden en az ikisinin aşılması.</p></div>`;
}
function statuPaneli() {
  const n = statuSayilari(), s = S.ui.statu || '';
  const b = (k, ad, v, ac) => `<button class="st-b ${s === k ? 'on' : ''}" data-statu="${k}"><b>${fmtN(v)}</b><span>${ad}</span><i>${ac}</i></button>`;
  return `<section class="card st-p"><h3>Şirket türü <small>${S.ui.year} · tıklayınca bütün sayfalar o gruba süzülür · üst çubukta "Şirket"</small></h3>
    <div class="st-g">${b('', 'Tümü', n.tum, 'seçili tanım ve listeler')}${b('halka', 'Halka açık', n.halka, 'KAP / İSO halka açık pay')}
    ${b('tabiKesin', 'Denetime tabi (kesin)', n.tabiKesin, 'eşikler 2 yıl üst üste aşıldı')}${b('tabiMuh', 'Muhtemelen denetime tabi', n.tabi - n.tabiKesin, 'tek yıl aşıldı ya da veri eksik')}${b('diger', 'Diğer', n.diger, 'eşik altı ya da veri yok')}</div>
    <p class="small muted">Denetime tabi olma, İSO / KAP / Capital verisindeki aktif, net satış ve çalışan sayısından tahmin edilir (aktif 500 mn TL, net satış 1 mlr TL, çalışan 150; art arda iki yılda en az ikisi). Kesin bilgi Ticaret Sicili'ndeki denetçi atamasıdır.</p></section>`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-statu]'); if (!b) return; S.ui.statu = b.dataset.statu; render(); });
