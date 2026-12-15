/* =========================================================================
   FIRSATLAR (sürüm 2) — kullanıcının tanımıyla dört soru:
   1) Benzer iş: bir müşteriye yaptığımız işin benzerini, EY ile hiç etkileşimi olmayan benzer firmaya
   2) Uygun olmayan: aktif EY denetim müşterisi → danışmanlıkta bağımsızlık sorunu
   3) EY denetimi bitecek: rotasyonla EY'den çıkacak → yakında danışmanlık fırsatı
   4) Başka denetçide, süresi azalmış: rotasyon yaklaşan → EY denetim (Assurance) fırsatı
   Eski Fırsatlar sekmeleri "Diğer analizler" altında aynen durur (renderFirsatlar, 05).
   ========================================================================= */
const FIRSAT_ESKI = typeof renderFirsatlar === 'function' ? renderFirsatlar : null;
let F2_SON = [];
const F2_SEK = [['benzer', 'Benzer iş'], ['eycikis', 'EY denetimi bitecek'], ['denetim', 'Denetim fırsatı'], ['uygunsuz', 'Uygun olmayan (bağımsızlık)'], ['diger', 'Diğer analizler']];
const f2Etkilesim = fid => eyHas(fid) || (S.firmOpp && S.firmOpp.has(fid)); // kazanılmış iş ya da açık fırsat
function f2Firmalar() { const y = S.ui.year, L = []; for (const f of S.firms.values()) { const r = f.by[y]; if (r && inList(r) && !isHaric(f.id)) L.push({f, r}); } return L; }
function f2Benzer() {
  const y = S.ui.year, ref = [];
  for (const [fid] of S.firmEY || []) { const a = S.firms.get(fid); if (!a || !a.by[y]) continue; const isler = kazanilmisIsler(fid); if (!isler.length) continue;
    const hedef = benzerFirmalar(fid, 5, b => b.by[y] && inList(b.by[y]) && !isHaric(b.id) && !f2Etkilesim(b.id) && !bagimsizlik(b.id));
    if (hedef.length) ref.push({a, isler: isler.slice().sort((p, q) => (q.fy || 0) - (p.fy || 0)), hedef}); }
  return ref.sort((p, q) => q.hedef.length - p.hedef.length || q.isler.length - p.isler.length);
}
function f2Denetim(kosul) {
  return f2Firmalar().map(x => ({...x, D: denetimDongu(x.f.id)})).filter(kosul).sort((p, q) => (p.D.rot ? p.D.rot.gun : 1e9) - (q.D.rot ? q.D.rot.gun : 1e9) || (q.r.ns || 0) - (p.r.ns || 0));
}
function f2Tablo(L, sutun) { F2_SON = L;
  const t = d => d.toLocaleDateString('tr-TR');
  return `<div class="scroll" style="max-height:640px"><table class="t"><thead><tr><th>Firma</th><th>İl</th><th>Sektör</th><th class="n">Net satış</th><th>Denetçi</th><th>Takvim</th><th>Sayaç</th><th>${esc(sutun)}</th><th></th></tr></thead><tbody>
   ${L.slice(0, 400).map(x => { const D = x.D, R = D.rot; return `<tr><td class="click" data-fid="${x.f.id}"><b>${esc(x.f.name)}</b>${bagimsizlikPill(x.f.id)}</td><td>${esc(x.f.il || '')}</td><td class="small">${esc(x.f.eySek || '')}</td><td class="n">${fmtTL(x.r.ns)}</td>
     <td class="small"><b>${esc(dnKisa(D.denetci) || '–')}</b><div class="src">${esc(D.kaynak)}</div></td>
     <td class="small">${R ? `${D.basKaynak.includes('en az') ? 'en geç ' : ''}${D.bas}'den beri · son dönem 31.12.${R.sonFY}<br>yeni denetçi en geç <b>${t(R.tarih)}</b>` : 'başlangıç bilinmiyor'}</td>
     <td>${R ? `<div class="dg dg-hot dg-k"><b>${fmtN(R.gun)}</b><span>gün</span></div>` : '–'}</td><td class="small">${x.not || ''}</td>
     <td><button class="b sm" data-calekle="${x.f.id}">${calismaListe().includes(x.f.id) ? 'Odakta' : '+ Odak'}</button></td></tr>`; }).join('')}</tbody></table>
   ${!L.length ? '<p class="muted" style="padding:12px">Bu seçimde firma yok.</p>' : ''}</div>`;
}
function renderFirsatlar2() {
  const k = S.ui.f2 || 'benzer';
  const sekme = `<div class="tabs2 f2-tabs">${F2_SEK.map(([a, l]) => `<button class="${k === a ? 'on' : ''}" data-f2="${a}">${esc(l)}</button>`).join('')}${k !== 'diger' ? '<button class="b sm" data-f2xl style="margin-left:auto">⤓ Excel</button>' : ''}</div>`; F2_SON = [];
  if (k === 'diger' && FIRSAT_ESKI) { FIRSAT_ESKI(); $('#view').insertAdjacentHTML('afterbegin', `<div class="page-head"><div><h2>Fırsatlar</h2></div></div>${sekme}<p class="small muted">Önceki sürümün fırsat analizleri (ihtiyaç segmentleri, boşluklar, uyuyan müşteriler…), değişmeden.</p>`); return; }
  const R = rotYil(); let govde = '';
  if (k === 'benzer') {
    if (!S.creds.length) govde = bosDurum('Credential gerekli', 'Benzer iş önerisi, EY\'nin iş yaptığı müşterilerden çıkar. EY credential dosyasını yükleyince her müşteri için benzer ve EY ile hiç etkileşimi olmayan firmalar listelenir.', 'cred', 'Credential yükle');
    else { const L = f2Benzer(), n = new Set(L.flatMap(o => o.hedef.map(h => h.f.id))).size;
      govde = `<p class="small">${fmtN(L.length)} referans müşteri · ${fmtN(n)} farklı hedef firma. <b>Benzerlik:</b> aynı alt sektör / tür (+3) ya da aynı EY sektörü (+1,5), ciro büyüklüğü yakınlığı (+2…−1), aynı il (+0,5); 3 ve üstü benzer sayılır. <b>Hedef:</b> EY ile kazanılmış işi ya da açık fırsatı olmayan, EY denetim müşterisi olmayan firmalar.</p>
       <div class="f2-grid">${L.slice(0, 60).map(o => { const is = o.isler[0]; return `<div class="card f2-k"><div class="f2-ref"><span class="muted small">Referans</span> <a href="#" data-fid="${o.a.id}"><b>${esc(o.a.name)}</b></a><div class="src">${esc(o.a.eySek || '')} · ${esc(o.a.il || '')} · ${fmtN(o.isler.length)} iş</div>
         <div class="small" style="margin-top:4px"><b>Yapılan:</b> ${o.isler.slice(0, 3).map(r => esc(r.ename || r.sl || 'iş') + (r.fy ? ' (FY' + String(r.fy).slice(-2) + ')' : '')).join(' · ')}</div></div>
         <div class="bz-l" style="margin-top:8px">Benzerini yapabileceğimiz, etkileşimimiz olmayan firmalar</div>
         ${o.hedef.map(h => `<div class="f2-h"><a href="#" data-fid="${h.f.id}">${esc(h.f.name)}</a><span class="src">${esc(h.f.il || '')} · ${fmtTL(h.f.by[S.ui.year].ns)} · benzerlik ${NF1.format(h.s)}</span><button class="b sm" data-calekle="${h.f.id}">${calismaListe().includes(h.f.id) ? 'Odakta' : '+ Odak'}</button></div>`).join('')}
         <div class="src" style="margin-top:6px">Teklif: ${esc(is.sl || '')}${is.ssl ? ' · ' + esc(is.ssl) : ''}</div></div>`; }).join('')}</div>`; }
  } else if (k === 'eycikis') {
    const L = f2Denetim(x => x.D.grup === 'EY' && x.D.rot && x.D.rot.kalan <= 2).map(x => ({...x, not: `EY denetimi ${x.D.rot.sonFY} dönemiyle biter; yeni denetçi atanınca bağımsızlık kısıtı kalkar → danışmanlık (Consulting, Tax, SaT) fırsatı.`}));
    const tum = f2Denetim(x => x.D.grup === 'EY').length;
    govde = `<p class="small">EY (Güney) denetimindeki ${fmtN(tum)} firmanın <b>${fmtN(L.length)}</b>'inde ${R} yıllık rotasyon 2 yıl içinde doluyor. Rotasyon dolunca EY denetimden çıkar; o andan sonra danışmanlık verilebilir (bağımsızlık kuralları ve soğuma süresi risk ekibiyle teyit edilmeli). Başlangıç yılı bilinmeyen EY müşterileri burada görünmez: Odak çalışma alanında "denetçide başlangıç yılı"nı girersen eklenir.</p>${f2Tablo(L, 'Neden fırsat')}`;
  } else if (k === 'denetim') {
    const L = f2Denetim(x => x.D.denetci && x.D.grup !== 'EY' && x.D.rot && x.D.rot.kalan <= 1).map(x => ({...x, not: `${dnKisa(x.D.denetci)} ${x.D.rot.yil}. yılında → yeni denetçi seçilecek: EY denetim (Assurance) teklifi.`}));
    govde = `<p class="small">Başka denetçideki firmalardan ${R} yıllık sürenin 6. ya da 7. yılında olanlar (yeni denetçi seçimine en çok ~16 ay). Denetçi, KAP ya da senin girdiğin bilgi; başlangıç yılı KAP arşivi ya da senin girdiğin. Denetime yeni girenler ve açık teklif pencereleri için <a href="#" data-go="denfirsat">Denetim fırsatları</a> sayfasına bak.</p>${f2Tablo(L, 'Neden fırsat')}`;
  } else if (k === 'uygunsuz') {
    const L = f2Firmalar().map(x => ({...x, b: bagimsizlik(x.f.id)})).filter(x => x.b).map(x => ({...x, D: denetimDongu(x.f.id), not: x.b.join(' · ')}));
    govde = `<p class="small"><b>${fmtN(L.length)}</b> firma EY denetim müşterisi (KAP, credential'daki denetim işleri, senin girdiğin denetçi ya da elle işaret). Bu firmalara denetim dışı hizmet (danışmanlık, bazı vergi işleri) <b>uygun olmayabilir</b>; teklif öncesi bağımsızlık kontrolü yapılmalı. Diğer fırsat listelerinde bu firmalar kırmızı etiketle görünür ve Benzer iş hedeflerinden çıkarılır.</p>${f2Tablo(L, 'Kaynak')}`;
  }
  $('#view').innerHTML = `<div class="page-head"><div><h2>Fırsatlar</h2><p class="sub">${esc(alanBaslik())} · ${S.ui.year}. Dört soru: benzerini nereye yapabiliriz, EY denetimi biten kim, başka denetçide süresi dolan kim, kime danışmanlık veremeyiz.</p></div></div>${sekme}${govde}`;
}
VIEWS.firsatlar = renderFirsatlar2;
document.addEventListener('click', e => { const b = e.target.closest('[data-f2]'); if (b) { S.ui.f2 = b.dataset.f2; render(); } });

