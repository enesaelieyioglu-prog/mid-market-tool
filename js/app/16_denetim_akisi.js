/* =========================================================================
   DENETİM FIRSATLARI — denetim odaklı akış: harita → il → firma → gün sayacı.
   Her iki sürümde (index.html ve sade.html) 15_calisma_alani.js'den SONRA yüklenir.
   Firma evreni: üst çubuktaki alan, liste, tanım ve şirket türüyle seçili firmalar.
   Denetçi: senin girdiğin (Odak çalışma alanı) > KAP. Takvim: denetimDongu() (15) ve dnArsiv() (12j).
   ========================================================================= */
const DA = {ui: {il: '', kat: 'firsat', hm: 'firsat', ara: '', sek: ''}};
const DA_KAT = {
  rot: {l: 'Rotasyon: 6. ya da 7. yıl', r: '#C8102E', d: 'EY dışı denetçi 6. ya da 7. yılında: yeni denetçi seçimi yaklaşıyor.'},
  pencere: {l: 'Teklif penceresi açık', r: '#E86A00', d: 'Genel kurula 120 günden az kaldı: denetçi bu genel kurulda seçilecek.'},
  yeni: {l: 'Denetime yeni giriyor', r: '#B8860B', d: 'TTK eşiklerini bu yıl aştı (iki yıl şartı henüz dolmadı): ilk denetçi seçimi.'},
  bilinmiyor: {l: 'Denetime tabi, denetçisi bilinmiyor', r: '#5B6BC0', d: 'Eşikleri iki yıldır aşıyor ama denetçisi KAP\'ta yok ve girilmemiş: denetçiyi öğren.'},
  bekle: {l: 'Denetçili, süre var', r: '#8A8F98', d: 'Denetçisi belli, rotasyona 1 yıldan fazla var: ilişki kur, pencereyi bekle.'},
  ey: {l: 'EY denetim müşterisi', r: '#2E2E38', d: 'Güney denetliyor: denetim dışı hizmetlerde bağımsızlık kontrolü.'},
  disi: {l: 'Denetim dışı / veri yok', r: '#C9CBD1', d: 'Eşiklerin altında ya da veri yok.'}
};
const DA_FIRSAT = ['rot', 'pencere', 'yeni', 'bilinmiyor'];
const DA_HM = {
  firsat: {l: 'Fırsat', f: a => a.firsat, acik: 'EY dışı: rotasyon, açık pencere, yeni giren, denetçisi bilinmeyen'},
  rot: {l: 'Rotasyon', f: a => a.rot, acik: 'denetçide 6. ya da 7. yılında olan EY dışı firmalar'},
  tabi: {l: 'Denetime tabi', f: a => a.tabi, acik: 'TTK eşiklerini aşan firmalar (halka açık dahil)'},
  eyPay: {l: 'EY payı', f: a => a.denetcili >= 3 ? a.ey / a.denetcili : null, pct: true, acik: 'denetçisi bilinen firmalarda EY payı'}
};
function daKategori(f, D, st) {
  if (D.grup === 'EY') return 'ey';
  if (D.rot && D.rot.kalan <= 1) return 'rot';
  if (D.denetci && D.sinyal === 'pencere') return 'pencere';
  if (!D.denetci && st.den === 'muhtemel') return 'yeni';
  if (!D.denetci && (st.den === 'tabi' || st.halka)) return 'bilinmiyor';
  if (D.denetci) return 'bekle';
  return 'disi';
}
let DA_CACHE = null;
function daSatirlar() {
  const y = S.ui.year, key = [y, alanAktif(), JSON.stringify(S.gor.katman || {}), S.ui.kapsam, S.ui.statu, typeof TN !== 'undefined' ? TN.aktif : '', S.firms.size, JSON.stringify(FB.d || {}).length, rotYil()].join('|');
  if (DA_CACHE && DA_CACHE.key === key) return DA_CACHE.L;
  const L = [];
  for (const f of S.firms.values()) { const r = f.by[y]; if (!r || !inList(r) || isHaric(f.id)) continue;
    const D = denetimDongu(f.id), st = sirketStatu(f, y), kat = daKategori(f, D, st);
    const gun = kat === 'rot' ? D.rot.gun : D.denetci || kat === 'yeni' || kat === 'bilinmiyor' ? D.gkGun : null;
    L.push({f, r, D, st, kat, gun}); }
  DA_CACHE = {key, L}; return L;
}
function daTakvim(x) {
  const D = x.D, t = d => d.toLocaleDateString('tr-TR');
  if (x.kat === 'ey') return 'EY denetliyor';
  if (D.rot) return `${D.basKaynak.includes('en az') ? 'en geç ' : ''}${D.bas}'den beri · son dönem 31.12.${D.rot.sonFY} · yeni denetçi en geç <b>${t(D.rot.tarih)}</b>`;
  if (D.denetci) return `başlangıç bilinmiyor · sonraki genel kurul ${t(D.gk)}`;
  if (x.kat === 'yeni' || x.kat === 'bilinmiyor') return `ilk denetçi seçimi: genel kurul ${t(D.gk)}`;
  return '–';
}
function daGun(x) {
  if (x.gun == null) return '<span class="muted">–</span>';
  const sicak = ['rot', 'pencere', 'yeni'].includes(x.kat);
  return `<div class="dg ${x.kat === 'ey' ? 'dg-ey' : sicak ? 'dg-hot' : 'dg-mid'} dg-k"><b>${fmtN(x.gun)}</b><span>gün<br>${x.kat === 'rot' ? 'rotasyon' : 'genel kurul'}</span></div>`;
}
function daNasil() {
  return `<details class="card nasil" style="margin-top:12px"><summary><b>Nasıl hesaplanıyor?</b></summary><div class="small" style="max-width:900px">
    <p><b>Firma evreni:</b> üst çubuktaki çalışma alanı, liste, mid market tanımı ve şirket türü filtresine uyan firmalar (${S.ui.year}).</p>
    <p><b>Denetçi:</b> Odak çalışma alanında senin girdiğin denetçi varsa o, yoksa KAP "BIST Şirketleri" sayfasındaki denetçi. Halka açık olmayan firmaların denetçisi hiçbir açık kaynakta yok; onları sen girersin (tek tek ya da Excel şablonuyla).</p>
    <p><b>Denetime tabi mi?</b> TTK eşikleri (CBK 2026): aktif 500 mn TL, net satış 1 mlr TL, çalışan 150. Üçünden ikisi art arda iki yıl aşılırsa "tabi", yalnız bu yıl aşıldıysa "yeni giriyor".</p>
    <p><b>Rotasyon:</b> aynı denetim kuruluşu en çok ${rotYil()} hesap dönemi. Başlangıç yılı, KAP'ın internet arşivi kopyalarında denetçinin ilk göründüğü yıl (2017 öncesi bilinmiyor: "en geç"). Son dönem başlangıç + ${rotYil() - 1}, 31 Aralık'ta biter; yeni denetçi bir sonraki yılın genel kurulunda (varsayılan Mart sonu, firma bazında değiştirilebilir) seçilmeli.</p>
    <p><b>Gün sayacı:</b> rotasyondakilerde yeni denetçinin seçilmesi gereken son güne, diğerlerinde sonraki genel kurula kalan gün. Teklif penceresi genel kuruldan 120 gün önce açılır.</p>
    <p><b>Fırsat</b> = EY dışı ve şu dördünden biri: rotasyonu 1 yıl içinde, teklif penceresi açık, denetime yeni giriyor, denetime tabi ama denetçisi bilinmiyor. Para tutarı tahmini yapılmaz; sıralama tarihe göredir.</p></div></details>`;
}
function renderDenetimAkisi() {
  const U = DA.ui, L = daSatirlar(), y = S.ui.year;
  const by = new Map(), al = il => { let a = by.get(il); if (!a) by.set(il, a = {il, n: 0, ey: 0, firsat: 0, rot: 0, tabi: 0, denetcili: 0, k: {}}); return a; };
  for (const x of L) { if (!x.f.il) continue; const a = al(x.f.il); a.n++; a.k[x.kat] = (a.k[x.kat] || 0) + 1;
    if (x.kat === 'ey') a.ey++; if (DA_FIRSAT.includes(x.kat)) a.firsat++; if (x.kat === 'rot') a.rot++; if (x.st.den === 'tabi' || x.st.den === 'muhtemel') a.tabi++; if (x.D.denetci) a.denetcili++; }
  const M = DA_HM[U.hm] || DA_HM.firsat, vals = MAP.map(c => { const a = by.get(c.name); return a ? M.f(a) : null; }), mx = Math.max(...vals.map(v => v || 0), 0.0001);
  const fmt = v => v == null ? '–' : M.pct ? fmtPct(v) : fmtN(v);
  const iller = [...by.values()].filter(a => M.f(a) != null && M.f(a) > 0).sort((p, q) => (M.f(q) || 0) - (M.f(p) || 0) || q.n - p.n);
  const ilL = U.il ? L.filter(x => x.f.il === U.il) : L, say = {}; for (const x of ilL) say[x.kat] = (say[x.kat] || 0) + 1;
  const firsatN = DA_FIRSAT.reduce((s, k) => s + (say[k] || 0), 0);
  const sekler = [...new Set(ilL.map(x => x.f.eySek).filter(s => s && s !== '—'))].sort((a, b) => a.localeCompare(b, 'tr'));
  const q = trl(U.ara || '');
  let T = ilL.filter(x => U.kat === 'firsat' ? DA_FIRSAT.includes(x.kat) : U.kat === 'tumu' ? true : x.kat === U.kat);
  if (U.sek) T = T.filter(x => x.f.eySek === U.sek); if (q) T = T.filter(x => trl(x.f.name).includes(q) || trl(x.D.denetci || '').includes(q));
  T.sort((p, q2) => (p.gun ?? 1e9) - (q2.gun ?? 1e9) || (q2.r.ns || 0) - (p.r.ns || 0)); DA.sonT = T;
  const kpi = (k, v, d, hl) => `<button class="kpi da-k ${hl ? 'hl' : ''} ${U.kat === k ? 'on' : ''}" data-dakat="${k}"><div class="l">${esc(k === 'firsat' ? 'EY denetim fırsatı' : DA_KAT[k].l)}</div><div class="v">${fmtN(v)}</div><div class="d">${esc(d)}</div></button>`;
  const bar = a => `<div class="dnm-bar" title="${Object.entries(DA_KAT).map(([k, v]) => v.l + ': ' + (a.k[k] || 0)).join(' · ')}">${Object.entries(DA_KAT).map(([k, v]) => a.k[k] ? `<i style="flex:${a.k[k]};background:${v.r}"></i>` : '').join('')}</div>`;
  const cal = calismaListe();
  $('#view').innerHTML = `<div class="page-head"><div><h2>Denetim fırsatları</h2>
    <p class="sub">${esc(alanBaslik())} · ${y}. Haritadan bir il, kutulardan bir durum seç; firmaya tıklayınca kartı açılır. Liste en yakın tarihten başlar.</p></div>
    <div class="row"><button class="b" data-daxl>⤓ Excel'e aktar</button><button class="b" data-go="calisma">Odak çalışma alanı (${cal.length})</button></div></div>
   <div class="kpis da-kpis">${kpi('firsat', firsatN, U.il ? U.il : 'EY dışı, takvimi yakın', true)}${kpi('rot', say.rot || 0, '6. ya da 7. yıl')}${kpi('pencere', say.pencere || 0, 'genel kurula <120 gün')}${kpi('yeni', say.yeni || 0, 'eşiği bu yıl aştı')}${kpi('bilinmiyor', say.bilinmiyor || 0, 'denetçiyi öğren')}${kpi('ey', say.ey || 0, 'bağımsızlık')}</div>
   <section class="card dnm" style="margin-top:12px"><div class="dnm-ust"><h3>Harita <small>${esc(M.acik)}</small></h3>
     <div class="tabs2" style="margin:0">${Object.entries(DA_HM).map(([k, v]) => `<button class="${(U.hm || 'firsat') === k ? 'on' : ''}" data-dahm="${k}">${esc(v.l)}</button>`).join('')}</div></div>
    <div class="row"><div class="mapwrap" style="margin:0;flex:1.6"><svg class="map" viewBox="15 140 1020 455">${MAP.map((c, i) => { const a = by.get(c.name);
      return `<path d="${c.path}" fill="${vals[i] ? colorScale(vals[i], mx) : '#EEEEF2'}" ${a ? `data-dail="${esc(c.name)}" style="cursor:pointer"` : ''} ${U.il === c.name ? 'stroke="#161D23" stroke-width="2.5"' : ''}><title>${esc(a ? `${c.name}: ${M.l} ${fmt(M.f(a))} · ${a.n} firma · fırsat ${a.firsat} · rotasyon ${a.rot} · EY ${a.ey}` : c.name)}</title></path>`; }).join('')}
      ${MAP.map((c, i) => { const v = vals[i]; if (!v || (!M.pct && v < 2) || (M.pct && (by.get(c.name) || {}).denetcili < 5)) return ''; return `<text x="${c.cx}" y="${c.cy + 3}" text-anchor="middle" style="fill:${v / mx > 0.55 ? '#fff' : '#222'};font-size:10px;pointer-events:none">${M.pct ? Math.round(v * 100) + '%' : v}</text>`; }).join('')}</svg>
      <div class="legend">${Object.entries(DA_KAT).map(([k, v]) => `<span><i class="dnm-dot" style="background:${v.r}"></i>${esc(v.l)}</span>`).join('')}</div></div>
    <div class="side" style="flex:1"><div class="scroll" style="max-height:440px"><table class="t"><thead><tr><th>İl</th><th class="n">${esc(M.l)}</th><th style="width:40%">Durum dağılımı</th></tr></thead><tbody>
      ${iller.slice(0, 40).map(a => `<tr class="click" data-dail="${esc(a.il)}" style="${U.il === a.il ? 'background:#fff8b3' : ''}"><td><b>${esc(a.il)}</b><div class="src">${a.n} firma · ${a.denetcili} denetçili</div></td><td class="n"><b>${fmt(M.f(a))}</b></td><td>${bar(a)}</td></tr>`).join('')}</tbody></table></div>
      ${U.il ? `<div style="margin-top:8px"><button class="b sm" data-dail="${esc(U.il)}">${esc(U.il)} süzmesini kaldır</button></div>` : ''}</div></div></section>
   <section class="card" style="margin-top:12px"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px">
     <h3 style="margin:0">${esc(U.kat === 'firsat' ? 'EY denetim fırsatları' : U.kat === 'tumu' ? 'Tüm firmalar' : DA_KAT[U.kat].l)}${U.il ? ' · ' + esc(U.il) : ''} <small>${fmtN(T.length)} firma${U.kat !== 'firsat' && U.kat !== 'tumu' ? ' · ' + esc(DA_KAT[U.kat].d) : ''}</small></h3>
     <div style="display:flex;gap:6px;align-items:center"><select data-dasek><option value="">Tüm sektörler</option>${sekler.map(s => `<option ${U.sek === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>
      <input type="search" placeholder="firma ya da denetçi…" value="${esc(U.ara || '')}" data-daara style="width:200px"><button class="b sm ${U.kat === 'tumu' ? 'pri' : ''}" data-dakat="tumu">Tümü</button></div></div>
    <div class="scroll" style="max-height:640px"><table class="t"><thead><tr><th>Firma</th><th>İl</th><th>Sektör</th><th class="n">Net satış ${y}</th><th>Şirket</th><th>Denetçi</th><th>Takvim</th><th>Sayaç</th><th></th></tr></thead><tbody>
     ${T.slice(0, 400).map(x => `<tr><td class="click" data-fid="${x.f.id}"><b>${esc(x.f.name)}</b>${typeof bagimsizlikPill === 'function' ? bagimsizlikPill(x.f.id) : ''}</td><td>${esc(x.f.il || '')}</td><td class="small">${esc(x.f.eySek || '')}</td><td class="n">${fmtTL(x.r.ns)}</td>
       <td class="small">${x.st.halka ? 'Halka açık' : x.st.den === 'tabi' ? 'Denetime tabi' : x.st.den === 'muhtemel' ? 'Muhtemelen tabi' : x.st.den === 'alti' ? 'Eşik altı' : 'Belirsiz'}</td>
       <td class="small">${x.D.denetci ? `<b>${esc(typeof dnKisa === 'function' ? dnKisa(x.D.denetci) : x.D.denetci)}</b><div class="src">${esc(x.D.kaynak)}</div>` : '<span class="muted">bilinmiyor</span>'}</td>
       <td class="small">${daTakvim(x)}</td><td>${daGun(x)}</td><td><button class="b sm" data-calekle="${x.f.id}">${cal.includes(x.f.id) ? 'Odakta' : '+ Odak'}</button></td></tr>`).join('')}</tbody></table>
     ${T.length > 400 ? `<p class="small muted">İlk 400 firma gösteriliyor; tamamı için Excel'e aktar.</p>` : ''}${!T.length ? '<p class="muted" style="padding:12px">Bu seçimde firma yok.</p>' : ''}</div></section>
   ${daNasil()}`;
}
function daExcel() {
  const U = DA.ui, L = DA.sonT || daSatirlar(), t = d => d ? d.toLocaleDateString('tr-TR') : '';
  const rows = L.map(x => ({'Firma': x.f.name, 'İl': x.f.il || '', 'EY sektörü': x.f.eySek || '', ['Net satış ' + S.ui.year]: x.r.ns || null, 'Çalışan': x.r.emp || null,
    'Şirket türü': x.st.halka ? 'Halka açık' : ({tabi: 'Denetime tabi (kesin)', muhtemel: 'Muhtemelen denetime tabi', alti: 'Eşik altı', belirsiz: 'Veri yetersiz'})[x.st.den] || x.st.den, 'Durum': DA_KAT[x.kat].l, 'Denetçi': x.D.denetci || '', 'Denetçi kaynağı': x.D.kaynak || '',
    'Denetçide başlangıç': x.D.bas || '', 'Başlangıç kaynağı': x.D.basKaynak || '', 'Son dönem': x.D.rot ? x.D.rot.sonFY : '', 'Yeni denetçi son tarih': x.D.rot ? t(x.D.rot.tarih) : '',
    'Sonraki genel kurul': t(x.D.gk), 'Kalan gün': x.gun ?? ''}));
  damgaliExcel('Denetim_firsatlari', [['Denetim fırsatları', rows]], [['Durum', U.kat === 'firsat' ? 'EY denetim fırsatı (4 durum)' : U.kat === 'tumu' ? 'Tümü' : DA_KAT[U.kat].l], ['İl', U.il], ['Sektör', U.sek], ['Arama', U.ara]]);
}
VIEWS.denfirsat = renderDenetimAkisi;
if (typeof SAYFALAR !== 'undefined' && !SAYFALAR.some(([k]) => k === 'denfirsat')) SAYFALAR.splice(3, 0, ['denfirsat', 'Denetim fırsatları']);
document.addEventListener('click', e => {
  const k = e.target.closest('[data-dakat]'); if (k) { DA.ui.kat = DA.ui.kat === k.dataset.dakat && k.dataset.dakat !== 'firsat' ? 'firsat' : k.dataset.dakat; render(); return; }
  const h = e.target.closest('[data-dahm]'); if (h) { DA.ui.hm = h.dataset.dahm; render(); return; }
  const i = e.target.closest('[data-dail]'); if (i) { DA.ui.il = DA.ui.il === i.dataset.dail ? '' : i.dataset.dail; render(); return; }
  if (e.target.closest('[data-daxl]')) daExcel();
});
document.addEventListener('change', e => { if (e.target.matches('[data-dasek]')) { DA.ui.sek = e.target.value; render(); } });
document.addEventListener('input', e => { if (e.target.matches('[data-daara]')) { DA.ui.ara = e.target.value; clearTimeout(DA.t); DA.t = setTimeout(() => { const pos = e.target.selectionStart; render(); const n = document.querySelector('[data-daara]'); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 250); } });
