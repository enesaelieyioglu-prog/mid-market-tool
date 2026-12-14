/* =========================================================================
   ODAK ÇALIŞMA ALANI (2. sürüm, 2. aşama)
   Seçtiğin firmaları (ör. 10 firma) ayrı bir alanda dener ve derinleştirirsin:
   - Firma bilgi şablonu: denetçi, denetçinin başladığı yıl, genel kurul ayı, yönetim, sahiplik,
     projeler, ihtiyaçlar, rakip danışmanlar, ilişki sahibi, notlar (form + Excel şablonu)
   - Denetçi döngüsü gün sayacı: bir sonraki denetçi seçimine (olağan genel kurul) ve teklif
     penceresine kaç gün kaldığı, rotasyon süresi
   - Hizmet önerileri: notlardaki anahtar kelimeler + verideki sinyaller, her birinin gerekçesiyle
   - Benzer iş: benzer firmalarda EY'nin yaptığı işler (referans) ve EY müşterisine benzeyen,
     EY'nin olmadığı firmalar ("Medicana'ya yaptık, şu hastaneye de gidebiliriz")
   Bilgiler yalnız bu bilgisayarda (IndexedDB 'firmaBilgi'); Excel ile dışa/içe aktarılıp
   SharePoint'teki ortak klasörde tutulabilir. Kişi verisi GitHub'a gitmez.
   Bu dosya 13_yonlendirme_baslangic.js'ten SONRA yüklenir (VIEWS'a sayfa ekler).
   ========================================================================= */
'use strict';
const FB_ALAN = [
  {k: 'denetci', ad: 'Bağımsız denetçi', ipucu: 'Boşsa KAP\'taki denetçi kullanılır'},
  {k: 'denetciBas', ad: 'Denetçinin başladığı yıl', tip: 'yil', ipucu: 'Rotasyon ve süre hesabı için'},
  {k: 'gkAy', ad: 'Olağan genel kurul ayı', tip: 'ay', ipucu: 'Boşsa Mart (TTK: dönem sonundan sonra 3 ay içinde)'},
  {k: 'yonetim', ad: 'Yönetim (CEO, CFO, YK)', tip: 'uzun', ipucu: 'Her satıra bir kişi: Ad Soyad – Unvan'},
  {k: 'sahiplik', ad: 'Sahiplik / ortaklar', tip: 'uzun'},
  {k: 'projeler', ad: 'Projeler ve yatırımlar', tip: 'uzun', ipucu: 'Yatırım, satın alma, halka arz, ERP, ihracat…'},
  {k: 'ihtiyaclar', ad: 'Bilinen ihtiyaçlar', tip: 'uzun'},
  {k: 'rakip', ad: 'Rakip danışmanlar', ipucu: 'Vergi, danışmanlık, işlem tarafında kim çalışıyor'},
  {k: 'iliski', ad: 'İlişki sahibi (EY)'},
  {k: 'notlar', ad: 'Görüşme notları', tip: 'uzun'}
];
const FB = {d: null};
async function fbYukle() { FB.d = (await IDB.get('firmaBilgi')) || {}; }
async function fbKaydet() { await IDB.set('firmaBilgi', FB.d); }
const fbAl = fid => (FB.d && FB.d[fid]) || {};
const calismaListe = () => (S.gor && S.gor.calisma) || [];
async function calismaAyarla(L) { S.gor.calisma = [...new Set(L)].filter(fid => S.firms.has(fid)); await IDB.set('gorunum', S.gor); }
const rotYil = () => +(S.gor && S.gor.rotYil) || 7;

