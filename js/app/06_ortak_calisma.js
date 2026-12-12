/* EY Opportunities — 06_ortak_calisma.js
   Ortak çalışma: değişiklik günlüğü, OneDrive/SharePoint ortak dosyası, değişiklik geçmişi.
   Bu dosya js/app/ altındaki parçalardan biridir; parçalar index.html'deki sırayla yüklenir ve ortak değişkenleri paylaşır. */
'use strict';
// =========================================================================
// ORTAK ÇALIŞMA: değişiklik günlüğü + OneDrive/SharePoint ortak dosyası
// Ortak dosyada YALNIZCA kararlar paylaşılır (elle değişiklikler, eşleştirme
// kararları, firma ek bilgileri, tasnif ayarları). Ham credential dosyaları paylaşılmaz.
// =========================================================================
const ORTAK = {handle: null, ad: '', ok: false, sonEsitleme: null, sonMod: 0, timer: null, poll: null, mesgul: false, hata: ''};
const FSA = typeof window.showOpenFilePicker === 'function';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esitJ = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const tmz = o => { if (o && typeof o === 'object') { const c = {...o}; delete c.at; return c; } return o; };

function logChange(kind, key, field, eski, yeni) {
  if (esitJ(tmz(eski), tmz(yeni))) return;
  S.log.push({id: uid(), at: new Date().toISOString(), by: S.user || 'Ben', kind, key, field: field || '', old: eski ?? null, val: yeni ?? null});
  IDB.set('log', S.log); pushPlanla();
}
function clearOvLog(fid) { const o = S.ov[fid] || {}; for (const k of Object.keys(o)) if (k !== 'at') logChange('ov', fid, k, o[k], null); }
// Günlükte izi olmayan mevcut kayıtlar için başlangıç girdisi oluştur (ilk bağlanma / yedekten dönüş)
function baselineLog() {
  const has = new Set(S.log.map(e => e.kind + '|' + e.key + '|' + e.field)); const now = new Date().toISOString(); let n = 0;
  const add = (kind, key, field, val, at) => { if (has.has(kind + '|' + key + '|' + field)) return; S.log.push({id: uid(), at: at || now, by: S.user || 'Ben', kind, key, field, old: null, val, ilk: true}); n++; };
  for (const [fid, o] of Object.entries(S.ov)) for (const [k, v] of Object.entries(o)) if (k !== 'at') add('ov', fid, k, v, o.at);
  for (const [k, v] of Object.entries(S.dict)) add('dict', k, '', v, v.at);
  for (const [k, v] of Object.entries(S.extra)) add('extra', k, '', v);
  for (const [k, v] of Object.entries(S.ayar)) add('ayar', k, '', v);
  return n;
}
function deriveFromLog() {
  const last = new Map();
  for (const e of S.log) { const k = e.kind + '|' + e.key + '|' + e.field, p = last.get(k); if (!p || e.at > p.at || (e.at === p.at && e.id > p.id)) last.set(k, e); }
  const ov = {}, dict = {}, extra = {}, ayar = {};
  for (const e of last.values()) {
    if (e.val == null) continue;
    if (e.kind === 'ov') { const o = ov[e.key] = ov[e.key] || {}; o[e.field] = e.val; if (!o.at || e.at > o.at) o.at = e.at; }
    else if (e.kind === 'dict') dict[e.key] = e.val; else if (e.kind === 'extra') extra[e.key] = e.val; else if (e.kind === 'ayar') ayar[e.key] = e.val;
  }
  return {ov, dict, extra, ayar};
}
async function durumUygula() {
  const st = deriveFromLog(); S.ov = st.ov; S.dict = st.dict; S.extra = st.extra; S.ayar = st.ayar; S._ayarPrev = JSON.parse(JSON.stringify(S.ayar));
  for (const k of ['ov', 'dict', 'extra', 'ayar', 'log']) await IDB.set(k, S[k]);
  applyAyar(); S.extraV++; buildModel(); recomputeMatches();
}
function birlestir(remoteLog) {
  const ids = new Set(S.log.map(e => e.id)), rids = new Set((remoteLog || []).map(e => e.id)); let gelen = 0;
  for (const e of remoteLog || []) if (!ids.has(e.id)) { S.log.push(e); gelen++; }
  const giden = S.log.filter(e => !rids.has(e.id)).length;
  S.log.sort((a, b) => a.at < b.at ? -1 : a.at > b.at ? 1 : 0);
  return {gelen, giden};
}
const ortakBelge = () => ({app: 'ISO500_EY_ortak', v: 1, guncellendi: new Date().toISOString(), son: S.user || 'Ben',
  kullanicilar: [...new Set(S.log.map(e => e.by))], log: S.log});

