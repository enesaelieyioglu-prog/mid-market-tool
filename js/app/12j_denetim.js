/* Mid Market Tool — 12j_denetim.js
   BAĞIMSIZ DENETİM katmanı: data/katman_denetim.js (KATMAN_DENETIM) içindeki KAP şirket–denetçi listesini
   İSO firmalarıyla unvan üzerinden eşleştirir; "Denetçiler" sayfasını ve firma kartındaki "Bağımsız denetim" bölümünü üretir.
   Veriyi toplayicilar/denetim/kap_denetci.py üretir (GitHub Actions, ayda bir). Dosya yoksa sayfa boş durum gösterir. */
'use strict';

const DN = {hazir: false, kayitlar: [], son: new Map(), gecmis: new Map(), fid: new Map(), kodFid: new Map(), ui: {g: '', m: '', q: '', s: '', tanim: false, il: '', hm: 'firsat'}};

// Unvan kökü: genel ekler ve kısaltmalar atılır ("San. ve Tic. A.Ş." = "Sanayi ve Ticaret A.Ş.")
const DN_GENEL = new Set(('ve as a s sti ltd limited anonim sirketi sirket sanayi sanayii san ticaret tic ithalat ith ihracat ihr ' +
  'pazarlama paz ins insaat yatirim yat isletmeleri isletme isl uretim urt dis disticaret holding hold grubu grup ' +
  'turkiye tr endustri endustrisi end hizmetleri hizmet hiz').split(' '));
const dnKok = s => trl(s).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(w => w && !DN_GENEL.has(w));

// Denetçi grubuna göre fırsat sinyali
function dnSinyal(r) {
  if (!r) return null;
  if (r.denetci_grup === 'EY') return {k: 'ey', t: 'EY denetim müşterisi', d: 'Denetim dışı hizmet önermeden önce bağımsızlık kontrolü gerekir.'};
  if (['Deloitte', 'PwC', 'KPMG'].includes(r.denetci_grup)) return {k: 'big4', t: 'Rakip Big4 denetliyor', d: 'Denetim dışı hizmetlerde (danışmanlık, vergi, işlem) EY için alan olabilir; rakibin bağımsızlık kısıtı vardır.'};
  if (r.denetci_grup) return {k: 'yerel', t: 'Big4 dışı denetçi', d: 'Büyüme, yabancı yatırımcı ya da ihraç planı varsa denetçi değişimi gündeme gelebilir.'};
  return {k: 'yok', t: 'Denetçi bilgisi yok', d: ''};
}
// Denetim kuruluşu unvanını kısaltır ("EREN BAĞIMSIZ DENETİM A.Ş." → "Eren")
const DN_KISA_AT = new Set(['bagimsiz', 'denetim', 'serbest', 'muhasebeci', 'mali', 'musavirlik', 'yeminli', 'danismanlik', 'hizmetleri', 've', 'as', 'a', 's']);
const dnKisa = s => String(s || '').replace(/\./g, ' ').split(/\s+/).filter(w => w && !DN_KISA_AT.has(keyName(w)))
  .map(w => w.toLocaleLowerCase('tr').replace(/^\S/, c => c.toLocaleUpperCase('tr'))).join(' ') || s;
const DN_PILL = {ey: 'p-akt', big4: 'p-red', yerel: 'p-ins', yok: 'p-yok', degisti: 'p-gec'};
const dnPill = s => s ? `<span class="pill ${DN_PILL[s.k] || ''}" title="${esc(s.d)}">${esc(s.t)}</span>` : '';

function dnHazirla() {
  if (DN.hazir || typeof KATMAN_DENETIM === 'undefined' || !S.firms || !S.firms.size) return;
  const K = KATMAN_DENETIM; DN.kayitlar = K.kayitlar.map(a => Object.fromEntries(K.alanlar.map((f, i) => [f, a[i]])));
  for (const r of DN.kayitlar) { const k = r.kod || keyName(r.ad); if (!DN.gecmis.has(k)) DN.gecmis.set(k, []); DN.gecmis.get(k).push(r); }
  for (const [k, L] of DN.gecmis) { L.sort((a, b) => a.yil - b.yil); DN.son.set(k, L[L.length - 1]); }
  // İSO firmalarının bütün unvanlarından tam anahtar ve kök indeksleri
  const tam = new Map(), kok = new Map(), on2 = new Map();
  const ekle = (m, k, fid) => { if (!k) return; if (!m.has(k)) m.set(k, new Set()); m.get(k).add(fid); };
  for (const f of S.firms.values()) for (const n of f.names) { ekle(tam, keyName(n), f.id); const w = dnKok(n); ekle(kok, w.join(' '), f.id); if (w.length >= 2) ekle(on2, w.slice(0, 2).join(' '), f.id); }
  const tek = (m, k) => { const s = m.get(k); return s && s.size === 1 ? [...s][0] : null; };
  for (const [k, r] of DN.son) {
    const w = dnKok(r.ad); let fid = tek(tam, keyName(r.ad)), nasil = 'tam unvan';
    if (!fid) { fid = tek(kok, w.join(' ')); nasil = 'unvan kökü'; }
    if (!fid && w.length >= 2) { const c = tek(on2, w.slice(0, 2).join(' ')); const f = c && S.firms.get(c);
      if (f && f.il && r.il && keyName(f.il) === keyName(r.il)) { fid = c; nasil = 'ilk iki kelime + il'; } }
    if (fid && !DN.fid.has(fid)) { DN.fid.set(fid, {kod: k, nasil}); DN.kodFid.set(k, fid); }
  }
  DN.hazir = true;
}
function dnFirma(fid) { if (!katmanAcik('denetim')) return null; dnHazirla(); const m = DN.fid.get(fid); return m ? {...m, r: DN.son.get(m.kod), gecmis: DN.gecmis.get(m.kod) || []} : null; }
// Ada göre arama (kurum katmanı vb. İSO dışı kayıtlar için): tam unvan ya da unvan kökü tutarsa son KAP kaydı
function dnAdla(ad) { dnHazirla(); if (!DN.adIdx) { DN.adIdx = new Map(); for (const [k, r] of DN.son) { DN.adIdx.set(keyName(r.ad), k); DN.adIdx.set('k:' + dnKok(r.ad).join(' '), k); } }
  const k = DN.adIdx.get(keyName(ad)) || DN.adIdx.get('k:' + dnKok(ad).join(' ')); return k ? DN.son.get(k) : null; }
