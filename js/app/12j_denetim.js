/* Mid Market Tool — 12j_denetim.js
   BAĞIMSIZ DENETİM katmanı: data/katman_denetim.js (KATMAN_DENETIM) içindeki KAP şirket–denetçi listesini
   İSO firmalarıyla unvan üzerinden eşleştirir; "Denetçiler" sayfasını ve firma kartındaki "Bağımsız denetim" bölümünü üretir.
   Veriyi toplayicilar/denetim/kap_denetci.py üretir (GitHub Actions, ayda bir). Dosya yoksa sayfa boş durum gösterir. */
'use strict';

const DN = {hazir: false, kayitlar: [], son: new Map(), gecmis: new Map(), fid: new Map(), kodFid: new Map(), ui: {g: '', m: '', q: '', s: '', tanim: false}};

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
function dnArsiv(kod, bugunDenetci) {
  if (typeof KATMAN_DENETIM_GECMIS === 'undefined' || !kod) return null; const G = KATMAN_DENETIM_GECMIS.sirketler[kod]; if (!G) return null;
  const yil = new Date().getFullYear(), hedef = dnDenAnahtar(bugunDenetci || ''); if (!hedef) return null;
  const Y = Object.keys(G.d).map(Number).sort((a, b) => b - a), ilk = Math.min(...KATMAN_DENETIM_GECMIS.yillar);
  let bas = yil, kesik = false; for (const y of Y) { if (dnDenAnahtar(G.d[y]) === hedef) bas = y; else { kesik = true; break; } }
  const R = (typeof rotYil === 'function' ? rotYil() : 7), sure = yil - bas + 1;
  return {bas, altSinir: !kesik && bas <= ilk, sure, kalan: R - sure, gecmis: Y.map(y => ({yil: y, denetci: G.d[y]}))};
}
const dnRotMetin = A => !A ? '' : `${A.altSinir ? 'en az ' : ''}${A.sure}. yıl · ${A.kalan > 0 ? A.kalan + ' yıl kaldı' : A.kalan === 0 ? 'bu yıl doluyor' : 'süre doldu'}`;
function dnDegisti(L) { const ds = [...new Set(L.map(x => x.denetci).filter(Boolean))]; return ds.length > 1; }

