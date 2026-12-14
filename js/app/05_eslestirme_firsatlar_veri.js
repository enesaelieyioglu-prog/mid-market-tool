/* EY Opportunities — 05_eslestirme_firsatlar_veri.js
   Eşleştirme sekmesi, Fırsatlar sekmesi, Veri Yönetimi, kayıtlı verileri silme.
   Bu dosya js/app/ altındaki parçalardan biridir; parçalar index.html'deki sırayla yüklenir ve ortak değişkenleri paylaşır. */
'use strict';
// ---------- EŞLEŞTİRME sekmesi ----------
function renderEslestirme() {
  if (!S.creds.length) { $('#view').innerHTML = `<h2>Eşleştirme</h2>${bosDurum('Eşleştirilecek credential yok', 'Credential\'daki müşteri adları ISO firmalarıyla otomatik eşleşir; emin olunamayanlar burada onayınıza düşer.', 'cred', 'Credential yükle')}`; return; }
  const flt = S.ui.mfilter;
  const counts = {inceleme: 0, otomatik: 0, onay: 0, yok: 0, isodisi: 0}; for (const r of S.clientRes.values()) counts[r.st]++;
  let list = S.clients.filter(c => S.clientRes.get(c.key).st === flt || flt === 'all');
  list.sort((a, b) => (S.clientRes.get(b.key).score || 0) - (S.clientRes.get(a.key).score || 0));
  $('#view').innerHTML = `<h2>Eşleştirme</h2>
  <p class="sub">Credential'daki müşteri adları ISO firmalarıyla eşleştirilir. Motor; unvan eklerini (A.Ş., Ltd. Şti., San. ve Tic.), Türkçe karakterleri ve yazım farklarını ayıklar, nadir kelimelere daha çok ağırlık verir, firmaların <b>eski unvanlarını</b> ve gerekirse <b>Account</b> (grup) adını da dener. Benzerlik ≥ ${Math.round(AUTO * 100)} ve açık ara öndeyse — ya da kısa adın tüm kelimeleri tek bir firmanın unvanında birebir geçiyorsa (ör. "Aselsan") — otomatik eşleşir; ${Math.round(REVIEW * 100)}–${Math.round(AUTO * 100)} arası ve holding/grup adları onayınıza düşer. Verdiğiniz her karar kaydedilir ve sonraki yüklemelerde tekrar sorulmaz.</p>
  <div class="tabs2">${[['inceleme', 'Onay bekleyen'], ['otomatik', 'Otomatik eşleşen'], ['onay', 'Onaylı'], ['yok', 'Eşleşmeyen'], ['isodisi', 'ISO dışı'], ['all', 'Tümü']].map(([k, l]) => `<button class="${flt === k ? 'on' : ''}" data-mf="${k}">${l} (${k === 'all' ? S.clients.length : counts[k]})</button>`).join('')}
  ${flt === 'otomatik' && counts.otomatik ? '<button class="b sm ok" data-act="approveAuto" style="margin-left:auto">Tüm otomatikleri onayla</button>' : ''}</div>
  ${typeof esTopluBar === 'function' ? esTopluBar(list, flt) : ''}
  <div class="scroll" style="max-height:680px"><table class="t"><thead><tr><th style="width:28px"><input type="checkbox" data-mchkall title="Görünenlerin hepsini seç"></th><th style="width:24%">Credential müşterisi</th><th style="width:30%">En iyi ISO adayı</th><th>Benzerlik</th><th>Diğer adaylar</th><th style="width:230px">Karar</th></tr></thead><tbody>
  ${list.slice(0, 400).map(c => matchRow(c)).join('') || '<tr><td colspan="6" class="empty">Bu filtrede kayıt yok.</td></tr>'}
  </tbody></table></div>${list.length > 400 ? '<p class="src">İlk 400 kayıt gösteriliyor.</p>' : ''}`;
}
function matchRow(c) {
  const r = S.clientRes.get(c.key), f = r.fid ? S.firms.get(r.fid) : null, top = r.cands && r.cands[0];
  const sc = r.st === 'onay' ? 1 : (top ? top.score : 0);
  const col = sc >= AUTO ? 'var(--ok)' : sc >= REVIEW ? '#e0a000' : '#c9c9d3';
  const others = (r.cands || []).slice(1, 4).map(x => { const ff = S.firms.get(x.fid); return `<div class="small"><a href="#" data-pick="${esc(c.key)}|${x.fid}" title="Bu firmayla eşleştir">${esc(ff.name)}</a> <span class="muted">${NF0.format(x.score * 100)} · ${esc(ff.il || '')}</span></div>`; }).join('');
  return `<tr><td>${r.st === 'onay' || r.st === 'isodisi' ? '' : `<input type="checkbox" data-mchk="${esc(c.key)}" ${ES_SEC.has(c.key) ? 'checked' : ''}>`}</td><td><b>${esc(c.name)}</b>${c.accounts.size ? '<div class="src">Account: ' + esc([...c.accounts].join(', ')) + '</div>' : ''}<div class="src">${esc([...c.sectors].join(', '))} · ${c.engs.length} engagement · son FY ${c.lastFY || '–'}</div></td>
  <td>${f ? `<a href="#" data-fid="${f.id}">${esc(f.name)}</a><div class="src">${esc(f.il || '')} · ${esc(f.isic)}${top && top.via !== f.name && r.st !== 'onay' ? ' · eşleşen unvan: ' + esc(top.via) : ''}</div>` : '<span class="muted">—</span>'}<div class="src">${esc(r.how)}</div></td>
  <td><span class="score"><i style="width:${sc * 100}%;background:${col}"></i></span>${NF0.format(sc * 100)}${top && top.hit && r.st !== 'onay' ? '<div class="src">ortak: ' + esc(top.hit.join(', ')) + '</div>' : ''}</td>
  <td>${others || '<span class="muted small">—</span>'}</td>
  <td>${r.st === 'onay' || r.st === 'isodisi' ? `${stPill(r.st)} <button class="b sm" data-dec="${esc(c.key)}|undo">Geri al</button>` : `
    ${f ? `<button class="b sm ok" data-dec="${esc(c.key)}|ok">✓ Onayla</button> <button class="b sm no" data-dec="${esc(c.key)}|rej">✗ Bu değil</button>` : ''}
    <button class="b sm" data-dec="${esc(c.key)}|iso">ISO dışı</button>
    <div class="srch" style="margin-top:5px"><input type="search" placeholder="başka firma ara…" data-fsearch="${esc(c.key)}" style="width:100%;min-width:0;font-size:12px;padding:4px 6px"><div class="dd" hidden></div></div>`}</td></tr>`;
}