// KAP denetçi geçmişi (internet arşivi, data/katman_denetim_gecmis.js): bugünkü denetçi kaç yıldır aynı?
// Bugünkü denetçinin grubuyla (EY, PwC…; 'Diğer'de unvanın ilk kelimesi) geriye doğru kesintisiz yıllar sayılır.
const dnDenAnahtar = d => { const t = String(d || '').toLocaleUpperCase('tr-TR').trim(), m = KATMAN_DENETIM_GECMIS_GRUP(t); return m === 'Diğer' ? 'D:' + keyName(t.split(/\s+/)[0]) : m; };
function KATMAN_DENETIM_GECMIS_GRUP(t) { const G = [['EY', /^G[ÜU]NEY BA/], ['Deloitte', /^DRT BA/], ['PwC', /^PWC BA/], ['KPMG', /^KPMG|AK[İI]S BA/]]; for (const [a, re] of G) if (re.test(t)) return a; return t ? 'Diğer' : ''; }
// Anahtarlar 'YYYY' (eski çıktı: o yılın kopyası, ~1 Temmuz sayılır) ya da 'YYYY-AA-GG' (kopyanın tarihi).
const dnTarih = k => { k = String(k); return k.length === 4 ? new Date(+k, 6, 1) : new Date(+k.slice(0, 4), +k.slice(5, 7) - 1, +k.slice(8, 10)); };
const dnTarihMetin = (t, kesin) => !t ? '' : kesin ? t.toLocaleDateString('tr-TR', {day: 'numeric', month: 'long', year: 'numeric'}) : String(t.getFullYear()) + ' kopyası';
// Kesin tarihli rotasyon hesabı. İlk denetlenen hesap dönemi (bas): denetçinin KAP'ta ilk görüldüğü kopyanın yılı
// (Ocak–Mart kopyasıysa bir önceki yıl: o dönemde seçilmiş denetçi önceki yılı denetliyor). Son dönem bas+R−1, 31 Aralık'ta biter;
// yeni denetçi bas+R yılının genel kurulunda (varsayılan Mart sonu) seçilmeli.
function dnArsiv(kod, bugunDenetci, gkAy, bugun) {
  if (typeof KATMAN_DENETIM_GECMIS === 'undefined' || !kod) return null; const G = KATMAN_DENETIM_GECMIS.sirketler[kod]; if (!G) return null;
  bugun = bugun || new Date(); const yil = bugun.getFullYear(), hedef = dnDenAnahtar(bugunDenetci || ''); if (!hedef) return null;
  const K = Object.keys(G.d).sort().reverse(), ilkKopya = Math.min(...(KATMAN_DENETIM_GECMIS.tarihler || KATMAN_DENETIM_GECMIS.yillar).map(x => +String(x).slice(0, 4)));
  let ilkK = null, oncK = null; for (const k of K) { if (dnDenAnahtar(G.d[k]) === hedef) ilkK = k; else { oncK = k; break; } }
  if (!ilkK) return null; // arşivde bugünkü denetçi hiç görünmüyor: değişim en son kopyadan sonra
  const ilkT = dnTarih(ilkK), kesin = String(ilkK).length > 4;
  const bas = ilkT.getFullYear() - (kesin && ilkT.getMonth() < 3 ? 1 : 0);
  const R = (typeof rotYil === 'function' ? rotYil() : 7), sure = yil - bas + 1, ay = Math.min(12, Math.max(1, +gkAy || 3));
  const sonFY = bas + R - 1, fyBitis = new Date(sonFY, 11, 31), secimSon = new Date(sonFY + 1, ay, 0), gun = x => Math.ceil((x - bugun) / 864e5);
  const altSinir = !oncK && bas <= ilkKopya;
  return {R, bas, altSinir, sure, kalan: R - sure, sonFY, fyBitis, secimSon, gunFY: gun(fyBitis), gunSecim: gun(secimSon),
    ilkTarih: ilkT, ilkKesin: kesin, oncekiTarih: oncK ? dnTarih(oncK) : null, oncekiKesin: oncK ? String(oncK).length > 4 : false, oncekiDenetci: oncK ? G.d[oncK] : '',
    gecmis: K.map(k => ({yil: String(k).slice(0, 4), tarih: k, denetci: G.d[k]}))};
}
const dnRotMetin = A => !A ? '' : `${A.altSinir ? 'en az ' : ''}${A.sure}. yıl · ${A.kalan > 0 ? A.kalan + ' yıl kaldı' : A.kalan === 0 ? 'bu yıl doluyor' : 'süre doldu'}`;
// "2020 döneminden beri (ilk: Mayıs 2020) · son dönem 31.12.2026 · yeni denetçi 31.03.2027'ye kadar, 107 gün"
const dnGunMetin = n => n > 0 ? fmtN(n) + ' gün kaldı' : n === 0 ? 'bugün' : fmtN(-n) + ' gün geçti';
function dnTarihDetay(A) {
  if (!A) return ''; const d = t => t.toLocaleDateString('tr-TR');
  const bas = A.altSinir ? `en geç ${A.bas} döneminden beri (arşiv ${A.bas}'den başlıyor)` : `${A.bas} hesap döneminden beri (KAP'ta ilk görüldüğü: ${dnTarihMetin(A.ilkTarih, A.ilkKesin)}${A.oncekiTarih ? `; öncesinde ${dnTarihMetin(A.oncekiTarih, A.oncekiKesin)}: ${dnKisa(A.oncekiDenetci)}` : ''})`;
  return `${bas}. ${A.R} yıllık sürenin son dönemi ${A.sonFY}: ${d(A.fyBitis)} (${dnGunMetin(A.gunFY)}). Yeni denetçi en geç ${d(A.secimSon)} genel kurulunda seçilmeli (${dnGunMetin(A.gunSecim)}).`;
}
function dnDegisti(L) { const ds = [...new Set(L.map(x => x.denetci).filter(Boolean))]; return ds.length > 1; }

