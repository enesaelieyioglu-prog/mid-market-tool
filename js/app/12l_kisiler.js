/* Mid Market Tool — 12l_kisiler.js
   KİŞİ KATMANI: yüklediğiniz kişi listelerini (EY alumni dizini, LinkedIn bağlantı dışa aktarımı, Sales Navigator'dan
   elle derlenen liste vb.) firmalarla eşleştirir; ESKİ EY'LİLERİ işaretler. LinkedIn'e otomatik tarama yapılmaz.
   Firma kartında: eşleşen kişiler + LinkedIn'de arama bağlantıları (aramayı siz, kendi hesabınızda yaparsınız).
   Kişi verisi kişisel veridir (KVKK): yalnızca bu bilgisayarda saklanır, ortak dosyaya ve depoya gitmez. */
'use strict';

const KS_SUT = {
  ad: ['adsoyad', 'isim', 'ad', 'name', 'fullname', 'kisi'], adi: ['firstname', 'adi'], soyad: ['lastname', 'soyadi', 'soyad'],
  unvan: ['unvan', 'title', 'position', 'pozisyon', 'gorev', 'currenttitle', 'jobtitle'],
  sirket: ['guncelsirket', 'sirket', 'company', 'currentcompany', 'firma', 'kurum', 'isyeri'],
  onceki: ['oncekisirketler', 'pastcompanies', 'previouscompanies', 'deneyim', 'experience', 'gecmis', 'oncekiisyerleri'],
  ey: ['eyalumni', 'eskiey', 'eyli', 'alumni'], eyBitis: ['eyayrilis', 'eyayrilisyili', 'eyendyear', 'eycikis', 'ayrilisyili'],
  eyBirim: ['eybirim', 'eyservicelinei', 'eyserviceline', 'servicelinei', 'serviceline'], yil: ['deneyimyili', 'yearsofexperience', 'tecrube', 'deneyimyil'],
  url: ['url', 'profileurl', 'linkedin', 'linkedinurl', 'profil'], il: ['il', 'sehir', 'location', 'konum']
};
const EY_RE = /(^|[^a-z])(ey|ernst|ernstyoung|guney bagimsiz|eyturkey|eyt)([^a-z]|$)/;
const YON_RE = /(mudur|direktor|director|manager|yonetici|head|chief|cfo|ceo|coo|cto|cio|gm|genel mudur|partner|ortak|vp|vice president|baskan|president|koordinator|lider|lead)/;
const KS = {list: [], dosyalar: []};
async function ksYukle() { KS.list = (await IDB.get('kisiler')) || []; KS.dosyalar = (await IDB.get('kisiDosyalar')) || []; ksEslestir(); }
async function ksKaydet() { await IDB.set('kisiler', KS.list); await IDB.set('kisiDosyalar', KS.dosyalar); }
const ksEskiEY = k => k.eyIsaret || EY_RE.test(trl(k.onceki || '').replace(/&/g, ' ').replace(/\s+/g, ' '));
const ksYonetici = k => YON_RE.test(trl(k.unvan || ''));
// Direktör ve üstü (müdür / manager hariç): direktör, genel müdür, C-level, VP, YK, ortak
const UST_RE = /direktor|director|genel mudur|general manager|managing director|\bceo\b|\bcfo\b|\bcoo\b|\bcto\b|\bcio\b|\bchro\b|chief|vice president|\bvp\b|baskan|chairman|president|yonetim kurulu|board|\bpartner\b|kurucu|founder|owner|sahibi/;
const ksUst = k => UST_RE.test(trl(k.unvan || ''));
function ksEslestir() {
  if (!M.docs || !M.docs.length) return;
  const kur = new Map(); if (typeof KR !== 'undefined') for (const k of KR.list) kur.set(keyName(k.ad), k.id);
  for (const k of KS.list) { k.fid = null; k.kid = null; k.skor = 0; if (!k.sirket) continue;
    if (EY_RE.test(trl(k.sirket))) { k.eyHalen = true; continue; } k.eyHalen = false;
    const m = matchName(k.sirket); if (m.length && m[0].score >= REVIEW) { k.fid = m[0].fid; k.skor = m[0].score; }
    if (!k.fid) { const kk = keyName(k.sirket); for (const [key, id] of kur) if (kk.length >= 5 && (key.includes(kk) || kk.includes(key))) { k.kid = id; k.skor = 0.7; break; } } }
}
async function ksDosyaOku(file, hepsiEY, kaynak) {
  const wb = /\.(csv|txt)$/i.test(file.name) ? XLSX.read((await file.text()).replace(/^\uFEFF/, ''), {type: 'string'}) : XLSX.read(await file.arrayBuffer(), {type: 'array'}); const out = [];
  for (const sn of wb.SheetNames) {
    const aoa = XLSX.utils.sheet_to_json(wb.Sheets[sn], {header: 1, raw: false, defval: null});
    const hi = aoa.findIndex(r => r && r.some(c => [...KS_SUT.ad, ...KS_SUT.adi].includes(keyName(c)))); if (hi < 0) continue;
    const map = aoa[hi].map(c => { const k = keyName(c); for (const [f, al] of Object.entries(KS_SUT)) if (al.includes(k)) return f; return null; });
    for (let i = hi + 1; i < aoa.length; i++) { const a = aoa[i]; if (!a) continue; const o = {}; map.forEach((f, j) => { if (f && a[j] != null && a[j] !== '') o[f] = String(a[j]).trim(); });
      const ad = o.ad || [o.adi, o.soyad].filter(Boolean).join(' '); if (!ad) continue;
      const eyIsaret = hepsiEY || /^(evet|yes|true|1|x)$/i.test(o.ey || '');
      out.push({id: 'P' + keyName(ad) + '-' + keyName(o.url || o.sirket || ''), ad, unvan: o.unvan || '', sirket: o.sirket || '', onceki: o.onceki || '', eyIsaret,
        eyBitis: o.eyBitis || '', eyBirim: o.eyBirim || '', yil: numv(o.yil), url: o.url || '', il: o.il || '', dosya: file.name, kaynak: kaynak || ''}); }
  }
  if (!out.length) throw new Error('"Ad Soyad" (veya First Name / Last Name) başlıklı sütun bulunamadı.');
  const m = new Map(KS.list.map(k => [k.id, k])); for (const k of out) m.set(k.id, Object.assign(m.get(k.id) || {}, k));
  KS.list = [...m.values()]; KS.dosyalar = KS.dosyalar.filter(d => d.ad !== file.name).concat([{ad: file.name, n: out.length, ey: hepsiEY, kaynak: kaynak || '', at: new Date().toISOString()}]);
  ksEslestir(); await ksKaydet(); return out.length;
}
function ksSablonIndir() {
  const ws = XLSX.utils.aoa_to_sheet([['Ad Soyad', 'Unvan', 'Güncel şirket', 'Önceki şirketler', 'Eski EY', 'EY ayrılış yılı', 'EY service line', 'Deneyim yılı', 'İl', 'LinkedIn']]);
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Kişiler'); XLSX.writeFile(wb, 'Mid_Market_kisi_sablonu.xlsx');
}
// LinkedIn arama bağlantıları (arama kullanıcının kendi hesabında, LinkedIn arayüzünde yapılır)
const firmaKisa = n => String(n || '').split(/\s+(?=(san\.|sanayi|sanayii|tic\.|ticaret|a\.ş\.|aş|ltd|ltd\.|limited|anonim|ve\s+tic|ithalat|ihracat|pazarlama|üretim)\b)/i)[0].replace(/[-–,]+$/, '').trim();
const liAra = q => 'https://www.linkedin.com/search/results/people/?keywords=' + encodeURIComponent(q);
// Direktör ve üstü: yalnız arama bağlantısı; LinkedIn'den veri çekilmez, sonuçları kullanıcı kendi hesabında görür.
const LI_UST = '(direktör OR director OR "genel müdür" OR "general manager" OR CEO OR CFO OR COO OR CTO OR CIO OR "chief" OR "vice president" OR VP OR "yönetim kurulu" OR "board member" OR başkan OR chairman OR "managing director" OR partner OR ortak OR owner)';
const LI_C = '(CEO OR CFO OR COO OR CTO OR CIO OR CHRO OR "genel müdür" OR "general manager" OR "mali işler" OR "finans direktörü" OR "finance director" OR "yönetim kurulu başkanı" OR chairman)';
// Sales Navigator kıdem filtresi: 220 Direktör, 300 Başkan yardımcısı (VP), 310 CXO, 320 Sahip / ortak
const snAra = k => 'https://www.linkedin.com/sales/search/people?query=' + encodeURIComponent(`(keywords:${k.replace(/[(),:]/g, ' ')},filters:List((type:SENIORITY_LEVEL,values:List((id:220,selectionType:INCLUDED),(id:300,selectionType:INCLUDED),(id:310,selectionType:INCLUDED),(id:320,selectionType:INCLUDED)))))`);
const gAra = q => 'https://www.google.com/search?q=' + encodeURIComponent(q);
function liBaglantilari(ad) { const k = firmaKisa(ad);
  return `<div class="li-ara"><a class="b sm" href="${liAra(`"${k}" ${LI_UST}`)}" target="_blank" rel="noopener" title="LinkedIn: bu firmada direktör ve üstü unvanlar">Yöneticileri ara (direktör+)</a><a class="b sm" href="${liAra(`"${k}" ${LI_C}`)}" target="_blank" rel="noopener" title="LinkedIn: CEO, CFO, genel müdür, YK başkanı">C-level</a><a class="b sm" href="${snAra(k)}" target="_blank" rel="noopener" title="Sales Navigator: anahtar kelime + kıdem filtresi (Direktör, VP, CXO, Sahip/ortak). Şirket filtresini Sales Navigator'da 'Current company' ile daraltın">Sales Navigator · direktör+</a><a class="b sm" href="${gAra(`site:linkedin.com/in "${k}" ${LI_C}`)}" target="_blank" rel="noopener" title="Google üzerinden LinkedIn profilleri (giriş gerekmez)">Google'da ara</a><a class="b sm" href="${liAra(`"${k}" EY`)}" target="_blank" rel="noopener">Eski EY'lileri ara</a><a class="b sm" href="${liAra(`"${k}"`)}" target="_blank" rel="noopener">Tüm çalışanlar</a></div>
   <div class="src">Arama bağlantılarıdır: sonuçları kendi LinkedIn hesabında görürsün, uygulama LinkedIn'den veri çekmez. Bulduklarını Sales Navigator'dan dışa aktarıp Kişiler sayfasından yüklersen firma kartında listelenir.</div>`; }