function f2Excel() {
  const k = S.ui.f2 || 'benzer', ad = (F2_SEK.find(x => x[0] === k) || [, k])[1], t = d => d ? d.toLocaleDateString('tr-TR') : '';
  let rows;
  if (k === 'benzer') rows = f2Benzer().flatMap(o => o.hedef.map(h => ({'Referans müşteri': o.a.name, 'Referans sektör': o.a.eySek || '', 'Yapılan işler': o.isler.slice(0, 3).map(r => (r.ename || r.sl || '') + (r.fy ? ' FY' + String(r.fy).slice(-2) : '')).join(' | '),
    'Hedef firma': h.f.name, 'Hedef il': h.f.il || '', ['Hedef net satış ' + S.ui.year]: h.f.by[S.ui.year].ns || null, 'Benzerlik': h.s})));
  else rows = F2_SON.map(x => ({'Firma': x.f.name, 'İl': x.f.il || '', 'EY sektörü': x.f.eySek || '', ['Net satış ' + S.ui.year]: x.r.ns || null, 'Denetçi': x.D.denetci || '', 'Denetçi kaynağı': x.D.kaynak || '',
    'Denetçide başlangıç': x.D.bas || '', 'Son dönem': x.D.rot ? x.D.rot.sonFY : '', 'Yeni denetçi son tarih': x.D.rot ? t(x.D.rot.tarih) : '', 'Kalan gün': x.D.rot ? x.D.rot.gun : '', 'Not': x.not || ''}));
  damgaliExcel('Firsatlar_' + k, [[ad.slice(0, 30), rows]], [['Sekme', ad]]);
}
document.addEventListener('click', e => { if (e.target.closest('[data-f2xl]')) f2Excel(); });
