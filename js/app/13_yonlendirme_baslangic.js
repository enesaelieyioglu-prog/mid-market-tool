/* EY Opportunities — 13_yonlendirme_baslangic.js
   Sayfa yönlendirme (render), tıklama/değişiklik olayları, başlangıç (init).
   Bu dosya js/app/ altındaki parçalardan biridir; parçalar index.html'deki sırayla yüklenir ve ortak değişkenleri paylaşır. */
'use strict';
// ---------- yönlendirme ----------
const VIEWS = {katmanlar: renderKatmanlar, denetim: renderDenetim, kisiler: renderKisiler, odak: renderOdak, tanim: renderTanim, ilg: renderIlGorunumu, oneriler: renderOneriler, headroom: renderHeadroom, buyume: renderBuyume, ham: renderHam, giris: renderGiris, sektorler: renderSektorler, ozet: renderOzet, harita: renderHarita, hikaye: renderHikaye, firmalar: renderFirmalar, cred: renderCred, eslestirme: renderEslestirme, firsatlar: renderFirsatlar, partner: renderPartner, ayarlar: renderAyarlar, veri: renderVeri, kilavuz: renderKilavuz};
const SAYFALAR = [['giris', 'Giriş'], ['tanim', 'Mid market tanımı'], ['ilg', 'İl görünümü'], ['odak', 'Odak puanı'], ['kisiler', "Kişiler ve eski EY'liler"], ['ozet', 'Özet'], ['oneriler', 'Firma önerileri'], ['buyume', 'Büyüme Alanları'], ['headroom', 'Growth Headroom'], ['denetim', 'Denetçiler'], ['sektorler', 'Sektörler'], ['harita', 'Harita'], ['hikaye', 'Hikaye'], ['firmalar', 'Firmalar'], ['cred', 'EY Credentials'], ['ham', 'Ham Veri Analizi'], ['eslestirme', 'Eşleştirme'], ['firsatlar', 'Fırsatlar'], ['partner', 'Partnerler'], ['ayarlar', 'Ayarlar'], ['katmanlar', 'Veri katmanları'], ['veri', 'Veri Yönetimi'], ['kilavuz', 'Kılavuz']];
const KILITLI = ['ayarlar', 'giris', 'tanim']; // gizlenemez (sayfaları geri açmak için)
const sayfaAcik = k => KILITLI.includes(k) || (!S.gor.gizli.includes(k) && (k !== 'partner' || P()));
function render() {
  if (!sayfaAcik(S.ui.tab)) S.ui.tab = (SAYFALAR.find(([k]) => sayfaAcik(k)) || ['ayarlar'])[0];
  document.querySelectorAll('nav button').forEach(b => { b.classList.toggle('on', b.dataset.tab === S.ui.tab); b.style.display = sayfaAcik(b.dataset.tab) ? '' : 'none'; });
  document.querySelectorAll('nav .ngrp').forEach(g => { g.style.display = [...g.querySelectorAll('button')].some(b => b.style.display !== 'none') ? '' : 'none'; });
  const pend = [...S.clientRes.values()].filter(r => r.st === 'inceleme').length;
  $('#nav-esl').textContent = 'Eşleştirme' + (pend ? ` (${pend})` : '');
  statusYaz();
  (S.ui.tab === 'partner' && !P() ? VIEWS.ozet : VIEWS[S.ui.tab])();
}
function statusYaz() { const ts = $('#tsec'); if (ts) ts.innerHTML = tanimSecici() + donemSecici(); const el = $('#status'); if (el) el.innerHTML = `${S.creds.length ? `<b>${fmtN(S.creds.length)}</b> engagement` : 'credential yok'}${ortakDurumMetni()} · <a href="#" data-go="giris" class="odak" title="Service line odağını değiştir">Odak: <b>${esc(odak() === 'Tümü' ? 'Tüm EY' : odak())}</b></a>`; }