// ---------- denetçi döngüsü ----------
const DN_EY = /g[uü]ney|ernst|\bey\b/i, DN_B4 = /pwc|price ?waterhouse|kpmg|deloitte|drt|akis|aday/i;
const denetciGrup = (ad, grup) => grup ? grup : !ad ? '' : DN_EY.test(trl(ad)) ? 'EY' : /pwc|price/.test(trl(ad)) ? 'PwC' : /kpmg|akis/.test(trl(ad)) ? 'KPMG' : /deloitte|drt/.test(trl(ad)) ? 'Deloitte' : 'Diğer';
function denetimDongu(fid, bugun) {
  bugun = bugun || new Date(); const b = fbAl(fid), f = S.firms.get(fid), d = typeof dnFirma === 'function' ? dnFirma(fid) : null;
  const denetci = b.denetci || (d && d.r && d.r.denetci) || '', grup = b.denetci ? denetciGrup(b.denetci) : d && d.r ? d.r.denetci_grup || denetciGrup(d.r.denetci) : '';
  const kaynak = b.denetci ? 'senin girdiğin' : d && d.r ? 'KAP' : '';
  const ay = Math.min(12, Math.max(1, +b.gkAy || 3));
  let gk = new Date(bugun.getFullYear(), ay, 0); if (gk < bugun) gk = new Date(bugun.getFullYear() + 1, ay, 0); // ayın son günü
  const gun = x => Math.ceil((x - bugun) / 864e5), gkGun = gun(gk), pencereGun = gkGun - 120;
  const A = !b.denetciBas && d && d.r && typeof dnArsiv === 'function' && (!b.denetci || denetciGrup(b.denetci) === (d.r.denetci_grup || denetciGrup(d.r.denetci))) ? dnArsiv(d.r.kod, d.r.denetci, b.gkAy, bugun) : null;
  const basKaynak = b.denetciBas ? 'senin girdiğin' : A ? (A.altSinir ? 'KAP arşivi, en az' : 'KAP arşivi') : '';
  const bas = +b.denetciBas || (A && A.bas) || null, yil = bas ? bugun.getFullYear() - bas + (bugun.getMonth() + 1 > ay ? 1 : 0) : null; // tamamlanan denetim yılı (yaklaşık)
  const halka = f ? !!halkaAcikMi(f) : false, R = rotYil();
  let rot = null; if (bas) { const kalan = R - yil; const t = new Date(bas + R, ay, 0); rot = {yil, kalan, tarih: t, gun: gun(t), kesin: halka, sonFY: bas + R - 1, fyGun: gun(new Date(bas + R - 1, 11, 31))}; }
  let sinyal = 'bilinmiyor', metin = 'Denetçi bilinmiyor: KAP\'ta yok, bilgi girilmemiş.';
  if (grup === 'EY') { sinyal = 'ey'; metin = 'EY denetim müşterisi: denetim dışı hizmetlerde bağımsızlık kontrolü.'; }
  else if (rot && rot.kalan <= 0) { sinyal = 'rotasyon'; metin = `${rot.yil}. yılında: 7 yıllık rotasyon süresi doldu, bu genel kurulda denetçi değişmeli.`; }
  else if (denetci && pencereGun <= 0) { sinyal = 'pencere'; metin = `Teklif penceresi açık: denetçi ${gk.toLocaleDateString('tr-TR', {month: 'long', year: 'numeric'})} genel kurulunda seçilecek.`; }
  else if (denetci) { sinyal = 'bekle'; metin = `Teklif penceresi ${pencereGun} gün sonra açılır.`; }
  else if (f && sirketStatu(f, S.ui.year).den === 'muhtemel') { sinyal = 'yeni'; metin = 'Denetime yeni giriyor olabilir: ilk denetçi seçimi için erken temas.'; }
  return {denetci, grup, kaynak, gk, gkGun, pencereGun, rot, sinyal, metin, ay, bas, basKaynak, A};
}
const DG_RENK = {ey: 'dg-ey', rotasyon: 'dg-hot', pencere: 'dg-hot', yeni: 'dg-hot', bekle: 'dg-mid', bilinmiyor: 'dg-low'};
function gunSayaci(fid, kucuk) {
  const D = denetimDongu(fid);
  const anaGun = D.rot && D.rot.kalan <= 1 && D.grup !== 'EY' ? Math.min(D.gkGun, Math.max(D.rot.gun, D.gkGun)) : D.gkGun;
  return `<div class="dg ${DG_RENK[D.sinyal]} ${kucuk ? 'dg-k' : ''}" title="${esc(D.metin)}"><b>${fmtN(anaGun)}</b><span>gün<br>${D.rot && D.rot.kalan <= 1 && D.grup !== 'EY' ? 'rotasyon' : 'genel kurul'}</span></div>`;
}