// Firma kartı bölümü (04_harita_firmalar_cred.js → firmModal)
function denetimKarti(fid) {
  if (typeof KATMAN_DENETIM === 'undefined') return '';
  const d = dnFirma(fid); if (!d) return '';
  const r = d.r, s = dnSinyal(r);
  return `<div class="card dn-kart" style="margin-top:12px"><h3>Bağımsız denetim <small>KAP · ${esc(r.kod || '')} · eşleşme: ${esc(d.nasil)}</small></h3>
  <div class="dn-satir"><div><div class="muted small">Denetim kuruluşu (${r.yil})</div><b>${esc(r.denetci || '–')}</b></div><div>${dnPill(s)}${dnDegisti(d.gecmis) ? ' ' + dnPill({k: 'degisti', t: 'Denetçi değişti', d: ''}) : ''}</div></div>
  ${s && s.d ? `<p class="small" style="margin:8px 0 0">${esc(s.d)}</p>` : ''}
  ${(() => { const A = dnArsiv(r.kod, r.denetci); return A ? `<p class="small" style="margin:8px 0 0"><b>Denetçide ${esc(dnRotMetin(A))}</b> (7 yıllık rotasyon; ${A.altSinir ? 'arşiv ' + A.bas + '\'den başlıyor' : A.bas + '\'den beri'}). ${A.gecmis.slice(0, 8).map(g => g.yil + ': ' + esc(dnKisa(g.denetci))).join(' · ')}</p>` : ''; })()}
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
  let L = satirlar.filter(x => (!U.g || (x.r.denetci_grup || '(boş)') === U.g) && (!U.s || x.s.k === U.s || (U.s === 'degisti' && x.deg) || (U.s === 'rotasyon' && x.a && x.a.kalan <= 1))
    && (!U.m || (U.m === 'var' ? x.fid : !x.fid)) && (!q || trl(x.r.ad + ' ' + x.r.kod + ' ' + x.r.il + ' ' + x.r.denetci).includes(q))
    && (!U.tanim || (x.iso && tanimUygun(x.iso))));
  L.sort((a, b) => ((b.iso && b.iso.ns) || 0) - ((a.iso && a.iso.ns) || 0) || a.r.ad.localeCompare(b.r.ad, 'tr'));
  const mx = Math.max(...Object.values(say), 1);
  const opt = (v, l, cur) => `<option value="${esc(v)}" ${cur === v ? 'selected' : ''}>${esc(l)}</option>`;
  const K = KATMAN_DENETIM;
  $('#view').innerHTML = `<div class="page-head"><div><h2>Bağımsız denetçiler</h2><p class="sub">Borsada işlem gören şirketlerin denetim kuruluşu (KAP). İSO firmalarıyla unvan üzerinden eşleşir; eşleşenlerde firma kartına da eklenir. Son güncelleme ${esc(String(K.guncelleme).slice(0, 10))}.</p></div><button class="b" data-act="dnExcel">Excel'e aktar</button></div>
  <div class="kpis">
   <div class="kpi hl"><div class="l">KAP şirketi</div><div class="v">${fmtN(satirlar.length)}</div><div class="d">BIST'te işlem gören</div></div>
   <div class="kpi"><div class="l">İSO ile eşleşen</div><div class="v">${fmtN(eslesen)}</div><div class="d">firma kartında görünür</div></div>
   <div class="kpi"><div class="l">EY denetliyor</div><div class="v">${fmtN(ey)}</div><div class="d">bağımsızlık kontrolü</div></div>
   <div class="kpi"><div class="l">Rakip Big4</div><div class="v">${fmtN(b4)}</div><div class="d">Deloitte · PwC · KPMG</div></div>
   <div class="kpi"><div class="l">Big4 dışı</div><div class="v">${fmtN(satirlar.length - ey - b4)}</div><div class="d">yerel ve orta ölçekli denetçiler</div></div>
  </div>
  <div class="grid2" style="grid-template-columns:minmax(260px,1fr) 2.2fr;align-items:start">
   <div class="card"><h3>Denetçi dağılımı</h3><div class="dn-dag">${Object.entries(say).sort((a, b) => b[1] - a[1]).map(([g, n]) => `<button class="dn-bar ${U.g === g ? 'on' : ''}" data-dng="${esc(g)}"><span class="dn-bar-ad">${esc(g)}</span><span class="dn-bar-iz"><i style="width:${n / mx * 100}%"></i></span><span class="dn-bar-n">${n}</span></button>`).join('')}</div>
   <p class="src" style="margin-top:8px">"Diğer" grubundaki denetçilerin tam unvanı tabloda görünür. Gruplama: toplayicilar/denetim/kap_denetci.py → GRUPLAR.</p></div>
   <div class="dn-sag">
   <div class="toolbar">
    <label>Denetçi<select data-dn="g">${opt('', 'Tümü', U.g)}${Object.keys(say).sort((a, b) => a.localeCompare(b, 'tr')).map(g => opt(g, g, U.g)).join('')}</select></label>
    <label>Sinyal<select data-dn="s">${opt('', 'Tümü', U.s)}${opt('ey', 'EY denetim müşterisi', U.s)}${opt('big4', 'Rakip Big4', U.s)}${opt('yerel', 'Big4 dışı denetçi', U.s)}${opt('degisti', 'Denetçi değişti', U.s)}${opt('rotasyon', 'Rotasyonu 1 yıl içinde', U.s)}</select></label>
    <label>İSO eşleşmesi<select data-dn="m">${opt('', 'Tümü', U.m)}${opt('var', 'Eşleşen', U.m)}${opt('yok', 'Eşleşmeyen', U.m)}</select></label>
    <label>Ara<input type="search" data-dn="q" value="${esc(U.q)}" placeholder="unvan, kod, il, denetçi"></label>
    <label class="chk" style="flex-direction:row;align-items:center;gap:6px"><input type="checkbox" data-dn="tanim" ${U.tanim ? 'checked' : ''}> Aktif mid market tanımına uyanlar</label>
   </div>
   <div class="card"><h3>Şirketler <small>${fmtN(L.length)} kayıt · İSO net satışına göre (${y})</small></h3><div class="scroll"><table class="t" id="dnTablo"><thead><tr><th>Kod</th><th>Şirket</th><th>İl</th><th>Denetçi</th><th title="Bugünkü denetçi kaç yıldır aynı ve 7 yıllık rotasyona ne kadar kaldı (KAP sayfasının internet arşivi kopyalarından)">Denetçide · rotasyon</th><th>Sinyal</th><th>İSO firması</th><th class="n">Net satış ${y}</th><th class="n">Çalışan</th></tr></thead><tbody>
   ${L.slice(0, 600).map(x => `<tr${x.fid ? ` class="click" data-fid="${x.fid}"` : ''}><td><b>${esc(x.r.kod)}</b></td><td>${esc(x.r.ad)}</td><td>${esc(x.r.il)}</td><td title="${esc(x.r.denetci)}"><span class="pill dn-g">${esc(x.r.denetci_grup || '–')}</span>${x.r.denetci_grup === 'Diğer' ? `<div class="src">${esc(dnKisa(x.r.denetci))}</div>` : ''}</td><td class="${x.a && x.a.kalan <= 1 ? 'dn-rot' : ''}">${x.a ? esc(dnRotMetin(x.a)) : '<span class="muted">–</span>'}</td><td>${dnPill(x.s)}${x.deg ? ' ' + dnPill({k: 'degisti', t: 'Denetçi değişti', d: ''}) : ''}</td><td>${x.f ? esc(x.f.name) : '<span class="muted">–</span>'}</td><td class="n">${x.iso ? fmtTL(x.iso.ns) : '–'}</td><td class="n">${x.iso ? fmtN(x.iso.emp) : '–'}</td></tr>`).join('')}
   </tbody></table></div>${L.length > 600 ? '<p class="src">İlk 600 kayıt gösteriliyor; tamamı için Excel\'e aktarın.</p>' : ''}</div>
   <p class="src">Kaynak: <a href="${esc(K.kaynak_url)}" target="_blank" rel="noopener">${esc(K.kaynak)}</a>. Kurum içi analiz içindir. Halka açık olmayan şirketlerin denetim raporları kamuya açık bir sicilde yayımlanmaz; bu yüzden liste borsa şirketleriyle sınırlıdır.</p>
   </div></div>`;
  DN.sonListe = L;
}
function dnExcel() {
  const L = DN.sonListe || [], y = S.ui.year;
  xlsxOut(`denetciler_${new Date().toISOString().slice(0, 10)}.xlsx`, [['Denetçiler', L.map(x => ({'Kod': x.r.kod, 'Şirket (KAP)': x.r.ad, 'İl': x.r.il, 'Denetçi grubu': x.r.denetci_grup, 'Denetim kuruluşu': x.r.denetci, 'Sinyal': x.s.t, 'Denetçi değişti': x.deg ? 'Evet' : '', 'İSO firması': x.f ? x.f.name : '', ['Net satış ' + y + ' (TL)']: x.iso ? x.iso.ns : null, 'Çalışan': x.iso ? x.iso.emp : null, 'Yıl': x.r.yil, 'Kaynak': x.r.kaynak_url}))]]);
}

document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.dn; if (!k || k === 'q') return; DN.ui[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; render(); });
let dnQT; document.addEventListener('input', e => { if (!(e.target.dataset && e.target.dataset.dn === 'q')) return; clearTimeout(dnQT);
  dnQT = setTimeout(() => { DN.ui.q = e.target.value; render(); const i = $('[data-dn=q]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 250); });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-dng]'); if (b) { DN.ui.g = DN.ui.g === b.dataset.dng ? '' : b.dataset.dng; render(); } });