// Firma kartı bölümü (04_harita_firmalar_cred.js → firmModal)
function denetimKarti(fid) {
  if (typeof KATMAN_DENETIM === 'undefined') return '';
  const d = dnFirma(fid); if (!d) return '';
  const r = d.r, s = dnSinyal(r);
  return `<div class="card dn-kart" style="margin-top:12px"><h3>Bağımsız denetim <small>KAP · ${esc(r.kod || '')} · eşleşme: ${esc(d.nasil)}</small></h3>
  <div class="dn-satir"><div><div class="muted small">Denetim kuruluşu (${r.yil})</div><b>${esc(r.denetci || '–')}</b></div><div>${dnPill(s)}${dnDegisti(d.gecmis) ? ' ' + dnPill({k: 'degisti', t: 'Denetçi değişti', d: ''}) : ''}</div></div>
  ${s && s.d ? `<p class="small" style="margin:8px 0 0">${esc(s.d)}</p>` : ''}
  ${(() => { const A = dnArsiv(r.kod, r.denetci); return A ? `<p class="small" style="margin:8px 0 0"><b>Denetçide ${esc(dnRotMetin(A))}</b>. ${esc(dnTarihDetay(A))}<br><span class="muted">Arşiv: ${A.gecmis.slice(0, 10).map(g => esc(String(g.tarih).length > 4 ? dnTarihMetin(dnTarih(g.tarih), true) : g.yil) + ': ' + esc(dnKisa(g.denetci))).join(' · ')}</span></p>` : ''; })()}
  ${d.gecmis.length > 1 ? `<table class="t" style="margin-top:8px"><thead><tr><th>Yıl</th><th>Denetçi</th></tr></thead><tbody>${d.gecmis.map(x => `<tr><td>${x.yil}</td><td>${esc(x.denetci)}</td></tr>`).join('')}</tbody></table>` : ''}
  <div class="src" style="margin-top:6px">Kaynak: <a href="${esc(r.kaynak_url)}" target="_blank" rel="noopener">KAP BIST şirketleri</a> · güncelleme ${esc(String(r.guncelleme || '').slice(0, 10))} · KAP unvanı: ${esc(r.ad)}</div></div>`;
}