// ---------- hizmet önerileri ----------
const ONERI_KURAL = [
  {re: /halka ?arz|ipo|borsaya/, h: 'Halka arz hazırlığı (TFRS, iç kontrol, SPK süreci)', sl: 'Assurance'},
  {re: /satin ?al|birles|devral|ortaklik|yatirimci|fon|private equity|m&a|exit/, h: 'İşlem danışmanlığı: finansal ve vergi due diligence, değerleme', sl: 'Strategy and Transactions'},
  {re: /yatirim|kapasite|fabrika|tesis|tesvik/, h: 'Yatırım teşvik belgesi ve vergi avantajları, fizibilite', sl: 'Tax'},
  {re: /ihracat|yurt ?disi|export|sirket kur|global/, h: 'Transfer fiyatlandırması ve uluslararası vergi yapılanması', sl: 'Tax'},
  {re: /nesil|aile|varis|halef/, h: 'Aile anayasası, kurumsal yönetişim ve halefiyet planı', sl: 'Consulting'},
  {re: /erp|sap|dijital|otomasyon|yapay zeka|veri|siber/, h: 'Dijital dönüşüm, ERP seçimi ve siber güvenlik', sl: 'Consulting'},
  {re: /esg|surdurulebilir|karbon|cbam|skdm|emisyon|tsrs/, h: 'Sürdürülebilirlik raporlaması (TSRS) ve karbon / SKDM hazırlığı', sl: 'Assurance'},
  {re: /tfrs|ifrs|konsolide|raporlama/, h: 'TFRS dönüşümü ve konsolidasyon', sl: 'Assurance'},
  {re: /vergi inceleme|uzlasma|vergi riski|ceza/, h: 'Vergi incelemesi ve uyuşmazlık desteği', sl: 'Tax'},
  {re: /kredi|borc|finansman|yeniden yapilan|nakit/, h: 'Finansman ve yeniden yapılandırma danışmanlığı', sl: 'Strategy and Transactions'},
  {re: /organizasyon|ik\b|insan kaynak|ucret|performans/, h: 'Organizasyon tasarımı, ücret ve performans sistemi', sl: 'Consulting'}
];
function hizmetOnerileri(fid) {
  const b = fbAl(fid), f = S.firms.get(fid); if (!f) return [];
  const y = S.ui.year, r = f.by[y], out = [], ekle = (h, sl, neden) => { if (!out.some(o => o.h === h)) out.push({h, sl, neden}); };
  const metin = trl([b.projeler, b.ihtiyaclar, b.notlar, b.sahiplik].filter(Boolean).join(' '));
  for (const k of ONERI_KURAL) { const m = metin.match(k.re); if (m) ekle(k.h, k.sl, `Notlarda “${m[0].trim()}” geçiyor`); }
  const D = denetimDongu(fid);
  if (D.grup !== 'EY' && ['pencere', 'rotasyon', 'yeni'].includes(D.sinyal)) ekle('Bağımsız denetim teklifi', 'Assurance', D.metin);
  if (r) {
    if (r.ihr > 0 && r.ns > 0 && r.ihr * 1e3 * (usdKur(y) || 0) / r.ns > 0.3) ekle('Transfer fiyatlandırması ve uluslararası vergi yapılanması', 'Tax', 'İhracat net satışın %30\'undan fazla');
    if (r.yab > 0) ekle('Grup raporlaması ve transfer fiyatlandırması', 'Tax', `Yabancı ortak payı %${fmtN(r.yab)}`);
    const g = segments().get(fid);
    if (g) { const TA = {surdurulebilirlik: ['Sürdürülebilirlik raporlaması (TSRS) ve karbon / SKDM hazırlığı', 'Assurance'], organizasyon: ['Organizasyon tasarımı, ücret ve performans sistemi', 'Consulting'], yonetisim: ['Aile anayasası, kurumsal yönetişim ve halefiyet planı', 'Consulting'], donusum: ['Dijital dönüşüm, ERP seçimi ve siber güvenlik', 'Consulting'], ihracat: ['Transfer fiyatlandırması ve uluslararası vergi yapılanması', 'Tax']};
      for (const t of TEMALAR) if (g[t] && g[t].s >= IHTIYAC.GUCLU && TA[t]) ekle(TA[t][0], TA[t][1], `Veride güçlü ${seviye(g[t].s).toLowerCase()} ihtiyaç sinyali (${t})`); }
  }
  const bg = bagimsizlik(fid);
  return out.map(o => ({...o, bag: !!bg && o.sl !== 'Assurance'}));
}