function kisiKarti(fid) {
  const f = S.firms.get(fid); if (!f || !katmanAcik('kisiler')) return '';
  const L = KS.list.filter(k => k.fid === fid).sort((a, b) => (ksUst(b) - ksUst(a)) || (ksEskiEY(b) - ksEskiEY(a)) || (ksYonetici(b) - ksYonetici(a)));
  return `<div class="card" style="margin-top:12px"><h3>Kişiler <small>${L.length ? `${L.length} kişi · ${L.filter(ksUst).length} direktör ve üstü · ${L.filter(ksEskiEY).length} eski EY'li` : 'yüklenen kişi listelerinde eşleşme yok'}</small></h3>
    ${L.length ? `<table class="t"><thead><tr><th>Kişi</th><th>Unvan</th><th>EY geçmişi</th><th></th></tr></thead><tbody>${L.map(k => `<tr><td><b>${esc(k.ad)}</b></td><td>${esc(k.unvan)}${ksUst(k) ? ' <span class="pill p-akt">Direktör+</span>' : ksYonetici(k) ? ' <span class="pill p-gec">Yönetici</span>' : ''}</td><td>${ksEskiEY(k) ? `<span class="pill p-akt">Eski EY'li</span> <span class="small muted">${esc([k.eyBirim, k.eyBitis && 'ayrılış ' + k.eyBitis].filter(Boolean).join(' · '))}</span>` : '<span class="muted">–</span>'}</td><td>${k.url ? `<a href="${esc(k.url)}" target="_blank" rel="noopener">Profil</a>` : ''}</td></tr>`).join('')}</tbody></table>` : ''}
    <div class="small muted" style="margin:10px 0 6px">LinkedIn'de bu firma için ara (kendi hesabınızda açılır):</div>${liBaglantilari(f.name)}</div>`;
}