// "Denetçiler" sayfası
function renderDenetim() {
  if (typeof KATMAN_DENETIM === 'undefined') { $('#view').innerHTML = `<div class="page-head"><div><h2>Bağımsız denetçiler</h2></div></div>` +
    bosDurum('Denetim verisi yok', 'data/katman_denetim.js bulunamadı. GitHub ▸ Actions ▸ "Denetim katmanını topla" iş akışını çalıştırın, sonra uygulamayı yeniden açın.'); return; }
  dnHazirla();
  const U = DN.ui, y = S.ui.year;
  const satirlar = [...DN.son.entries()].map(([k, r]) => { const fid = DN.kodFid.get(k), f = fid ? S.firms.get(fid) : null, iso = f && f.by[y];
    return {k, r, fid, f, iso, s: dnSinyal(r), deg: dnDegisti(DN.gecmis.get(k) || []), a: dnArsiv(k, r.denetci)}; });
  const say = {}; for (const x of satirlar) { const g = x.r.denetci_grup || '(boş)'; say[g] = (say[g] || 0) + 1; }
  const eslesen = satirlar.filter(x => x.fid).length, ey = say.EY || 0, b4 = (say.Deloitte || 0) + (say.PwC || 0) + (say.KPMG || 0);
  const q = trl(U.q);
  let L = satirlar.filter(x => (!U.il || dnIl(x) === U.il) && (!U.g || (x.r.denetci_grup || '(boş)') === U.g) && (!U.s || x.s.k === U.s || (U.s === 'degisti' && x.deg) || (U.s === 'rotasyon' && x.a && x.a.kalan <= 1) || (U.s === 'firsat' && dnFirsat(x)))
    && (!U.m || (U.m === 'var' ? x.fid : !x.fid)) && (!q || trl(x.r.ad + ' ' + x.r.kod + ' ' + x.r.il + ' ' + x.r.denetci).includes(q))
    && (!U.tanim || (x.iso && tanimUygun(x.iso)))
    && (!U.pen || (x.a && x.a.gunSecim <= +U.pen * 30.44)));
  if (U.sira === 'sure') L.sort((a, b) => (a.a ? a.a.gunSecim : 1e9) - (b.a ? b.a.gunSecim : 1e9) || ((b.iso && b.iso.ns) || 0) - ((a.iso && a.iso.ns) || 0));
  else L.sort((a, b) => ((b.iso && b.iso.ns) || 0) - ((a.iso && a.iso.ns) || 0) || a.r.ad.localeCompare(b.r.ad, 'tr'));
  const mx = Math.max(...Object.values(say), 1);
  const opt = (v, l, cur) => `<option value="${esc(v)}" ${cur === v ? 'selected' : ''}>${esc(l)}</option>`;
  const K = KATMAN_DENETIM;
  $('#view').innerHTML = `<div class="page-head"><div><h2>Bağımsız denetçiler</h2><p class="sub">Borsada işlem gören şirketlerin denetim kuruluşu (KAP). İSO firmalarıyla unvan üzerinden eşleşir; eşleşenlerde firma kartına da eklenir. Denetçi listesi ${esc(String(K.guncelleme).slice(0, 10))}${typeof KATMAN_DENETIM_GECMIS !== 'undefined' ? ', denetçi geçmişi ' + esc(String(KATMAN_DENETIM_GECMIS.guncelleme).slice(0, 10)) + ' (' + ((KATMAN_DENETIM_GECMIS.tarihler || KATMAN_DENETIM_GECMIS.yillar).length) + ' arşiv kopyası)' : ''} tarihli.</p></div><button class="b" data-act="dnExcel" title="Tablodaki süzülmüş liste; dosya adında tarih-saat, Bilgi sayfasında süzgeçler ve veri tarihleri">⤓ Excel'e aktar (tablodaki liste)</button></div>
  ${dnSayacBolumu(satirlar)}
  <div class="kpis dn-kpis">
   ${dnKpi('', 'KAP şirketi', satirlar.length, 'BIST\'te işlem gören', !U.g && !U.s && !U.m)}
   ${dnKpi('iso', 'İSO ile eşleşen', eslesen, 'firma kartında görünür', U.m === 'var')}
   ${dnKpi('ey', 'EY denetliyor', ey, 'bağımsızlık kontrolü', U.g === 'EY')}
   ${dnKpi('big4', 'Rakip Big4', b4, 'Deloitte · PwC · KPMG', U.s === 'big4')}
   ${dnKpi('yerel', 'Big4 dışı', satirlar.length - ey - b4, 'yerel ve orta ölçekli denetçiler', U.s === 'yerel')}
  </div>
  ${dnHaritaBolumu(satirlar)}
  <div class="grid2" style="grid-template-columns:minmax(260px,1fr) 2.2fr;align-items:start">
   <div class="card"><h3>Denetçi dağılımı</h3><div class="dn-dag">${Object.entries(say).sort((a, b) => b[1] - a[1]).map(([g, n]) => `<button class="dn-bar ${U.g === g ? 'on' : ''}" data-dng="${esc(g)}"><span class="dn-bar-ad">${esc(g)}</span><span class="dn-bar-iz"><i style="width:${n / mx * 100}%"></i></span><span class="dn-bar-n">${n}</span></button>`).join('')}</div>
   <p class="src" style="margin-top:8px">"Diğer" grubundaki denetçilerin tam unvanı tabloda görünür. Gruplama: toplayicilar/denetim/kap_denetci.py → GRUPLAR.</p></div>
   <div class="dn-sag">
   <div class="toolbar">
    <label>Denetçi<select data-dn="g">${opt('', 'Tümü', U.g)}${Object.keys(say).sort((a, b) => a.localeCompare(b, 'tr')).map(g => opt(g, g, U.g)).join('')}</select></label>
    <label>Sinyal<select data-dn="s">${opt('', 'Tümü', U.s)}${opt('ey', 'EY denetim müşterisi', U.s)}${opt('big4', 'Rakip Big4', U.s)}${opt('yerel', 'Big4 dışı denetçi', U.s)}${opt('degisti', 'Denetçi değişti', U.s)}${opt('rotasyon', 'Rotasyon: 6. ya da 7. yıl', U.s)}${opt('firsat', 'EY denetim fırsatı', U.s)}</select></label>
    <label>Yeni denetçi seçimine<select data-dn="pen">${opt('', 'Fark etmez', U.pen || '')}${['3', '6', '12', '24'].map(m => opt(m, m + ' ay içinde', U.pen || '')).join('')}</select></label>
    <label>Sırala<select data-dn="sira">${opt('', 'İSO net satış', U.sira || '')}${opt('sure', 'Kalan süre (en az önce)', U.sira || '')}</select></label>
    <label>İSO eşleşmesi<select data-dn="m">${opt('', 'Tümü', U.m)}${opt('var', 'Eşleşen', U.m)}${opt('yok', 'Eşleşmeyen', U.m)}</select></label>
    <label>Ara<input type="search" data-dn="q" value="${esc(U.q)}" placeholder="unvan, kod, il, denetçi"></label>
    <label class="chk" style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" data-dn="tanim" ${U.tanim ? 'checked' : ''}> Aktif mid market tanımına uyanlar</label>
   </div>
   <div class="card" id="dnSirketler"><h3 style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><span>Şirketler <small>${fmtN(L.length)} kayıt · ${U.sira === 'sure' ? 'yeni denetçi seçimine kalan süreye göre' : 'İSO net satışına göre (' + y + ')'}${U.pen ? ' · ' + U.pen + ' ay içinde' : ''}</small></span><button class="b sm" data-act="dnExcel">⤓ Excel</button></h3><div class="scroll"><table class="t" id="dnTablo"><thead><tr><th>Kod</th><th>Şirket</th><th>İl</th><th>Denetçi</th><th title="Bugünkü denetçi kaç yıldır aynı ve 7 yıllık rotasyona ne kadar kaldı (KAP sayfasının internet arşivi kopyalarından)">Denetçide · rotasyon</th><th>Sinyal</th><th>İSO firması</th><th class="n">Net satış ${y}</th><th class="n">Çalışan</th></tr></thead><tbody>
   ${L.slice(0, 600).map(x => `<tr${x.fid ? ` class="click" data-fid="${x.fid}"` : ''}><td><b>${esc(x.r.kod)}</b></td><td>${esc(x.r.ad)}</td><td>${esc(x.r.il)}</td><td title="${esc(x.r.denetci)}"><span class="pill dn-g">${esc(x.r.denetci_grup || '–')}</span>${x.r.denetci_grup === 'Diğer' ? `<div class="src">${esc(dnKisa(x.r.denetci))}</div>` : ''}</td><td class="${x.a && x.a.kalan <= 1 ? 'dn-rot' : ''}" title="${x.a ? esc(dnTarihDetay(x.a)) : ''}">${x.a ? esc(dnRotMetin(x.a)) + `<div class="src">${x.a.altSinir ? 'en geç ' : ''}${x.a.bas}'den · seçim ${x.a.secimSon.toLocaleDateString('tr-TR')} · ${dnGunMetin(x.a.gunSecim)}</div>` : '<span class="muted">–</span>'}</td><td>${dnPill(x.s)}${x.deg ? ' ' + dnPill({k: 'degisti', t: 'Denetçi değişti', d: ''}) : ''}</td><td>${x.f ? esc(x.f.name) : '<span class="muted">–</span>'}</td><td class="n">${x.iso ? fmtTL(x.iso.ns) : '–'}</td><td class="n">${x.iso ? fmtN(x.iso.emp) : '–'}</td></tr>`).join('')}
   </tbody></table></div>${L.length > 600 ? '<p class="src">İlk 600 kayıt gösteriliyor; tamamı için Excel\'e aktarın.</p>' : ''}</div>
   <p class="src">Kaynak: <a href="${esc(K.kaynak_url)}" target="_blank" rel="noopener">${esc(K.kaynak)}</a>. Kurum içi analiz içindir. Halka açık olmayan şirketlerin denetim raporları kamuya açık bir sicilde yayımlanmaz; bu yüzden liste borsa şirketleriyle sınırlıdır.</p>
   </div></div>`;
  DN.sonListe = L;
}
// Zaman damgalı Excel: dosya adında tarih-saat; "Bilgi" sayfasında dışa aktarma anı, veri tarihleri ve etkin süzgeçler
function veriTarihleri() {
  const o = []; if (typeof KATMAN_DENETIM !== 'undefined') o.push(['KAP denetçi listesi', String(KATMAN_DENETIM.guncelleme).slice(0, 16).replace('T', ' ')]);
  if (typeof KATMAN_DENETIM_GECMIS !== 'undefined') o.push(['KAP denetçi geçmişi (arşiv)', String(KATMAN_DENETIM_GECMIS.guncelleme).slice(0, 16).replace('T', ' ')]);
  if (typeof KATMAN_FIRMALAR !== 'undefined' && KATMAN_FIRMALAR.guncelleme) o.push(['Firma listeleri (Capital, KAP finansalları)', String(KATMAN_FIRMALAR.guncelleme).slice(0, 16).replace('T', ' ')]);
  o.push(['İSO verisi yılları', (S.years || []).join(', ')]); return o;
}
function damgaliExcel(adKok, sayfalar, suzgecler) {
  const n = new Date(), p = x => String(x).padStart(2, '0'), damga = `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())}_${p(n.getHours())}${p(n.getMinutes())}`;
  const bilgi = [{'Alan': 'Dışa aktarma zamanı', 'Değer': n.toLocaleString('tr-TR')}, {'Alan': 'Çalışma alanı', 'Değer': typeof alanBaslik === 'function' ? alanBaslik() : ''}, {'Alan': 'Yıl / baz', 'Değer': S.ui.year + ' / ' + S.ui.base},
    {'Alan': 'Mid market tanımı', 'Değer': (typeof TN !== 'undefined' && TN.aktif && (TN.liste.find(t => t.id === TN.aktif) || {}).ad) || 'Yok (tüm firmalar)'}, {'Alan': 'Şirket türü', 'Değer': S.ui.statu || 'Tümü'}, {'Alan': 'Rotasyon süresi', 'Değer': (typeof rotYil === 'function' ? rotYil() : 7) + ' yıl'},
    ...(suzgecler || []).filter(x => x[1] !== '' && x[1] != null).map(([a, d]) => ({'Alan': a, 'Değer': d})),
    ...sayfalar.map(([ad, r]) => ({'Alan': 'Kayıt: ' + ad, 'Değer': r.length})), ...veriTarihleri().map(([a, d]) => ({'Alan': 'Veri tarihi: ' + a, 'Değer': d}))];
  xlsxOut(`${adKok}_${damga}.xlsx`, [...sayfalar, ['Bilgi', bilgi]]);
}
const dnSatirXl = x => { const a = x.a, t = d => d ? d.toLocaleDateString('tr-TR') : '';
  return {'Kod': x.r.kod, 'Şirket (KAP)': x.r.ad, 'İl': x.r.il, 'Denetçi grubu': x.r.denetci_grup, 'Denetim kuruluşu': x.r.denetci, 'Sinyal': x.s ? x.s.t : '', 'Denetçi değişti': x.deg ? 'Evet' : '',
    'Denetçide başlangıç (hesap dönemi)': a ? (a.altSinir ? 'en geç ' : '') + a.bas : '', 'Kaçıncı yıl': a ? a.sure : '', 'KAP\'ta ilk görüldüğü': a ? t(a.ilkTarih) : '', 'Önceki kopya': a && a.oncekiTarih ? t(a.oncekiTarih) : '', 'Önceki denetçi': a ? a.oncekiDenetci || '' : '',
    'Son dönem bitişi': a ? t(a.fyBitis) : '', 'Yeni denetçi son tarih': a ? t(a.secimSon) : '', 'Kalan gün': a ? a.gunSecim : null,
    'İSO firması': x.f ? x.f.name : '', ['Net satış ' + S.ui.year + ' (TL)']: x.iso ? x.iso.ns : null, 'Çalışan': x.iso ? x.iso.emp : null}; };