// ---------- dosya erişimi ----------
async function izin(iste) {
  if (!ORTAK.handle) return false;
  try { const o = {mode: 'readwrite'}; if ((await ORTAK.handle.queryPermission(o)) === 'granted') return true; if (iste) return (await ORTAK.handle.requestPermission(o)) === 'granted'; } catch (e) { ORTAK.hata = e.message; }
  return false;
}
async function ortakBaslat() {
  try { const h = await IDB.get('shareHandle'); if (h) { ORTAK.handle = h; ORTAK.ad = h.name; ORTAK.ok = await izin(false); if (ORTAK.ok) setTimeout(() => esitle(true), 500); } } catch (e) { }
  if (!ORTAK.poll) ORTAK.poll = setInterval(async () => { if (!ORTAK.ok || ORTAK.mesgul) return; try { const f = await ORTAK.handle.getFile(); if (f.lastModified !== ORTAK.sonMod) esitle(true); } catch (e) { ORTAK.ok = false; ORTAK.hata = e.message; durumCiz(); } }, 60000);
}
function pushPlanla() { if (!ORTAK.ok) return; clearTimeout(ORTAK.timer); ORTAK.timer = setTimeout(() => esitle(true), 1500); }
async function esitle(sessiz) {
  if (!ORTAK.handle || ORTAK.mesgul) return;
  if (!(await izin(!sessiz))) { ORTAK.ok = false; durumCiz(); if (!sessiz) toast('Ortak dosyaya erişim izni verilmedi.'); return; }
  ORTAK.mesgul = true; ORTAK.ok = true;
  try {
    const f = await ORTAK.handle.getFile(), txt = (await f.text()).trim();
    let r = {log: []};
    if (txt) { r = JSON.parse(txt); if (r.app !== 'ISO500_EY_ortak') throw new Error('Seçilen dosya bir ISO500 × EY ortak çalışma dosyası değil.'); }
    baselineLog();
    const {gelen, giden} = birlestir(r.log);
    if (gelen) await durumUygula(); else await IDB.set('log', S.log);
    if (giden || !txt) { const w = await ORTAK.handle.createWritable(); await w.write(JSON.stringify(ortakBelge())); await w.close(); }
    ORTAK.sonMod = (await ORTAK.handle.getFile()).lastModified; ORTAK.sonEsitleme = new Date(); ORTAK.hata = '';
    if (gelen || !sessiz) { render(); toast(`Ortak dosya eşitlendi: ${gelen} yeni değişiklik alındı, ${giden} değişiklik gönderildi.`); } else durumCiz();
  } catch (e) { ORTAK.hata = e.message; toast('Eşitleme hatası: ' + e.message, 7000); durumCiz(); }
  ORTAK.mesgul = false;
}
async function ortakBaglan(yeni) {
  if (!S.user) { toast('Önce adınızı girip kaydedin; değişiklikler bu adla kaydedilir.'); return; }
  try {
    const opts = {types: [{description: 'ISO500 × EY ortak dosya', accept: {'application/json': ['.json']}}]};
    const h = yeni ? await window.showSaveFilePicker({...opts, suggestedName: 'ISO500_EY_ortak_calisma.json'}) : (await window.showOpenFilePicker(opts))[0];
    ORTAK.handle = h; ORTAK.ad = h.name; await IDB.set('shareHandle', h);
    ORTAK.ok = await izin(true); await esitle(false);
  } catch (e) { if (e.name !== 'AbortError') toast('Bağlanılamadı: ' + e.message, 7000); }
}
async function ortakKes() { if (!confirm('Ortak dosya bağlantısı kesilsin mi? Yerel verileriniz silinmez.')) return; ORTAK.handle = null; ORTAK.ok = false; ORTAK.ad = ''; await IDB.del('shareHandle'); render(); }
// Elle (File System Access desteklenmiyorsa): indir / dosyadan birleştir
function ortakIndir() { baselineLog(); IDB.set('log', S.log); download('ISO500_EY_ortak_calisma.json', JSON.stringify(ortakBelge()), 'application/json'); }
async function ortakDosyadanBirlestir(file) {
  try { const r = JSON.parse(await file.text()); if (r.app !== 'ISO500_EY_ortak') throw new Error('ortak çalışma dosyası değil');
    baselineLog(); const {gelen, giden} = birlestir(r.log); await durumUygula(); render();
    toast(`${gelen} yeni değişiklik alındı. Sizde ${giden} değişiklik daha var; paylaşmak için "Ortak dosyayı indir" ile güncel dosyayı ortak klasöre koyun.`, 8000);
  } catch (e) { toast('Birleştirilemedi: ' + e.message, 7000); }
}

