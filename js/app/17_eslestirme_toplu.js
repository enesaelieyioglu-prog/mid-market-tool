/* =========================================================================
   EŞLEŞTİRME — toplu karar ve Excel ile eşleştirme (05'teki Eşleştirme sayfasına eklenir).
   - Satır kutucukları + "seçilenleri onayla / ISO dışı say"
   - Benzerlik eşiğinin üstündeki bütün önerileri tek tıkla onaylama
   - Excel'e indir → Excel'de "Karar" ve "Doğru firma" sütunlarını doldur → geri yükle
   Kararlar credential eşleştirme sözlüğüne (S.dict, IndexedDB) yazılır; Geri al ve değişiklik günlüğü aynen çalışır.
   ========================================================================= */
const ES_SEC = new Set();
async function esTopluKarar(L) { // L: [{key, d}] — tek seferde kaydet, sonra yeniden hesapla
  for (const {key, d} of L) { const eski = S.dict[key] || null; if (d == null) delete S.dict[key]; else S.dict[key] = Object.assign({at: new Date().toISOString()}, d); logChange('dict', key, '', eski, S.dict[key] || null); }
  await IDB.set('dict', S.dict); for (const {key} of L) { const c = S.clients.find(x => x.key === key); if (c) S.clientRes.set(key, resolveClient(c)); } buildFirmEY(); ES_SEC.clear();
}
function esTopluBar(list, flt) {
  if (flt === 'onay' || flt === 'isodisi') return '';
  const n = ES_SEC.size, esik = +(S.ui.esEsik || 75);
  const uygun = S.clients.filter(c => { const r = S.clientRes.get(c.key); return r.st === 'inceleme' && r.cands && r.cands[0] && r.cands[0].score * 100 >= esik; }).length;
  return `<div class="es-toplu"><div><b>Toplu işlem</b> <span class="muted small">${n ? n + ' müşteri seçili' : 'satırlardaki kutucuklarla seç'}</span></div>
    <button class="b sm ok" data-estop="onay" ${n ? '' : 'disabled'}>Seçilenleri en iyi adayla onayla</button><button class="b sm" data-estop="iso" ${n ? '' : 'disabled'}>Seçilenleri ISO dışı say</button>
    <span class="es-ayr"></span><label class="small">Benzerliği <select data-esesik>${[65, 70, 75, 80, 85].map(v => `<option ${v === esik ? 'selected' : ''}>${v}</option>`).join('')}</select> ve üstü onay bekleyenler (${uygun})</label><button class="b sm ok" data-estop="esik" ${uygun ? '' : 'disabled'}>Hepsini onayla</button>
    <span class="es-ayr"></span><button class="b sm" data-estop="xl">⤓ Excel'e indir</button><button class="b sm" data-estop="yukbtn">⤒ Excel'den kararları yükle</button><input type="file" accept=".xlsx,.xls,.csv" data-esyukle hidden>
    <div class="src" style="flex-basis:100%">Excel yolu: listeyi indir, <b>Karar</b> sütununa <i>evet</i> (önerilen firma doğru), <i>hayır</i> ya da <i>iso dışı</i> yaz; önerilen yanlışsa <b>Doğru firma</b> sütununa firmanın adını ya da ID'sini (ör. F0503) yaz, sonra geri yükle.</div></div>`;
}
function esExcel() {
  const rows = S.clients.map(c => { const r = S.clientRes.get(c.key), f = r.fid ? S.firms.get(r.fid) : null, a = r.cands || [];
    return {'Anahtar': c.key, 'Credential müşterisi': c.name, 'Account': [...c.accounts].join(', '), 'Engagement': c.engs.length, 'Son FY': c.lastFY || '', 'Durum': {onay: 'Onaylı', otomatik: 'Otomatik', inceleme: 'Onay bekliyor', yok: 'Eşleşmedi', isodisi: 'ISO dışı', red: 'Reddedildi'}[r.st] || r.st,
      'Önerilen firma': f ? f.name : '', 'Önerilen ID': f ? f.id : '', 'İl': f ? f.il || '' : '', 'Benzerlik': a[0] ? Math.round(a[0].score * 100) : '',
      '2. aday': a[1] ? S.firms.get(a[1].fid).name + ' (' + a[1].fid + ')' : '', '3. aday': a[2] ? S.firms.get(a[2].fid).name + ' (' + a[2].fid + ')' : '', 'Karar': '', 'Doğru firma': ''}; });
  rows.sort((p, q) => ({'Onay bekliyor': 0, 'Eşleşmedi': 1, 'Otomatik': 2}[p.Durum] ?? 3) - ({'Onay bekliyor': 0, 'Eşleşmedi': 1, 'Otomatik': 2}[q.Durum] ?? 3) || (q.Engagement - p.Engagement));
  const wb = XLSX.utils.book_new(), ws = XLSX.utils.json_to_sheet(rows); ws['!cols'] = [{wch: 10}, {wch: 40}, {wch: 24}, {wch: 8}, {wch: 7}, {wch: 13}, {wch: 40}, {wch: 9}, {wch: 12}, {wch: 9}, {wch: 34}, {wch: 34}, {wch: 10}, {wch: 34}];
  XLSX.utils.book_append_sheet(wb, ws, 'Eşleştirme'); XLSX.writeFile(wb, 'Credential_eslestirme.xlsx');
}
async function esExcelYukle(file) {
  const wb = XLSX.read(await file.arrayBuffer()), R = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], {defval: ''});
  const nk = s => keyName(String(s || '')), L = [], sorun = []; const byKey = new Map(S.clients.map(c => [c.key, c])), byAd = new Map(S.clients.map(c => [nk(c.name), c]));
  for (const x of R) { const v = {}; for (const [k, val] of Object.entries(x)) v[trl(k).replace(/[^a-z0-9]/g, '')] = val;
    const c = byKey.get(String(v.anahtar || '')) || byAd.get(nk(v.credentialmusterisi || v.client || v.musteri)); if (!c) continue;
    const karar = trl(String(v.karar || '')).trim(), dogru = String(v.dogrufirma || '').trim(), oner = String(v.onerilenid || '').trim();
    if (dogru) { let fid = S.firms.has(dogru) ? dogru : null; if (!fid) { const m = matchName(dogru); if (m[0] && m[0].score >= 0.85 && (!m[1] || m[0].score - m[1].score >= 0.05)) fid = m[0].fid; }
      if (fid) L.push({key: c.key, d: {st: 'onay', fid}}); else sorun.push(c.name + ' → "' + dogru + '"'); continue; }
    if (/^(iso ?disi|isodisi|disi)/.test(karar)) L.push({key: c.key, d: {st: 'isodisi'}});
    else if (/^(e|evet|x|ok|onay|dogru|1)$/.test(karar)) { const fid = S.firms.has(oner) ? oner : S.clientRes.get(c.key).fid; if (fid) L.push({key: c.key, d: {st: 'onay', fid}}); }
    else if (/^(h|hayir|yanlis|red|0)$/.test(karar)) { const f = S.clientRes.get(c.key).fid; if (f) L.push({key: c.key, d: {st: 'red', rej: [...((S.dict[c.key] && S.dict[c.key].rej) || []), f]}}); } }
  if (L.length) await esTopluKarar(L);
  toast(`${L.length} karar uygulandı${sorun.length ? ` · ${sorun.length} "Doğru firma" bulunamadı: ${sorun.slice(0, 3).join('; ')}${sorun.length > 3 ? '…' : ''}` : ''}`); render();
}
document.addEventListener('change', e => {
  const t = e.target;
  if (t.matches('[data-mchk]')) { t.checked ? ES_SEC.add(t.dataset.mchk) : ES_SEC.delete(t.dataset.mchk); const n = document.querySelector('.es-toplu .muted'); if (n) n.textContent = ES_SEC.size ? ES_SEC.size + ' müşteri seçili' : 'satırlardaki kutucuklarla seç'; document.querySelectorAll('[data-estop="onay"],[data-estop="iso"]').forEach(b => b.disabled = !ES_SEC.size); }
  else if (t.matches('[data-mchkall]')) { document.querySelectorAll('[data-mchk]').forEach(c => { c.checked = t.checked; t.checked ? ES_SEC.add(c.dataset.mchk) : ES_SEC.delete(c.dataset.mchk); }); render(); }
  else if (t.matches('[data-esesik]')) { S.ui.esEsik = +t.value; render(); }
  else if (t.matches('[data-esyukle]') && t.files[0]) esExcelYukle(t.files[0]);
});
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-estop]'); if (!b) return; const k = b.dataset.estop;
  if (k === 'xl') return esExcel(); if (k === 'yukbtn') return document.querySelector('[data-esyukle]').click();
  let L = [];
  if (k === 'onay') L = [...ES_SEC].map(key => ({key, r: S.clientRes.get(key)})).filter(x => x.r && x.r.fid).map(x => ({key: x.key, d: {st: 'onay', fid: x.r.fid}}));
  else if (k === 'iso') L = [...ES_SEC].map(key => ({key, d: {st: 'isodisi'}}));
  else if (k === 'esik') { const esik = +(S.ui.esEsik || 75); L = S.clients.map(c => ({key: c.key, r: S.clientRes.get(c.key)})).filter(x => x.r.st === 'inceleme' && x.r.cands[0] && x.r.cands[0].score * 100 >= esik).map(x => ({key: x.key, d: {st: 'onay', fid: x.r.fid}})); }
  if (!L.length) return toast('Uygulanacak karar yok'); await esTopluKarar(L); toast(L.length + ' karar kaydedildi (Geri al ile tek tek geri alınabilir)'); render();
});
