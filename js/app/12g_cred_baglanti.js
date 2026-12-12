/* EY Opportunities — 12g_cred_baglanti.js
   Credential Excel'ini OneDrive / SharePoint klasöründen "bağlı dosya" olarak okuma.
   Uygulama çevrimdışı kalır: dosya internetten çekilmez, OneDrive'ın bilgisayara eşitlediği yerel kopya okunur
   (tarayıcının File System Access API'si). Dosya OneDrive'da güncellenince uygulama açılışta / pencereye dönüşte
   değişikliği görür ve credential verisini o dosyadan yeniden yükler.
   Bu dosya js/app/ altındaki parçalardan biridir; parçalar index.html'deki sırayla yüklenir ve ortak değişkenleri paylaşır. */
'use strict';
const CL = {h: null, meta: null, izin: false, degisti: false, hata: '', calisiyor: false};
const CL_DESTEK = typeof window.showOpenFilePicker === 'function';
async function clIzin(iste) {
  if (!CL.h) return false;
  try { const o = {mode: 'read'}; if ((await CL.h.queryPermission(o)) === 'granted') return true; if (iste) return (await CL.h.requestPermission(o)) === 'granted'; } catch (e) { CL.hata = e.message; }
  return false;
}
async function clKontrol(otomatik) { // dosya değişmiş mi? izin varsa ve değiştiyse yeniden yükler
  if (!CL.h || CL.calisiyor) return;
  CL.izin = await clIzin(false); if (!CL.izin) { CL.degisti = false; return; }
  try { const f = await CL.h.getFile(); CL.hata = ''; CL.degisti = !CL.meta || f.lastModified !== CL.meta.lastModified;
    if (CL.degisti && otomatik) await clYukle(f, true); }
  catch (e) { CL.hata = 'Dosya okunamadı: ' + e.message + ' (dosya taşınmış, silinmiş ya da OneDrive\'da yalnızca çevrimiçi olabilir)'; }
}
async function clYukle(file, otomatik) {
  CL.calisiyor = true;
  try {
    // aynı dosyanın önceki yüklemesini kaldırıp yeniden okur (OneDrive'daki satır silinmişse uygulamadan da düşer)
    S.creds = S.creds.filter(r => r.file !== file.name); S.credFiles = S.credFiles.filter(m => m.name !== file.name); S.credHam = (S.credHam || []).filter(x => x.dosya !== file.name);
    await IDB.set('credHam', S.credHam);
    const r = await loadCredFile(file);
    CL.meta = {ad: file.name, lastModified: file.lastModified, yuklendi: new Date().toISOString(), n: r.n}; CL.degisti = false; CL.hata = '';
    await IDB.set('credLinkMeta', CL.meta);
    toast(`${otomatik ? 'Bağlı dosya güncellenmiş, yeniden yüklendi' : 'Bağlı dosya yüklendi'}: ${file.name} · ${r.n} satır`, 6000);
  } catch (e) { CL.hata = e.message; toast('Bağlı dosya okunamadı: ' + e.message, 7000); }
  finally { CL.calisiyor = false; }
  render();
}
async function credLinkBagla() {
  if (!CL_DESTEK) return toast('Bu tarayıcı dosya bağlamayı desteklemiyor. Microsoft Edge veya Google Chrome kullanın.', 7000);
  let h; try { [h] = await window.showOpenFilePicker({types: [{description: 'Credential Excel', accept: {'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx', '.xlsm'], 'application/vnd.ms-excel': ['.xls']}}], multiple: false}); } catch (e) { return; }
  CL.h = h; CL.meta = null; await IDB.set('credLink', h); await IDB.del('credLinkMeta');
  CL.izin = await clIzin(true); if (CL.izin) await clYukle(await h.getFile(), false); else render();
}
async function credLinkYenile() { if (!(await clIzin(true))) { CL.hata = 'Dosyayı okuma izni verilmedi.'; render(); return; } CL.izin = true; try { await clYukle(await CL.h.getFile(), false); } catch (e) { CL.hata = e.message; render(); } }
async function credLinkKes() { if (!confirm('Bağlı dosya bağlantısı kaldırılsın mı? Yüklenmiş credential verisi silinmez.')) return; CL.h = null; CL.meta = null; CL.degisti = false; await IDB.del('credLink'); await IDB.del('credLinkMeta'); render(); }
async function credLinkBaslat() {
  try { CL.h = (await IDB.get('credLink')) || null; CL.meta = (await IDB.get('credLinkMeta')) || null; } catch (e) { CL.h = null; }
  if (!CL.h) return; await clKontrol(true); if (!CL.calisiyor) render();
}
function credLinkKutu() {
  const tarih = v => v ? new Date(v).toLocaleString('tr-TR', {dateStyle: 'short', timeStyle: 'short'}) : '–';
  if (!CL.h) return `<div class="link-durum"><span>${IC.link}</span><div style="flex:1 1 420px"><b>OneDrive'daki credential dosyasını bağla</b><div class="small" style="color:var(--mut)">Dosyayı bir kez seçin; uygulama her açılışta ve pencereye döndüğünüzde dosyanın güncellenip güncellenmediğine bakar, değiştiyse yeniden yükler. Dosya internetten çekilmez, OneDrive'ın bilgisayarınıza eşitlediği kopya okunur.</div>
    <details class="nasil" style="margin:4px 0 0"><summary>Nasıl hazırlanır?</summary><ol>
    <li>Credential Excel'i OneDrive'da ya da paylaşılan SharePoint klasöründe tutun. Paylaşılan klasörse OneDrive'da <b>Kısayol ekle (Add shortcut to My files)</b> ile bilgisayarınıza eşitleyin.</li>
    <li>Dosya Gezgini'nde dosyaya sağ tıklayıp <b>Bu cihazda her zaman tut</b>'u seçin (yalnızca çevrimiçi dosyalar okunamaz).</li>
    <li>Aşağıdaki <b>Dosyayı bağla</b> ile OneDrive klasöründeki dosyayı seçin. Edge veya Chrome gerekir.</li></ol></details></div>
    <button class="b pri" data-act="credLinkBagla"${CL_DESTEK ? '' : ' disabled title="Edge veya Chrome gerekir"'}>Dosyayı bağla</button></div>`;
  const M = CL.meta || {}, uyari = !CL.izin || CL.degisti || CL.hata;
  return `<div class="link-durum${uyari ? ' uyari' : ''}"><span>${IC.link}</span><div style="flex:1 1 420px"><b>Bağlı dosya: ${esc(CL.h.name)}</b>
    <div class="small" style="color:var(--mut)">${CL.hata ? esc(CL.hata) : !CL.izin ? 'Tarayıcı dosyayı tekrar okumak için izin istiyor. Yenile\'ye basın.' : CL.degisti ? 'Dosya OneDrive\'da güncellenmiş.' : `Güncel · son yükleme ${tarih(M.yuklendi)} · dosya tarihi ${tarih(M.lastModified)} · ${fmtN(M.n || 0)} satır`}</div></div>
    <button class="b${uyari ? ' pri' : ''}" data-act="credLinkYenile">${IC.yenile} Yenile</button><button class="b" data-act="credLinkBagla">Başka dosya</button><button class="b" data-act="credLinkKes">Bağlantıyı kaldır</button></div>`;
}
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('[data-act^="credLink"]'); if (!a) return;
  e.stopImmediatePropagation(); const k = a.dataset.act;
  if (k === 'credLinkBagla') credLinkBagla(); else if (k === 'credLinkYenile') credLinkYenile(); else if (k === 'credLinkKes') credLinkKes();
}, true);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && CL.h) clKontrol(true).then(() => { if (S.ui && S.ui.tab === 'cred' && !CL.calisiyor) render(); }); });