// ---------- benzer firmalar ----------
function benzerlik(a, b, y) {
  const ra = a.by[y], rb = b.by[y]; if (!ra || !rb || a.id === b.id) return 0;
  let s = 0;
  if (a.tur && b.tur && a.tur === b.tur) s += 3; else if (a.eyAlt && a.eyAlt === b.eyAlt) s += 3; else if (a.eySek && a.eySek === b.eySek) s += 1.5; else return 0;
  if (ra.ns > 0 && rb.ns > 0) { const o = Math.abs(Math.log10(ra.ns / rb.ns)); s += o < 0.3 ? 2 : o < 0.6 ? 1 : o < 1 ? 0.3 : -1; }
  if (a.il && a.il === b.il) s += 0.5;
  return s;
}
function benzerFirmalar(fid, n, filtre) {
  const a = S.firms.get(fid), y = S.ui.year; if (!a || !a.by[y]) return [];
  const L = []; for (const b of S.firms.values()) { if (filtre && !filtre(b)) continue; const s = benzerlik(a, b, y); if (s >= 3) L.push({f: b, s}); }
  return L.sort((p, q) => q.s - p.s).slice(0, n || 5);
}
const kazanilmisIsler = fid => { const e = S.firmEY && S.firmEY.get(fid); return e && e.engs ? e.engs.filter(r => typeof isKazanim !== 'function' || isKazanim(r)) : []; };
function benzerIsKarti(fid) {
  const ey = eyHas(fid), ref = benzerFirmalar(fid, 4, b => kazanilmisIsler(b.id).length > 0);
  const firsat = ey ? benzerFirmalar(fid, 6, b => !eyHas(b.id)) : [];
  if (!S.creds.length) return `<p class="small muted">Benzer iş önerileri için EY credential dosyası yüklenmeli (EY verisi ▸ EY credentials).</p>`;
  const isAd = f => { const L = kazanilmisIsler(f.id); const son = L.slice().sort((p, q) => (q.fy || 0) - (p.fy || 0))[0]; return son ? `${esc(son.ename || son.sl || 'iş')}${son.fy ? ' · FY' + String(son.fy).slice(-2) : ''}${L.length > 1 ? ` (+${L.length - 1})` : ''}` : ''; };
  return `${ref.length ? `<div class="bz"><div class="bz-l">Benzer firmalarda yaptığımız işler</div>${ref.map(x => `<button class="bz-s" data-fid="${x.f.id}"><b>${esc(x.f.name)}</b><span>${isAd(x.f)}</span></button>`).join('')}</div>` : ''}
    ${firsat.length ? `<div class="bz"><div class="bz-l">Bu müşteriye benzeyen, EY'nin olmadığı firmalar</div>${firsat.map(x => `<button class="bz-s" data-fid="${x.f.id}"><b>${esc(x.f.name)}</b><span>${esc(x.f.il || '')} · ${fmtTL(x.f.by[S.ui.year].ns)}</span></button>`).join('')}</div>` : ''}
    ${!ref.length && !firsat.length ? '<p class="small muted">Benzer firmalarda EY işi bulunamadı.</p>' : ''}`;
}
// Tüm EY müşterilerinden çıkan benzer iş fırsatları (ör. Medicana → diğer hastaneler)
function benzerIsFirsatlari(n) {
  const y = S.ui.year, out = [];
  for (const [fid] of S.firmEY || []) { const a = S.firms.get(fid); if (!a || !a.by[y] || !kazanilmisIsler(fid).length) continue;
    for (const x of benzerFirmalar(fid, 3, b => !eyHas(b.id) && b.by[y] && inList(b.by[y]) && !isHaric(b.id))) out.push({kaynak: a, hedef: x.f, s: x.s}); }
  const gor = new Set(); return out.sort((p, q) => q.s - p.s).filter(o => !gor.has(o.hedef.id) && gor.add(o.hedef.id)).slice(0, n || 12);
}

// ---------- doluluk ----------
const fbDoluluk = fid => { const b = fbAl(fid); return FB_ALAN.filter(a => String(b[a.k] || '').trim()).length / FB_ALAN.length; };

// ---------- firma kartı bölümü (04 firmModal içinde) ----------
function calismaKarti(fid) {
  if (!FB.d) return '';
  const ic = calismaListe().includes(fid), D = denetimDongu(fid);
  return `<div class="ck"><div class="ck-s">${gunSayaci(fid, true)}<div><b>${esc(D.denetci || 'Denetçi bilinmiyor')}</b>${D.kaynak ? ` <small class="muted">(${D.kaynak})</small>` : ''}<div class="small">${esc(D.metin)}</div></div></div>
    <div class="ck-b"><button class="b sm ${ic ? '' : 'pri'}" data-calekle="${esc(fid)}">${ic ? 'Odak alanından çıkar' : '+ Odak çalışma alanına ekle'}</button><button class="b sm" data-calbilgi="${esc(fid)}">Bilgi gir</button></div></div>`;
}

// ---------- sayfa ----------
function renderCalisma() {
  if (!FB.d) { fbYukle().then(render); $('#view').innerHTML = '<p class="muted">Yükleniyor…</p>'; return; }
  const L = calismaListe().filter(fid => S.firms.has(fid)), acik = S.ui.calAcik;
  const satirlar = L.map(fid => ({fid, f: S.firms.get(fid), D: denetimDongu(fid), dol: fbDoluluk(fid)})).sort((p, q) => (p.D.sinyal === 'ey') - (q.D.sinyal === 'ey') || p.D.gkGun - q.D.gkGun);
  const hazir = satirlar.filter(x => ['pencere', 'rotasyon', 'yeni'].includes(x.D.sinyal)).length;
  const BF = S.creds.length ? benzerIsFirsatlari(10) : [];
  $('#view').innerHTML = `<div class="page-head"><div><h2>Odak çalışma alanı</h2>
    <p class="sub">Odaklandığın firmaları burada derinleştir: bilgilerini gir, denetçi döngüsünü ve teklif penceresini izle, gerekçeli hizmet önerilerini ve benzer işleri gör. Firma kartından ya da Firmalar listesinden eklenir.</p></div>
    <div class="row"><button class="b" data-calsablon>⤓ Excel şablonu</button><button class="b" data-calyukbtn>⤒ Excel'den yükle</button><input type="file" accept=".xlsx,.xls,.csv" data-calyukle hidden></div></div>
  <div class="kpis"><div class="kpi hl"><div class="l">Odak firma</div><div class="v">${fmtN(L.length)}</div><div class="d">${L.length ? 'ortalama bilgi doluluğu ' + fmtPct(sum(satirlar.map(x => x.dol)) / L.length) : 'henüz firma eklenmedi'}</div></div>
    <div class="kpi"><div class="l">Teklif için uygun</div><div class="v">${fmtN(hazir)}</div><div class="d">pencere açık, rotasyon ya da denetime yeni giriş</div></div>
    <div class="kpi"><div class="l">EY denetim müşterisi</div><div class="v">${fmtN(satirlar.filter(x => x.D.grup === 'EY').length)}</div><div class="d">danışmanlıkta bağımsızlık kontrolü</div></div>
    <div class="kpi"><div class="l">Sonraki genel kurul</div><div class="v">${satirlar.length ? fmtN(Math.min(...satirlar.map(x => x.D.gkGun))) + ' gün' : '–'}</div><div class="d">teklif penceresi genel kuruldan 120 gün önce açılır</div></div></div>
  ${!L.length ? `<section class="card ca-bos"><h3>Odak çalışma alanı boş</h3><p>Firma kartındaki <b>+ Odak çalışma alanına ekle</b> düğmesiyle ya da Firmalar listesinde firmaları seçip <b>Odak alanına ekle</b> ile başla. 10 firmanın bilgilerini Excel şablonuyla toplu da girebilirsin.</p><div class="row"><button class="b pri" data-go="firmalar">Firmalar listesine git</button></div></section>` : ''}
  <div class="ca-l">${satirlar.map(x => calismaFirmaKarti(x, acik === x.fid)).join('')}</div>
  ${BF.length ? `<section class="card"><h3>Benzer iş fırsatları <small>EY'nin iş yaptığı firmalara benzeyen, EY'nin olmadığı firmalar · seçili alan ve tanım</small></h3>
    <table class="t"><thead><tr><th>EY müşterisi (referans)</th><th>Yapılan iş</th><th>Benzer firma</th><th>İl</th><th class="n">Net satış</th><th></th></tr></thead><tbody>
    ${BF.map(o => { const is = kazanilmisIsler(o.kaynak.id).sort((p, q) => (q.fy || 0) - (p.fy || 0))[0] || {}; return `<tr><td><a href="#" data-fid="${o.kaynak.id}">${esc(o.kaynak.name)}</a></td><td>${esc(is.ename || is.sl || '')}</td><td class="click" data-fid="${o.hedef.id}"><b>${esc(o.hedef.name)}</b></td><td>${esc(o.hedef.il || '')}</td><td class="n">${fmtTL(o.hedef.by[S.ui.year].ns)}</td><td><button class="b sm" data-calekle="${o.hedef.id}">${calismaListe().includes(o.hedef.id) ? 'Alanda' : '+ Ekle'}</button></td></tr>`; }).join('')}</tbody></table></section>` : ''}
  <section class="card"><h3>Hesap nasıl yapılıyor?</h3><ul class="small">
    <li><b>Genel kurul:</b> Denetçi olağan genel kurulda seçilir. Ay girilmediyse Mart sonu varsayılır (TTK: dönem sonundan itibaren 3 ay içinde).</li>
    <li><b>Teklif penceresi:</b> Genel kuruldan 120 gün önce açılır. Genelde yönetim denetçi tekliflerini bu dönemde toplar.</li>
    <li><b>Rotasyon:</b> Halka açık ve kamu yararını ilgilendiren kuruluşlarda aynı denetçi belirli bir süreden sonra değişmek zorunda. Varsayılan süre <label class="inl"><input type="number" min="1" max="20" value="${rotYil()}" data-rotyil style="width:56px"> yıl</label>. KGK düzenlemesinden doğrulayıp gerekirse değiştir.</li>
    <li><b>Denetçi:</b> Önce senin girdiğin, yoksa KAP'taki son denetçi. Halka açık olmayan firmaların denetçisi kamuya açık bir listede yok.</li></ul></section>`;
}
function calismaFirmaKarti(x, acik) {
  const {fid, f, D, dol} = x, r = f.by[S.ui.year], b = fbAl(fid), O = hizmetOnerileri(fid), st = sirketStatu(f, S.ui.year);
  return `<section class="card ca-k" id="ca-${fid}">
    <div class="ca-ust">${gunSayaci(fid)}
      <div class="ca-ad"><h3><a href="#" data-fid="${fid}">${esc(f.name)}</a> ${statuPill(st)}${bagimsizlikPill(fid)} ${eyPill(fid)}</h3>
        <div class="small muted">${esc(f.il || '–')} · ${esc(f.tur || f.eyAlt || f.eySek || '')} · ${r ? fmtTL(r.ns) + (r.emp ? ' · ' + fmtN(r.emp) + ' çalışan' : '') : 'bu yıl verisi yok'}</div>
        <div class="ca-dn"><b>${esc(D.denetci || 'Denetçi bilinmiyor')}</b>${D.kaynak ? ` <small class="muted">${D.kaynak}</small>` : ''} · ${esc(D.metin)}${D.rot ? ` · denetçide ${D.basKaynak.includes('en az') ? 'en az ' : ''}${D.rot.yil}. yıl (${D.bas}'den beri, ${esc(D.basKaynak.replace(', en az', ''))})${D.rot.kalan > 0 ? `, rotasyona ${D.rot.kalan} yıl` : ''}` : ''}${D.rot && D.grup !== 'EY' ? `<div class="small" style="margin-top:4px"><b>Rotasyon takvimi:</b> son dönem ${D.rot.sonFY} → 31.12.${D.rot.sonFY} (${dnGunMetin(D.rot.fyGun)}); yeni denetçi en geç <b>${D.rot.tarih.toLocaleDateString('tr-TR')}</b> genel kurulunda (${dnGunMetin(D.rot.gun)}).${D.A && D.A.ilkTarih && !D.A.altSinir ? ` KAP'ta ilk görüldüğü: ${dnTarihMetin(D.A.ilkTarih, D.A.ilkKesin)}${D.A.oncekiTarih ? `, öncesinde ${dnTarihMetin(D.A.oncekiTarih, D.A.oncekiKesin)} (${esc(dnKisa(D.A.oncekiDenetci))})` : ''}.` : ''}</div>` : ''}</div></div>
      <div class="ca-dol" title="Bilgi doluluğu: ${FB_ALAN.length} alandan ${Math.round(dol * FB_ALAN.length)}'i dolu"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.5" class="t0"/><circle cx="18" cy="18" r="15.5" class="t1" stroke-dasharray="${(dol * 97.4).toFixed(1)} 97.4"/></svg><b>${Math.round(dol * 100)}%</b><span>bilgi</span></div>
      <div class="ca-btn"><button class="b sm ${acik ? 'pri' : ''}" data-calbilgi="${fid}">${acik ? 'Kapat' : 'Bilgi gir'}</button><button class="b sm" data-calekle="${fid}" title="Odak alanından çıkar">Çıkar</button></div></div>
    ${bagimsizlik(fid) ? `<div class="bg-uyari bg-ince"><b>Bağımsızlık:</b> <span>EY denetim müşterisi olabilir. Denetim dışı önerileri bağımsızlık kontrolünden sonra götür.</span></div>` : ''}
    <div class="ca-g"><div><div class="bz-l">Önerilen hizmetler ve gerekçesi</div>${O.length ? `<ul class="ca-o">${O.map(o => `<li><span class="sl sl-${keyName(o.sl)}">${esc(o.sl === 'Strategy and Transactions' ? 'SaT' : o.sl)}</span><span><b>${esc(o.h)}</b>${o.bag ? ' <span class="pill bg-p">bağımsızlık</span>' : ''}</span><small>${esc(o.neden)}</small></li>`).join('')}</ul>` : '<p class="small muted">Öneri için veri az. Projeler, ihtiyaçlar ve notları girdikçe öneriler çıkar.</p>'}</div>
      <div>${benzerIsKarti(fid)}${b.yonetim ? `<div class="bz"><div class="bz-l">Yönetim</div>${String(b.yonetim).split(/\n+/).filter(Boolean).slice(0, 6).map(s => `<div class="ca-kisi">${esc(s)} <a target="_blank" rel="noopener" href="https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(s.split(/[–-]/)[0].trim() + ' ' + f.name.split(' ').slice(0, 2).join(' '))}">LinkedIn'de ara</a></div>`).join('')}</div>` : ''}</div></div>
    ${acik ? fbFormu(fid) : ''}</section>`;
}
function fbFormu(fid) {
  const b = fbAl(fid), f = S.firms.get(fid), ay = ['', 'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  return `<form class="fb-f" data-fbform="${esc(fid)}">${FB_ALAN.map(a => `<label class="${a.tip === 'uzun' ? 'gen' : ''}"><span>${esc(a.ad)}</span>
    ${a.tip === 'uzun' ? `<textarea name="${a.k}" rows="3" placeholder="${esc(a.ipucu || '')}">${esc(b[a.k] || '')}</textarea>`
    : a.tip === 'ay' ? `<select name="${a.k}">${ay.map((m, i) => `<option value="${i || ''}" ${+b[a.k] === i && i ? 'selected' : ''}>${i ? m : 'Bilinmiyor (Mart varsayılır)'}</option>`).join('')}</select>`
    : `<input name="${a.k}" ${a.tip === 'yil' ? 'type="number" min="1990" max="2100"' : ''} value="${esc(b[a.k] || '')}" placeholder="${esc(a.ipucu || '')}">`}</label>`).join('')}
    <div class="fb-a"><button class="b pri" type="submit">Kaydet</button><span class="small muted">${b.guncelleme ? 'Son kayıt ' + new Date(b.guncelleme).toLocaleString('tr-TR') : 'Bilgiler yalnız bu bilgisayarda saklanır; Excel ile dışa aktarabilirsin.'}</span>
    ${f && !f.web ? '' : ''}</div></form>`;
}

// ---------- Excel şablonu ----------
const FB_SUTUN = [['Firma ID', null], ['Firma adı', null], ['İl', null], ...FB_ALAN.map(a => [a.ad, a.k])];
function fbSablon() {
  const L = calismaListe(), satir = fid => { const f = S.firms.get(fid), b = fbAl(fid), o = {}; for (const [ad, k] of FB_SUTUN) o[ad] = k ? (b[k] ?? '') : ad === 'Firma ID' ? fid : ad === 'Firma adı' ? f.name : (f.il || ''); return o; };
  const rows = L.length ? L.map(satir) : [Object.fromEntries(FB_SUTUN.map(([ad]) => [ad, '']))];
  const aciklama = [{Alan: 'Firma ID', Açıklama: 'Araçtaki firma kimliği (F0123 gibi). Boşsa firma adıyla eşleştirilir.'}, {Alan: 'Firma adı', Açıklama: 'Unvanın ilk kelimeleri yeterli.'},
    ...FB_ALAN.map(a => ({Alan: a.ad, Açıklama: a.ipucu || (a.tip === 'uzun' ? 'Serbest metin' : '')})), {Alan: 'Olağan genel kurul ayı', Açıklama: '1–12 arası ay numarası'}];
  xlsxOut(`Firma_bilgi_sablonu_${today()}.xlsx`, [['Firma bilgileri', rows], ['Açıklama', aciklama]]);
}
async function fbYukleExcel(file) {
  const wb = XLSX.read(await file.arrayBuffer(), {type: 'array'}); const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], {defval: ''});
  const adIndex = new Map(); for (const f of S.firms.values()) for (const n of f.names || [f.name]) adIndex.set(keyName(n), f.id);
  const bul = (id, ad) => { if (id && S.firms.has(String(id).trim())) return String(id).trim(); const k = keyName(ad); if (!k) return null; if (adIndex.has(k)) return adIndex.get(k);
    for (const [n, fid] of adIndex) if (n.startsWith(k) || k.startsWith(n.slice(0, Math.max(8, Math.min(n.length, 14))))) return fid; return null; };
  let ok = 0; const yok = [], L = [...calismaListe()];
  for (const r of rows) { const fid = bul(r['Firma ID'], r['Firma adı']); if (!fid) { if (r['Firma adı']) yok.push(r['Firma adı']); continue; }
    const b = {...fbAl(fid)}; for (const [ad, k] of FB_SUTUN) if (k && String(r[ad] ?? '').trim()) b[k] = String(r[ad]).trim(); b.guncelleme = Date.now(); FB.d[fid] = b; L.push(fid); ok++; }
  await fbKaydet(); await calismaAyarla(L); render();
  toast(`${ok} firmanın bilgisi yüklendi${yok.length ? `; eşleşmeyen ${yok.length}: ${yok.slice(0, 3).join(', ')}${yok.length > 3 ? '…' : ''}` : ''}.`, 7000);
}

// ---------- olaylar ----------
document.addEventListener('click', async e => {
  const a = e.target.closest('[data-calekle]'); if (a) { e.preventDefault(); const fid = a.dataset.calekle, L = calismaListe(); const var_ = L.includes(fid);
    await calismaAyarla(var_ ? L.filter(x => x !== fid) : [...L, fid]); toast(var_ ? 'Odak çalışma alanından çıkarıldı.' : 'Odak çalışma alanına eklendi.');
    if ($('#modal') && $('#modal').style.display !== 'none' && $('#mbody').innerHTML.includes('data-calekle="' + fid)) firmModal(fid); render(); return; }
  const bi = e.target.closest('[data-calbilgi]'); if (bi) { e.preventDefault(); const fid = bi.dataset.calbilgi;
    if (!calismaListe().includes(fid)) await calismaAyarla([...calismaListe(), fid]);
    S.ui.calAcik = S.ui.calAcik === fid && S.ui.tab === 'calisma' ? null : fid; if ($('#modal')) $('#modal').style.display = 'none'; S.ui.tab = 'calisma'; render();
    setTimeout(() => { const el = document.getElementById('ca-' + fid); if (el) el.scrollIntoView({block: 'start', behavior: 'smooth'}); }, 50); return; }
  if (e.target.closest('[data-calsablon]')) { fbSablon(); return; }
  if (e.target.closest('[data-calyukbtn]')) { const i = document.querySelector('[data-calyukle]'); if (i) i.click(); return; }
  if (e.target.closest('[data-calsec]')) { const L = [...calismaListe(), ...S.sel]; await calismaAyarla(L); toast(`${S.sel.size} firma odak çalışma alanına eklendi.`); render(); }
});
document.addEventListener('submit', async e => {
  const fm = e.target.closest('[data-fbform]'); if (!fm) return; e.preventDefault(); const fid = fm.dataset.fbform, b = {};
  for (const a of FB_ALAN) { const v = String(fm.elements[a.k].value || '').trim(); if (v) b[a.k] = v; } b.guncelleme = Date.now();
  FB.d[fid] = b; await fbKaydet(); S.ui.calAcik = null; render(); toast('Firma bilgisi kaydedildi.');
});
document.addEventListener('change', async e => {
  if (e.target.matches('[data-calyukle]') && e.target.files[0]) { try { await fbYukleExcel(e.target.files[0]); } catch (er) { toast('Dosya okunamadı: ' + er.message, 6000); } e.target.value = ''; }
  if (e.target.matches('[data-rotyil]')) { S.gor.rotYil = Math.max(1, Math.min(20, +e.target.value || 7)); await IDB.set('gorunum', S.gor); render(); }
});
VIEWS.calisma = renderCalisma;
SAYFALAR.splice(4, 0, ['calisma', 'Odak çalışma alanı']);
fbYukle();