document.addEventListener('click', async e => {
  const t = e.target;
  if (t.classList && (t.classList.contains('selc') || t.id === 'selAll')) return;
  const nav = t.closest('nav button'); if (nav) { S.ui.tab = nav.dataset.tab; render(); return; }
  const go = t.closest('[data-go]'); if (go) { e.preventDefault(); S.ui.tab = go.dataset.go; if (go.dataset.atabGo) S.ui.atab = go.dataset.atabGo; $('#modal').style.display = 'none'; render(); return; }
  if (t.closest('.x') || t.id === 'modal') { $('#modal').style.display = 'none'; return; }
  const ilr = t.closest('tr[data-il]'); if (ilr) { S.ui.il = ilr.dataset.il; render(); window.scrollTo({top: 0, behavior: 'smooth'}); return; }
  const sortTh = t.closest('th[data-sort]'); if (sortTh) { const [k, c] = sortTh.dataset.sort.split('|'); const s = S.ui.sort[k]; S.ui.sort[k] = {c, d: s && s.c === c ? -s.d : (['ad', 'il', 'sira'].includes(c) ? 1 : -1)}; render(); return; }
  const ul = t.closest('[data-unlink]'); if (ul) { const k = ul.dataset.unlink; const f = S.clientRes.get(k).fid; await setDecision(k, {st: 'red', rej: [...((S.dict[k] && S.dict[k].rej) || []), f]}); firmModal(f); render(); return; }
  const hd = t.closest('[data-hd]'); if (hd && S.ui.tab === 'ham') { const H = S.ui.ham; for (const [d, v] of JSON.parse(hd.dataset.hd)) { H.dr = (H.dr || []).filter(z => z[0] !== d); H.dr.push([d, v]); } if (hd.dataset.hv) H.view = hd.dataset.hv; render(); return; }
  const hdx = t.closest('[data-hdx]'); if (hdx) { const H = S.ui.ham; if (hdx.dataset.hdx === 'all') H.dr = []; else H.dr.splice(+hdx.dataset.hdx, 1); render(); return; }
  const hsx = t.closest('[data-hsx]'); if (hsx) { Object.assign(S.ui.ham, {sx: +hsx.dataset.hsx, ssc: null, sq: ''}); render(); return; }
  const hso = t.closest('th[data-hsort]'); if (hso) { const j = +hso.dataset.hsort, H = S.ui.ham; H.ssd = H.ssc === j ? -(H.ssd || 1) : 1; H.ssc = j; render(); return; }
  const hfx = t.closest('[data-hamfx]'); if (hfx) { S.ui.ham[hfx.dataset.hamfx] = ''; render(); return; }
  const htz = t.closest('[data-hamtemiz]'); if (htz) { Object.assign(S.ui.ham, {kat: [], fy: '', slg: '', p: '', iso: '', sek: '', q: '', dr: []}); render(); return; }
  const hks = t.closest('[data-hksl]'); if (hks) { S.ui.ham.kslSel = hks.dataset.hksl; render(); return; }
  const hdk = t.closest('[data-hdk]'); if (hdk) { S.ui.ham.dk = hdk.dataset.hdk; S.ui.ham.ddur = ''; S.ui.ham.dband = ''; render(); return; }
  const hbd = t.closest('[data-hband]'); if (hbd) { S.ui.ham.dband = S.ui.ham.dband === hbd.dataset.hband ? '' : hbd.dataset.hband; render(); return; }
  const hv = t.closest('[data-hview]'); if (hv) { S.ui.ham.view = hv.dataset.hview; render(); return; }
  const cli = t.closest('[data-client]'); if (cli && !t.closest('[data-fid]')) { e.preventDefault(); clientModal(cli.dataset.client); return; }
  const ghk = t.closest('[data-ghk]'); if (ghk) { e.preventDefault(); ghExport(ghk.dataset.ghk); return; }
  const fid = t.closest('[data-fid]'); if (fid) { e.preventDefault(); firmModal(fid.dataset.fid); return; }
  const ks = t.closest('[data-ksek]'); if (ks) { e.preventDefault(); sektorOdakModal(ks.dataset.ksek); return; }
  const sod = t.closest('[data-sodak]'); if (sod) { e.preventDefault(); sektorOdakModal(sod.dataset.sodak, sod.dataset.sodakkapv); if (sod.dataset.sodakt) { S.ui.sodak.t = sod.dataset.sodakt; sektorOdakModal(); } return; }
  const sodRe = () => { const d = $('[data-sodakdet]'); if (d && S.ui.sodak) S.ui.sodak.acik = d.open; const sc = $('#mbody .scroll'), top = sc ? sc.scrollTop : 0; sektorOdakModal(); };
  const sot = t.closest('[data-sotema]'); if (sot && S.ui.sodak) { e.preventDefault(); S.ui.sodak.t = S.ui.sodak.t === sot.dataset.sotema ? '' : sot.dataset.sotema; sodRe(); return; }
  const sos = t.closest('[data-sodaksek]'); if (sos && S.ui.sodak) { S.ui.sodak.sek2 = sos.dataset.sodaksek; sodRe(); return; }
  const sox = t.closest('[data-sodakx]'); if (sox) { sektorOdakExport(); return; }
  const gh = t.closest('[data-gh]'); if (gh) { e.preventDefault(); ghDetay(gh.dataset.gh); return; }
  const mf = t.closest('[data-mf]'); if (mf) { S.ui.mfilter = mf.dataset.mf; render(); return; }
  const hsv = t.closest('[data-hsev]'); if (hsv) { S.ui.hsev = hsv.dataset.hsev; S.ui.il = null; render(); return; }
  const hkp = t.closest('[data-hkap]'); if (hkp) { S.ui.hkap = hkp.dataset.hkap; S.ui.il = null; S.ui.hsev = 'il'; render(); window.scrollTo({top: 0, behavior: 'smooth'}); return; }
  const hri = t.closest('[data-hril]'); if (hri) { S.ui.hril = S.ui.hril === hri.dataset.hril ? '' : hri.dataset.hril; render(); return; }
  const bbk = t.closest('[data-bbk]'); if (bbk) { S.ui.bbk = bbk.dataset.bbk; render(); return; }
  const eyil = t.closest('[data-eyil]'); if (eyil) { e.preventDefault(); S.ui.il = eyil.dataset.eyil; S.ui.hsev = 'il'; S.ui.hkap = ''; render(); window.scrollTo({top: 0, behavior: 'smooth'}); return; }
  const hdr = t.closest('[data-hdrill]'); if (hdr) { const [lv, k] = hdr.dataset.hdrill.split('|'); S.ui.hkap = lv === 'bolge' ? (k === 'Marmara' ? 'mar' : (k === 'Belirsiz' ? '' : 'b:' + k)) : 'g:' + k; S.ui.hsev = 'il'; S.ui.il = null; render(); window.scrollTo(0, 0); return; }
  const hk = t.closest('[data-hamkat]'); if (hk) { const k = hk.dataset.hamkat, H = S.ui.ham; H.kat = !k ? [] : H.kat.includes(k) ? H.kat.filter(x => x !== k) : [...H.kat, k]; render(); return; }
  const od = t.closest('[data-odak]'); if (od) { e.stopPropagation(); await odakSec(od.dataset.odak); S.ui.gsl = null; S.ui.tab = sayfaAcik('ozet') ? 'ozet' : 'giris'; render(); toast('Odak: ' + (od.dataset.odak === 'Tümü' ? 'Tüm EY' : od.dataset.odak) + ' — EY erişimi, fırsatlar ve partner analizleri bu service line\'a göre hesaplanıyor.', 5000); return; }
  const gsl = t.closest('[data-gsl]'); if (gsl) { S.ui.gsl = gsl.dataset.gsl; render(); return; }
  const hg = t.closest('[data-hizmet-go]'); if (hg) { S.ui.hizmet = hg.dataset.hizmetGo; S.ui.opp = 'hizmet'; S.ui.tab = 'firsatlar'; render(); window.scrollTo(0, 0); return; }
  const sg = t.closest('[data-sek-go]'); if (sg) { const [k, al] = sg.dataset.sekGo.split('|'); S.ui.fes = k; S.ui.fal = al || ''; S.ui.tab = 'firmalar'; render(); window.scrollTo(0, 0); return; }
  const sf = t.closest('[data-sek-firsat]'); if (sf) { S.ui.fes = sf.dataset.sekFirsat; S.ui.fal = ''; S.ui.opp = 'hizmet'; S.ui.tab = 'firsatlar'; render(); window.scrollTo(0, 0); return; }
  const op = t.closest('[data-opp]'); if (op) { S.ui.opp = op.dataset.opp; render(); return; }
  const og = t.closest('[data-opp-go]'); if (og) { e.preventDefault(); S.ui.opp = og.dataset.oppGo; S.ui.tab = 'firsatlar'; render(); return; }
  const gr = t.closest('[data-gerial]'); if (gr) { await gerial(gr.dataset.gerial); return; }
  const dc = t.closest('[data-delcred]'); if (dc) { await silCred(+dc.dataset.delcred); return; }
  const di = t.closest('[data-deliso]'); if (di) { const [l, y] = di.dataset.deliso.split('|').map(Number); await silIso(l, y); return; }
  const kd = t.closest('[data-kaydet]'); if (kd) { await kaydetFirma(kd.dataset.kaydet); return; }
  const ovs = t.closest('[data-ovsil]'); if (ovs) { clearOvLog(ovs.dataset.ovsil); delete S.ov[ovs.dataset.ovsil]; await IDB.set('ov', S.ov); rebuildFirm(); if ($('#modal').style.display === 'flex') firmModal(ovs.dataset.ovsil); render(); toast('Değişiklikler geri alındı.'); return; }
  const ata = t.closest('[data-ata]'); if (ata) { const [fid, p] = ata.dataset.ata.split('|'); await saveOv(fid, {partner: p, hedef: true}); render(); toast('Hedef olarak atandı.'); return; }
  const prt = t.closest('[data-partner]'); if (prt) { S.ui.partner = prt.dataset.partner || null; render(); window.scrollTo(0, 0); return; }
  const hl = t.closest('[data-hlvl]'); if (hl) { S.ui.hlvl = hl.dataset.hlvl; S.ui.hsek = null; render(); return; }
  const hs = t.closest('[data-hsek]'); if (hs) { e.preventDefault(); S.ui.hsek = hs.dataset.hsek; render(); setTimeout(() => { const c = $('#hsekDetay'); if (c) c.scrollIntoView({behavior: 'smooth'}); }, 50); return; }
  const hzs = t.closest('[data-hzsek]'); if (hzs) { const [sl, i, sk] = hzs.dataset.hzsek.split('|'); S.ui.hizmet = sl + '|' + i; S.ui.opp = 'hizmet'; if (sk) { S.ui.fes = sk; S.ui.fal = ''; } S.ui.tab = 'firsatlar'; render(); window.scrollTo(0, 0); return; }
  const at = t.closest('[data-atab]'); if (at) { S.ui.atab = at.dataset.atab; render(); return; }
  const sks = t.closest('[data-seksil]'); if (sks) { if (!confirm(sks.dataset.seksil + ' sektörü silinsin mi?')) return; S.ayar.liderler = {...SEKTOR.liderler}; delete S.ayar.liderler[sks.dataset.seksil]; S.ayar.sekSil = [...new Set([...(S.ayar.sekSil || []), sks.dataset.seksil])]; await saveAyar(); render(); return; }
  const ps = t.closest('[data-psil]'); if (ps) { S.ayar.partnerler = partnerAyar().filter(p => p !== ps.dataset.psil); ayarLog(); await IDB.set('ayar', S.ayar); render(); return; }
  const sfl = t.closest('[data-sfil]'); if (sfl) { S.ui.sfil = sfl.dataset.sfil; render(); return; }
  const tm = t.closest('[data-tema]'); if (tm) { S.ui.tema = tm.dataset.tema; S.ui.sort.seg = null; render(); return; }
  const sv = t.closest('[data-seviye]'); if (sv) { S.ui.seviye = sv.dataset.seviye; render(); return; }
  const pk = t.closest('[data-pick]'); if (pk) { e.preventDefault(); const [k, f] = pk.dataset.pick.split('|'); await setDecision(k, {st: 'onay', fid: f}); render(); return; }
  const dec = t.closest('[data-dec]'); if (dec) { const [k, d] = dec.dataset.dec.split('|'); const r = S.clientRes.get(k);
    if (d === 'ok') await setDecision(k, {st: 'onay', fid: r.fid});
    else if (d === 'rej') await setDecision(k, {st: 'red', rej: [...((S.dict[k] && S.dict[k].rej) || []), r.fid]});
    else if (d === 'iso') await setDecision(k, {st: 'isodisi'});
    else if (d === 'undo') await setDecision(k, null);
    render(); return; }
  const ac = t.closest('[data-act]'); if (ac) { e.preventDefault(); act(ac.dataset.act); return; }
  const dd = t.closest('.dd div[data-sel]'); if (dd) { const [k, f] = dd.dataset.sel.split('|'); await setDecision(k, {st: 'onay', fid: f}); render(); return; }
});
document.addEventListener('change', e => {
  if (e.target.classList.contains('selc')) { const id = e.target.dataset.sel; if (e.target.checked) S.sel.add(id); else S.sel.delete(id); const bb = $('#bulkwrap'); if (bb) bb.innerHTML = topluBar(); return; }
  if (e.target.id === 'selAll') { document.querySelectorAll('.selc').forEach(c => { c.checked = e.target.checked; if (c.checked) S.sel.add(c.dataset.sel); else S.sel.delete(c.dataset.sel); }); const bb = $('#bulkwrap'); if (bb) bb.innerHTML = topluBar(); return; }
  if (e.target.id === 'b_alan') { $('#b_deger').innerHTML = bulkDeger(e.target.value); return; }
  if (e.target.dataset.ham && e.target.tagName === 'SELECT') { S.ui.ham[e.target.dataset.ham] = e.target.value; if (e.target.dataset.ham === 'kslLvl') S.ui.ham.kslSel = null; render(); return; }
  if (e.target.hasAttribute('data-pbsec')) { S.gor.pb = e.target.value; IDB.set('gorunum', S.gor); render(); if (S.ui.sodak && $('#modal').style.display === 'flex' && $('[data-sodakkap]')) sektorOdakModal(); return; }
  if (e.target.hasAttribute('data-sodakkap') && S.ui.sodak) { S.ui.sodak.kap = e.target.value; S.ui.sodak.t = ''; sektorOdakModal(); return; }
  if (e.target.dataset.hamchk) { S.ui.ham[e.target.dataset.hamchk] = e.target.checked; render(); return; }
  if (e.target.dataset.gorp) { S.gor.partner = e.target.checked; IDB.set('gorunum', S.gor); YC.key = ''; render(); toast(e.target.checked ? 'Partner bilgileri gösteriliyor.' : 'Partner bilgileri gizlendi.'); return; }
  if (e.target.dataset.gor) { const k = e.target.dataset.gor; S.gor.gizli = e.target.checked ? S.gor.gizli.filter(x => x !== k) : [...new Set([...S.gor.gizli, k])]; IDB.set('gorunum', S.gor); render(); return; }
  if (e.target.dataset.ozgor) { const k = e.target.dataset.ozgor; S.gor.ozetGizli = e.target.checked ? S.gor.ozetGizli.filter(x => x !== k) : [...new Set([...S.gor.ozetGizli, k])]; IDB.set('gorunum', S.gor); return; }
  if (e.target.dataset.chk) { S.ui[e.target.dataset.chk] = e.target.checked; render(); return; }
  const u = e.target.dataset.ui; if (!u) return; let v = e.target.value; if (u === 'fes') S.ui.fal = ''; if (u === 'year' || u === 'base') v = +v; S.ui[u] = v; if (u === 'list' || u === 'year') {} render(); });