// ---------- arayüz ----------
function durumCiz() { statusYaz(); }
function ortakDurumMetni() {
  if (!ORTAK.handle) return '';
  return ORTAK.ok ? ` · Ortak: <b>✓</b> ${ORTAK.sonEsitleme ? ORTAK.sonEsitleme.toTimeString().slice(0, 5) : ''}` : ' · Ortak: <a href="#" data-go="veri" style="color:#FFE600">yeniden bağlan</a>';
}
function ortakKarti() {
  const kisiler = [...new Set(S.log.map(e => e.by))];
  return `<div class="card" style="border-color:#EFDD5C;margin-bottom:14px"><h3>Ortak çalışma <small>OneDrive / SharePoint / Teams klasörü üzerinden ekip ile</small></h3>
  <div class="grid2"><div>
   <p class="small" style="line-height:1.6"><b>Nasıl çalışır?</b> Ekibin erişebildiği bir SharePoint/Teams klasörünü OneDrive ile bilgisayarınıza senkronlayın. Bir kişi <b>Yeni ortak dosya oluştur</b> ile dosyayı o klasöre kaydeder; diğerleri <b>Mevcut ortak dosyayı seç</b> ile aynı dosyayı seçer. Sonrasında elle yapılan değişiklikler (sektör, EY erişimi, partner, hedef, not), eşleştirme kararları, firma ek bilgileri ve tasnif ayarları kim tarafından ve ne zaman yapıldığıyla birlikte otomatik paylaşılır; uygulama dosyayı dakikada bir kontrol eder.</p>
   <p class="small muted"><b>Paylaşılmayan:</b> ham credential dosyaları (engagement adları, partner/manager isimleri) — bunlar yalnızca yükleyen kişinin bilgisayarında kalır. <b>Paylaşılan:</b> eşleştirme kararları müşteri adlarını içerir; klasör erişimini yalnızca yetkili ekip üyelerine verin.</p>
  </div><div>
   <div class="toolbar"><label>Adınız (değişiklik geçmişinde görünür)<input type="text" id="kullaniciAd" value="${esc(S.user)}" placeholder="Ad Soyad" style="width:220px"></label><button class="b" data-act="adKaydet" style="align-self:flex-end">Kaydet</button></div>
   ${FSA ? `<div class="toolbar">${ORTAK.handle ? `<span><b>Bağlı dosya:</b> ${esc(ORTAK.ad)} ${ORTAK.ok ? '<span class="pill p-akt">bağlı</span>' : '<span class="pill p-red">izin gerekli</span>'}</span>` : '<span class="muted">Ortak dosyaya bağlı değil.</span>'}</div>
   <div class="toolbar">${ORTAK.handle ? `<button class="b pri" data-act="esitle">${ORTAK.ok ? 'Şimdi eşitle' : 'Yeniden bağlan ve eşitle'}</button><button class="b" data-act="ortakKes">Bağlantıyı kes</button>` : `<button class="b pri" data-act="ortakYeni">Yeni ortak dosya oluştur</button><button class="b" data-act="ortakSec">Mevcut ortak dosyayı seç</button>`}</div>
   <p class="src">${ORTAK.sonEsitleme ? 'Son eşitleme: ' + ORTAK.sonEsitleme.toLocaleString('tr-TR') : ''}${ORTAK.hata ? ' · <b style="color:var(--bad)">' + esc(ORTAK.hata) + '</b>' : ''}</p>`
   : `<div class="note">Bu tarayıcı ortak dosyaya doğrudan yazmayı desteklemiyor; Edge veya Chrome kullanın. Alternatif: aşağıdaki elle yöntem.</div>`}
   <details class="small" style="margin-top:6px"><summary>Elle yöntem (otomatik bağlantı kullanılamazsa)</summary>
    <div class="toolbar" style="margin-top:6px"><button class="b sm" data-act="ortakIndir">Ortak dosyayı indir (değişikliklerimle)</button><button class="b sm" data-act="ortakIceAl">Ortak dosyadan birleştir</button><input type="file" id="fOrtak" accept=".json" hidden></div>
    <p class="muted">İndirdiğiniz dosyayı ortak klasördeki eskisinin yerine koyun; başkalarının değişikliklerini almak için ortak klasördeki dosyayı "birleştir" ile yükleyin.</p></details>
   <p class="src">Değişiklik geçmişi: ${S.log.length} kayıt · ${kisiler.length} kişi${kisiler.length ? ' (' + esc(kisiler.slice(0, 6).join(', ')) + ')' : ''} · <a href="#" data-go="ayarlar" data-atab-go="gecmis">Geçmişi gör</a></p>
  </div></div></div>`;
}
const KIND_AD = {ov: 'Firma düzenlemesi', dict: 'Eşleştirme kararı', extra: 'Firma ek bilgisi', ayar: 'Tasnif ayarı'};
const ALAN_AD = {il: 'İl (düzeltme)', bolgeG: 'Bölge grubu', ilBolge: 'İl → coğrafi bölge', ilGrup: 'İl → bölge grubu', gruplar: 'Bölge grupları', sek: 'EY sektörü', alt: 'Alt sektör', ofis: 'EY ofisi', ey: 'EY erişimi', partner: 'Sorumlu partner', hedef: 'Hedef listesi', haric: 'Analiz dışı', not: 'Not',
  nace: 'NACE eşlemesi', liderler: 'Sektörler/liderler', ofisler: 'Ofis listesi', cekirdek: 'Çekirdek bölge', partnerler: 'Partner listesi'};
