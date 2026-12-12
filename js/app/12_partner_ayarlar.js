/* EY Opportunities — 12_partner_ayarlar.js
   Partner kırılımı, Ayarlar sayfası, düzenleme kartı, toplu düzenleme.
   Bu dosya js/app/ altındaki parçalardan biridir; parçalar index.html'deki sırayla yüklenir ve ortak değişkenleri paylaşır. */
'use strict';
// =========================================================================
// PARTNER KIRILIMI
// =========================================================================
function partnerVeri() {
  const m = new Map(); const maxFY = credMaxFY();
  for (const r of S.creds) { if (!odakUyar(r)) continue; const p = r.partner || '(belirtilmemiş)'; let a = m.get(p); if (!a) { a = {p, engs: [], fids: new Set(), clients: new Set(), sls: {}, fy: {}, hedef: []}; m.set(p, a); }
    a.engs.push(r); a.clients.add(keyName(r.client)); a.kat = a.kat || {}; for (const k of r.kat || ['Genel']) a.kat[k] = (a.kat[k] || 0) + 1; const lk = S.clientRes.get(keyName(r.client)); if (lk && (lk.st === 'onay' || lk.st === 'otomatik') && lk.fid) a.fids.add(lk.fid);
    a.sls[r.sl || '(boş)'] = (a.sls[r.sl || '(boş)'] || 0) + 1; if (r.fy) a.fy[r.fy] = (a.fy[r.fy] || 0) + 1; }
  for (const [fid, o] of Object.entries(S.ov)) if (o.partner) { let a = m.get(o.partner); if (!a) { a = {p: o.partner, engs: [], fids: new Set(), clients: new Set(), sls: {}, fy: {}, hedef: []}; m.set(o.partner, a); } a.hedef.push(fid); }
  for (const p of partnerAyar()) if (!m.has(p)) m.set(p, {p, engs: [], fids: new Set(), clients: new Set(), sls: {}, fy: {}, hedef: []});
  for (const a of m.values()) { const sek = {}, of = {}; for (const fid of a.fids) { const f = S.firms.get(fid); if (!f) continue; sek[f.eySek] = (sek[f.eySek] || 0) + 1; of[f.ofis] = (of[f.ofis] || 0) + 1; }
    a.sek = sek; a.of = of; a.topSek = Object.entries(sek).sort((p, q) => q[1] - p[1]).map(x => x[0]); a.topOf = Object.entries(of).sort((p, q) => q[1] - p[1]).map(x => x[0]);
    a.son2 = a.engs.filter(r => r.fy >= maxFY - 1).length; a.kat = a.kat || {}; a.opp = a.kat['Open Opportunity'] || 0; a.bnw = a.kat['Brand New Win'] || 0; }
  return [...m.values()].sort((p, q) => q.engs.length - p.engs.length);
}
// partner × FY performansı: ne kadar iş getirdi, ne oldu (yeni / yıllık tekrar / mükerrer / fırsat sonucu)
function partnerPerf() {
  const ilkWon = new Map(); for (const r of S.creds) if (isKazanim(r) && r.tekrar !== 'kopya' && r.fy) { const k = keyName(r.client); if (!ilkWon.has(k) || r.fy < ilkWon.get(k)) ilkWon.set(k, r.fy); }
  const PM = new Map(), bos = () => ({kayit: 0, kopya: 0, tekil: 0, ilk: 0, yillik: 0, yeniMus: new Set(), mus: new Set(), bnw: 0, exp: 0, rec: 0, multi: 0, opp: 0, donustu: 0, acik: 0, eski: 0});
  for (const r of S.creds) { if (!odakUyar(r)) continue;
    const p = r.partner || '(belirtilmemiş)'; let a = PM.get(p); if (!a) PM.set(p, a = {p, fy: {}, top: bos()});
    for (const x of [a.top, a.fy[r.fy || 0] = a.fy[r.fy || 0] || bos()]) {
      x.kayit++; const k = keyName(r.client);
      if (r.tekrar === 'kopya') { x.kopya++; continue; }
      if (!isKazanim(r)) { x.opp++; x[r.sonuc] = (x[r.sonuc] || 0) + 1; continue; }
      x.tekil++; if (r.tekrar === 'yillik') x.yillik++; else x.ilk++; x.mus.add(k); if (ilkWon.get(k) === r.fy) x.yeniMus.add(k);
      if (r.oppIdi) x.donustu++;
      const ks = r.kat || []; if (ks.includes('Brand New Win')) x.bnw++; if (ks.includes('Expansion') || ks.includes('Recurring / Expansion')) x.exp++; if (ks.includes('Recurring') || ks.includes('Recurring / Expansion')) x.rec++; if (ks.includes('Multiple Services')) x.multi++;
    }
  }
  return [...PM.values()].sort((p, q) => q.top.tekil - p.top.tekil);
}
const donPct = x => { const n = x.donustu + x.acik + x.eski; return n ? fmtPct(x.donustu / n) : '–'; };
function partnerPerfTablo(perf, fys) {
  return `<div class="card" style="margin-top:12px"><h3>Partner performansı <small>tekil iş = mükerrer kayıtlar çıkarıldıktan sonra kazanılmış engagement · yeni iş = o müşteri+iş ilk kez · yıllık tekrar = önceki FY'larda da yapılmış aynı iş · dönüşüm = açık fırsatların kazanılan işe dönme oranı</small></h3>
  <div class="scroll"><table class="t"><thead><tr><th>Partner</th><th class="n">Kayıt</th><th class="n">Mükerrer</th><th class="n">Tekil iş</th><th class="n">Yeni iş</th><th class="n">Yıllık tekrar</th><th class="n">Yeni müşteri</th><th class="n">Brand new</th><th class="n">Expansion</th><th class="n">Açık fırsat</th><th class="n">Dönüşen</th><th class="n">Dönüşüm</th>${fys.map(f => `<th class="n">FY${String(f).slice(2)} tekil</th>`).join('')}</tr></thead><tbody>
  ${perf.map(a => { const t = a.top; return `<tr class="click" data-partner="${esc(a.p)}"><td><b>${esc(a.p)}</b></td><td class="n">${t.kayit}</td><td class="n">${t.kopya || ''}</td><td class="n"><b>${t.tekil}</b></td><td class="n">${t.ilk}</td><td class="n">${t.yillik}</td><td class="n">${t.yeniMus.size}</td><td class="n">${t.bnw || ''}</td><td class="n">${t.exp || ''}</td><td class="n">${t.opp || ''}</td><td class="n">${t.donustu || ''}</td><td class="n">${donPct(t)}</td>${fys.map(f => `<td class="n">${(a.fy[f] || {}).tekil || ''}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div>
  <div class="toolbar" style="margin-top:6px"><button class="b sm" data-act="partnerPerfExport">Excel'e aktar (partner × FY)</button>${perf.some(a => a.top.kopya) ? `<button class="b sm no" data-act="kopyaSil">Olası mükerrer kayıtları credential'dan çıkar (${sum(perf.map(a => a.top.kopya))})</button>` : ''}</div></div>`;
}
function renderPartner() {
  const PV = partnerVeri(), y = S.ui.year, b = S.ui.base, fys = [...new Set(S.creds.map(r => r.fy).filter(Boolean))].sort();
  const cur = S.ui.partner && PV.find(a => a.p === S.ui.partner) ? PV.find(a => a.p === S.ui.partner) : null;
  let body = '';
  if (!PV.length) body = `<div class="empty">Credential yüklenmedi ve partner tanımlanmadı. EY Credentials sekmesinden dosya yükleyin veya Ayarlar ▸ Partner listesi'nden ekleyin.</div>`;
  else if (!cur) {
    body = `<div class="grid2"><div class="card"><h3>Partner başına engagement</h3>${CH.hbar(PV.filter(a => a.engs.length).slice(0, 15).map(a => ({l: a.p, v: a.engs.length, sub: a.fids.size + ' ISO firması'})), {lw: 150, c: '#161D23'})}</div>
      <div class="card"><h3>Partner × EY sektörü <small>eşleşen ISO firması sayısı</small></h3>${CH.vbar(PV.filter(a => a.fids.size).slice(0, 10).map(a => a.p.length > 12 ? a.p.slice(0, 11) + '…' : a.p), sektorListesi().map(s => ({n: s, v: PV.filter(a => a.fids.size).slice(0, 10).map(a => a.sek[s] || 0), c: sekRenk(s)})).filter(se => se.v.some(Boolean)), {h: 240})}</div></div>
    ${(() => { const perf = partnerPerf().filter(a => a.top.kayit); return `<div class="card" style="margin-top:12px"><h3>Partner başına iş türü <small>tekil kazanılmış iş: yeni iş / yıllık tekrar; açık fırsat ayrı</small></h3>${CH.vbar(perf.slice(0, 12).map(a => a.p.length > 12 ? a.p.slice(0, 11) + '…' : a.p), [{n: 'Yeni iş', v: perf.slice(0, 12).map(a => a.top.ilk), c: '#2DB757'}, {n: 'Yıllık tekrar', v: perf.slice(0, 12).map(a => a.top.yillik), c: '#161D23'}, {n: 'Açık fırsat', v: perf.slice(0, 12).map(a => a.top.opp), c: '#FF9831'}], {h: 240})}</div>` + partnerPerfTablo(perf, fys); })()}
    <div class="card" style="margin-top:12px"><h3>Partner özeti <small>satıra tıklayınca partner sayfası açılır</small></h3><div class="scroll"><table class="t"><thead><tr><th>Partner</th><th class="n">Engagement</th><th class="n">Son 2 FY</th><th class="n">Müşteri</th><th class="n">ISO firması</th><th class="n">Yeni kazanım</th><th class="n">Açık fırsat</th><th>Ağırlıklı EY sektörleri</th><th>Ofisler</th><th>Service line</th><th class="n">Atanmış hedef</th></tr></thead><tbody>
    ${PV.map(a => `<tr class="click" data-partner="${esc(a.p)}"><td><b>${esc(a.p)}</b></td><td class="n">${a.engs.length}</td><td class="n">${a.son2}</td><td class="n">${a.clients.size}</td><td class="n">${a.fids.size}</td><td class="n">${a.bnw || ''}</td><td class="n">${a.opp || ''}</td><td class="small">${esc(a.topSek.slice(0, 2).join(', '))}</td><td class="small">${esc(a.topOf.slice(0, 2).join(', '))}</td><td class="small">${esc(Object.entries(a.sls).sort((p, q) => q[1] - p[1]).slice(0, 2).map(x => x[0]).join(', '))}</td><td class="n">${a.hedef.length || ''}</td></tr>`).join('')}</tbody></table></div></div>`;
  } else {
    const a = cur, firms = [...a.fids].map(fid => S.firms.get(fid)).filter(Boolean).sort((p, q) => (p.by[y] ? p.by[y].cr : 9999) - (q.by[y] ? q.by[y].cr : 9999));
    const SG = segments(), sekSet = new Set(a.topSek.slice(0, 2)), ofSet = new Set(a.topOf.slice(0, 2));
    const oneri = [...S.firms.values()].filter(f => f.by[y] && inList(f.by[y]) && !isHaric(f.id) && !eyHas(f.id) && sekSet.has(f.eySek) && (!ofSet.size || ofSet.has(f.ofis)) && !(S.ov[f.id] && S.ov[f.id].partner))
      .map(f => ({f, g: SG.get(f.id)})).filter(x => x.g && TEMALAR.some(t => x.g[t].s >= IHTIYAC.GUCLU)).sort((p, q) => p.f.by[y].cr - q.f.by[y].cr).slice(0, 40);
    body = `<p><button class="b sm" data-partner="">← Tüm partnerler</button></p><h2>${esc(a.p)}</h2>
    <div class="kpis"><div class="kpi hl"><div class="l">Engagement</div><div class="v">${a.engs.length}</div><div class="d">son 2 FY: ${a.son2}</div></div><div class="kpi"><div class="l">Müşteri</div><div class="v">${a.clients.size}</div><div class="d">${a.fids.size} ISO firması</div></div>
     <div class="kpi"><div class="l">Ağırlıklı sektör</div><div class="v" style="font-size:14px">${esc(a.topSek[0] || '–')}</div><div class="d">${esc(a.topSek[1] || '')}</div></div><div class="kpi"><div class="l">Atanmış hedef</div><div class="v">${a.hedef.length}</div><div class="d">elle atanan firmalar</div></div>
     <div class="kpi"><div class="l">Kazanım tipleri</div><div class="v" style="font-size:13px;line-height:1.6">${Object.entries(a.kat).map(([k, v]) => katPill(k) + ' ' + v).join('<br>') || '–'}</div></div></div>
    <div class="grid2"><div class="card"><h3>FY bazında engagement</h3>${fys.length ? CH.line(fys.map(f => 'FY' + String(f).slice(2)), [{n: 'Engagement', v: fys.map(f => a.fy[f] || 0), c: '#161D23'}], {h: 190}) : '<div class="muted">—</div>'}</div>
     <div class="card"><h3>Service line dağılımı</h3>${CH.donut(Object.entries(a.sls).sort((p, q) => q[1] - p[1]).map(([l, v]) => ({l, v})))}<h3 style="margin-top:8px">EY sektörleri (ISO müşterileri)</h3>${CH.hbar(Object.entries(a.sek).sort((p, q) => q[1] - p[1]).map(([l, v]) => ({l, v, c: sekRenk(l)})), {lw: 210})}</div></div>
    ${(() => { const pf = partnerPerf().find(x => x.p === a.p); if (!pf) return ''; const opps = a.engs.filter(r => !isKazanim(r) || r.oppIdi);
      return `<div class="card" style="margin-top:12px"><h3>Yıl bazında ne getirdi, ne oldu?</h3><table class="t"><thead><tr><th>FY</th><th class="n">Kayıt</th><th class="n">Mükerrer</th><th class="n">Tekil iş</th><th class="n">Yeni iş</th><th class="n">Yıllık tekrar</th><th class="n">Müşteri</th><th class="n">Yeni müşteri</th><th class="n">Brand new</th><th class="n">Expansion</th><th class="n">Açık fırsat</th><th class="n">Dönüşen</th><th class="n">Dönüşüm</th></tr></thead><tbody>
      ${fys.filter(f => pf.fy[f]).map(f => { const x = pf.fy[f]; return `<tr><td>FY${String(f).slice(2)}</td><td class="n">${x.kayit}</td><td class="n">${x.kopya || ''}</td><td class="n"><b>${x.tekil}</b></td><td class="n">${x.ilk}</td><td class="n">${x.yillik}</td><td class="n">${x.mus.size}</td><td class="n">${x.yeniMus.size}</td><td class="n">${x.bnw || ''}</td><td class="n">${x.exp || ''}</td><td class="n">${x.opp || ''}</td><td class="n">${x.donustu || ''}</td><td class="n">${donPct(x)}</td></tr>`; }).join('')}</tbody></table>
      ${opps.length ? `<h3 style="margin-top:10px">Fırsatların akıbeti <small>${opps.length}</small></h3><div class="scroll" style="max-height:260px"><table class="t"><thead><tr><th>FY</th><th>Müşteri</th><th>Fırsat</th><th>Service line</th><th>Sonuç</th></tr></thead><tbody>${opps.sort((p, q) => (q.fy || 0) - (p.fy || 0)).map(r => `<tr><td>${r.fy || '–'}</td><td>${esc(r.client)}</td><td>${esc(r.ename)}</td><td>${esc(r.sl)}</td><td><span class="pill ${r.sonuc === 'donustu' ? 'p-akt' : r.sonuc === 'eski' ? 'p-yok' : 'p-ins'}">${SONUC[r.sonuc] || ''}</span></td></tr>`).join('')}</tbody></table></div>` : ''}</div>`; })()}
    <div class="card" style="margin-top:12px"><h3>ISO müşterileri <small>${firms.length}</small></h3><div class="scroll" style="max-height:340px"><table class="t"><thead><tr><th>Firma</th><th>İl</th><th>${sekSisAd()}</th><th class="n">Sıra ${y}</th><th>Sinyaller</th></tr></thead><tbody>
    ${firms.map(f => { const yy = firmYorum(f.id); return `<tr class="click" data-fid="${f.id}"><td>${esc(f.name)}</td><td>${esc(f.il || '')}</td><td class="small">${esc(f.eySek)}</td><td class="n">${f.by[y] ? f.by[y].cr : '–'}</td><td>${yy ? [...new Set(yy.sin.map(x => x.k))].map(sinyalPill).join(' ') : ''}</td></tr>`; }).join('') || '<tr><td colspan="5" class="muted">Eşleşen ISO firması yok.</td></tr>'}</tbody></table></div></div>
    <div class="grid2" style="margin-top:12px"><div class="card"><h3>Atanmış hedef firmalar <small>Firma detayı ▸ Düzenle veya toplu düzenleme ile atanır</small></h3><table class="t"><tbody>${a.hedef.map(fid => S.firms.get(fid)).filter(Boolean).map(f => `<tr class="click" data-fid="${f.id}"><td>${esc(f.name)}</td><td>${esc(f.il || '')}</td><td>${eyPill(f.id)}</td><td class="small">${esc((S.ov[f.id] || {}).not || '')}</td></tr>`).join('') || '<tr><td class="muted">Henüz atanmış hedef yok.</td></tr>'}</tbody></table></div>
     <div class="card"><h3>Önerilen hedefler <small>partnerin ağırlıklı sektör ve ofislerinde, EY ilişkisi yok, güçlü ihtiyaç var</small></h3><div class="scroll" style="max-height:340px"><table class="t"><tbody>${oneri.map(x => `<tr><td class="click" data-fid="${x.f.id}">${esc(x.f.name)}<div class="src">${esc(x.f.il || '')} · ${esc(x.f.eyAlt)} · sıra ${x.f.by[y].cr} · ${esc(IHTIYAC[x.g.best].ad)}</div></td><td><button class="b sm ok" data-ata="${x.f.id}|${esc(a.p)}">Bu partnere ata</button></td></tr>`).join('') || '<tr><td class="muted">Öneri yok.</td></tr>'}</tbody></table></div></div></div>`;
  }
  $('#view').innerHTML = `<h2>Partner kırılımı</h2><p class="sub">Credential'daki Engagement Partner'a göre portföy; elle atanan hedef firmalar ve partnerin sektör/ofis odağına göre önerilen yeni hedefler. Partner listesine ekleme/çıkarma: Ayarlar sekmesi.</p>${toolbarYears(false)}${body}`;
}

// =========================================================================
// AYARLAR (tasnif ve listeler) + ELLE DEĞİŞİKLİKLER
// =========================================================================
function renderAyarlar() {
  const sekler = sektorListesi(), ofl = ofisListesi(), tab = S.ui.atab || 'nace';
  const tabs = [['nace', 'NACE → EY sektörü'], ['sektor', 'Sektörler ve liderler'], ['ofis', 'İl eşleştirmesi (bölge · grup · ofis)'], ['cekirdek', 'Çekirdek bölge'], ['kur', 'Kur ve para birimi'], ...(P() ? [['partner', 'Partner listesi']] : []), ['sayfalar', 'Sayfa görünümü'], ['elle', `Elle değişiklikler (${Object.keys(S.ov).length})`], ['gecmis', `Değişiklik geçmişi (${S.log.length})`]];
  const cnt = {}; for (const f of S.firms.values()) { const k = (String(f.nace || '').match(/\d+/) || [''])[0].padStart(2, '0'); cnt[k] = (cnt[k] || 0) + 1; }
  let body = '';
  if (tab === 'nace') body = `<p class="small muted">Her NACE kodunun EY sektörünü ve alt sektörünü değiştirin. Firma adı kuralları (savunma, ilaç vb.) ve elle yapılan firma değişiklikleri bunun üzerine uygulanır.</p>
    <table class="t" style="max-width:980px"><thead><tr><th>NACE</th><th class="n">Firma</th><th>EY sektörü</th><th>Alt sektör</th><th></th></tr></thead><tbody>${Object.entries(SEKTOR.nace).sort().map(([k, [s, a]]) => `<tr><td><b>${k}</b></td><td class="n">${cnt[k] || 0}</td><td><select data-nace-s="${k}">${sekler.map(x => `<option ${x === s ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></td><td><input type="text" data-nace-a="${k}" value="${esc(a)}" style="width:300px"></td><td>${(S.ayar.nace || {})[k] ? '<span class="pill p-ins">değiştirildi</span>' : ''}</td></tr>`).join('')}</tbody></table>
    <div class="toolbar" style="margin-top:10px"><button class="b pri" data-act="naceKaydet">Kaydet ve yeniden sınıflandır</button><button class="b" data-act="naceSifirla">Varsayılana dön</button></div>`;
  else if (tab === 'sektor') body = `<p class="small muted">Sektör ekleyin, silin veya liderini değiştirin. Silinen sektördeki firmalar NACE tablosunda başka sektöre atanmalıdır.</p>
    <table class="t" style="max-width:820px"><thead><tr><th>Sektör</th><th>Lider</th><th class="n">Firma</th><th></th></tr></thead><tbody>${Object.entries(SEKTOR.liderler).map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td><input type="text" data-lider="${esc(k)}" value="${esc(v)}" style="width:240px"></td><td class="n">${[...S.firms.values()].filter(f => f.eySek === k).length}</td><td>${k !== 'Kamu Sektörü' ? `<button class="b sm no" data-seksil="${esc(k)}">Sil</button>` : ''}</td></tr>`).join('')}</tbody></table>
    <div class="toolbar" style="margin-top:10px"><input type="text" id="yeniSek" placeholder="Yeni sektör adı" style="width:260px"><input type="text" id="yeniLider" placeholder="Lider" style="width:200px"><button class="b" data-act="sekEkle">Sektör ekle</button><button class="b pri" data-act="liderKaydet">Liderleri kaydet</button><button class="b" data-act="sekSifirla">Varsayılana dön</button></div>`;
  else if (tab === 'ofis') { const ils = MAP.map(c => c.name).sort((a, b) => a.localeCompare(b, 'tr')), bl = bolgeListesi(), gl = grupListesi(), y = S.ui.year;
    const nIl = {}; for (const f of S.firms.values()) if (f.by[y]) nIl[f.il] = (nIl[f.il] || 0) + 1; const A = S.ayar, q = trl(S.ui.ilq || '');
    body = `<p class="small muted">Her il için <b>coğrafi bölge</b>, <b>bölge grubu</b> (potansiyel analizi: Çekirdek Marmara / Diğer bölgeler veya kendi gruplarınız) ve <b>sorumlu EY ofisi</b>. Değiştirip <b>Kaydet</b>'e basın; harita, il tabloları, Sektörler, Fırsatlar ve Power BI dışa aktarımı buna göre güncellenir. Tek bir firmanın ili veya grubu yanlışsa firma detayı ▸ Düzenle kartından o firmaya özel düzeltin (ör. merkezi İstanbul görünen ama fabrikası Konya'da olan firma).</p>
    <div class="toolbar"><input type="search" data-ui="ilq" value="${esc(S.ui.ilq || '')}" placeholder="il ara…"><input type="text" id="yeniGrup" placeholder="Yeni bölge grubu adı"><button class="b" data-act="grupEkle">Grup ekle</button><input type="text" id="yeniOfis" placeholder="Yeni ofis adı"><button class="b" data-act="ofisEkle">Ofis ekle</button><button class="b pri" data-act="ilKaydet">Kaydet</button><button class="b" data-act="ofisSifirla">Varsayılana dön</button></div>
    <div class="scroll" style="max-height:620px"><table class="t"><thead><tr><th>İl</th><th class="n">Firma ${y}</th><th>Coğrafi bölge</th><th>Bölge grubu</th><th>EY ofisi</th><th></th></tr></thead><tbody>
    ${ils.filter(il => !q || trl(il).includes(q)).map(il => { const deg = !!((A.ilBolge || {})[il] || (A.ilGrup || {})[il] || eyOfis(il) !== (SEKTOR_BASE.ofis.ilIstisna[il] || SEKTOR_BASE.ofis.varsayilanBolge[MAPREG_BASE[il]])); const kc = SEKTOR.cekirdek.ilceler[il];
      return `<tr><td><b>${esc(il)}</b>${kc ? `<div class="src">çekirdek ilçeler: ${esc(kc.join(', '))}</div>` : ''}</td><td class="n">${nIl[il] || ''}</td>
      <td><select data-il-bolge="${esc(il)}">${bl.map(x => `<option ${x === MAPREG[il] ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>${MAPREG[il] !== MAPREG_BASE[il] ? `<div class="src">resmi: ${esc(MAPREG_BASE[il])}</div>` : ''}</td>
      <td><select data-il-grup="${esc(il)}">${gl.map(x => `<option ${x === bolgeGrubu(il, '') ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>${kc ? '<div class="src">ilçe kuralı ayrıca geçerli</div>' : ''}</td>
      <td><select data-ofis-il="${esc(il)}">${ofl.map(o => `<option ${o === eyOfis(il) ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></td><td>${deg ? '<span class="pill p-ins">değiştirildi</span>' : ''}</td></tr>`; }).join('')}</tbody></table></div>`; }
  else if (tab === 'cekirdek') { const c = SEKTOR.cekirdek, ils = MAP.map(c => c.name).sort((a, b) => a.localeCompare(b, 'tr'));
    body = `<p class="small muted">Potansiyel analizinde "Çekirdek Marmara" sayılacak iller ve (ilin tamamı yerine) belirli ilçeler.</p>
    <h4>İller</h4><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:4px">${ils.map(il => `<label class="small"><input type="checkbox" data-cek-il="${esc(il)}" ${c.iller.includes(il) ? 'checked' : ''}> ${esc(il)}</label>`).join('')}</div>
    <h4>İlçe bazında (il: ilçe, ilçe …) — her satır bir il</h4><textarea id="cekIlce" rows="4" style="width:100%;max-width:640px;font:inherit">${esc(Object.entries(c.ilceler).map(([k, v]) => k + ': ' + v.join(', ')).join('\n'))}</textarea>
    <div class="toolbar" style="margin-top:8px"><button class="b pri" data-act="cekKaydet">Kaydet</button><button class="b" data-act="cekSifirla">Varsayılana dön</button></div>`; }
  else if (tab === 'partner') { const pl = partnerAyar(), fromCred = [...new Set(S.creds.map(r => r.partner).filter(Boolean))];
    body = `<p class="small muted">Hedef firma atamak için kullanılacak partner listesi. Credential'daki partnerler otomatik gelir; buradan ek partner ekleyebilir veya kaldırabilirsiniz.</p>
    <table class="t" style="max-width:600px"><tbody>${pl.map(p => `<tr><td>${esc(p)}</td><td><button class="b sm no" data-psil="${esc(p)}">Kaldır</button></td></tr>`).join('')}${fromCred.filter(p => !pl.includes(p)).map(p => `<tr><td>${esc(p)} <span class="src">credential'dan</span></td><td></td></tr>`).join('')}</tbody></table>
    <div class="toolbar" style="margin-top:8px"><input type="text" id="yeniPartner" placeholder="Partner adı"><button class="b pri" data-act="partnerEkle">Ekle</button></div>`; }
  else if (tab === 'sayfalar') body = `<p class="small muted">Menüde görünecek sayfaları ve Özet sayfasındaki bölümleri seçin. Bu ayar <b>yalnızca bu bilgisayarda</b> geçerlidir (ortak dosyayla paylaşılmaz); gizlenen sayfadaki veriler silinmez, analizlerde kullanılmaya devam eder. Ayarlar sayfası, gizlenen sayfaları geri açabilmeniz için hep görünür.</p>
    ${typeof SURUM !== 'undefined' && SURUM.partnerSecenegi ? `<div class="note"><label style="font-size:13px"><input type="checkbox" data-gorp="1" ${P() ? 'checked' : ''}> <b>Partner bilgilerini göster</b></label><div class="small" style="margin-top:4px">Açıkken: Partnerler sayfası, partner/manager sütunları, partner performansı, "Sorumlu partner" alanı ve partner değişimi sinyali görünür; Excel/Power BI dışa aktarımlarına partner adları yazılır. Kapalıyken bunların hiçbiri ekrana veya dışa aktarıma çıkmaz (veri silinmez). Varsayılan: kapalı.</div></div>` : `<div class="note small">Bu sürüm <b>partnersiz</b>dir: partner ve manager bilgileri hiçbir ekranda ve dışa aktarımda gösterilmez.</div>`}
    <div class="grid2"><div><h4>Sayfalar</h4><table class="t" style="max-width:420px"><tbody>${SAYFALAR.filter(([k]) => k !== 'partner' || P()).map(([k, l]) => `<tr><td>${esc(l)}</td><td>${KILITLI.includes(k) ? '<span class="muted small">her zaman açık</span>' : `<label class="small"><input type="checkbox" data-gor="${k}" ${sayfaAcik(k) ? 'checked' : ''}> görünür</label>`}</td></tr>`).join('')}</tbody></table>
     <div class="toolbar" style="margin-top:8px"><button class="b sm" data-act="gorHepsi">Tümünü göster</button><button class="b sm" data-act="gorPartner">Partner sunumu görünümü</button></div>
     <p class="src">"Partner sunumu görünümü": yalnızca Özet, Harita, Hikaye, Firmalar, Fırsatlar ve Partnerler açık kalır (veri yükleme ve eşleştirme ekranları gizlenir).</p></div>
    <div><h4>Özet sayfası bölümleri</h4><table class="t" style="max-width:420px"><tbody>${OZET_BOLUM.filter(([k]) => k !== 'partner' || P()).map(([k, l]) => `<tr><td>${esc(l)}</td><td><label class="small"><input type="checkbox" data-ozgor="${k}" ${!S.gor.ozetGizli.includes(k) ? 'checked' : ''}> görünür</label></td></tr>`).join('')}</tbody></table></div></div>`;
  else if (tab === 'kur') { const K = DEG(), B = YORUM.deger || {};
    body = `<p class="small muted">Credential Excel'indeki <b>Contracted Value</b> sütununun para birimi ve çevrim kurları. Tüm tutarlar bu kurlarla USD / TRY / EUR'a çevrilir (gösterim para birimi Ham Veri Analizi ve Müşteri analizi ekranlarındaki "Para birimi" seçicisinden değişir). <b>Yaklaşan kapanış</b>: Eff Close Date'i bugünden itibaren bu kadar gün içinde olan açık fırsatlar.</p>
    <table class="t" style="max-width:560px"><tbody>
     <tr><td>Contracted Value'nun kaynak para birimi</td><td><select id="kurKaynak">${['USD', 'TRY', 'EUR'].map(k => `<option ${K.kaynak === k ? 'selected' : ''}>${k}</option>`).join('')}</select></td></tr>
     <tr><td>USD/TRY (1 USD = ? TL)</td><td><input type="number" step="0.01" id="kurTRY" value="${K.USDTRY}" style="width:120px"></td></tr>
     <tr><td>USD/EUR (1 USD = ? EUR)</td><td><input type="number" step="0.001" id="kurEUR" value="${K.USDEUR}" style="width:120px"></td></tr>
     <tr><td>Yaklaşan kapanış penceresi (gün)</td><td><input type="number" step="1" id="kurGun" value="${K.gun}" style="width:120px"></td></tr>
     <tr><td>Gösterim para birimi</td><td>${pbSec()}</td></tr></tbody></table>
    <div class="toolbar" style="margin-top:8px"><button class="b pri" data-act="kurKaydet">Kaydet</button><button class="b" data-act="kurSifirla">Varsayılana dön (${esc(B.kaynakParaBirimi || 'USD')} · ${(B.kurlar || {}).USDTRY} · ${(B.kurlar || {}).USDEUR} · ${B.yaklasanGun} gün)</button></div>
    <p class="src">Varsayılanlar js/yorum_kurallari.js ▸ deger bölümündedir. Örnek: 1.000.000 ${K.kaynak} = ${fmtPara(1e6, 'USD')} = ${fmtPara(1e6, 'TRY')} = ${fmtPara(1e6, 'EUR')}. Kayıtlarda contracted value dolu oranı: ${S.creds.length ? fmtPct(S.creds.filter(r => r.value != null).length / S.creds.length) : '–'}; Eff Close Date dolu oranı: ${S.creds.length ? fmtPct(S.creds.filter(r => r.closeDate).length / S.creds.length) : '–'}.</p>`; }
  else if (tab === 'gecmis') body = gecmisBolumu();
  else { const rows = Object.entries(S.ov).map(([fid, o]) => ({f: S.firms.get(fid), o})).filter(x => x.f);
    body = `<p class="small muted">Firma bazında yaptığınız tüm değişiklikler. Geri al ile firmayı otomatik hesaplanan değerlere döndürürsünüz.</p><div class="toolbar"><button class="b" data-act="ovExport">Excel'e aktar</button></div>
    <div class="scroll"><table class="t"><thead><tr><th>Firma</th><th>EY sektörü</th><th>Alt sektör</th><th>EY ofisi</th><th>EY erişimi</th>${pc('<th>Partner</th>')}<th>Hedef</th><th>Analiz dışı</th><th>Not</th><th>Tarih</th><th></th></tr></thead><tbody>
    ${rows.map(({f, o}) => `<tr><td class="click" data-fid="${f.id}">${esc(f.name)}</td><td class="small">${esc(o.sek || '')}</td><td class="small">${esc(o.alt || '')}</td><td>${esc(o.ofis || '')}</td><td>${esc({aktif: 'Var – aktif', gecmis: 'Var – geçmiş', yok: 'Yok'}[o.ey] || '')}</td>${pc(`<td>${esc(o.partner || '')}</td>`)}<td>${o.hedef ? '★' : ''}</td><td>${o.haric ? 'Evet' : ''}</td><td class="small">${esc(o.not || '')}</td><td class="src">${esc((o.at || '').slice(0, 10))}</td><td><button class="b sm" data-ovsil="${f.id}">Geri al</button></td></tr>`).join('') || '<tr><td colspan="11" class="muted">Değişiklik yok.</td></tr>'}</tbody></table></div>`; }
  $('#view').innerHTML = `<h2>Ayarlar ve düzenlemeler</h2><p class="sub">Tasnif kuralları, listeler ve elle yapılan değişiklikler. Değişiklikler bu bilgisayarda saklanır ve "Tam yedek"e dahildir; Power BI dışa aktarımına yansır.</p>
   <div class="vtabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" class="${tab === k ? 'on' : ''}" data-atab="${k}">${l}</button>`).join('')}</div><div class="card">${body}</div>`;
}

// ---------- firma detayında düzenleme kartı ----------
function duzenleKarti(f) {
  const o = S.ov[f.id] || {}, sek = sektorListesi(), ofl = ofisListesi(), pl = partnerListesi();
  return `<div class="card edit" style="margin-top:12px"><h3>Düzenle <small>bu firmaya özel; otomatik hesaplamayı ezer · boş bırakılan alan otomatik kalır</small></h3>
  <div class="eg">
   <label>EY sektörü<select id="e_sek"><option value="">Otomatik (${esc(eySektor(f.name, f.isic, f.nace, f.own).sek)})</option>${sek.map(s => `<option ${o.sek === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></label>
   <label>Alt sektör<input type="text" id="e_alt" value="${esc(o.alt != null ? o.alt : '')}" placeholder="${esc(f.eyAlt)}"></label>
   <label>İl (düzeltme)<select id="e_il"><option value="">Otomatik (${esc((Object.values(f.by).slice(-1)[0] || {})._ilOrj || '–')})</option>${MAP.map(c => c.name).sort((a, b) => a.localeCompare(b, 'tr')).map(x => `<option ${o.il === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
   <label>Bölge grubu<select id="e_bg"><option value="">Otomatik (${esc(bolgeGrubu(f.il, f.ilce))})</option>${grupListesi().map(x => `<option ${o.bolgeG === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
   <label>EY ofisi<select id="e_ofis"><option value="">Otomatik (${esc(eyOfis(f.il))})</option>${ofl.map(x => `<option ${o.ofis === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
   <label>EY erişimi<select id="e_ey"><option value="">Otomatik (credential: ${esc({aktif: 'aktif', gecmis: 'geçmiş', yok: 'yok'}[S.firmEY.get(f.id) ? S.firmEY.get(f.id).status : 'yok'])})</option><option value="aktif" ${o.ey === 'aktif' ? 'selected' : ''}>Var – aktif müşteri</option><option value="gecmis" ${o.ey === 'gecmis' ? 'selected' : ''}>Var – geçmiş müşteri</option><option value="yok" ${o.ey === 'yok' ? 'selected' : ''}>Yok</option></select></label>
   ${pc(`<label>Sorumlu partner<input type="text" id="e_partner" list="partnerDL" value="${esc(o.partner || '')}" placeholder="seçin veya yazın"></label>`)}
   <label class="chk"><input type="checkbox" id="e_hedef" ${o.hedef ? 'checked' : ''}> Hedef listesinde</label>
   <label class="chk"><input type="checkbox" id="e_haric" ${o.haric ? 'checked' : ''}> Analiz dışı bırak</label>
   <label style="grid-column:1/-1">Not<input type="text" id="e_not" value="${esc(o.not || '')}" style="width:100%"></label>
  </div>${pc(`<datalist id="partnerDL">${pl.map(p => `<option value="${esc(p)}">`).join('')}</datalist>`)}
  <div class="toolbar" style="margin-top:8px"><button class="b pri" data-kaydet="${f.id}">Kaydet</button>${S.ov[f.id] ? `<button class="b" data-ovsil="${f.id}">Tüm değişiklikleri geri al</button>` : ''}<span class="src">${o.at ? 'Son değişiklik: ' + o.at.slice(0, 16).replace('T', ' ') : ''}</span></div></div>`;
}

// ---------- toplu düzenleme çubuğu (Firmalar ve Fırsatlar) ----------
function topluBar() {
  const n = S.sel.size; if (!n) return `<p class="small muted noprint">İpucu: satırlardaki kutucuklarla firma seçip toplu değişiklik yapabilirsiniz.</p>`;
  return `<div class="bulk noprint"><b>${n} firma seçili</b>
   <select id="b_alan"><option value="sek">EY sektörü</option><option value="ofis">EY ofisi</option><option value="bolgeG">Bölge grubu</option><option value="il">İl (düzeltme)</option><option value="ey">EY erişimi</option>${pc('<option value="partner">Sorumlu partner</option>')}<option value="hedef">Hedef listesi</option><option value="haric">Analiz dışı</option></select>
   <span id="b_deger">${bulkDeger('sek')}</span><button class="b sm pri" data-act="topluUygula">Uygula</button><button class="b sm" data-act="topluTemizle">Seçimi temizle</button></div>`;
}
function bulkDeger(alan) {
  if (alan === 'sek') return `<select id="b_v"><option value="">Otomatik</option>${sektorListesi().map(s => `<option>${esc(s)}</option>`).join('')}</select>`;
  if (alan === 'bolgeG') return `<select id="b_v"><option value="">Otomatik</option>${grupListesi().map(s => `<option>${esc(s)}</option>`).join('')}</select>`;
  if (alan === 'il') return `<select id="b_v"><option value="">Otomatik (dosyadaki il)</option>${MAP.map(c => c.name).sort((a, b) => a.localeCompare(b, 'tr')).map(s => `<option>${esc(s)}</option>`).join('')}</select>`;
  if (alan === 'ofis') return `<select id="b_v"><option value="">Otomatik</option>${ofisListesi().map(s => `<option>${esc(s)}</option>`).join('')}</select>`;
  if (alan === 'ey') return `<select id="b_v"><option value="">Otomatik</option><option value="aktif">Var – aktif</option><option value="gecmis">Var – geçmiş</option><option value="yok">Yok</option></select>`;
  if (alan === 'partner') return `<input type="text" id="b_v" list="partnerDL2" placeholder="partner"><datalist id="partnerDL2">${partnerListesi().map(p => `<option value="${esc(p)}">`).join('')}</datalist>`;
  return `<select id="b_v"><option value="1">Ekle / Evet</option><option value="">Çıkar / Hayır</option></select>`;
}
const selBox = fid => `<input type="checkbox" class="selc" data-sel="${fid}" ${S.sel.has(fid) ? 'checked' : ''}>`;

async function ekAct(a, el) {
  const T = S.ayar;
  if (a === 'print') { window.print(); return true; }
  if (a === 'gorHepsi') { S.gor.gizli = []; await IDB.set('gorunum', S.gor); render(); return true; }
  if (a === 'gorPartner') { S.gor.gizli = ['cred', 'ham', 'eslestirme', 'veri', 'kilavuz']; await IDB.set('gorunum', S.gor); render(); toast('Partner sunumu görünümü açıldı. Geri almak için Ayarlar ▸ Sayfa görünümü ▸ Tümünü göster.', 6000); return true; }
  if (a === 'kurKaydet') { const t = +$('#kurTRY').value, e = +$('#kurEUR').value, g = Math.round(+$('#kurGun').value);
    if (!(t > 0) || !(e > 0) || !(g > 0)) { toast('Kur ve gün değerleri pozitif olmalı.'); return true; }
    T.kur = {kaynak: $('#kurKaynak').value, USDTRY: t, USDEUR: e, gun: g}; await saveAyar(); toast('Kur ve para birimi ayarları kaydedildi.'); render(); return true; }
  if (a === 'kurSifirla') { delete T.kur; await saveAyar(); render(); return true; }
  if (a === 'hsekKapat') { S.ui.hsek = null; render(); return true; }
  if (a === 'naceKaydet') { T.nace = {}; document.querySelectorAll('[data-nace-s]').forEach(x => { const k = x.dataset.naceS, al = document.querySelector(`[data-nace-a="${k}"]`).value.trim(); const B = SEKTOR_BASE.nace[k]; if (!B || B[0] !== x.value || B[1] !== al) T.nace[k] = [x.value, al]; }); await saveAyar(); toast('NACE tasnifi kaydedildi, firmalar yeniden sınıflandırıldı.'); render(); return true; }
  if (a === 'naceSifirla') { delete T.nace; await saveAyar(); render(); return true; }
  if (a === 'liderKaydet') { T.liderler = {...SEKTOR.liderler}; document.querySelectorAll('[data-lider]').forEach(x => T.liderler[x.dataset.lider] = x.value.trim()); await saveAyar(); toast('Liderler kaydedildi.'); render(); return true; }
  if (a === 'sekEkle') { const s = $('#yeniSek').value.trim(); if (!s) return true; T.liderler = {...SEKTOR.liderler, [s]: $('#yeniLider').value.trim()}; await saveAyar(); render(); return true; }
  if (a === 'sekSifirla') { delete T.liderler; await saveAyar(); render(); return true; }
  if (a === 'ofisEkle') { const s = $('#yeniOfis').value.trim(); if (!s) return true; T.ofisler = [...new Set([...(T.ofisler || []), s])]; await saveAyar(); render(); return true; }
  if (a === 'grupEkle') { const g = $('#yeniGrup').value.trim(); if (!g) return true; T.gruplar = [...new Set([...(T.gruplar || []), g])]; await saveAyar(); render(); return true; }
  if (a === 'ilKaydet') { const ilB = {}, ilG = {}, ist = {};
    document.querySelectorAll('[data-il-bolge]').forEach(x => { const il = x.dataset.ilBolge; if (x.value !== MAPREG_BASE[il]) ilB[il] = x.value; });
    document.querySelectorAll('[data-il-grup]').forEach(x => { const il = x.dataset.ilGrup; if (x.value !== bolgeGrubuVars(il, '')) ilG[il] = x.value; });
    document.querySelectorAll('[data-ofis-il]').forEach(x => { const il = x.dataset.ofisIl, bol = ilB[il] || (T.ilBolge || {})[il] || MAPREG_BASE[il]; if (x.value !== (SEKTOR_BASE.ofis.ilIstisna[il] || SEKTOR_BASE.ofis.varsayilanBolge[bol])) ist[il] = x.value; });
    const q = trl(S.ui.ilq || ''); if (q) { for (const [k, v] of Object.entries(T.ilBolge || {})) if (!trl(k).includes(q)) ilB[k] = v; for (const [k, v] of Object.entries(T.ilGrup || {})) if (!trl(k).includes(q)) ilG[k] = v; for (const [k, v] of Object.entries((T.ofis || {}).ilIstisna || {})) if (!trl(k).includes(q)) ist[k] = v; }
    T.ilBolge = ilB; T.ilGrup = ilG; T.ofis = T.ofis || {}; T.ofis.ilIstisna = ist; await saveAyar(); toast('İl eşleştirmeleri kaydedildi; bölge, grup ve ofis atamaları yeniden hesaplandı.'); render(); return true; }
  if (a === 'ofisKaydet') { T.ofis = T.ofis || {}; T.ofis.ilIstisna = {}; document.querySelectorAll('[data-ofis-il]').forEach(x => { const il = x.dataset.ofisIl; if (x.value !== (SEKTOR_BASE.ofis.ilIstisna[il] || SEKTOR_BASE.ofis.varsayilanBolge[MAPREG[il]])) T.ofis.ilIstisna[il] = x.value; }); await saveAyar(); toast('İl → ofis atamaları kaydedildi.'); render(); return true; }
  if (a === 'ofisSifirla') { delete T.ofis; delete T.ofisler; delete T.ilBolge; delete T.ilGrup; delete T.gruplar; await saveAyar(); render(); return true; }
  if (a === 'cekKaydet') { const iller = [...document.querySelectorAll('[data-cek-il]')].filter(x => x.checked).map(x => x.dataset.cekIl); const ilceler = {};
    $('#cekIlce').value.split('\n').map(l => l.trim()).filter(Boolean).forEach(l => { const [il, rest] = l.split(':'); if (il && rest) ilceler[il.trim()] = rest.split(',').map(x => x.trim()).filter(Boolean); });
    T.cekirdek = {iller, ilceler, ad: 'Çekirdek bölge'}; await saveAyar(); toast('Çekirdek bölge kaydedildi.'); render(); return true; }
  if (a === 'cekSifirla') { delete T.cekirdek; await saveAyar(); render(); return true; }
  if (a === 'partnerEkle') { const p = $('#yeniPartner').value.trim(); if (!p) return true; T.partnerler = [...new Set([...(Array.isArray(T.partnerler) ? T.partnerler : (SEKTOR_BASE.partnerler || [])), p])]; ayarLog(); await IDB.set('ayar', T); render(); return true; }
  if (a === 'ovExport') { xlsxOut(`elle_degisiklikler_${today()}.xlsx`, [['Elle Değişiklikler', Object.entries(S.ov).map(([fid, o]) => ({'Firma ID': fid, 'Firma Adı': (S.firms.get(fid) || {}).name, 'EY Sektörü': o.sek || '', 'Alt Sektör': o.alt || '', 'EY Ofisi': o.ofis || '', 'EY Erişimi': o.ey || '', 'Sorumlu Partner': P() ? o.partner || '' : '', 'Hedef': o.hedef ? 'Evet' : '', 'Analiz Dışı': o.haric ? 'Evet' : '', 'Not': o.not || '', 'Tarih': o.at || ''}))]]); return true; }
  if (a === 'topluTemizle') { S.sel.clear(); render(); return true; }
  if (a === 'topluUygula') { const alan = $('#b_alan').value, v = $('#b_v').value.trim(); const patch = {};
    if (alan === 'sek') { patch.sek = v; patch.alt = null; } else if (alan === 'hedef' || alan === 'haric') patch[alan] = !!v; else patch[alan] = v;
    for (const fid of S.sel) await saveOv(fid, patch);
    const n = S.sel.size; S.sel.clear(); rebuildFirm(); toast(`${n} firmaya uygulandı.`); render(); return true; }
  return false;
}
async function kaydetFirma(fid) {
  const g = id => $(id); const patch = {sek: g('#e_sek').value, alt: g('#e_sek').value && g('#e_alt').value.trim() ? g('#e_alt').value.trim() : null, ofis: g('#e_ofis').value, il: g('#e_il').value, bolgeG: g('#e_bg').value, ey: g('#e_ey').value,
    ...(P() ? {partner: g('#e_partner').value.trim()} : {}), hedef: g('#e_hedef').checked, haric: g('#e_haric').checked, not: g('#e_not').value.trim()};
  await saveOv(fid, patch); rebuildFirm(fid); firmModal(fid); render(); toast('Kaydedildi.');
}