let qT; document.addEventListener('input', e => {
  if (e.target.dataset.ham === 'sq') { clearTimeout(qT); qT = setTimeout(() => { S.ui.ham.sq = e.target.value; render(); const i = $('[data-ham=sq]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 300); return; }
  if (e.target.dataset.ham === 'dq') { clearTimeout(qT); qT = setTimeout(() => { S.ui.ham.dq = e.target.value; render(); const i = $('[data-ham=dq]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 300); return; }
  if (e.target.dataset.ham === 'q') { clearTimeout(qT); qT = setTimeout(() => { S.ui.ham.q = e.target.value; render(); const i = $('[data-ham=q]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 300); return; }
  const u = e.target.dataset.ui; if (u === 'q') { clearTimeout(qT); qT = setTimeout(() => { S.ui.q = e.target.value; render(); const i = $('[data-ui=q]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); return; }
  const fs = e.target.dataset.fsearch; if (fs != null) { const q = trl(e.target.value), dd = e.target.nextElementSibling; if (q.length < 2) { dd.hidden = true; return; }
    const res = [...S.firms.values()].filter(f => f.names.some(n => trl(n).includes(q))).slice(0, 12);
    dd.innerHTML = res.map(f => `<div data-sel="${esc(fs)}|${f.id}">${esc(f.name)} <span class="muted">${esc(f.il || '')}</span></div>`).join('') || '<div class="muted">bulunamadı</div>'; dd.hidden = false; }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') $('#modal').style.display = 'none'; });

// ---------- başlangıç ----------
(async function init() {
  MAP.forEach(c => { MAPKEY[keyName(c.name)] = c.name; MAPREG[c.name] = c.region || ''; MAPREG_BASE[c.name] = c.region || ''; }); MAPKEY[keyName('Hakkari')] = 'Hakkâri'; MAPKEY['afyon'] = 'Afyonkarahisar';
  await IDB.open();
  for (const k of ['isoExtra', 'isoFiles', 'creds', 'credFiles', 'credHam']) S[k] = (await IDB.get(k)) || [];
  S.extra = (await IDB.get('extra')) || {};
  S.ov = (await IDB.get('ov')) || {}; S.ayar = (await IDB.get('ayar')) || {}; applyAyar(); S._ayarPrev = JSON.parse(JSON.stringify(S.ayar));
  S.log = (await IDB.get('log')) || []; S.user = (await IDB.get('kullanici')) || ''; S.gor = Object.assign({gizli: [], ozetGizli: [], partner: false, sl: (typeof HIZMET !== 'undefined' && HIZMET.varsayilanOdak) || 'Tümü'}, (await IDB.get('gorunum')) || {}); await ortakBaslat();
  S.dict = (await IDB.get('dict')) || {}; await tnYukle(); await krYukle(); await odakYukle(); if (typeof hzYukle === 'function') await hzYukle();
  buildModel(); recomputeMatches(); await ksYukle(); render();
  credLinkBaslat();
})();