// ---------- FIRSATLAR sekmesi ----------
function renderFirsatlar() {
  const y = S.ui.year, by = S.ui.base, maxFY = credMaxFY(), o = S.ui.opp;
  const tabs = [['hedef', `Hedef listem (${Object.values(S.ov).filter(o => o.hedef).length})`], ['ihtiyac', 'İhtiyaç segmentleri'], ['bosluk', 'Boşluk: ihtiyaç × verilen hizmet'], ['erisilmemis', 'Erişilmemiş büyük / büyüyen firmalar'], ['uyuyan', 'Uyuyan müşteriler'], ['capraz', 'Çapraz satış'], ['sektor', 'Sektör boşlukları']];
  if (S.firmOpp.size) tabs.splice(1, 0, ['acik', `Açık fırsatlar (${S.firmOpp.size})`]);
  tabs.splice(1, 0, ['hizmet', 'Hizmet bazında']);
  let body = '';
  if (!S.creds.length) body = `<div class="note">Credential yüklenmediği için tüm firmalar "EY yok" kabul edilir. Doğru fırsat listesi için önce EY Credentials sekmesinden dosya yükleyin.</div>`;
  const fl = firmRows();
  if (o === 'hedef') {
    const rows = [...S.firms.values()].filter(f => S.ov[f.id] && S.ov[f.id].hedef).sort((p, q) => (p.by[y] ? p.by[y].cr : 9999) - (q.by[y] ? q.by[y].cr : 9999));
    const SG = segments();
    body += `<p class="sub">Elle hedef olarak işaretlediğiniz firmalar (Firma detayı ▸ Düzenle, toplu düzenleme veya Partner sayfasındaki "Bu partnere ata").</p>
    <div class="scroll" style="max-height:620px"><table class="t"><thead><tr><th>Firma</th><th>İl</th><th>EY ofisi</th><th>${sekSisAd()}</th><th class="n">Sıra ${y}</th><th>En güçlü ihtiyaç</th><th>EY</th>${pc('<th>Sorumlu partner</th>')}<th>Not</th></tr></thead><tbody>
    ${rows.map(f => { const g = SG.get(f.id), o = S.ov[f.id]; return `<tr class="click" data-fid="${f.id}"><td>${esc(f.name)}</td><td>${esc(f.il || '')}</td><td>${esc(f.ofis)}</td><td class="small">${esc(f.eySek)}</td><td class="n">${f.by[y] ? f.by[y].cr : '–'}</td><td class="small">${g ? esc(IHTIYAC[g.best].ad) + ' (' + g[g.best].s + ')' : ''}</td><td>${eyPill(f.id)}</td>${pc(`<td>${esc(o.partner || '')}</td>`)}<td class="small">${esc(o.not || '')}</td></tr>`; }).join('') || '<tr><td colspan="9" class="empty">Hedef listesi boş.</td></tr>'}</tbody></table></div>`;
  } else if (o === 'ihtiyac') {
    const SG = segments(), tema = S.ui.tema, minLv = S.ui.seviye;
    let rows = fl.map(x => ({...x, sg: SG.get(x.f.id)})).filter(x => x.sg);
    const pass = x => tema === 'hepsi' ? TEMALAR.some(t => ok(x.sg[t].s)) : ok(x.sg[tema].s);
    const ok = v => minLv === 'Tümü' ? true : minLv === 'Güçlü' ? v >= IHTIYAC.GUCLU : v >= IHTIYAC.ORTA;
    rows = rows.filter(pass);
    if (!S.ui.sort.seg) S.ui.sort.seg = {c: 'puan', d: -1};
    rows = sortRows(rows, 'seg', {puan: x => tema === 'hepsi' ? x.sg[x.sg.best].s : x.sg[tema].s, ad: x => x.f.name, il: x => x.f.il, sira: x => x.r.cr, ey: x => eyStatus(x.f.id),
      ...Object.fromEntries(TEMALAR.map(t => [t, x => x.sg[t].s]))});
    const cnt = t => fl.filter(x => { const g = SG.get(x.f.id); return g && g[t].s >= IHTIYAC.GUCLU; }).length;
    body += `<p class="sub">Her firma beş ihtiyaç teması için 0–100 puan alır (≥${IHTIYAC.GUCLU} Güçlü, ≥${IHTIYAC.ORTA} Orta). Puanlar yalnızca İSO verisi ve yüklediğiniz firma ek bilgilerinden hesaplanır; her satırda gerekçesi yazar. Kurallar ve eşikler <b>js/kurallar.js</b> dosyasındadır. Hesap dönemi: ${by} → ${y}.</p>
    <div class="tabs2">${TEMALAR.map(t => `<button class="${tema === t ? 'on' : ''}" data-tema="${t}">${IHTIYAC[t].ad} (${cnt(t)} güçlü)</button>`).join('')}<button class="${tema === 'hepsi' ? 'on' : ''}" data-tema="hepsi">Tüm temalar</button>
     <span style="margin-left:auto" class="small muted">Seviye: </span>${['Güçlü', 'Orta', 'Tümü'].map(l => `<button class="${minLv === l ? 'on' : ''}" data-seviye="${l}">${l === 'Orta' ? 'Orta ve üstü' : l}</button>`).join('')}</div>
    <div id="bulkwrap">${topluBar()}</div><div class="scroll" style="max-height:620px"><table class="t"><thead><tr><th style="width:22px"><input type="checkbox" id="selAll"></th>${th('seg', 'ad', 'Firma')}${th('seg', 'il', 'İl')}<th>Sektör</th>${th('seg', 'sira', 'Sıra ' + y, 1)}
    ${tema === 'hepsi' ? TEMALAR.map(t => th('seg', t, IHTIYAC[t].kisa, 1)).join('') + '<th>En güçlü ihtiyaç</th>' : th('seg', 'puan', 'Puan', 1) + '<th>Gerekçe</th>'}${th('seg', 'ey', 'EY')}<th>EY service line</th></tr></thead><tbody>
    ${rows.slice(0, 600).map(x => { const e = S.firmEY.get(x.f.id);
      return `<tr class="click" data-fid="${x.f.id}"><td>${selBox(x.f.id)}</td><td>${esc(x.f.name)}</td><td>${esc(x.f.il || '')}</td><td class="small">${esc(x.f.eySek)}<div class="src">${esc(x.f.isic)}</div></td><td class="n">${x.r.cr}</td>
      ${tema === 'hepsi' ? TEMALAR.map(t => `<td class="n">${x.sg[t].s >= IHTIYAC.GUCLU ? '<b>' + x.sg[t].s + '</b>' : x.sg[t].s}</td>`).join('') + `<td class="small">${IHTIYAC[x.sg.best].ad}</td>`
        : `<td>${segPill(x.sg[tema].s)}</td><td class="small">${esc(x.sg[tema].why.join(' · '))}</td>`}
      <td>${eyPill(x.f.id)}</td><td class="small">${e ? esc([...e.sls].join(', ')) : ''}</td></tr>`; }).join('') || '<tr><td colspan="9" class="empty">Bu filtrede firma yok.</td></tr>'}</tbody></table></div>
    <p class="src">${rows.length} firma${rows.length > 600 ? ' (ilk 600 gösteriliyor; tamamı için Excel\'e aktarın)' : ''}. Kuruluş yılı İSO verisinde yoktur; yönetişim puanının "30+ yıl" kısmı için Veri Yönetimi ▸ Firma ek bilgileri dosyasını doldurun (${Object.values(S.extra).filter(x => x.kurulus).length} firmada kuruluş yılı var).</p>`;
  } else if (o === 'bosluk') {
    const rows = fl.filter(x => S.firmEY.has(x.f.id)).map(x => ({...x, y: firmYorum(x.f.id)})).filter(x => x.y && (x.y.bosluk.length || x.y.sin.some(s => s.k === 'yenileme')))
      .sort((a, b) => b.y.bosluk.length - a.y.bosluk.length || a.r.cr - b.r.cr);
    body += `<p class="sub">EY'nin çalıştığı ISO firmalarında, güçlü ihtiyaç segmenti olup bu alanda engagement yapılmamış ("boşluk") veya ihtiyacı süren ama son işi eski kalmış ("yenileme") temalar. Bağımsızlık sütunu güncel denetim müşterilerini işaretler: denetim dışı hizmet teklif etmeden önce bağımsızlık kontrolü gerekir.</p>
    <div class="scroll" style="max-height:620px"><table class="t"><thead><tr><th>Firma</th><th>İl</th><th class="n">Sıra ${y}</th><th>Verilen hizmetler</th><th>Boşluk (güçlü ihtiyaç, iş yok)</th><th>Yenileme</th><th>Bağımsızlık</th><th class="n">Son FY</th></tr></thead><tbody>
    ${rows.map(x => { const e = S.firmEY.get(x.f.id); const yen = x.y.sin.filter(s => s.k === 'yenileme');
      return `<tr class="click" data-fid="${x.f.id}"><td>${esc(x.f.name)}</td><td>${esc(x.f.il || '')}</td><td class="n">${x.r.cr}</td><td class="small">${esc(Object.keys(x.y.tagN).map(k => TAG_AD[k]).join(', '))}</td><td class="small"><b>${esc(x.y.bosluk.map(t => IHTIYAC[t].ad).join(', '))}</b></td><td class="small">${esc(yen.map(s => IHTIYAC[s.tema].ad).join(', '))}</td><td>${x.y.sin.some(s => s.k === 'bagimsizlik') ? sinyalPill('bagimsizlik') : ''}</td><td class="n">${e.lastFY}</td></tr>`; }).join('') || '<tr><td colspan="8" class="empty">Kayıt yok (credential yüklenmemiş olabilir).</td></tr>'}</tbody></table></div>`;
  } else if (o === 'erisilmemis') {
    let rows = fl.filter(x => !eyHas(x.f.id));
    rows.forEach(x => { x.sc = (1001 - x.r.cr) / 1000 * 0.5 + Math.max(0, Math.min(1, (x.d || 0) / 300)) * 0.3 + (x.de > 0 ? Math.min(1, x.de / 2000) : 0) * 0.2; });
    if (!S.ui.sort.opp) S.ui.sort.opp = {c: 'sc', d: -1};
    rows = sortRows(rows, 'opp', {sc: x => x.sc, ad: x => x.f.name, il: x => x.f.il, sira: x => x.r.cr, d: x => x.d, ns: x => x.r.ns, g: x => x.g, de: x => x.de});
    body += `<p class="sub">${y} listesinde olup EY ile eşleşmiş engagement'ı bulunmayan firmalar. Öncelik puanı: büyüklük (sıra, %50) + baz yıla göre sıra yükselişi (%30) + çalışan artışı (%20). İl ve sektör filtreleri Firmalar sekmesiyle ortaktır.</p>
    <div id="bulkwrap">${topluBar()}</div><div class="scroll" style="max-height:620px"><table class="t"><thead><tr><th style="width:22px"><input type="checkbox" id="selAll"></th>${th('opp', 'sc', 'Öncelik', 1)}${th('opp', 'ad', 'Firma')}${th('opp', 'il', 'İl')}<th>Sektör</th>${th('opp', 'sira', 'Sıra ' + y, 1)}${th('opp', 'd', 'Δ sıra', 1)}${th('opp', 'ns', 'Net satış', 1)}${th('opp', 'g', 'YBBO', 1)}${th('opp', 'de', 'Δ çalışan', 1)}<th>Sahiplik</th></tr></thead><tbody>
    ${rows.slice(0, 500).map(x => `<tr class="click" data-fid="${x.f.id}"><td>${selBox(x.f.id)}</td><td class="n">${NF0.format(x.sc * 100)}</td><td>${esc(x.f.name)}</td><td>${esc(x.f.il || '')}</td><td class="small">${esc(x.f.isic)}</td><td class="n">${x.r.cr}</td><td class="n">${x.d == null ? 'yeni' : x.d > 0 ? '▲' + x.d : x.d < 0 ? '▼' + (-x.d) : '–'}</td><td class="n">${fmtTL(x.r.ns)}</td><td class="n">${fmtP(x.g)}</td><td class="n">${x.de == null ? '–' : (x.de > 0 ? '+' : '') + fmtN(x.de)}</td><td class="small">${esc(x.f.own)}${x.f.halka ? ' · halka açık' : ''}</td></tr>`).join('')}</tbody></table></div>`;
  } else if (o === 'hizmet') {
    const [hsl, hi] = (S.ui.hizmet || (odak() !== 'Tümü' ? odak() : SLS()[0]) + '|0').split('|'); const H = HIZMET.serviceLines[hsl], h = H.hizmetler[+hi], SG = segments(), slSet = S.slFirms[hsl] || new Set();
    const rows = fl.map(x => ({...x, sg: SG.get(x.f.id)})).filter(x => x.sg && !slSet.has(x.f.id) && (!h.temalar.length || h.temalar.some(t => x.sg[t].s >= IHTIYAC.GUCLU)))
      .sort((p, q) => (h.temalar.length ? Math.max(...h.temalar.map(t => q.sg[t].s)) - Math.max(...h.temalar.map(t => p.sg[t].s)) : 0) || p.r.cr - q.r.cr);
    const engN = S.creds.filter(r => hizmetBul(r).includes(hsl + '|' + hi)).length;
    body += `<div class="toolbar"><label>Hizmet<select data-ui="hizmet" style="min-width:420px">${SLS().map(k => `<optgroup label="${esc(k)}">${HIZMET.serviceLines[k].hizmetler.map((x, i) => `<option value="${k}|${i}" ${k === hsl && i === +hi ? 'selected' : ''}>${esc(x.ad)}</option>`).join('')}</optgroup>`).join('')}</select></label></div>
    <div class="note"><b>${esc(hsl)} ▸ ${esc(h.ad)}</b> — ${esc(h.aciklama)}<br><span class="small">İlgili ihtiyaç: ${h.temalar.length ? h.temalar.map(t => IHTIYAC[t].ad).join(', ') : '<i>genel hizmet (tema eşlemesi yok) — büyüklüğe göre sıralanır</i>'} · Listede: ${esc(hsl)} ile ilişkisi olmayan ${h.temalar.length ? 've bu temada güçlü ihtiyacı olan ' : ''}firmalar · credential'da bu hizmete sayılan engagement: <b>${engN}</b></span></div>
    <div class="scroll" style="max-height:620px"><table class="t"><thead><tr><th>Firma</th><th>İl</th><th>${sekSisAd()}</th><th class="n">Sıra ${y}</th><th class="n">YBBO</th><th>Gerekçe</th><th>EY'nin çalıştığı SL</th></tr></thead><tbody>
    ${rows.slice(0, 400).map(x => { const diger = SLS().filter(k => k !== hsl && (S.slFirms[k] || new Set()).has(x.f.id)); const t = h.temalar.slice().sort((p, q) => x.sg[q].s - x.sg[p].s)[0];
      return `<tr class="click" data-fid="${x.f.id}"><td>${esc(x.f.name)}${S.firmOpp.has(x.f.id) ? ' <span class="pill p-ins">açık fırsat</span>' : ''}</td><td>${esc(x.f.il || '')}</td><td class="small">${esc(x.f.eySek)}<div class="src">${esc(x.f.eyAlt)}</div></td><td class="n">${x.r.cr}</td><td class="n">${fmtP(x.g)}</td><td class="small">${t ? segPill(x.sg[t].s) + ' ' + esc(x.sg[t].why.slice(0, 2).join(' · ')) : ''}</td><td>${diger.length ? diger.map(k => `<span class="pill p-akt">${esc(k)}</span>`).join(' ') + '<div class="src">çapraz satış</div>' : '<span class="muted small">yok</span>'}</td></tr>`; }).join('') || '<tr><td colspan="7" class="empty">Bu filtrede firma yok.</td></tr>'}</tbody></table></div><p class="src">${rows.length} firma${rows.length > 400 ? ' (ilk 400)' : ''}. İl/sektör/alt sektör filtreleri yukarıdadır.</p>`;
  } else if (o === 'acik') {
    const SG = segments(), DV = degerVar(), aV = op => sum(op.engs.filter(r => r.sonuc === 'acik').map(r => r.value || 0)), yk = op => op.engs.filter(r => r.sonuc === 'acik' && r.closeDate).map(r => r.closeDate).sort()[0] || '';
    const rows = [...S.firmOpp.entries()].map(([fid, op]) => ({f: S.firms.get(fid), op})).filter(x => x.f && !isHaric(x.f.id)).sort(DV ? (a, b) => aV(b.op) - aV(a.op) : (a, b) => (a.f.by[y] ? a.f.by[y].cr : 9999) - (b.f.by[y] ? b.f.by[y].cr : 9999));
    body += `<p class="sub">Credential'ın "Open Opportunities" bölümündeki kayıtların eşleştiği ISO firmaları. Bunlar EY ilişkisi sayılmaz; firma zaten müşteriyse "EY" sütununda görünür.${DV ? ` Contracted value olduğunda liste açık pipeline değerine göre sıralanır (${PB()}; Ham Veri Analizi'nden para birimi değiştirilebilir). Toplam açık pipeline: <b>${fmtPara(sum(rows.map(x => aV(x.op))))}</b>.` : ''}</p>
    <div class="scroll" style="max-height:620px"><table class="t"><thead><tr><th>Firma</th><th>İl</th><th>${sekSisAd()}</th><th class="n">Sıra ${y}</th><th>Açık fırsat(lar)</th>${DV ? '<th class="n">Açık pipeline</th><th>İlk Eff close</th>' : ''}<th>Service line</th>${pc('<th>Partner</th>')}<th>En güçlü ihtiyaç</th><th>EY</th></tr></thead><tbody>
    ${rows.map(x => { const g = SG.get(x.f.id); return `<tr class="click" data-fid="${x.f.id}"><td>${esc(x.f.name)}</td><td>${esc(x.f.il || '')}</td><td class="small">${esc(x.f.eySek)}</td><td class="n">${x.f.by[y] ? x.f.by[y].cr : '–'}</td><td class="small">${esc(x.op.engs.map(r => r.ename).join(' | '))}</td>${DV ? `<td class="n">${aV(x.op) ? fmtPara(aV(x.op)) : ''}</td><td class="small">${yk(x.op) ? esc(yk(x.op).split('-').reverse().join('.')) + (yk(x.op) < bugun() ? ' <span class="pill p-red">gecikmiş</span>' : (new Date(yk(x.op)) - new Date(bugun())) / 864e5 <= DEG().gun ? ' <span class="pill p-ins">yaklaşan</span>' : '') : ''}</td>` : ''}<td class="small">${esc([...x.op.sls].join(', '))}</td>${pc(`<td class="small">${esc([...x.op.partners].join(', '))}</td>`)}<td class="small">${g ? esc(IHTIYAC[g.best].ad) : ''}</td><td>${eyPill(x.f.id)}</td></tr>`; }).join('') || '<tr><td colspan="9" class="empty">Kayıt yok.</td></tr>'}</tbody></table></div>`;
  } else if (o === 'uyuyan') {
    const rows = [...S.firmEY.entries()].filter(([fid, e]) => e.status === 'gecmis').map(([fid, e]) => ({f: S.firms.get(fid), e})).filter(x => x.f).sort((a, b) => (a.f.by[y] ? a.f.by[y].cr : 9999) - (b.f.by[y] ? b.f.by[y].cr : 9999));
    body += `<p class="sub">Daha önce EY ile çalışmış ama son engagement'ı FY ${maxFY ? maxFY - 2 : '–'} veya öncesinde kalan ISO firmaları (credential'daki en güncel FY: ${maxFY || '–'}).</p>
    <div class="scroll" style="max-height:620px"><table class="t"><thead><tr><th>Firma</th><th>İl</th><th class="n">Sıra ${y}</th><th class="n">Son FY</th><th>Service line'lar</th>${pc('<th>Partner(lar)</th>')}<th class="n">Engagement</th></tr></thead><tbody>
    ${rows.map(x => `<tr class="click" data-fid="${x.f.id}"><td>${esc(x.f.name)}</td><td>${esc(x.f.il || '')}</td><td class="n">${x.f.by[y] ? x.f.by[y].cr : '<span class="muted">listede değil</span>'}</td><td class="n">${x.e.lastFY}</td><td class="small">${esc([...x.e.sls].join(', '))}</td>${pc(`<td class="small">${esc([...x.e.partners].join(', '))}</td>`)}<td class="n">${x.e.engs.length}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">Kayıt yok.</td></tr>'}</tbody></table></div>`;
  } else if (o === 'capraz') {
    const allSL = [...new Set(S.creds.map(r => r.sl).filter(Boolean))].sort();
    const rows = [...S.firmEY.entries()].filter(([fid, e]) => e.status === 'aktif').map(([fid, e]) => ({f: S.firms.get(fid), e})).filter(x => x.f).sort((a, b) => a.e.sls.size - b.e.sls.size || (a.f.by[y] ? a.f.by[y].cr : 9999) - (b.f.by[y] ? b.f.by[y].cr : 9999));
    body += `<p class="sub">Aktif EY müşterisi olan ISO firmaları; aldıkları ve almadıkları service line'lar. Az sayıda hizmet hattıyla çalışılan büyük firmalar çapraz satış adayıdır.</p>
    <div class="scroll" style="max-height:620px"><table class="t"><thead><tr><th>Firma</th><th>İl</th><th class="n">Sıra ${y}</th><th>Alınan service line</th><th>Alınmayan</th><th class="n">Son FY</th></tr></thead><tbody>
    ${rows.map(x => `<tr class="click" data-fid="${x.f.id}"><td>${esc(x.f.name)}</td><td>${esc(x.f.il || '')}</td><td class="n">${x.f.by[y] ? x.f.by[y].cr : '–'}</td><td class="small">${esc([...x.e.sls].join(', '))}</td><td class="small muted">${esc(allSL.filter(s => !x.e.sls.has(s)).join(', '))}</td><td class="n">${x.e.lastFY}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">Kayıt yok.</td></tr>'}</tbody></table></div>`;
  } else {
    const m = new Map();
    for (const x of fl) { const k = x.f.isic; let a = m.get(k); if (!a) { a = {n: 0, ey: 0, ns: 0, top: []}; m.set(k, a); } a.n++; a.ns += x.r.ns || 0; if (eyHas(x.f.id)) a.ey++; else a.top.push(x); }
    const rows = [...m.entries()].sort((a, b) => b[1].n - a[1].n);
    body += `<p class="sub">Sektöre göre ${y} ISO firmaları ve EY erişimi. "Erişilmemiş en büyükler" sütunu her sektörde EY ilişkisi olmayan ilk üç firmayı gösterir.</p>
    <div class="scroll" style="max-height:620px"><table class="t"><thead><tr><th>Sektör (ISIC)</th><th class="n">Firma</th><th class="n">EY ilişkili</th><th class="n">Erişim</th><th class="n">Toplam net satış</th><th>Erişilmemiş en büyükler</th></tr></thead><tbody>
    ${rows.map(([k, a]) => `<tr><td>${esc(k)}</td><td class="n">${a.n}</td><td class="n">${a.ey}</td><td class="n">${fmtPct(a.ey / a.n)}</td><td class="n">${fmtTL(a.ns)}</td><td class="small">${a.top.sort((p, q) => p.r.cr - q.r.cr).slice(0, 3).map(x => `<a href="#" data-fid="${x.f.id}">${esc(x.f.name)}</a>`).join(' · ')}</td></tr>`).join('')}</tbody></table></div>`;
  }
  $('#view').innerHTML = `<div class="page-head"><div><h2>Fırsatlar</h2><p class="sub">EY'nin henüz çalışmadığı ya da az çalıştığı firmalar; ihtiyaç sinyali, büyüme ve EY ilişkisine göre farklı açılardan.</p></div><button class="b" data-act="exportOpp">Bu listeyi Excel'e aktar</button></div><div class="vtabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${o === k}" class="${o === k ? 'on' : ''}" data-opp="${k}">${l}</button>`).join('')}</div>${toolbarYears(false)}${o === 'erisilmemis' || o === 'sektor' || o === 'ihtiyac' || o === 'hizmet' ? filterBar() : ''}${body}`;
}

// ---------- VERİ YÖNETİMİ ----------
function renderVeri() {
  const grid = S.years.map(y => [0, 1].map(l => { const n = S.rows.filter(r => r.y === y && r.l === l).length; const up = S.isoFiles.find(m => m.y === y && m.l === l); return {y, l, n, up}; }));
  $('#view').innerHTML = `<h2>Veri yönetimi</h2>
  <p class="sub">Uygulama 2021–2025 İSO verisiyle birlikte gelir. Yeni yılın (ör. 2026) İSO 500 ve İkinci 500 dosyaları yayımlandığında aşağıdan yükleyin: firmalar unvan ve "önceki yıl sıra no" ile mevcut kayıtlara otomatik bağlanır, tüm ekranlar yeni yılı içerir. Aynı liste-yıl tekrar yüklenirse eskisinin yerine geçer.</p>
  ${ortakKarti()}
  ${kayitliVeriKarti()}
  <div class="grid2" style="margin-top:14px"><div class="card"><h3>İSO verisi</h3>
   <table class="t"><thead><tr><th>Yıl</th><th>ISO 500</th><th>İkinci 500</th></tr></thead><tbody>${grid.map(g => `<tr><td>${g[0].y}</td>${g.map(c => `<td>${c.n ? c.n + ' firma' : '<span class="muted">yok</span>'}<div class="src">${c.up ? 'Yüklendi: ' + esc(c.up.name) + ' · ' + c.up.at.slice(0, 10) + ' · ' + c.up.linked + ' firma mevcut kayıtlarla bağlandı' : c.n ? 'Uygulamayla gelen veri' : ''}</div></td>`).join('')}</tr>`).join('')}</tbody></table>
   <div class="drop" id="dropIso" style="margin-top:12px"><b>Yeni İSO dosyası yükle</b> (İSO'nun yayımladığı Excel formatı)<br><span class="small muted">Liste türü sayfa adından ("İSO İKİNCİ 500 VERİLER") veya dosya adından anlaşılır; yıl "Yıl" sütunundan okunur.</span><input type="file" id="fIso" accept=".xlsx,.xls" multiple hidden></div>
  </div>
  <div class="card"><h3>Firma ek bilgileri <small>kuruluş yılı · aile şirketi · grup</small></h3>
   <p class="small muted">İSO verisinde kuruluş yılı yoktur. Kurumsal yönetişim segmenti (30+ yıllık firmalar) için şablonu indirip doldurun ve yükleyin. Firma ID ile, yoksa firma adıyla eşleşir. Şu an ${Object.values(S.extra).filter(x => x.kurulus).length} firmada kuruluş yılı, ${Object.values(S.extra).filter(x => x.aile).length} firmada aile şirketi bilgisi var.</p>
   <div class="toolbar"><button class="b" data-act="extraTpl">Şablonu indir (mevcut bilgilerle)</button></div>
   <div class="drop" id="dropExtra"><b>Doldurulmuş ek bilgi dosyasını yükle</b><br><span class="small muted">Sütunlar: Firma ID, Firma Adı, Kuruluş Yılı, Aile Şirketi (Evet/Hayır), Grup / Holding, Not</span><input type="file" id="fExtra" accept=".xlsx,.xls,.csv" hidden></div>
  </div>
  <div class="card"><h3>Yedekleme ve dışa aktarma</h3>
   <p class="small muted">Yüklediğiniz veriler ve eşleştirme kararlarınız bu tarayıcıda saklanır. Tarayıcı verisi temizlenirse kaybolabilir; düzenli yedek alın. Yedek dosyası credential verisi içerir — EY dışına çıkarmayın.</p>
   <div class="toolbar"><button class="b pri" data-act="backup">Tam yedek al (.json)</button><button class="b" data-act="restore">Yedekten geri yükle</button><input type="file" id="fRestore" accept=".json" hidden></div>
   <div class="toolbar"><button class="b yel" data-act="exportPBI">Power BI için dışa aktar</button></div>
   <p class="small muted">Power BI raporunun veri dosyası (ISO_PowerBI_Veri.xlsx). Aynı adla Power BI klasörüne koyup raporda Yenile'ye basın.</p>
   <div class="toolbar"><button class="b" data-act="exportDict">Eşleştirme sözlüğünü Excel'e aktar</button><button class="b" data-act="exportMaster">Güncel master veriyi Excel'e aktar</button><button class="b" data-act="template">Boş credential şablonu</button></div>
   <p class="small muted">"Güncel master veri" tüm yılları (yüklenen yeni yıllar dahil) Firma Paneli + Master Data + EY durumu olarak tek Excel'e yazar.</p>
   <p class="small muted">Silme işlemleri sayfanın üstündeki "Bu bilgisayarda kayıtlı veriler" bölümündedir.</p>
   <p class="src">Depolama: ${IDB.db ? 'tarayıcı yerel veritabanı (IndexedDB) etkin' : '<b style="color:var(--bad)">yerel depolama kullanılamıyor — veriler sayfa kapanınca kaybolur; yedek alın</b>'}</p>
  </div></div>`;
  depoBoyutu();
  bindDrop('dropExtra', 'fExtra', async files => { for (const f of files) { try { const r = await loadExtraFile(f); toast(`${f.name}: ${r.n} firmaya bilgi eklendi${r.miss ? ' · ' + r.miss + ' satır eşleşmedi' : ''}`, 6000); } catch (e) { toast('Hata: ' + e.message, 7000); } } render(); });
  bindDrop('dropIso', 'fIso', async files => { for (const f of files) { try { const r = await loadIsoFile(f); toast(`${f.name}: ${LISTNAME[r.l]} ${r.y} · ${r.n} firma · ${r.linked} mevcut firmayla bağlandı`, 6000); } catch (e) { toast('Hata: ' + e.message, 7000); } } render(); });
}


// ---------- kayıtlı veriler ve silme ----------
function kayitliVeriKarti() {
  const ayarVar = Object.keys(S.ayar || {}).length > 0, nOv = Object.keys(S.ov).length, nEx = Object.keys(S.extra).length, nDict = Object.keys(S.dict).length;
  const btn = (act, label, dis) => `<button class="b sm no" data-act="${act}" ${dis ? 'disabled style="opacity:.4"' : ''}>${label}</button>`;
  const credRows = S.credFiles.map((m, i) => { const now = S.creds.filter(r => r.file === m.name).length;
    return `<tr><td>Credential dosyası</td><td><b>${esc(m.name)}</b><div class="src">yüklendi ${esc(m.at.slice(0, 16).replace('T', ' '))} · ${m.n} satır okundu</div></td><td class="n">${now} kayıt</td><td><button class="b sm no" data-delcred="${i}">Sil</button></td></tr>`; }).join('');
  const isoRows = S.isoFiles.map(m => `<tr><td>İSO yüklemesi</td><td><b>${esc(m.name)}</b><div class="src">${LISTNAME[m.l]} ${m.y} · yüklendi ${esc(m.at.slice(0, 10))}</div></td><td class="n">${m.n} firma</td><td><button class="b sm no" data-deliso="${m.l}|${m.y}">Sil</button></td></tr>`).join('');
  return `<div class="card" style="border-color:#efb3ad"><h3>Bu bilgisayarda kayıtlı veriler <small>tarayıcının yerel veritabanında · <span id="depo">hesaplanıyor…</span></small></h3>
  <p class="small muted">Yüklediğiniz dosyalar ve yaptığınız değişiklikler yalnızca bu bilgisayardaki tarayıcıda saklanır. Buradan tek tek veya toptan silebilirsiniz. Silme geri alınamaz; gerekirse önce <b>Tam yedek al</b>. Uygulamayla gelen 2021–2025 İSO verisi silinmez.</p>
  <div class="scroll" style="max-height:none"><table class="t"><thead><tr><th style="width:170px">Tür</th><th>İçerik</th><th class="n" style="width:110px">Miktar</th><th style="width:150px"></th></tr></thead><tbody>
   ${credRows || '<tr><td>Credential dosyası</td><td class="muted">Yüklenmiş credential yok</td><td class="n">0</td><td></td></tr>'}
   ${S.credFiles.length > 1 ? `<tr><td></td><td class="muted small">Tüm credential dosyaları</td><td class="n">${S.creds.length} kayıt</td><td>${btn('resetCred', 'Tümünü sil')}</td></tr>` : ''}
   ${isoRows}
   <tr><td>Eşleştirme kararları</td><td class="small">Onayladığınız, reddettiğiniz veya "ISO dışı" dediğiniz müşteri eşleşmeleri</td><td class="n">${nDict}</td><td>${btn('resetDict', 'Tümünü sil', !nDict)}</td></tr>
   <tr><td>Firma ek bilgileri</td><td class="small">Kuruluş yılı, aile şirketi, grup bilgileri</td><td class="n">${nEx} firma</td><td>${btn('delExtra', 'Tümünü sil', !nEx)}</td></tr>
   <tr><td>Elle değişiklikler</td><td class="small">Firma bazında sektör, ofis, EY erişimi, partner, hedef, not (tek tek silmek için Ayarlar ▸ Elle değişiklikler)</td><td class="n">${nOv} firma</td><td>${btn('delOv', 'Tümünü sil', !nOv)}</td></tr>
   <tr><td>Tasnif ayarları</td><td class="small">NACE eşlemesi, sektör/lider, il → ofis, çekirdek bölge, partner listesi değişiklikleri</td><td class="n">${ayarVar ? 'değiştirilmiş' : 'varsayılan'}</td><td>${btn('delAyar', 'Varsayılana dön', !ayarVar)}</td></tr>
  </tbody></table></div>
  <div class="toolbar" style="margin-top:10px"><button class="b no" data-act="delHepsi" style="font-weight:700">Bu bilgisayardaki tüm uygulama verilerini sil</button><span class="src">Credential'lar, kararlar, ek bilgiler, elle değişiklikler, ayarlar ve yüklenen İSO dosyaları silinir; uygulama ilk açıldığı haline döner.</span></div></div>`;
}
async function depoBoyutu() {
  try { const e = await navigator.storage.estimate(); const el = $('#depo'); if (el) el.textContent = `kullanılan alan ≈ ${NF1.format((e.usage || 0) / 1048576)} MB`; }
  catch (x) { const el = $('#depo'); if (el) el.textContent = 'alan bilgisi alınamadı'; }
}
async function silAct(a) {
  if (a === 'delExtra') { if (!confirm('Tüm firma ek bilgileri (kuruluş yılı vb.) silinecek. Emin misiniz?')) return true; for (const k of Object.keys(S.extra)) logChange('extra', k, '', S.extra[k], null); S.extra = {}; S.extraV++; await IDB.set('extra', {}); render(); toast('Firma ek bilgileri silindi.'); return true; }
  if (a === 'delOv') { if (!confirm('Tüm elle değişiklikler (sektör, EY erişimi, partner, hedef, not) silinecek. Emin misiniz?')) return true; for (const fid of Object.keys(S.ov)) clearOvLog(fid); S.ov = {}; S.sel.clear(); await IDB.set('ov', {}); buildModel(); recomputeMatches(); render(); toast('Elle değişiklikler silindi.'); return true; }
  if (a === 'delAyar') { if (!confirm('Tasnif ayarları varsayılana dönecek. Emin misiniz?')) return true; S.ayar = {}; await saveAyar(); render(); toast('Ayarlar varsayılana döndü.'); return true; }
  if (a === 'delHepsi') { if (!confirm('Bu bilgisayardaki TÜM uygulama verileri silinecek (credential\'lar, kararlar, ek bilgiler, elle değişiklikler, ayarlar, yüklenen İSO dosyaları). Bu işlem geri alınamaz.')) return true;
    if (!confirm('Son onay: tüm veriler silinsin mi?')) return true;
    for (const k of ['isoExtra', 'isoFiles', 'creds', 'credFiles', 'credHam', 'dict', 'extra', 'ov', 'ayar', 'log', 'shareHandle', 'gorunum', 'credLink', 'credLinkMeta']) await IDB.del(k);
    location.reload(); return true; }
  return false;
}
async function silCred(i) {
  const m = S.credFiles[i]; if (!m) return;
  const n = S.creds.filter(r => r.file === m.name).length;
  if (!confirm(`"${m.name}" dosyasından gelen ${n} engagement kaydı silinecek.\n\nNot: Bu dosyadaki bir engagement daha sonra başka bir dosyayla güncellendiyse o kayıt sonraki dosyaya ait sayılır ve silinmez. Eşleştirme kararlarınız korunur.`)) return;
  S.creds = S.creds.filter(r => r.file !== m.name); S.credFiles.splice(i, 1); S.credHam = (S.credHam || []).filter(x => x.dosya !== m.name); await IDB.set('credHam', S.credHam);
  await IDB.set('creds', S.creds); await IDB.set('credFiles', S.credFiles); recomputeMatches(); render(); toast(`${m.name} silindi (${n} kayıt).`);
}
async function silIso(l, y) {
  const m = S.isoFiles.find(x => x.l === l && x.y === y); if (!m) return;
  if (!confirm(`${LISTNAME[l]} ${y} yüklemesi (${m.name}) silinecek.${y <= 2025 ? ' Bu yıl için uygulamayla gelen veri geri döner.' : ''}`)) return;
  S.isoExtra = S.isoExtra.filter(r => !(r.l === l && r.y === y)); S.isoFiles = S.isoFiles.filter(x => !(x.l === l && x.y === y));
  await IDB.set('isoExtra', S.isoExtra); await IDB.set('isoFiles', S.isoFiles); S.ui.year = null; buildModel(); recomputeMatches(); render(); toast(`${LISTNAME[l]} ${y} yüklemesi silindi.`);
}