function dnExcel() {
  const U = DN.ui, L = DN.sonListe || [];
  damgaliExcel('Denetciler', [['Denetçiler', L.map(dnSatirXl)]], [['İl', U.il], ['Denetçi', U.g], ['Sinyal', U.s], ['İSO eşleşmesi', U.m], ['Arama', U.q], ['Yeni denetçi seçimine', U.pen ? U.pen + ' ay içinde' : ''], ['Sıralama', U.sira === 'sure' ? 'kalan süre' : 'İSO net satış']]);
}
function dnSayacExcel() {
  const A = DN.sayacListe || [], P = DN.ui.sayacPen || 18;
  damgaliExcel('Rotasyon_sayaci', [['EY dışı (denetim fırsatı)', A.filter(x => x.r.denetci_grup !== 'EY').map(dnSatirXl)], ['EY denetliyor', A.filter(x => x.r.denetci_grup === 'EY').map(dnSatirXl)]], [['Süre penceresi', P + ' ay']]);
}

document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.dn; if (!k || k === 'q') return; DN.ui[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; render(); });
let dnQT; document.addEventListener('input', e => { if (!(e.target.dataset && e.target.dataset.dn === 'q')) return; clearTimeout(dnQT);
  dnQT = setTimeout(() => { DN.ui.q = e.target.value; render(); const i = $('[data-dn=q]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-dng]'); if (b) { DN.ui.g = DN.ui.g === b.dataset.dng ? '' : b.dataset.dng; render(); } });

// ---------- Denetim haritası ve EY fırsat alanı ----------
const DN_ILK = new Map(); // keyName(il) → harita il adı
function dnIl(x) { if (x.f && x.f.il) return x.f.il; if (!DN_ILK.size) for (const c of MAP) DN_ILK.set(keyName(c.name), c.name); return DN_ILK.get(keyName(x.r.il)) || null; }
// EY denetim fırsatı: denetçisi EY olmayan ve rotasyonu 1 yıl içinde dolan ya da Big4 dışı denetçili borsa şirketi
const dnFirsat = x => x.r.denetci_grup !== 'EY' && ((x.a && x.a.kalan <= 1) || !['Deloitte', 'PwC', 'KPMG'].includes(x.r.denetci_grup));
const DN_HM = {
  firsat: {l: 'EY denetim fırsatı', f: a => a.firsat, acik: 'EY dışı denetçili; rotasyonu 1 yıl içinde dolan ya da Big4 dışı denetçili borsa şirketleri'},
  rot: {l: 'Rotasyon: 6. ya da 7. yıl', f: a => a.rot, acik: 'Bugünkü denetçide 6. ya da 7. yılında olan EY dışı borsa şirketleri: yeni denetçi seçimine en çok ~16 ay (KAP arşivi)'},
  tabi: {l: 'Denetime tabi, halka açık değil', f: a => a.tabi, acik: 'İSO firmaları; denetçisi kamuya açık değil, ilk temas fırsatı'},
  eyPay: {l: 'EY payı', f: a => a.n ? a.ey / a.n : null, pct: 1, acik: 'İldeki borsa şirketlerinden EY\'nin denetlediklerinin oranı'},
  n: {l: 'Borsa şirketi', f: a => a.n, acik: 'İldeki KAP şirketi sayısı'}
};
const DN_GR = [['EY', '#FFE600'], ['PwC', '#D04A02'], ['KPMG', '#00338D'], ['Deloitte', '#86BC25'], ['Diğer', '#B9B9C4']];
function dnHaritaBolumu(satirlar) {
  const U = DN.ui, y = S.ui.year, by = new Map(), al = il => { let a = by.get(il); if (!a) by.set(il, a = {il, n: 0, ey: 0, firsat: 0, rot: 0, tabi: 0, g: {}}); return a; };
  for (const x of satirlar) { const il = dnIl(x); if (!il) continue; const a = al(il); a.n++; const g = ['EY', 'PwC', 'KPMG', 'Deloitte'].includes(x.r.denetci_grup) ? x.r.denetci_grup : 'Diğer'; a.g[g] = (a.g[g] || 0) + 1;
    if (g === 'EY') a.ey++; if (dnFirsat(x)) a.firsat++; if (x.a && x.a.kalan <= 1 && g !== 'EY') a.rot++; }
  for (const f of S.firms.values()) { const r = f.by[y]; if (!r || !f.il || !inList(r) || isHaric(f.id)) continue; const st = sirketStatu(f, y); if (!st.halka && st.grup === 'tabi') al(f.il).tabi++; }
  const M = DN_HM[U.hm] || DN_HM.firsat, vals = MAP.map(c => { const a = by.get(c.name); return a ? M.f(a) : null; }), mx = Math.max(...vals.map(v => v || 0), 0.0001);
  const fmt = v => v == null ? '–' : M.pct ? fmtPct(v) : fmtN(v);
  const iller = [...by.values()].filter(a => M.f(a) != null).sort((p, q) => (M.f(q) || 0) - (M.f(p) || 0) || q.n - p.n);
  const T = {n: 0, ey: 0, firsat: 0, rot: 0, tabi: 0}; for (const a of by.values()) for (const k in T) T[k] += a[k];
  const arsiv = typeof KATMAN_DENETIM_GECMIS !== 'undefined';
  const bar = a => `<div class="dnm-bar" title="${DN_GR.map(([g]) => g + ': ' + (a.g[g] || 0)).join(' · ')}">${DN_GR.map(([g, c]) => a.g[g] ? `<i style="flex:${a.g[g]};background:${c}"></i>` : '').join('')}</div>`;
  return `<section class="card dnm"><div class="dnm-ust"><div><h3>Denetim haritası ve EY fırsatları <small>${esc(M.acik)}</small></h3></div>
    <div class="tabs2" style="margin:0">${Object.entries(DN_HM).map(([k, v]) => `<button class="${(U.hm || 'firsat') === k ? 'on' : ''}" data-dnhm="${k}">${esc(v.l)}</button>`).join('')}</div></div>
    <div class="kpis dnm-k">${dnKpi('firsat', 'EY denetim fırsatı', T.firsat, 'borsa şirketi · tıkla: liste', U.s === 'firsat')}
      <button class="kpi dn-k ${U.s === 'rotasyon' ? 'hl' : ''}" data-dnkpi="rotasyon"><div class="l">Rotasyon: 6. ya da 7. yıl</div><div class="v">${arsiv ? fmtN(T.rot) : '–'}</div><div class="d">${arsiv ? 'EY dışı denetçili · tıkla: liste' : 'denetçi geçmişi toplanınca'}</div></button>
      <button class="kpi dn-k" data-dnkpi="tabi"><div class="l">Denetime tabi, halka açık değil</div><div class="v">${fmtN(T.tabi)}</div><div class="d">İSO firması · tıkla: Denetim fırsatları</div></button>
      <button class="kpi dn-k ${U.g === 'EY' ? 'hl' : ''}" data-dnkpi="ey"><div class="l">EY payı</div><div class="v">${fmtPct(T.ey / (T.n || 1))}</div><div class="d">${fmtN(T.ey)} / ${fmtN(T.n)} borsa şirketi · tıkla: liste</div></button></div>
    <div class="row"><div class="mapwrap" style="margin:0;flex:1.6"><svg class="map" viewBox="15 140 1020 455">${MAP.map((c, i) => { const a = by.get(c.name);
      return `<path d="${c.path}" fill="${vals[i] ? colorScale(vals[i], mx) : '#EEEEF2'}" ${a ? `data-dnil="${esc(c.name)}" style="cursor:pointer"` : ''} ${U.il === c.name ? 'stroke="#161D23" stroke-width="2.5"' : ''}><title>${esc(a ? `${c.name}: ${M.l} ${fmt(M.f(a))} · ${a.n} borsa şirketi (EY ${a.ey}) · fırsat ${a.firsat} · denetime tabi İSO ${a.tabi}` : c.name)}</title></path>`; }).join('')}
      ${MAP.map((c, i) => { const v = vals[i]; if (!v || (!M.pct && v < 2) || (M.pct && (by.get(c.name) || {}).n < 5)) return ''; return `<text x="${c.cx}" y="${c.cy + 3}" text-anchor="middle" style="fill:${v / mx > 0.55 ? '#fff' : '#222'};font-size:10px;pointer-events:none">${M.pct ? Math.round(v * 100) + '%' : v}</text>`; }).join('')}</svg>
      <div class="legend">${DN_GR.map(([g, c]) => `<span><i class="dnm-dot" style="background:${c}"></i>${g}</span>`).join('')}<span class="muted">· çubuk: ildeki borsa şirketlerinin denetçi dağılımı · ile tıklayınca tablo o ile süzülür</span></div></div>
    <div class="side" style="flex:1"><div class="scroll" style="max-height:440px"><table class="t"><thead><tr><th>İl</th><th class="n">${esc(M.l)}</th><th style="width:38%">Denetçiler</th></tr></thead><tbody>
      ${iller.slice(0, 30).map(a => `<tr class="click" data-dnil="${esc(a.il)}" style="${U.il === a.il ? 'background:#fff8b3' : ''}"><td><b>${esc(a.il)}</b><div class="src">${a.n} borsa · ${a.tabi} denetime tabi İSO</div></td><td class="n"><b>${fmt(M.f(a))}</b></td><td>${a.n ? bar(a) : ''}</td></tr>`).join('')}</tbody></table></div>
      ${U.il ? `<div class="toolbar"><button class="b sm" data-dnil="${esc(U.il)}">${esc(U.il)} süzmesini kaldır</button></div>` : ''}</div></div></section>`;
}
document.addEventListener('click', e => {
  const h = e.target.closest('[data-dnhm]'); if (h) { DN.ui.hm = h.dataset.dnhm; render(); return; }
  const i = e.target.closest('[data-dnil]'); if (i) { DN.ui.il = DN.ui.il === i.dataset.dnil ? '' : i.dataset.dnil; render(); }
});

// KPI kartları süzgeç gibi çalışır: tıklayınca tablo o gruba süzülür ve kalan süreye göre sıralanır
function dnKpi(k, l, v, d, on) { return `<button class="kpi dn-k ${on ? 'hl' : ''}" data-dnkpi="${k}"><div class="l">${esc(l)}</div><div class="v">${fmtN(v)}</div><div class="d">${esc(d)}</div></button>`; }
// Rotasyon sayacı: yeni denetçi seçimine en az süre kalan borsa şirketleri (EY dışı / EY ayrı sütun)
function dnSayacBolumu(satirlar) {
  const U = DN.ui, P = +(U.sayacPen || 18), sinir = P * 30.44;
  const A = satirlar.filter(x => x.a && x.a.gunSecim <= sinir && !(x.a.altSinir && x.a.gunSecim < 0)).sort((a, b) => a.a.gunSecim - b.a.gunSecim);
  DN.sayacListe = A; const disi = A.filter(x => x.r.denetci_grup !== 'EY'), eyL = A.filter(x => x.r.denetci_grup === 'EY');
  const kutu = x => `<button class="dn-say ${x.r.denetci_grup === 'EY' ? 'ey' : ''}" ${x.fid ? `data-fid="${x.fid}"` : ''} title="${esc(dnTarihDetay(x.a))}"><b>${fmtN(Math.max(0, x.a.gunSecim))}</b><span>gün</span><em>${esc(x.r.ad.replace(/\s+(A\.?Ş\.?|T\.?A\.?Ş\.?|A\.?O\.?)$/i, ''))}</em><small>${esc(x.r.kod)} · ${esc(x.r.denetci_grup === 'Diğer' ? dnKisa(x.r.denetci) : x.r.denetci_grup)} · ${x.a.sure}. yıl · seçim ${x.a.secimSon.toLocaleDateString('tr-TR')}</small></button>`;
  return `<section class="card dn-sayac"><div class="dnm-ust"><h3>Rotasyon sayacı <small>yeni denetçi seçimine en az süre kalan borsa şirketleri · ${rotYil()} yıl kuralı</small></h3>
    <div style="display:flex;gap:8px;align-items:center"><div class="tabs2" style="margin:0">${[3, 6, 12, 18, 24].map(m => `<button class="${P === m ? 'on' : ''}" data-dnsayac="${m}">${m} ay</button>`).join('')}</div><button class="b sm" data-dnsayacxl>⤓ Excel</button></div></div>
    <div class="dn-say-g"><div><div class="bz-l">EY dışı denetçi · EY denetim fırsatı (${fmtN(disi.length)})</div><div class="dn-say-l">${disi.slice(0, 24).map(kutu).join('') || '<p class="muted small">Bu sürede yok.</p>'}</div>${disi.length > 24 ? `<button class="b sm" data-dnsayactum="${P}">Tümünü tabloda gör (${disi.length})</button>` : ''}</div>
    <div><div class="bz-l">EY denetliyor · denetim bitince danışmanlık (${fmtN(eyL.length)})</div><div class="dn-say-l">${eyL.slice(0, 12).map(kutu).join('') || '<p class="muted small">Bu sürede yok.</p>'}</div></div></div>
    <p class="src">Gün: denetçinin ${rotYil()}. hesap dönemi bitince yeni denetçinin seçilmesi gereken son güne (varsayılan Mart sonu genel kurulu) kalan süre. Başlangıç KAP sayfasının internet arşivi kopyalarından; 2017 öncesi bilinmiyor.</p></section>`;
}
document.addEventListener('click', e => {
  const k = e.target.closest('[data-dnkpi]'); if (k) { const v = k.dataset.dnkpi;
    if (v === 'tabi') { if (typeof DA !== 'undefined') Object.assign(DA.ui, {kat: 'bilinmiyor', il: DN.ui.il || ''}); S.ui.tab = 'denfirsat'; render(); window.scrollTo(0, 0); return; }
    Object.assign(DN.ui, {g: v === 'ey' ? 'EY' : '', s: ['big4', 'yerel', 'firsat', 'rotasyon'].includes(v) ? v : '', m: v === 'iso' ? 'var' : '', sira: 'sure'}); render(); const t = document.getElementById('dnSirketler'); if (t) t.scrollIntoView({behavior: 'smooth', block: 'start'}); return; }
  if (e.target.closest('[data-dnsayacxl]')) { dnSayacExcel(); return; }
  const s = e.target.closest('[data-dnsayac]'); if (s) { DN.ui.sayacPen = +s.dataset.dnsayac; render(); return; }
  const a = e.target.closest('[data-dnsayactum]'); if (a) { Object.assign(DN.ui, {pen: a.dataset.dnsayactum, sira: 'sure', s: '', g: '', m: ''}); render(); const t = document.getElementById('dnSirketler'); if (t) t.scrollIntoView({behavior: 'smooth'}); }
});