function degerYaz(e, v) {
  if (v == null) return '<span class="muted">—</span>';
  if (e.kind === 'ov') { if (e.field === 'ey') return {aktif: 'Var – aktif', gecmis: 'Var – geçmiş', yok: 'Yok'}[v] || v; if (v === true) return 'Evet'; return esc(String(v)); }
  if (e.kind === 'dict') { const f = v.fid ? S.firms.get(v.fid) : null; return esc({onay: 'Onaylı', red: 'Reddedildi', isodisi: 'ISO dışı'}[v.st] || v.st) + (f ? ': ' + esc(f.name) : ''); }
  if (e.kind === 'extra') return esc([v.kurulus ? 'kuruluş ' + v.kurulus : '', v.aile ? 'aile: ' + v.aile : '', v.grup ? 'grup: ' + v.grup : ''].filter(Boolean).join(' · ') || '(bilgi)');
  if (e.kind === 'ayar') return Array.isArray(v) ? esc(v.join(', ')) : '<span class="muted">(ayar değeri)</span>';
  return esc(JSON.stringify(v));
}
function kayitAd(e) {
  if (e.kind === 'ov' || e.kind === 'extra') { const f = S.firms.get(e.key); return f ? `<a href="#" data-fid="${f.id}">${esc(f.name)}</a>` : esc(e.key); }
  if (e.kind === 'dict') { const c = S.clients.find(x => x.key === e.key); return 'Müşteri: ' + esc(c ? c.name : e.key); }
  return esc(ALAN_AD[e.key] || e.key);
}
function gecmisBolumu() {
  const kisi = S.ui.gkisi || '', tur = S.ui.gtur || '', q = trl(S.ui.gq || '');
  let L = S.log.slice().reverse().filter(e => (!kisi || e.by === kisi) && (!tur || e.kind === tur) && (P() || (e.field !== 'partner' && e.key !== 'partnerler')));
  if (q) L = L.filter(e => trl(kayitAd(e)).includes(q));
  const kisiler = [...new Set(S.log.map(e => e.by))];
  return `<p class="small muted">Her değişiklik kimin tarafından, ne zaman ve neyden neye yapıldığıyla kaydedilir; ortak dosyaya bağlıyken ekipteki herkesin değişiklikleri burada görünür. <b>Geri al</b> eski değeri geri yükler (bu da yeni bir kayıt olarak geçmişe eklenir).</p>
  <div class="toolbar"><label>Kişi<select data-ui="gkisi"><option value="">Tümü</option>${kisiler.map(k => `<option ${k === kisi ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></label>
   <label>Tür<select data-ui="gtur"><option value="">Tümü</option>${Object.entries(KIND_AD).map(([k, v]) => `<option value="${k}" ${k === tur ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
   <label>Kayıt ara<input type="search" data-ui="gq" value="${esc(S.ui.gq || '')}" placeholder="firma / müşteri"></label><button class="b sm" data-act="gecmisExport" style="align-self:flex-end">Excel'e aktar</button></div>
  <div class="scroll" style="max-height:600px"><table class="t"><thead><tr><th>Zaman</th><th>Kişi</th><th>Tür</th><th>Kayıt</th><th>Alan</th><th>Eski</th><th>Yeni</th><th></th></tr></thead><tbody>
  ${L.slice(0, 500).map(e => `<tr><td class="small">${esc(new Date(e.at).toLocaleString('tr-TR'))}${e.ilk ? '<div class="src">ilk aktarım</div>' : ''}</td><td>${esc(e.by)}</td><td class="small">${KIND_AD[e.kind] || e.kind}</td><td class="small">${kayitAd(e)}</td><td class="small">${esc(ALAN_AD[e.field] || e.field || '')}</td><td class="small">${degerYaz(e, e.old)}</td><td class="small"><b>${degerYaz(e, e.val)}</b></td><td>${e.ilk ? '' : `<button class="b sm" data-gerial="${e.id}">Geri al</button>`}</td></tr>`).join('') || '<tr><td colspan="8" class="muted">Henüz değişiklik yok.</td></tr>'}
  </tbody></table></div>${L.length > 500 ? '<p class="src">Son 500 kayıt gösteriliyor.</p>' : ''}`;
}
async function gerial(id) {
  const e = S.log.find(x => x.id === id); if (!e) return;
  if (e.kind === 'ov') await saveOv(e.key, {[e.field]: e.old});
  else if (e.kind === 'dict') { const eski = S.dict[e.key] || null; if (e.old == null) delete S.dict[e.key]; else S.dict[e.key] = e.old; logChange('dict', e.key, '', eski, e.old); await IDB.set('dict', S.dict); }
  else if (e.kind === 'extra') { const eski = S.extra[e.key] || null; if (e.old == null) delete S.extra[e.key]; else S.extra[e.key] = e.old; logChange('extra', e.key, '', eski, e.old); S.extraV++; await IDB.set('extra', S.extra); }
  else if (e.kind === 'ayar') { if (e.old == null) delete S.ayar[e.key]; else S.ayar[e.key] = e.old; await saveAyar(); }
  buildModel(); recomputeMatches(); render(); toast('Değişiklik geri alındı.');
}
async function ortakAct(a) {
  if (a === 'adKaydet') { S.user = $('#kullaniciAd').value.trim(); await IDB.set('kullanici', S.user); toast(S.user ? 'Adınız kaydedildi: ' + S.user : 'Ad silindi.'); render(); return true; }
  if (a === 'ortakYeni') { await ortakBaglan(true); return true; }
  if (a === 'ortakSec') { await ortakBaglan(false); return true; }
  if (a === 'esitle') { await esitle(false); return true; }
  if (a === 'ortakKes') { await ortakKes(); return true; }
  if (a === 'ortakIndir') { ortakIndir(); return true; }
  if (a === 'ortakIceAl') { const inp = $('#fOrtak'); inp.onchange = () => { if (inp.files[0]) ortakDosyadanBirlestir(inp.files[0]); inp.value = ''; }; inp.click(); return true; }
  if (a === 'gecmisExport') { xlsxOut(`degisiklik_gecmisi_${today()}.xlsx`, [['Değişiklik Geçmişi', S.log.slice().reverse().map(e => ({'Zaman': e.at, 'Kişi': e.by, 'Tür': KIND_AD[e.kind] || e.kind, 'Kayıt': kayitAd(e).replace(/<[^>]+>/g, ''), 'Alan': ALAN_AD[e.field] || e.field, 'Eski': degerYaz(e, e.old).replace(/<[^>]+>/g, ''), 'Yeni': degerYaz(e, e.val).replace(/<[^>]+>/g, ''), 'İlk aktarım': e.ilk ? 'Evet' : ''}))]]); return true; }
  return false;
}
