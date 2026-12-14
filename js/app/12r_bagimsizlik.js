/* =========================================================================
   BAĞIMSIZLIK UYARISI (2. sürüm)
   EY'nin (Güney Bağımsız Denetim) denetim müşterisi olan firmada danışmanlık ve diğer denetim dışı
   hizmetler verilemeyebilir. Araç bu firmaları üç kaynaktan bulur ve her yerde uyarır:
     1) KAP: firmanın son denetçisi Güney / EY (12j_denetim.js)
     2) Credential: kazanılmış bir Assurance işinin adında denetim / audit geçiyor
     3) Elle işaret: firma kartındaki "EY denetim müşterisi" düğmesi (bu bilgisayarda, S.gor.eyDen)
   Bu bir hatırlatmadır; kesin karar EY'nin bağımsızlık kontrolüyle verilir.
   ========================================================================= */
const BG_DENETIM_KELIME = /\b(audit|denetim|statutory|ifrs\s*audit|bagimsiz denetim)\b/;
function bagimsizlik(fid) {
  const k = [];
  const d = typeof dnFirma === 'function' ? dnFirma(fid) : null;
  // senin girdiğin denetçi KAP'tan önce gelir (odak çalışma alanı firma bilgisi)
  const elleDn = typeof fbAl === 'function' && FB.d ? fbAl(fid).denetci : '';
  if (elleDn && denetciGrup(elleDn) === 'EY') k.push(`Firma bilgisi: denetçisi ${elleDn}`);
  else if (!elleDn && d && d.r && d.r.denetci_grup === 'EY') k.push(`KAP: denetçisi ${d.r.denetci || 'Güney (EY)'}${d.r.yil ? ' (' + d.r.yil + ')' : ''}`);
  const e = S.firmEY && S.firmEY.get(fid);
  if (e && e.engs) { const a = e.engs.filter(r => typeof slOf === 'function' && slOf(r) === 'Assurance' && BG_DENETIM_KELIME.test(trl([r.ename, r.ssl].join(' '))));
    if (a.length) { const fy = Math.max(...a.map(r => r.fy || 0)); k.push(`Credential: ${a.length} denetim işi${fy ? ', son FY' + String(fy).slice(-2) : ''}`); } }
  if (((S.gor && S.gor.eyDen) || {})[fid]) k.push('Elle işaretlendi');
  return k.length ? k : null;
}
const bagimsizlikPill = fid => { const k = bagimsizlik(fid); return k ? `<span class="pill bg-p" title="EY denetim müşterisi olabilir: ${esc(k.join(' · '))}. Denetim dışı hizmet önermeden önce bağımsızlık kontrolü gerekir.">Bağımsızlık</span>` : ''; };
function bagimsizlikUyari(fid) {
  const k = bagimsizlik(fid), elle = ((S.gor && S.gor.eyDen) || {})[fid];
  const dugme = `<button class="lnk" data-eyden="${esc(fid)}">${elle ? 'Elle işareti kaldır' : 'EY denetim müşterisi olarak işaretle'}</button>`;
  if (!k) return `<div class="bg-yok small muted">Bağımsızlık: KAP ve credential'da EY denetimi görünmüyor. ${dugme}</div>`;
  return `<div class="bg-uyari" role="alert"><b>Bağımsızlık uyarısı: EY denetim müşterisi olabilir.</b>
    <span>Danışmanlık ve diğer denetim dışı hizmetler verilemeyebilir. Önermeden önce EY bağımsızlık kontrolü yapılmalı.</span>
    <small>Kaynak: ${esc(k.join(' · '))} · ${dugme}</small></div>`;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-eyden]'); if (!b) return;
  const fid = b.dataset.eyden, m = {...(S.gor.eyDen || {})}; if (m[fid]) delete m[fid]; else m[fid] = true;
  S.gor.eyDen = m; await IDB.set('gorunum', S.gor); firmModal(fid); render();
  toast(m[fid] ? 'Firma EY denetim müşterisi olarak işaretlendi (yalnız bu bilgisayarda).' : 'İşaret kaldırıldı.');
});