function renderKisiler() {
  const U = S.ui.ks || (S.ui.ks = {ey: true, yon: false, esl: true, q: ''});
  const q = trl(U.q || '');
  const L = KS.list.filter(k => (!U.ey || ksEskiEY(k)) && (!U.yon || ksYonetici(k)) && (!U.esl || k.fid || k.kid) && (!q || trl(k.ad + ' ' + k.sirket + ' ' + k.unvan).includes(q)));
  const eyli = KS.list.filter(ksEskiEY), eyliEsl = eyli.filter(k => k.fid || k.kid), firmaSay = new Set(eyliEsl.map(k => k.fid || k.kid)).size;
  const firmaAd = k => k.fid ? (S.firms.get(k.fid) || {}).name : k.kid ? ((KR.list.find(x => x.id === k.kid) || {}).ad || '') : '';
  const chk = (k, l) => `<label class="chip ${U[k] ? 'on' : ''}"><input type="checkbox" data-ksf="${k}" ${U[k] ? 'checked' : ''}>${l}</label>`;
  $('#view').innerHTML = `<div class="page-head"><div><h2>Kişiler ve eski EY'liler</h2><p class="sub">Yüklediğiniz kişi listelerindeki "güncel şirket" bilgisi İSO firmaları ve kurumlarla eşleştirilir; önceki şirketlerinde EY / Ernst &amp; Young / Güney geçenler eski EY'li olarak işaretlenir. LinkedIn'e otomatik tarama yapılmaz.</p></div>
    <div class="row"><button class="b" data-kssablon>Şablon indir</button><button class="b pri" data-ksekle>Kişi listesi yükle</button></div></div>
  ${KS.list.length ? `<div class="ilg-ust"><div class="ilg-kpi"><b>${fmtN(KS.list.length)}</b><span>kişi</span></div><div class="ilg-kpi"><b>${fmtN(eyli.length)}</b><span>eski EY'li</span></div><div class="ilg-kpi"><b>${fmtN(eyliEsl.length)}</b><span>eski EY'li firmalarımızda</span></div><div class="ilg-kpi"><b>${fmtN(firmaSay)}</b><span>firmada en az bir eski EY'li</span></div></div>
  <div class="ilg-liste-ust"><div class="tn-chips">${chk('ey', "Yalnızca eski EY'liler")}${chk('yon', 'Yalnızca yöneticiler')}${chk('esl', 'Yalnızca firmalarla eşleşenler')}</div><input type="search" data-ksq value="${esc(U.q || '')}" placeholder="Kişi, şirket veya unvan ara…"></div>
  <div class="scroll" style="max-height:640px"><table class="t"><thead><tr><th>Kişi</th><th>Unvan</th><th>Güncel şirket</th><th>Eşleşen firma</th><th>EY geçmişi</th><th></th></tr></thead><tbody>
  ${L.slice(0, 2000).map(k => `<tr class="${k.fid ? 'click' : ''}" ${k.fid ? `data-fid="${esc(k.fid)}"` : ''}><td><b>${esc(k.ad)}</b>${k.il ? `<div class="src">${esc(k.il)}</div>` : ''}</td><td>${esc(k.unvan)}${ksUst(k) ? ' <span class="pill p-akt">Direktör+</span>' : ksYonetici(k) ? ' <span class="pill p-gec">Yönetici</span>' : ''}</td><td>${esc(k.sirket)}${k.eyHalen ? ' <span class="pill p-500">Halen EY</span>' : ''}</td><td>${k.fid || k.kid ? `${esc(firmaAd(k))}${k.skor < AUTO ? ' <span class="pill p-ins">kontrol edin</span>' : ''}` : '<span class="muted">–</span>'}</td><td>${ksEskiEY(k) ? `<span class="pill p-akt">Eski EY'li</span>${k.eyBitis ? ` <span class="small muted">${esc(k.eyBitis)}</span>` : ''}` : '<span class="muted">–</span>'}</td><td>${k.url ? `<a href="${esc(k.url)}" target="_blank" rel="noopener">Profil</a>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">Filtrelere uyan kişi yok.</td></tr>'}
  </tbody></table></div>
  <details class="card ilg-dosyalar"><summary><b>Yüklenen kişi listeleri</b> <span class="muted">${KS.dosyalar.length} dosya</span></summary><table class="t"><tbody>${KS.dosyalar.map(d => `<tr><td>${esc(d.ad)}</td><td>${d.ey ? "Tümü eski EY'li" : ''}</td><td class="n">${fmtN(d.n)}</td><td>${esc(d.at.slice(0, 10))}</td><td><button class="b sm no" data-kssil="${esc(d.ad)}">Sil</button></td></tr>`).join('')}</tbody></table></details>`
  : bosDurum('Henüz kişi listesi yok', `Kaynak önerileri: <b>EY alumni dizini</b> dışa aktarımı (en iyi kaynak), LinkedIn ▸ Ayarlar ▸ Verilerinizin kopyası ▸ <b>Bağlantılar</b> (Connections.csv), ya da Sales Navigator'da bulduğunuz kişilerle doldurduğunuz şablon. Firma kartlarındaki "Eski EY'lileri ara" bağlantıları aramayı LinkedIn'de sizin hesabınızla açar.`, '', '')}
  <input type="file" id="fKisi" accept=".xlsx,.xls,.csv" hidden>`;
}
const KS_KAYNAK = {
  baglanti: {ad: 'LinkedIn bağlantılarım', ey: false, nasil: 'LinkedIn ▸ Ayarlar ve Gizlilik ▸ Veri gizliliği ▸ <b>Verilerinizin bir kopyasını alın</b> ▸ "Bağlantılar" seçin. E-postayla gelen arşivdeki <b>Connections.csv</b> dosyasını yükleyin. Önceki şirket bilgisi olmadığı için eski EY\'liler bu dosyadan çıkmaz; güncel şirketle eşleşme yapılır.'},
  alumni: {ad: "EY alumni dizini", ey: true, nasil: 'EY Alumni ağı (alumni portalı / dizin) dışa aktarımını yükleyin. Listedeki herkes eski EY\'li sayılır; "Güncel şirket" sütunu firmalarla eşleşir.'},
  salesnav: {ad: 'Sales Navigator listesi', ey: false, nasil: 'Sales Navigator\'da kaydettiğiniz kişi listesini (Ad, Unvan, Şirket, Önceki şirketler) Excel\'e aktarın ya da şablona yapıştırın. "Past company: EY" filtresiyle bulduklarınız için aşağıdaki kutuyu işaretleyin.'},
  diger: {ad: 'Diğer liste', ey: false, nasil: 'Şablondaki sütunlarla hazırladığınız herhangi bir kişi listesi.'}
};
function ksYukleModal(tip) {
  tip = tip || (S.ui.ksTip) || 'baglanti'; const k = KS_KAYNAK[tip];
  $('#mbody').innerHTML = `<h2>Kişi listesi yükle</h2>
    <div class="seg" role="tablist" style="margin:6px 0 12px">${Object.entries(KS_KAYNAK).map(([t, x]) => `<button class="${t === tip ? 'on' : ''}" data-kstip="${t}">${esc(x.ad)}</button>`).join('')}</div>
    <p class="sub">${k.nasil}</p>
    <p class="small muted">Okunan sütunlar: Ad Soyad (ya da First Name + Last Name, zorunlu), Unvan/Position, Güncel şirket/Company, Önceki şirketler, Eski EY, EY ayrılış yılı, Deneyim yılı, İl, LinkedIn/URL.</p>
    <label class="chip ${k.ey ? 'on' : ''}" style="margin:6px 0 14px"><input type="checkbox" id="ksHepsiEY" ${k.ey ? 'checked' : ''}>Bu listedeki herkes eski EY'li</label>
    <div class="row"><button class="b pri" data-kssec data-kskaynak="${esc(k.ad)}">Dosya seç</button><button class="b" data-kssablon>Şablon indir</button></div>
    <p class="small muted" style="margin-top:12px">Kişi verisi kişisel veridir: yalnızca bu bilgisayarda saklanır, ortak çalışma dosyasına ve depoya eklenmez. LinkedIn otomatik taranmaz.</p>`;
  $('#modal').style.display = 'flex';
}
document.addEventListener('click', async e => { const q = s => e.target.closest(s); let el;
  if (q('[data-kssablon]')) { ksSablonIndir(); return; }
  if (q('[data-ksekle]')) { ksYukleModal(); return; }
  if ((el = q('[data-kstip]'))) { S.ui.ksTip = el.dataset.kstip; ksYukleModal(el.dataset.kstip); return; }
  if ((el = q('[data-kssec]'))) { const ey = $('#ksHepsiEY').checked, kay = el.dataset.kskaynak || '', inp = $('#fKisi') || Object.assign(document.body.appendChild(document.createElement('input')), {type: 'file', id: 'fKisi', hidden: true}); inp.value = '';
    inp.onchange = async () => { try { const n = await ksDosyaOku(inp.files[0], ey, kay); $('#modal').style.display = 'none'; render(); toast(`${fmtN(n)} kişi yüklendi.`); } catch (err) { toast('Yüklenemedi: ' + err.message, 6000); } }; inp.click(); return; }
  if ((el = q('[data-kssil]'))) { const ad = el.dataset.kssil; if (!confirm(`"${ad}" dosyasından yüklenen kişiler silinsin mi?`)) return; KS.list = KS.list.filter(k => k.dosya !== ad); KS.dosyalar = KS.dosyalar.filter(d => d.ad !== ad); await ksKaydet(); render(); return; }
});
document.addEventListener('change', e => { if (e.target.dataset.ksf) { S.ui.ks[e.target.dataset.ksf] = e.target.checked; render(); } });
let ksT; document.addEventListener('input', e => { if (e.target.hasAttribute('data-ksq')) { clearTimeout(ksT); ksT = setTimeout(() => { S.ui.ks.q = e.target.value; render(); const i = $('[data-ksq]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); } });
