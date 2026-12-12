/* EY Opportunities — 10_ham_veri.js
   Ham Veri Analizi: dashboard, müşteri analizi ve müşteri kartı, çapraz tablo, kayıtlar.
   Bu dosya js/app/ altındaki parçalardan biridir; parçalar index.html'deki sırayla yüklenir ve ortak değişkenleri paylaşır. */
'use strict';
// =========================================================================
// HAM VERİ ANALİZİ — credential kayıtları (Brand New Win / Recurring / Expansion / Multiple Services / Open Opportunities)
// =========================================================================
const HAM_BOYUT_TUM = {kat: 'Kategori', fy: 'FY', slg: 'Service line grubu', sl: 'Engagement Service Line', ssl: 'Sub SL / SMU', partner: 'Partner', manager: 'Manager',
  client: 'Client', sector: 'Client Sector', eysek: 'EY sektörü (ISO)', il: 'İl (ISO)', iso: 'ISO eşleşmesi', hizmet: 'Hizmet (katalog)', tekrar: 'Tekrar durumu', sonuc: 'Fırsat sonucu', kyil: 'Kapanış yılı (Eff Close)', kcey: 'Kapanış çeyreği', kdur: 'Kapanış durumu'};
const HAM_BOYUT_F = () => Object.fromEntries(Object.entries(HAM_BOYUT_TUM).filter(([k]) => P() || (k !== 'partner' && k !== 'manager')));
const HAM_RENK = {'Brand New Win': '#2DB757', 'Recurring': '#161D23', 'Expansion': '#188CE5', 'Multiple Services': '#9C82D4', 'Open Opportunity': '#FF9831', 'Recurring / Expansion': '#3D6B8C', 'Genel': '#A7A7B7'};
// açık fırsatın kapanış durumu: yaklaşan (≤ N gün), ileri tarihli, gecikmiş (tarih geçmiş ama hâlâ açık)
function kapDurum(r) { if (!r.closeDate) return '(tarih yok)'; const acik = !isKazanim(r) && r.sonuc === 'acik';
  if (!acik) return isKazanim(r) || r.sonuc === 'donustu' ? (r.closeDate <= bugun() ? 'Kazanıldı' : 'Kazanıldı (ileri tarih)') : 'Eski / kapanmış fırsat';
  const g = (new Date(r.closeDate) - new Date(bugun())) / 864e5; return g < 0 ? 'Gecikmiş (açık)' : g <= DEG().gun ? 'Yaklaşan (açık)' : 'İleri tarihli (açık)'; }
const valOf = x => (x.r || x).value ?? 0;
function hamKayitlar() {
  const out = [];
  for (const r of S.creds) { const m = S.clientRes.get(keyName(r.client)), fid = m && (m.st === 'onay' || m.st === 'otomatik') ? m.fid : null, f = fid ? S.firms.get(fid) : null;
    out.push({r, fid, f, d: {kat: r.oppIdi ? [...new Set([...(r.kat || []), 'Open Opportunity'])] : (r.kat || ['Genel']), fy: r.fy ? 'FY' + String(r.fy).slice(2) : '(boş)', slg: slOf(r), sl: r.sl || '(boş)', ssl: r.ssl || '(boş)', partner: r.partner || '(boş)', manager: r.manager || '(boş)',
      client: r.client, sector: r.sector || '(boş)', eysek: f ? f.eySek : 'ISO dışı', il: f ? (f.il || 'Belirsiz') : 'ISO dışı', iso: f ? 'ISO firması' : (m && m.st === 'inceleme' ? 'Onay bekliyor' : 'ISO dışı'),
      hizmet: (() => { const h = hizmetBul(r).map(k => { const [a, i] = k.split('|'); return HIZMET.serviceLines[a].hizmetler[+i].ad; }); return h.length ? h : ['(eşleşmedi)']; })(),
      tekrar: TEKRAR[r.tekrar] || '(yok)', sonuc: SONUC[r.sonuc] || (isKazanim(r) ? '(kazanım)' : '(yok)'),
      kyil: r.closeDate ? r.closeDate.slice(0, 4) : '(tarih yok)', kcey: ceyrek(r.closeDate) || '(tarih yok)', kdur: kapDurum(r)}}); }
  return out;
}
function hamFiltre(K) { const H = S.ui.ham, q = trl(H.q || '');
  return K.filter(x => (!H.kat.length || x.d.kat.some(k => H.kat.includes(k))) && (!H.fy || x.d.fy === H.fy) && (!H.slg || x.d.slg === H.slg) && (!H.p || x.d.partner === H.p) && (!H.iso || x.d.iso === H.iso)
    && (!H.sek || x.d.eysek === H.sek) && (!H.mk || x.r.tekrar !== 'kopya') && (!q || trl(x.r.client + ' ' + x.r.ename + ' ' + x.r.account).includes(q)) && (H.dr || []).every(([d, v]) => [].concat(x.d[d]).includes(v))); }
const hamDeg = (x, b) => Array.isArray(x.d[b]) ? (b === 'kat' && S.ui.ham.kat.length ? x.d[b].filter(k => S.ui.ham.kat.includes(k)) : x.d[b]) : [x.d[b]];
function hamPivot(L, rb, cb, val) {
  const cell = new Map(), rows = new Map(), cols = new Map(), tot = {n: 0, set: new Set()};
  const add = (m, k, key, w) => { let a = m.get(k); if (!a) m.set(k, a = {n: 0, set: new Set(), s: 0}); a.n++; a.set.add(key); a.s += w; };
  for (const x of L) { const key = keyName(x.r.client), w = cevir(x.r.value) || 0; tot.n++; tot.set.add(key); tot.s = (tot.s || 0) + w;
    for (const cv of hamDeg(x, cb)) add(cols, cv, key, w);
    for (const rv of hamDeg(x, rb)) { add(rows, rv, key, w); for (const cv of hamDeg(x, cb)) add(cell, rv + '\u0001' + cv, key, w); } }
  const v = a => a ? (val === 'musteri' ? a.set.size : val === 'deger' ? Math.round(a.s) : a.n) : 0;
  const srt = (m, b) => [...m.keys()].sort((p, q) => ['fy', 'kyil', 'kcey'].includes(b) ? p.localeCompare(q) : v(m.get(q)) - v(m.get(p)));
  return {rk: srt(rows, rb), ck: srt(cols, cb), get: (r, c) => v(cell.get(r + '\u0001' + c)), rt: r => v(rows.get(r)), ct: c => v(cols.get(c)), tt: v(tot)};
}
// ----- tıklanabilir HTML grafikler (ham veri ekranı) -----
const hdAttr = (pairs, view) => `data-hd="${esc(JSON.stringify(pairs))}"${view ? ` data-hv="${view}"` : ''}`;
function barList(items, dim, o = {}) { // items [{l, v, c}]
  const mx = Math.max(1, ...items.map(i => i.v)), tot = o.tot || sum(items.map(i => i.v)), F = o.fmt || fmtN;
  return `<div class="blist">${items.map(i => `<div class="bl click" ${dim ? hdAttr([[dim, i.k ?? i.l]]) : ''} title="${esc(i.l)}: ${F(i.v)}${dim ? ' — tıklayınca filtrelenir' : ''}"><span class="bl-l">${esc(i.l)}</span><span class="bl-b"><i style="width:${(i.v / mx * 100).toFixed(1)}%;background:${i.c || '#161D23'}"></i></span><span class="bl-v">${F(i.v)}${o.pct ? ` <small>${fmtPct(i.v / (tot || 1))}</small>` : ''}</span></div>`).join('') || '<div class="muted small">Veri yok</div>'}</div>`;
}
function stackCols(cats, series, dim, o = {}) { // cats [label], series [{n, v:[..], c}]
  const tot = cats.map((_, i) => sum(series.map(s => s.v[i]))), mx = Math.max(1, ...tot), H = o.h || 200, F = o.fmt || fmtN;
  return `<div class="scols" style="height:${H + 40}px">${cats.map((c, i) => `<div class="sc click" ${dim ? hdAttr([[dim, o.keys ? o.keys[i] : c]]) : ''} title="${esc(c)}: ${F(tot[i])}"><div class="sc-v">${tot[i] ? F(tot[i]) : ''}</div><div class="sc-s" style="height:${(tot[i] / mx * H).toFixed(0)}px">${series.map(s => s.v[i] ? `<i style="flex:${s.v[i]};background:${s.c}" title="${esc(c)} · ${esc(s.n)}: ${F(s.v[i])}"></i>` : '').join('')}</div><div class="sc-l">${esc(c)}</div></div>`).join('')}</div>
   <div class="legend" style="flex-wrap:wrap">${series.map(s => `<span><i style="display:inline-block;width:10px;height:10px;background:${s.c};margin-right:4px"></i>${esc(s.n)}</span>`).join(' ')}</div>`;
}
const sayacV = (L, f) => { const m = {}; for (const x of L) for (const v of [].concat(f(x))) m[v] = (m[v] || 0) + (cevir(valOf(x)) || 0); return Object.entries(m).filter(e => e[1] > 0).sort((p, q) => q[1] - p[1]); };
const sayac = (L, f) => { const m = {}; for (const x of L) for (const v of [].concat(f(x))) m[v] = (m[v] || 0) + 1; return Object.entries(m).sort((p, q) => q[1] - p[1]); };

// ----- müşteri (client) yorumu: ISO içi ve dışı tüm credential müşterileri -----
function musteriOzet(c) {
  const all = c.engs.filter(r => r.tekrar !== 'kopya'), won = all.filter(isKazanim), opp = all.filter(r => !isKazanim(r) || r.oppIdi), maxFY = credMaxFY();
  const fys = [...new Set(won.map(r => r.fy).filter(Boolean))].sort(), sls = [...new Set(won.map(slOf))], last = fys[fys.length - 1];
  const res = S.clientRes.get(c.key), fid = res && (res.st === 'onay' || res.st === 'otomatik') ? res.fid : null, f = fid ? S.firms.get(fid) : null;
  const durum = !won.length ? 'Yalnız fırsat' : maxFY && last >= maxFY - 1 ? 'Aktif' : 'Uyuyan';
  return {c, all, won, opp, fys, sls, last, fid, f, durum, acik: opp.filter(r => r.sonuc === 'acik').length, donustu: opp.filter(r => r.sonuc === 'donustu').length,
    yeni: won.filter(r => (r.kat || []).includes('Brand New Win')).length, tekrar: won.filter(r => r.tekrar === 'yillik').length,
    vWon: sum(won.map(r => r.value || 0)), vOpen: sum(opp.filter(r => r.sonuc === 'acik').map(r => r.value || 0)), vMax: won.slice().sort((p, q) => (q.value || 0) - (p.value || 0))[0],
    yaklasan: opp.filter(r => kapDurum(r) === 'Yaklaşan (açık)'), geciken: opp.filter(r => kapDurum(r) === 'Gecikmiş (açık)'),
    sonKap: all.map(r => r.closeDate).filter(Boolean).sort().pop() || null};
}
function musteriYorum(o) {
  const c = o.c, L = [], SLs = SLS(), maxFY = credMaxFY();
  const katSay = sayac(o.won, r => (r.kat || ['Genel']).filter(k => k !== 'Genel'));
  L.push(`${o.won.length} kazanılmış iş${o.fys.length ? `, FY${String(o.fys[0]).slice(2)}–FY${String(o.last).slice(2)} arasında ${o.fys.length} farklı yıl` : ''}${katSay.length ? ' (' + katSay.map(([k, n]) => katKisa(k).toLowerCase() + ' ' + n).join(', ') + ')' : ''}.`);
  if (o.vWon || o.vOpen) L.push(`Contracted value: kazanılan <b>${fmtPara(o.vWon)}</b>${o.vMax && o.vMax.value ? ` (en büyük iş: ${esc(o.vMax.ename)} — ${fmtPara(o.vMax.value)})` : ''}${o.vOpen ? `; açık pipeline <b>${fmtPara(o.vOpen)}</b>` : ''}${o.sonKap ? `; son kapanış tarihi ${o.sonKap.split('-').reverse().join('.')}` : ''}.`);
  if (o.yaklasan.length) L.push(`<b>${o.yaklasan.length} açık fırsatın kapanışı ${DEG().gun} gün içinde</b> (${fmtPara(sum(o.yaklasan.map(r => r.value || 0)))}): ${o.yaklasan.slice(0, 3).map(r => esc(r.ename) + ' – ' + r.closeDate.split('-').reverse().join('.')).join('; ')}.`);
  if (o.geciken.length) L.push(`<b>${o.geciken.length} açık fırsatın kapanış tarihi geçmiş</b> (${fmtPara(sum(o.geciken.map(r => r.value || 0)))}) — durumu güncellenmeli veya takip edilmeli.`);
  if (o.durum === 'Uyuyan') L.push(`Son iş FY${String(o.last).slice(2)}; ${maxFY - o.last} yıldır yeni iş yok — <b>yeniden temas</b> fırsatı.`);
  if (o.durum === 'Yalnız fırsat') L.push('Henüz kazanılmış iş yok; yalnızca fırsat kayıtları var — <b>yeni müşteri adayı</b>.');
  if (o.tekrar) L.push(`${o.tekrar} iş yıllık tekrar ediyor — kalıcı ilişki.`);
  const yok = SLs.filter(k => !o.sls.includes(k));
  if (o.won.length && yok.length) L.push(`Çalışılan service line: ${o.sls.filter(k => k !== 'Diğer').join(', ') || 'Diğer'}; çalışılmayan: <b>${yok.join(', ')}</b> — çapraz satış alanı.`);
  const hz = sayac(o.won, r => hizmetBul(r).map(k => { const [a, i] = k.split('|'); return HIZMET.serviceLines[a].hizmetler[+i].ad; }));
  if (hz.length) L.push('En çok verilen hizmetler: ' + hz.slice(0, 3).map(([k, n]) => `${k} (${n})`).join(', ') + '.');
  if (o.opp.length) L.push(`${o.opp.length} fırsat kaydı: ${o.donustu} dönüştü, ${o.acik} açık${o.opp.length - o.donustu - o.acik ? ', ' + (o.opp.length - o.donustu - o.acik) + ' sonuçsuz' : ''}.`);
  if (o.won.some(r => tagEng(r).tip.includes('AUDIT') && r.fy >= maxFY - 1)) L.push('<b>Güncel denetim müşterisi</b>: denetim dışı tekliflerden önce bağımsızlık kontrolü gerekir.');
  if (o.f) { const g = segments().get(o.f.id); L.push(`ISO firması: <b>${esc(o.f.name)}</b> (${esc(o.f.il || '')}, ${esc(o.f.eySek)}${o.f.by[S.ui.year] ? ', sıra ' + o.f.by[S.ui.year].cr : ''})${g ? '; en güçlü ihtiyaç: ' + esc(IHTIYAC[g.best].ad) : ''}.`); }
  else L.push(`ISO 500 / İkinci 500 kapsamı dışında${c.sectors.size ? ' (' + esc([...c.sectors].join(', ')) + ')' : ''}; büyüklük verisi yok, değerlendirme credential geçmişine dayanır.`);
  return L;
}
function clientModal(key) {
  const c = S.clients.find(x => x.key === key); if (!c) return; const o = musteriOzet(c), res = S.clientRes.get(key);
  const fys = [...new Set(o.all.map(r => r.fy).filter(Boolean))].sort(), kats = [...KATLAR().map(k => k.ad), 'Genel'].filter(k => o.all.some(r => (r.kat || ['Genel']).includes(k) || (k === 'Open Opportunity' && r.oppIdi)));
  const katOf = r => r.oppIdi ? [...new Set([...(r.kat || []), 'Open Opportunity'])] : (r.kat || ['Genel']);
  $('#mbody').innerHTML = `<h2 style="margin-right:30px">${esc(c.name)} <span class="pill ${o.durum === 'Aktif' ? 'p-akt' : o.durum === 'Uyuyan' ? 'p-red' : 'p-ins'}">${o.durum}</span> ${o.f ? '<span class="pill p-500">ISO firması</span>' : '<span class="pill p-yok">ISO dışı</span>'}</h2>
  <p class="sub">${c.accounts.size ? 'Account: ' + esc([...c.accounts].join(', ')) + ' · ' : ''}${c.sectors.size ? 'Client sector: ' + esc([...c.sectors].join(', ')) + ' · ' : ''}Eşleşme: ${esc(res ? res.how : '–')}
   ${o.f ? ` · <a href="#" data-fid="${o.f.id}">ISO firma kartını aç ${IC.ok}</a>` : ` · <a href="#" data-go="eslestirme">Eşleştirme ekranı ${IC.ok}</a>`}</p>
  <div class="kpis"><div class="kpi hl"><div class="l">Kazanılmış iş</div><div class="v">${o.won.length}</div><div class="d">${o.yeni} yeni kazanım · ${o.tekrar} yıllık tekrar</div></div>
   <div class="kpi"><div class="l">Fırsat</div><div class="v">${o.opp.length}</div><div class="d">${o.donustu} dönüştü · ${o.acik} açık</div></div>
   ${o.vWon || o.vOpen ? `<div class="kpi"><div class="l">Contracted value</div><div class="v" style="font-size:16px">${fmtPara(o.vWon)}</div><div class="d">açık pipeline ${fmtPara(o.vOpen)}</div></div>` : ''}
   <div class="kpi"><div class="l">İlişki dönemi</div><div class="v" style="font-size:16px">${o.fys.length ? 'FY' + String(o.fys[0]).slice(2) + '–' + String(o.last).slice(2) : '–'}</div><div class="d">${o.fys.length} farklı yıl</div></div>
   <div class="kpi"><div class="l">Service line</div><div class="v" style="font-size:15px">${esc(o.sls.join(', ') || '–')}</div><div class="d">${SLS().filter(k => !o.sls.includes(k)).length ? 'çalışılmayan: ' + esc(SLS().filter(k => !o.sls.includes(k)).join(', ')) : 'tüm service line\'lar'}</div></div></div>
  <div class="note" style="background:#f3f6fb;border-color:#c9d6ea"><b>Otomatik yorum</b><ul style="margin:6px 0 0 16px;padding:0">${musteriYorum(o).map(t => `<li style="margin:3px 0">${t}</li>`).join('')}</ul></div>
  <div class="grid2"><div class="card"><h3>FY × kategori</h3>${fys.length ? stackCols(fys.map(f => 'FY' + String(f).slice(2)), kats.map(k => ({n: k, v: fys.map(f => o.all.filter(r => r.fy === f && katOf(r).includes(k)).reduce((t, r) => t + (o.vWon || o.vOpen ? cevir(r.value || 0) : 1), 0)), c: HAM_RENK[k]})), null, {h: 150, fmt: o.vWon || o.vOpen ? v => fmtPara(v, PB(), true) : fmtN}) : '<div class="muted">–</div>'}</div>
   <div class="card"><h3>Service line / Sub SL</h3>${barList(sayac(o.all, r => r.ssl || r.sl || '(boş)').slice(0, 10).map(([l, v]) => ({l, v})), null)}</div></div>
  <div class="card" style="margin-top:12px"><h3>Tüm kayıtlar <small>${o.all.length}</small></h3><div class="scroll" style="max-height:340px"><table class="t"><thead><tr><th>FY</th><th>Kategori</th><th>Engagement</th><th class="n">Contracted value</th><th>Eff close</th><th>Service line</th><th>Sub SL / SMU</th>${pc('<th>Partner</th><th>Manager</th>')}<th>Durum</th><th>Kaynak</th></tr></thead><tbody>
  ${o.all.slice().sort((p, q) => (q.fy || 0) - (p.fy || 0)).map(r => `<tr><td>${r.fy || '–'}</td><td>${katOf(r).map(katPill).join(' ')}</td><td>${esc(r.ename)}<div class="src">${esc(r.eid || '')}</div></td><td class="n">${r.value != null ? fmtPara(r.value) : ''}</td><td class="small">${esc(r.closeDate ? r.closeDate.split('-').reverse().join('.') : '')}${r.closeDate && !isKazanim(r) && r.sonuc === 'acik' ? '<div class="src">' + esc(kapDurum(r)) + '</div>' : ''}</td><td class="small">${esc(r.sl)}</td><td class="small">${esc(r.ssl)}</td>${pc(`<td class="small">${esc(r.partner)}</td><td class="small">${esc(r.manager)}</td>`)}<td class="small">${esc(r.tekrar === 'firsat' || r.oppIdi ? (SONUC[r.sonuc] || '') : (TEKRAR[r.tekrar] || ''))}</td><td class="src">${esc(r.src)}</td></tr>`).join('')}</tbody></table></div></div>`;
  $('#modal').style.display = 'flex';
}

// ----- Excel sayfaları: credential dosyasındaki her sayfanın tüm satır ve sütunları -----
// para birimi seçici (tüm sayfalarda ortak; S.gor.pb)
const pbSec = () => `<label>Para birimi<select data-pbsec>${['USD', 'TRY', 'EUR'].map(k => `<option ${PB() === k ? 'selected' : ''}>${k}</option>`).join('')}</select></label>`;
const kurNot = () => { const K = DEG(); return `Kaynak: ${K.kaynak} · USD/TRY ${NF1.format(K.USDTRY)} · USD/EUR ${K.USDEUR} (Ayarlar ▸ Kur)`; };
const VF = v => fmtPara(v, PB(), true);
// Contracted value × Eff Close Date analizi (Dashboard'un değer bölümü)
function hamDegerBolumu(L) {
  const V = L.filter(x => x.r.value != null);
  if (!V.length) return `<div class="note" style="margin-top:12px"><b>Contracted value / Eff Close Date</b> sütunları bu kayıtlarda bulunamadı. Credential Excel'ine <b>Contracted Value</b> ve <b>Eff Close Date</b> sütunlarını ekleyip yeniden yükleyin; değer ve kapanış tarihi analizleri burada görünür.</div>`;
  const cv = x => cevir(x.r.value) || 0, won = V.filter(x => isKazanim(x.r)), acik = V.filter(x => !isKazanim(x.r) && x.r.sonuc === 'acik');
  const tW = sum(won.map(cv)), tA = sum(acik.map(cv)), yak = acik.filter(x => kapDurum(x.r) === 'Yaklaşan (açık)'), gec = acik.filter(x => kapDurum(x.r) === 'Gecikmiş (açık)');
  const ort = won.length ? tW / won.length : 0, srt = won.map(cv).sort((p, q) => p - q), med = srt.length ? srt[Math.floor(srt.length / 2)] : 0;
  const cs = [...new Set(V.map(x => ceyrek(x.r.closeDate)).filter(Boolean))].sort(), cs2 = cs.slice(-16);
  const ks = [...new Set(V.flatMap(x => hamDeg(x, 'kat')))];
  const musV = sayacV(won, x => keyName(x.r.client)), top5 = sum(musV.slice(0, 5).map(z => z[1]));
  const yilW = sayacV(won.filter(x => x.r.closeDate), x => x.r.closeDate.slice(0, 4)).sort((p, q) => p[0].localeCompare(q[0]));
  // yorum
  const Y = [];
  if (tW) Y.push(`Seçili kayıtlarda kazanılmış işlerin toplam contracted value'su <b>${VF(tW)}</b> (${won.length} iş, ortalama ${VF(ort)}, medyan ${VF(med)}).`);
  if (musV.length > 5 && tW) Y.push(`İlk 5 müşteri kazanılan değerin <b>${fmtPct(top5 / tW)}</b>'ini oluşturuyor${top5 / tW > .5 ? ' — gelir birkaç büyük müşteriye yoğunlaşmış, yoğunlaşma riski' : ' — dağılım görece dengeli'}.`);
  if (yilW.length > 1) { const [a, b] = yilW.slice(-2); Y.push(`Kapanış yılına göre kazanılan değer ${a[0]}: ${VF(a[1])} → ${b[0]}: ${VF(b[1])} (${a[1] ? (b[1] >= a[1] ? '+' : '') + fmtPct(b[1] / a[1] - 1) : '–'}${b[0] === bugun().slice(0, 4) ? ', yıl henüz tamamlanmadı' : ''}).`); }
  if (tA) Y.push(`Açık pipeline <b>${VF(tA)}</b> (${acik.length} fırsat)${tW ? `; kazanılmış değerin ${fmtPct(tA / tW)}'i kadar` : ''}.`);
  if (yak.length) Y.push(`<b>${yak.length} açık fırsat önümüzdeki ${DEG().gun} gün içinde kapanacak</b> (${VF(sum(yak.map(cv)))}) — önceliklendirilmeli.`);
  if (gec.length) Y.push(`<b>${gec.length} açık fırsatın Eff Close Date'i geçmiş</b> (${VF(sum(gec.map(cv)))}) — CRM'de güncellenmesi veya kazanıldı/kaybedildi olarak kapatılması gerekiyor.`);
  const eksik = L.length - V.length; if (eksik) Y.push(`<span class="muted">${eksik} kayıtta contracted value boş; toplamlar bu kayıtları içermez.</span>`);
  return `<h3 style="margin-top:18px">Contracted value × Eff Close Date <small>${kurNot()}</small></h3>
   <div class="kpis"><div class="kpi hl"><div class="l">Kazanılan değer</div><div class="v" style="font-size:18px">${VF(tW)}</div><div class="d">${won.length} iş · ort. ${VF(ort)}</div></div>
    <div class="kpi click" data-hview="deger" style="cursor:pointer"><div class="l">Açık pipeline →</div><div class="v" style="font-size:18px">${VF(tA)}</div><div class="d">${acik.length} açık fırsat</div></div>
    <div class="kpi"><div class="l">Yaklaşan kapanış</div><div class="v" style="font-size:18px">${VF(sum(yak.map(cv)))}</div><div class="d">${yak.length} fırsat · ${DEG().gun} gün içinde</div></div>
    <div class="kpi"><div class="l">Tarihi geçmiş açık</div><div class="v" style="font-size:18px;color:${gec.length ? '#B9251C' : 'inherit'}">${VF(sum(gec.map(cv)))}</div><div class="d">${gec.length} fırsat güncellenmeli</div></div>
    <div class="kpi"><div class="l">Değer dolu kayıt</div><div class="v" style="font-size:18px">${fmtPct(V.length / Math.max(1, L.length))}</div><div class="d">${fmtN(V.length)} / ${fmtN(L.length)}</div></div></div>
   <div class="card"><h3>Yorum</h3><ul class="small">${Y.map(y => `<li>${y}</li>`).join('')}</ul></div>
   <div class="card" style="margin-top:12px"><h3>Kapanış çeyreğine göre değer (Eff Close Date) <small>kategori kırılımı · sütuna tıklayınca o çeyrek filtrelenir${cs.length > cs2.length ? ' · son 16 çeyrek' : ''}</small></h3>${cs2.length ? stackCols(cs2, ks.map(k => ({n: k, v: cs2.map(c => sum(V.filter(x => ceyrek(x.r.closeDate) === c && hamDeg(x, 'kat').includes(k)).map(cv))), c: HAM_RENK[k] || '#999'})), 'kcey', {h: 200, fmt: VF, keys: cs2}) : '<div class="muted">Eff Close Date dolu kayıt yok.</div>'}</div>
   <div class="card" style="margin-top:12px"><h3>Kategoriye göre değer</h3>${barList(sayacV(V, x => hamDeg(x, 'kat')).map(([l, v]) => ({l, v, c: HAM_RENK[l]})), 'kat', {fmt: VF, pct: true})}
    <div class="toolbar" style="margin-top:10px"><button class="b pri" data-hview="deger">Değer & Pipeline listesini aç → (büyükten küçüğe, filtreli)</button></div></div>`;
}
// ----- Değer & Pipeline: tek ekranda açık fırsatlar / kazanılan işler, büyükten küçüğe, filtreli -----
const BANTLAR = [['b1', '≥ 1 mn $', 1e6, Infinity], ['b2', '250 bin – 1 mn $', 2.5e5, 1e6], ['b3', '50 – 250 bin $', 5e4, 2.5e5], ['b4', '< 50 bin $', 0, 5e4]];
const bantOf = r => { const u = cevir(r.value, 'USD'); const b = BANTLAR.find(([, , a, z]) => u >= a && u < z); return b ? b[0] : null; };
// ----- Kategori × Service line: Brand New Win / Recurring … hangi service line'da kaç kalem, tek ekranda -----
const KAT_SIRA = ['Brand New Win', 'Recurring / Expansion', 'Recurring', 'Expansion', 'Multiple Services', 'Open Opportunity', 'Genel'];
function hamKslGorunumu(H, L) {
  const lvl = H.kslLvl || 'slg', val = H.kslVal || 'n', DV = degerVar(), dt = d => d ? d.split('-').reverse().join('.') : '';
  const kats = [...new Set(L.flatMap(x => hamDeg(x, 'kat')))].sort((a, b) => (KAT_SIRA.indexOf(a) + 99 * (KAT_SIRA.indexOf(a) < 0)) - (KAT_SIRA.indexOf(b) + 99 * (KAT_SIRA.indexOf(b) < 0)));
  const cell = new Map(), add = (k, x) => { let a = cell.get(k); if (!a) cell.set(k, a = {L: [], m: new Set(), v: 0}); a.L.push(x); a.m.add(keyName(x.r.client)); a.v += cevir(x.r.value) || 0; };
  for (const x of L) { const s = hamDeg(x, lvl)[0] || '(boş)'; for (const k of hamDeg(x, 'kat')) { add(k + '|' + s, x); add(k + '|*', x); add('*|' + s, x); } add('*|*', x); }
  const sls = [...new Set(L.map(x => hamDeg(x, lvl)[0] || '(boş)'))].sort((a, b) => ((cell.get('*|' + b) || {L: []}).L.length) - ((cell.get('*|' + a) || {L: []}).L.length));
  const V = a => !a ? 0 : val === 'm' ? a.m.size : val === 'v' ? a.v : a.L.length, F = v => val === 'v' ? VF(v) : fmtN(v), mx = Math.max(1, ...kats.flatMap(k => sls.map(s => V(cell.get(k + '|' + s)))));
  let sel = H.kslSel && cell.has(H.kslSel) ? H.kslSel : null;
  if (!sel) { let b = null; for (const k of kats) for (const s of sls) { const a = cell.get(k + '|' + s); if (a && (!b || a.L.length > b[1])) b = [k + '|' + s, a.L.length]; } sel = b ? b[0] : '*|*'; }
  const [sk, ss] = sel.split('|'), A = cell.get(sel) || {L: [], m: new Set(), v: 0}, ad = `${sk === '*' ? 'Tüm kategoriler' : sk} × ${ss === '*' ? 'tüm service line\'lar' : ss}`;
  const td = (k, s, tot) => { const a = cell.get(k + '|' + s), v = V(a), on = sel === k + '|' + s;
    return `<td class="n ${a ? 'click' : ''}" ${a ? `data-hksl="${esc(k + '|' + s)}"` : ''} style="${on ? 'outline:2px solid #161D23;outline-offset:-2px;' : ''}${v && !tot ? `background:rgba(255,230,0,${(0.1 + 0.75 * v / mx).toFixed(2)})` : tot ? 'background:#fafafa' : ''}">${v ? `<b>${F(v)}</b>${val !== 'm' && a ? `<div class="src">${a.m.size} müşteri</div>` : ''}${val !== 'v' && DV && a && a.v ? `<div class="src">${VF(a.v)}</div>` : ''}` : '<span class="muted">·</span>'}</td>`; };
  // yorum: her kategorinin en büyük service line'ı
  const Y = kats.filter(k => k !== 'Genel').map(k => { const t = cell.get(k + '|*'); if (!t) return ''; const en = sls.map(s => [s, (cell.get(k + '|' + s) || {L: []}).L.length]).sort((p, q) => q[1] - p[1])[0];
    return en && en[1] ? `<b>${esc(k)}</b>: ${t.L.length} kalem, en çok <b>${esc(en[0])}</b> (${en[1]} · ${fmtPct(en[1] / t.L.length)})` : ''; }).filter(Boolean);
  const subL = sayac(A.L, x => x.d.ssl).slice(0, 12), fyL = sayac(A.L, x => x.d.fy).sort((p, q) => p[0].localeCompare(q[0]));
  const liste = A.L.slice().sort((p, q) => (q.r.fy || 0) - (p.r.fy || 0) || (q.r.value || 0) - (p.r.value || 0));
  return `<div class="toolbar"><label>Service line seviyesi<select data-ham="kslLvl"><option value="slg" ${lvl === 'slg' ? 'selected' : ''}>Service line grubu (Consulting, Assurance, Tax…)</option><option value="sl" ${lvl === 'sl' ? 'selected' : ''}>Engagement Service Line (Excel'deki ad)</option><option value="ssl" ${lvl === 'ssl' ? 'selected' : ''}>Sub SL / SMU</option></select></label>
    <label>Hücrede<select data-ham="kslVal"><option value="n" ${val === 'n' ? 'selected' : ''}>Kalem (engagement) sayısı</option><option value="m" ${val === 'm' ? 'selected' : ''}>Farklı müşteri sayısı</option>${DV ? `<option value="v" ${val === 'v' ? 'selected' : ''}>Contracted value (${PB()})</option>` : ''}</select></label></div>
   ${Y.length ? `<div class="note small">${Y.join(' · ')}</div>` : ''}
   <div class="card" style="margin-top:8px"><h3>Kategori × ${lvl === 'slg' ? 'Service line grubu' : lvl === 'sl' ? 'Engagement Service Line' : 'Sub SL / SMU'} <small>hücreye tıklayınca altta o kalemler listelenir · üstteki kategori/FY/service line filtreleri geçerli</small></h3>
    <div class="scroll"><table class="t"><thead><tr><th style="min-width:180px">Kategori</th>${sls.map(s => `<th class="n click" data-hksl="${esc('*|' + s)}">${esc(s)}</th>`).join('')}<th class="n">Toplam</th></tr></thead><tbody>
    ${kats.map(k => `<tr><td class="click" data-hksl="${esc(k + '|*')}"><span class="dot" style="background:${HAM_RENK[k] || '#999'}"></span><b>${esc(k)}</b></td>${sls.map(s => td(k, s)).join('')}${td(k, '*', 1)}</tr>`).join('')}
    <tr><td class="click" data-hksl="*|*"><b>Toplam</b></td>${sls.map(s => td('*', s, 1)).join('')}${td('*', '*', 1)}</tr></tbody></table></div>
    <p class="src">Bir kayıt birden fazla kategoride (ör. sayfa adı + kategori sütunu) olabilir; satır toplamları bu yüzden genel toplamdan büyük olabilir. Açık fırsatlar "Open Opportunity" satırındadır ve EY ilişkisi sayılmaz.</p></div>
   <div class="card" style="margin-top:12px"><h3>${esc(ad)} <small>${A.L.length} kalem · ${A.m.size} müşteri${DV && A.v ? ' · ' + VF(A.v) : ''}</small></h3>
    <div class="toolbar"><button class="b" data-act="kslExport">Bu listeyi Excel'e aktar</button></div>
    <div class="grid3" style="margin-bottom:10px"><div><div class="small muted">Sub SL / SMU</div>${barList(subL.map(([l, v]) => ({l, v})), 'ssl', {})}</div><div><div class="small muted">FY</div>${barList(fyL.map(([l, v]) => ({l, v, c: '#161D23'})), 'fy', {})}</div>
     <div><div class="small muted">En çok kalem olan müşteriler</div>${barList(sayac(A.L, x => x.r.client).slice(0, 8).map(([l, v]) => ({l, v, c: '#2457A6'})), 'client', {})}</div></div>
    <div class="scroll" style="max-height:480px"><table class="t"><thead><tr><th>FY</th><th>Client</th><th>Engagement</th><th>Kategori</th><th>Service line</th><th>Sub SL / SMU</th>${DV ? '<th class="n">Contracted value</th><th>Eff close</th>' : ''}<th>ISO firması</th>${pc('<th>Partner</th>')}</tr></thead><tbody>
    ${liste.slice(0, 600).map(x => `<tr><td class="small">${esc(x.d.fy)}</td><td class="click" data-client="${esc(keyName(x.r.client))}"><a href="#">${esc(x.r.client)}</a></td><td class="small">${esc(x.r.ename)}<div class="src">${esc(x.r.eid || '')}</div></td><td class="small">${x.d.kat.map(esc).join(', ')}</td><td class="small">${esc(x.d.slg)}</td><td class="small">${esc(x.d.ssl)}</td>${DV ? `<td class="n">${x.r.value != null ? fmtPara(x.r.value) : ''}</td><td class="small">${dt(x.r.closeDate)}</td>` : ''}<td class="small">${x.f ? `<a href="#" data-fid="${x.fid}">${esc(x.f.name)}</a>` : '<span class="muted">ISO dışı</span>'}</td>${pc(`<td class="small">${esc(x.r.partner)}</td>`)}</tr>`).join('') || '<tr><td colspan="10" class="empty">Kayıt yok.</td></tr>'}</tbody></table></div>
    ${liste.length > 600 ? '<p class="src">İlk 600 satır gösteriliyor; tamamı için Excel\'e aktarın.</p>' : ''}</div>`;
}
function kslExport() {
  const H = S.ui.ham, L = hamFiltre(hamKayitlar()), lvl = H.kslLvl || 'slg', sel = H.kslSel || '*|*', [sk, ss] = sel.split('|');
  const R = L.filter(x => (sk === '*' || hamDeg(x, 'kat').includes(sk)) && (ss === '*' || (hamDeg(x, lvl)[0] || '(boş)') === ss));
  xlsxOut(`kategori_sl_${today()}.xlsx`, [['Kalemler', R.map(x => ({'FY': x.d.fy, 'Client': x.r.client, 'Engagement ID': x.r.eid || '', 'Engagement': x.r.ename, 'Kategori': x.d.kat.join(', '), 'Service line grubu': x.d.slg, 'Engagement Service Line': x.d.sl, 'Sub SL / SMU': x.d.ssl,
    'Contracted value': x.r.value ?? null, 'Eff Close Date': x.r.closeDate || '', 'ISO firması': x.f ? x.f.name : '', 'İl': x.f ? x.f.il || '' : '', ...(P() ? {'Partner': x.r.partner || ''} : {})}))]]);
}
function hamDegerGorunumu(H, L) {
  const DK = H.dk || 'acik', dt = d => d ? d.split('-').reverse().join('.') : '–';
  const tur = x => isKazanim(x.r) ? 'won' : x.r.sonuc === 'acik' ? 'acik' : x.r.sonuc === 'donustu' ? 'donustu' : 'eski';
  const T = L.filter(x => DK === 'tum' ? true : DK === 'won' ? tur(x) === 'won' : tur(x) === 'acik');
  const degersiz = T.filter(x => x.r.value == null).length;
  let R = T.filter(x => x.r.value != null);
  const yillar = [...new Set(R.map(x => x.d.kyil))].sort();
  if (H.dyil) R = R.filter(x => x.d.kyil === H.dyil);
  if (H.ddur) R = R.filter(x => x.d.kdur === H.ddur);
  const q = trl(H.dq || ''); if (q) R = R.filter(x => trl(x.r.client + ' ' + x.r.ename + ' ' + (x.f ? x.f.name : '')).includes(q));
  const bantSay = Object.fromEntries(BANTLAR.map(([k]) => [k, R.filter(x => bantOf(x.r) === k)]));
  if (H.dband) R = R.filter(x => bantOf(x.r) === H.dband);
  const cv = x => cevir(x.r.value) || 0, so = H.dsort || 'vdesc';
  R.sort({vdesc: (a, b) => b.r.value - a.r.value, vasc: (a, b) => a.r.value - b.r.value, tarih: (a, b) => (a.r.closeDate || '9').localeCompare(b.r.closeDate || '9'), tarihT: (a, b) => (b.r.closeDate || '').localeCompare(a.r.closeDate || ''), ad: (a, b) => a.r.client.localeCompare(b.r.client, 'tr')}[so]);
  const top = sum(R.map(cv)), srt = R.map(cv).sort((a, b) => a - b), med = srt.length ? srt[Math.floor(srt.length / 2)] : 0;
  const yak = R.filter(x => x.d.kdur === 'Yaklaşan (açık)'), gec = R.filter(x => x.d.kdur === 'Gecikmiş (açık)');
  const top5 = sum(R.slice().sort((a, b) => cv(b) - cv(a)).slice(0, 5).map(cv));
  const mus = new Set(R.map(x => keyName(x.r.client))).size;
  const durPill = x => { const d = x.d.kdur; return d === 'Gecikmiş (açık)' ? '<span class="pill p-red">gecikmiş</span>' : d === 'Yaklaşan (açık)' ? '<span class="pill p-ins">yaklaşan</span>' : d === 'İleri tarihli (açık)' ? '<span class="pill p-yok">açık</span>' : isKazanim(x.r) ? '<span class="pill p-akt">kazanıldı</span>' : `<span class="pill p-gec">${esc(SONUC[x.r.sonuc] || 'fırsat')}</span>`; };
  const ad = {acik: 'açık fırsat', won: 'kazanılan iş', tum: 'kayıt'}[DK];
  const ozet = DK === 'acik'
    ? `Beklenen değer (açık pipeline) <b>${VF(top)}</b>: ${R.length} fırsat, ${mus} müşteri. ${yak.length ? `<b>${yak.length}</b> tanesi ${DEG().gun} gün içinde kapanacak (${VF(sum(yak.map(cv)))}). ` : ''}${gec.length ? `<b style="color:#B9251C">${gec.length}</b> tanesinin kapanış tarihi geçmiş (${VF(sum(gec.map(cv)))}); güncellenmeli. ` : ''}${R.length > 5 && top ? `En büyük 5 fırsat toplamın ${fmtPct(top5 / top)}'i.` : ''}`
    : `Toplam <b>${VF(top)}</b>: ${R.length} ${ad}, ${mus} müşteri. Ortalama ${VF(R.length ? top / R.length : 0)}, medyan ${VF(med)}.${R.length > 5 && top ? ` En büyük 5 iş toplamın ${fmtPct(top5 / top)}'i.` : ''}`;
  return `<div class="toolbar" style="align-items:center">
    <div class="tabs2" style="margin:0">${[['acik', 'Açık fırsatlar'], ['won', 'Kazanılan işler'], ['tum', 'Tümü']].map(([k, l]) => `<button class="${DK === k ? 'on' : ''}" data-hdk="${k}">${l}</button>`).join('')}</div>
    <label>Sırala<select data-ham="dsort">${[['vdesc', 'Değer: yüksekten düşüğe'], ['vasc', 'Değer: düşükten yükseğe'], ['tarih', 'Kapanış: en yakın önce'], ['tarihT', 'Kapanış: en yeni önce'], ['ad', 'Müşteri adı']].map(([k, l]) => `<option value="${k}" ${so === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label>Kapanış yılı<select data-ham="dyil"><option value="">Tümü</option>${yillar.map(y => `<option ${H.dyil === y ? 'selected' : ''}>${esc(y)}</option>`).join('')}</select></label>
    ${DK !== 'won' ? `<label>Kapanış durumu<select data-ham="ddur"><option value="">Tümü</option>${['Yaklaşan (açık)', 'Gecikmiş (açık)', 'İleri tarihli (açık)', '(tarih yok)'].map(d => `<option ${H.ddur === d ? 'selected' : ''}>${d}</option>`).join('')}</select></label>` : ''}
    <label>Ara<input type="search" data-ham="dq" value="${esc(H.dq || '')}" placeholder="müşteri / iş…"></label></div>
   <div class="toolbar" style="align-items:center"><span class="small muted">İş büyüklüğü:</span>
    <span class="chip ${!H.dband ? 'on' : ''}" data-hband="" style="cursor:pointer">Tümü</span>
    ${BANTLAR.map(([k, l]) => `<span class="chip ${H.dband === k ? 'on' : ''}" data-hband="${k}" style="cursor:pointer;${H.dband === k ? 'background:#161D23;color:#fff' : ''}">${l} <b>${bantSay[k].length}</b> · ${VF(sum(bantSay[k].map(cv)))}</span>`).join('')}</div>
   <div class="note" style="margin:8px 0">${ozet}</div>
   <div class="scroll" style="max-height:620px"><table class="t"><thead><tr><th class="n">#</th><th>Müşteri</th><th>İş / fırsat</th><th class="n">Değer (${PB()})</th><th class="n">Pay</th><th>Eff close</th><th>Durum</th><th>Service line</th><th>ISO firması</th>${pc('<th>Partner</th>')}</tr></thead><tbody>
   ${R.slice(0, 500).map((x, i) => `<tr><td class="n src">${i + 1}</td><td class="click" data-client="${esc(keyName(x.r.client))}"><a href="#"><b>${esc(x.r.client)}</b></a></td><td class="small">${esc(x.r.ename)}<div class="src">${x.d.kat.map(katKisa).map(esc).join(', ')}${x.r.eid ? ' · ' + esc(x.r.eid) : ''}</div></td>
     <td class="n"><b>${VF(cv(x))}</b></td><td class="n small">${top ? fmtPct(cv(x) / top) : ''}</td><td class="small">${dt(x.r.closeDate)}</td><td>${durPill(x)}</td><td class="small">${esc(x.d.slg)}</td>
     <td class="small">${x.f ? `<a href="#" data-fid="${x.fid}">${esc(x.f.name)}</a><div class="src">${esc(x.f.il || '')}</div>` : '<span class="muted">ISO dışı</span>'}</td>${pc(`<td class="small">${esc(x.r.partner)}</td>`)}</tr>`).join('') || `<tr><td colspan="10" class="empty">Bu filtrede ${ad} yok.</td></tr>`}
   ${R.length ? `<tr><td></td><td colspan="2"><b>Toplam (${R.length})</b></td><td class="n"><b>${VF(top)}</b></td><td></td><td colspan="${P() ? 5 : 4}"></td></tr>` : ''}</tbody></table></div>
   <p class="src">${R.length > 500 ? 'İlk 500 satır; tamamı için Excel\'e aktarın. ' : ''}${degersiz ? `${degersiz} ${ad} için Contracted Value boş, listede yok. ` : ''}Üstteki kategori/FY/service line filtreleri burada da geçerli. ${kurNot()}</p>`;
}
function hamSayfaGorunumu(H) {
  const SH = S.credHam || [];
  if (!SH.length) return `<div class="note">Bu görünüm, Excel'deki sayfaları (Brand New Win, Recurring, Expansion, Multiple Services, Open Opportunities…) <b>tüm sütunlarıyla</b> gösterir. Daha önce yüklediğiniz dosyalar için ham sayfa bilgisi saklanmamış: <b>EY Credentials</b> sekmesinden aynı Excel'i bir kez daha yükleyin (kayıtlar çoğalmaz, Engagement ID ile birleşir).</div>`;
  const idx = Math.min(H.sx || 0, SH.length - 1), sh = SH[idx], q = trl(H.sq || ''), ci = sh.alanlar.indexOf('client'), vi = sh.alanlar.indexOf('value'), di = sh.alanlar.indexOf('closeDate');
  const gizli = new Set(P() ? [] : sh.alanlar.map((f, j) => f === 'partner' || f === 'manager' ? j : -1).filter(j => j >= 0));
  const cols = sh.basliklar.map((h, j) => j).filter(j => !gizli.has(j));
  const isoOf = a => { const m = ci >= 0 ? S.clientRes.get(keyName(a[ci])) : null; return m && (m.st === 'onay' || m.st === 'otomatik') ? S.firms.get(m.fid) : null; };
  let rows = sh.satirlar.map((a, n) => ({a, n, f: isoOf(a)}));
  if (q) rows = rows.filter(x => trl(cols.map(j => x.a[j] ?? '').join(' ')).includes(q));
  if (H.siso) rows = rows.filter(x => H.siso === 'iso' ? x.f : !x.f);
  if (H.ssc != null && cols.includes(H.ssc)) { const j = H.ssc, d = H.ssd || 1; rows.sort((p, r) => { const x = p.a[j], y = r.a[j]; if (x == null) return 1; if (y == null) return -1; return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'tr')) * d; }); }
  const fmtC = v => v == null ? '' : typeof v === 'number' ? (Number.isInteger(v) ? String(v) : NF1.format(v)) : String(v);
  return `<div class="tabs2">${SH.map((x, i) => `<button class="${i === idx ? 'on' : ''}" data-hsx="${i}"><span class="dot" style="background:${HAM_RENK[x.kat] || '#A7A7B7'}"></span>${esc(x.sayfa)} <b>${fmtN(x.satirlar.length)}</b>${SH.some(y => y.dosya !== x.dosya) ? ` <span class="src">${esc(x.dosya)}</span>` : ''}</button>`).join('')}</div>
   <div class="toolbar"><label>Bu sayfada ara<input type="search" data-ham="sq" value="${esc(H.sq || '')}" placeholder="client, engagement, partner…"></label>
    <label>ISO<select data-ham="siso"><option value="">Tümü</option><option value="iso" ${H.siso === 'iso' ? 'selected' : ''}>Yalnızca ISO firmaları</option><option value="disi" ${H.siso === 'disi' ? 'selected' : ''}>Yalnızca ISO dışı</option></select></label>
    <span class="small muted" style="align-self:flex-end"><b>${esc(sh.sayfa)}</b> → ${esc(katKisa(sh.kat))} · ${fmtN(rows.length)} / ${fmtN(sh.satirlar.length)} satır · ${cols.length} sütun · başlığa tıklayınca sıralanır · müşteriye tıklayınca müşteri kartı</span>
    <button class="b sm" data-act="hamSayfaExport" style="margin-left:auto;align-self:flex-end">Bu sayfayı Excel'e aktar</button></div>
   <div class="scroll" style="max-height:640px"><table class="t"><thead><tr><th class="n">#</th>${cols.map(j => `<th data-hsort="${j}" style="${j === ci ? 'min-width:230px' : ''}">${esc(sh.basliklar[j])}${H.ssc === j ? (H.ssd > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}<th>ISO firması</th></tr></thead><tbody>
   ${rows.slice(0, 1000).map(x => `<tr><td class="n src">${x.n + 1}</td>${cols.map(j => j === ci ? `<td class="click" style="min-width:230px" data-client="${esc(keyName(x.a[j]))}"><a href="#">${esc(fmtC(x.a[j]))}</a></td>` : j === vi ? `<td class="n">${x.a[j] == null || x.a[j] === '' ? '' : esc(parseVal(x.a[j]) != null ? NF0.format(parseVal(x.a[j])) : fmtC(x.a[j]))}</td>` : j === di && /^\d{4}-\d{2}-\d{2}/.test(x.a[j] || '') ? `<td class="small">${esc(String(x.a[j]).slice(0, 10).split('-').reverse().join('.'))}</td>` : `<td class="small">${esc(fmtC(x.a[j]))}</td>`).join('')}<td class="small">${x.f ? `<a href="#" data-fid="${x.f.id}">${esc(x.f.name)}</a>` : '<span class="muted">ISO dışı</span>'}</td></tr>`).join('')}</tbody></table></div>
   ${rows.length > 1000 ? `<p class="src">İlk 1.000 satır gösteriliyor; tamamı için Excel'e aktarın.</p>` : ''}${vi >= 0 ? `<p class="src">Bu sayfadaki contracted value toplamı (filtreli): <b>${fmtPara(sum(rows.map(x => parseVal(x.a[vi]) || 0)))}</b> · ${kurNot()}</p>` : ''}${gizli.size ? '<p class="src">Partner/manager sütunları partner bilgisi kapalı olduğu için gösterilmiyor.</p>' : ''}`;
}
function renderHam() {
  if (!S.creds.length) { $('#view').innerHTML = `<h2>Ham veri analizi</h2>${bosDurum('Henüz credential yüklenmedi', 'Ham veri analizi, credential Excel\'inizdeki tüm kayıtları (kazanılan işler ve açık fırsatlar) kategori, yıl, service line ve müşteri bazında çözümler.', 'cred', 'Credential yükle')}`; return; }
  if (!P() && S.ui.ham) { S.ui.ham.p = ''; S.ui.ham.dr = (S.ui.ham.dr || []).filter(([d]) => d !== 'partner' && d !== 'manager'); if (['partner', 'manager'].includes(S.ui.ham.row)) S.ui.ham.row = 'kat'; if (['partner', 'manager'].includes(S.ui.ham.col)) S.ui.ham.col = 'fy'; }
  const H = S.ui.ham = Object.assign({kat: [], fy: '', slg: '', p: '', iso: '', sek: '', q: '', mk: true, row: 'kat', col: 'fy', val: 'n', view: degerVar() ? 'deger' : (S.credHam || []).length ? 'sayfa' : 'dash', dr: [], msort: 'won', sx: 0, sq: '', siso: ''}, S.ui.ham || {});
  const K = hamKayitlar(), L = hamFiltre(K), kats = [...KATLAR().map(c => c.ad), 'Genel'].filter(k => K.some(x => x.d.kat.includes(k)));
  const opts = b => [...new Set(K.flatMap(x => hamDeg(x, b)))].sort((p, q) => p.localeCompare(q, 'tr'));
  const sel = (k, b, lbl) => `<label>${lbl}<select data-ham="${k}"><option value="">Tümü</option>${opts(b).map(o => `<option ${H[k] === o ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
  const BF = HAM_BOYUT_F(), V = H.view;
  // 1) Görünümler: her biri hangi soruyu cevaplıyor
  const GORUNUM = [['sayfa', 'Excel sayfaları', 'Yüklediğim Excel\'de ne var? Sayfa sayfa, tüm satırlar.'], ['ksl', 'Kategori × Service line', 'Brand New Win, Recurring… hangi service line\'da, kaç kalem?'],
    ...(degerVar() ? [['deger', 'Değer & Pipeline', 'Açık fırsatlar ve kazanılan işler ne kadar; en büyükler hangileri?']] : []), ['dash', 'Dashboard', 'Genel tablo: FY, kategori, service line, sektör dağılımı.'],
    ['mus', 'Müşteri analizi', 'Hangi müşteriyle ne kadar çalışıyoruz; çapraz satış nerede?'], ['pivot', 'Çapraz tablo', 'İki boyutu kendim kesiştireyim (ör. Partner × FY).'], ['liste', 'Kayıtlar', 'Filtrelenmiş kayıtların tam listesi.']];
  const IPUCU = {sayfa: 'Üstteki sekmelerden Excel sayfasını seçin; başlığa tıklayınca sıralanır, arama kutusu tüm sütunlarda arar.', ksl: 'Satır = kategori, sütun = service line. Bir hücreye tıklayın; altta o kalemlerin listesi ve dağılımı açılır.',
    deger: 'Açık fırsatlar / kazanılan işler arasında geçin; iş büyüklüğü etiketleri ve sıralama ile süzün. Müşteri adına tıklayınca müşteri kartı açılır.', dash: 'Çubuklara ve sütunlara tıklayınca o değer filtre olarak eklenir; filtreler "Aktif filtreler" satırında görünür.',
    mus: 'Her satır bir müşteri. Sıralamayı seçin; müşteri adına tıklayınca tüm işleri, değeri ve yorumuyla müşteri kartı açılır.', pivot: 'Satır ve sütun boyutunu ve hücrede ne sayılacağını seçin; hücreye tıklayınca o kayıtlar Kayıtlar görünümünde açılır.', liste: 'Filtrelerin sonucu; Excel\'e aktar ile tamamını indirebilirsiniz.'};
  // 2) Filtreler: kategori etiketleri + açılır listeler + arama
  const kchips = kats.map(k => { const n = K.filter(x => x.d.kat.includes(k) && (!H.mk || x.r.tekrar !== 'kopya')).length; return `<span class="kchip ${H.kat.includes(k) ? 'on' : ''}" data-hamkat="${esc(k)}" title="Tıklayınca yalnızca bu kategori (birden fazla seçilebilir)"><i style="background:${HAM_RENK[k] || '#999'}"></i>${esc(k)} <b>${fmtN(n)}</b></span>`; }).join('');
  const aktif = [...H.kat.map(k => ['Kategori', k, `data-hamkat="${esc(k)}"`]), ...[['fy', 'FY'], ['slg', 'Service line'], ['p', 'Partner'], ['iso', 'ISO'], ['sek', 'Sektör']].filter(([k]) => H[k]).map(([k, l]) => [l, H[k], `data-hamfx="${k}"`]), ...(H.q ? [['Arama', H.q, 'data-hamfx="q"']] : []), ...H.dr.map(([d, v], i) => [BF[d] || d, v, `data-hdx="${i}"`])].filter((x, i, A) => A.findIndex(y => y[0] === x[0] && y[1] === x[1]) === i);
  const ust = `<h2>Ham Veri Analizi</h2><p class="sub">Credential Excel'indeki tüm kayıtlar (ISO kapsamı içinde ve dışında). Service line odağı burada uygulanmaz.</p>
  <div class="adim"><i>1</i>Ne görmek istiyorsunuz?</div>
  <div class="vgrid">${GORUNUM.map(([k, l, d]) => `<button class="vbtn ${V === k ? 'on' : ''}" data-hview="${k}"><b>${l}</b><span>${d}</span></button>`).join('')}</div>
  <div class="adim"><i>2</i>Filtreler <small>tüm görünümlere uygulanır</small></div>
  <div class="fbar"><div class="kchips">${kchips}</div>
   <div class="toolbar">${sel('fy', 'fy', 'FY')}${sel('slg', 'slg', 'Service line grubu')}${P() ? sel('p', 'partner', 'Partner') : ''}${sel('iso', 'iso', 'ISO eşleşmesi')}${sel('sek', 'eysek', 'EY sektörü')}
    ${degerVar() ? pbSec() : ''}<label>Ara (client / engagement)<input type="search" data-ham="q" value="${esc(H.q)}" placeholder="ara…"></label>
    <label class="small" style="flex-direction:row;align-items:center;gap:4px;align-self:flex-end" title="Aynı Engagement ID'nin birden fazla sayfada geçmesi gibi tekrarlar"><input type="checkbox" data-hamchk="mk" ${H.mk ? 'checked' : ''}> Olası mükerrerleri hariç tut</label></div>
   ${aktif.length ? `<div class="toolbar" style="margin-top:6px"><span class="small muted">Aktif filtreler:</span>${aktif.map(([l, v, a]) => `<span class="chip" ${a} style="background:var(--y2)" title="Kaldırmak için tıklayın">${esc(l)}: <b>${esc(v)}</b> ${IC.x}</span>`).join('')}<button class="b sm" data-hamtemiz="1">Tüm filtreleri temizle</button></div>` : ''}</div>
  <div class="sonuc"><span class="n1">${(GORUNUM.find(g => g[0] === V) || ['', ''])[1]} · ${fmtN(L.length)} kayıt · ${fmtN(new Set(L.map(x => keyName(x.r.client))).size)} müşteri</span><span class="ipucu">${IPUCU[V] || ''}</span><button class="b sm" data-act="hamExport">Excel'e aktar</button></div>`;
  let body = '';
  if (V === 'dash') {
    const won = L.filter(x => isKazanim(x.r)), opp = L.filter(x => !isKazanim(x.r) || x.r.oppIdi), mus = new Set(L.map(x => keyName(x.r.client))), isoM = new Set(L.filter(x => x.f).map(x => keyName(x.r.client)));
    const kapali = opp.filter(x => ['donustu', 'eski', 'acik'].includes(x.r.sonuc)), don = opp.filter(x => x.r.sonuc === 'donustu').length;
    const fys = [...new Set(L.map(x => x.r.fy).filter(Boolean))].sort(), ks = kats.filter(k => L.some(x => hamDeg(x, 'kat').includes(k)));
    body = `<div class="kpis"><div class="kpi hl"><div class="l">Kayıt</div><div class="v">${fmtN(L.length)}</div><div class="d">${fmtN(won.length)} kazanılmış iş</div></div>
     <div class="kpi"><div class="l">Müşteri</div><div class="v">${fmtN(mus.size)}</div><div class="d">${fmtN(isoM.size)} ISO firması · ${fmtN(mus.size - isoM.size)} ISO dışı</div></div>
     <div class="kpi"><div class="l">Fırsat</div><div class="v">${fmtN(opp.length)}</div><div class="d">dönüşüm ${kapali.length ? fmtPct(don / kapali.length) : '–'} · ${opp.filter(x => x.r.sonuc === 'acik').length} açık</div></div>
     <div class="kpi"><div class="l">Yıllık tekrar</div><div class="v">${fmtN(L.filter(x => x.r.tekrar === 'yillik').length)}</div><div class="d">${fmtN(L.filter(x => x.r.tekrar === 'ilk').length)} yeni iş</div></div>
     <div class="kpi"><div class="l">FY aralığı</div><div class="v" style="font-size:16px">${fys.length ? 'FY' + String(fys[0]).slice(2) + '–' + String(fys[fys.length - 1]).slice(2) : '–'}</div><div class="d">${fys.length} yıl</div></div></div>
    <div class="card"><h3>FY × kategori <small>sütuna tıklayınca o FY filtrelenir</small></h3>${stackCols(fys.map(f => 'FY' + String(f).slice(2)), ks.map(k => ({n: k, v: fys.map(f => L.filter(x => x.r.fy === f && hamDeg(x, 'kat').includes(k)).length), c: HAM_RENK[k] || '#999'})), 'fy', {h: 190})}</div>
    <div class="grid3" style="margin-top:12px">
     <div class="card"><h3>Kategori</h3>${barList(sayac(L, x => hamDeg(x, 'kat')).map(([l, v]) => ({l, v, c: HAM_RENK[l]})), 'kat', {pct: true, tot: L.length})}</div>
     <div class="card"><h3>Service line grubu</h3>${barList(sayac(L, x => x.d.slg).map(([l, v]) => ({l, v, c: (HIZMET.serviceLines[l] || {}).renk === '#FFE600' ? '#C9B800' : (HIZMET.serviceLines[l] || {}).renk})), 'slg', {pct: true})}</div>
     <div class="card"><h3>ISO eşleşmesi</h3>${barList(sayac(L, x => x.d.iso).map(([l, v]) => ({l, v, c: l === 'ISO firması' ? '#168A52' : '#9FA0AD'})), 'iso', {pct: true})}</div>
     <div class="card"><h3>Sub SL / SMU <small>ilk 12</small></h3>${barList(sayac(L, x => x.d.ssl).slice(0, 12).map(([l, v]) => ({l, v})), 'ssl')}</div>
     <div class="card"><h3>Hizmet (katalog) <small>ilk 12</small></h3>${barList(sayac(L, x => x.d.hizmet).filter(([l]) => l !== '(eşleşmedi)').slice(0, 12).map(([l, v]) => ({l, v, c: '#2457A6'})), 'hizmet')}</div>
     <div class="card"><h3>EY sektörü (ISO firmaları)</h3>${barList(sayac(L.filter(x => x.f), x => x.d.eysek).map(([l, v]) => ({l, v, c: sekRenk(l)})), 'eysek')}</div>
     <div class="card"><h3>Client sector <small>ISO içi + dışı · ilk 12</small></h3>${barList(sayac(L, x => x.d.sector).slice(0, 12).map(([l, v]) => ({l, v, c: '#747480'})), 'sector')}</div>
     <div class="card"><h3>En çok iş yapılan müşteriler <small>ilk 12 · tıklayınca müşteri kartı</small></h3><div class="blist">${(() => { const m = sayac(L, x => keyName(x.r.client)).slice(0, 12), mx = Math.max(1, ...m.map(z => z[1])); return m.map(([k, v]) => { const c = S.clients.find(z => z.key === k); return `<div class="bl click" data-client="${esc(k)}"><span class="bl-l">${esc(c ? c.name : k)}</span><span class="bl-b"><i style="width:${(v / mx * 100).toFixed(1)}%;background:#161D23"></i></span><span class="bl-v">${v}</span></div>`; }).join(''); })()}</div></div>
     <div class="card"><h3>Fırsat sonucu</h3>${barList(sayac(opp, x => SONUC[x.r.sonuc] || '(yok)').map(([l, v]) => ({l, v, k: l, c: l.startsWith('Kazan') ? '#168A52' : l === 'Açık' ? '#FF9831' : '#9FA0AD'})), 'sonuc', {pct: true})}</div>
     ${P() ? `<div class="card"><h3>Partner <small>ilk 12</small></h3>${barList(sayac(L, x => x.d.partner).slice(0, 12).map(([l, v]) => ({l, v})), 'partner')}</div>` : ''}
    </div>${hamDegerBolumu(L)}`;
  } else if (V === 'ksl') {
    body = hamKslGorunumu(H, L);
  } else if (V === 'deger') {
    body = hamDegerGorunumu(H, L);
  } else if (V === 'sayfa') {
    body = hamSayfaGorunumu(H);
  } else if (V === 'mus') {
    const grp = new Map(); for (const x of L) { const k = keyName(x.r.client); if (!grp.has(k)) grp.set(k, x); }
    let rows = [...grp.keys()].map(k => S.clients.find(c => c.key === k)).filter(Boolean).map(musteriOzet);
    const so = {won: (p, q) => q.won.length - p.won.length, opp: (p, q) => q.acik - p.acik || q.opp.length - p.opp.length, son: (p, q) => (q.last || 0) - (p.last || 0), ad: (p, q) => p.c.name.localeCompare(q.c.name, 'tr'), sl: (p, q) => p.sls.length - q.sls.length || q.won.length - p.won.length, deger: (p, q) => q.vWon - p.vWon, pipe: (p, q) => q.vOpen - p.vOpen}[H.msort] || ((p, q) => 0);
    rows.sort(so);
    const dsay = sayac(rows, o => o.durum);
    body = `<div class="toolbar"><label>Sırala<select data-ham="msort">${[['won', 'Kazanılmış iş (çok → az)'], ['opp', 'Açık fırsat'], ['son', 'Son FY (yeni → eski)'], ['sl', 'En az service line (çapraz satış)'], ...(degerVar() ? [['deger', 'Kazanılan değer'], ['pipe', 'Açık pipeline değeri']] : []), ['ad', 'Ad']].map(([k, l]) => `<option value="${k}" ${H.msort === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      ${degerVar() ? pbSec() : ''}<span class="small muted" style="align-self:flex-end">${degerVar() ? 'Toplam kazanılan ' + fmtPara(sum(rows.map(o => o.vWon))) + ' · açık pipeline ' + fmtPara(sum(rows.map(o => o.vOpen))) + ' · ' : ''}${rows.length} müşteri · ${dsay.map(([k, n]) => `${k}: ${n}`).join(' · ')} — satıra tıklayınca müşteri kartı ve otomatik yorum açılır</span></div>
     <div class="scroll" style="max-height:640px"><table class="t"><thead><tr><th>Müşteri</th><th>ISO</th><th>Durum</th><th class="n">Kazanılmış</th><th class="n">Yeni kazanım</th><th class="n">Yıllık tekrar</th><th class="n">Açık fırsat</th>${degerVar() ? '<th class="n">Kazanılan değer</th><th class="n">Açık pipeline</th><th>Yaklaşan / gecikmiş</th>' : ''}<th>FY</th><th>Service line</th><th>Çalışılmayan SL</th></tr></thead><tbody>
     ${rows.slice(0, 600).map(o => `<tr class="click" data-client="${esc(o.c.key)}"><td><b>${esc(o.c.name)}</b><div class="src">${esc([...o.c.sectors].join(', '))}</div></td><td>${o.f ? `<a href="#" data-fid="${o.f.id}" class="small">${esc(o.f.il || 'ISO')}</a>` : '<span class="muted small">ISO dışı</span>'}</td>
       <td><span class="pill ${o.durum === 'Aktif' ? 'p-akt' : o.durum === 'Uyuyan' ? 'p-red' : 'p-ins'}">${o.durum}</span></td><td class="n">${o.won.length}</td><td class="n">${o.yeni || ''}</td><td class="n">${o.tekrar || ''}</td><td class="n">${o.acik || ''}</td>${degerVar() ? `<td class="n">${o.vWon ? fmtPara(o.vWon) : ''}</td><td class="n">${o.vOpen ? fmtPara(o.vOpen) : ''}</td><td class="small">${o.yaklasan.length ? `<span class="pill p-ins">${o.yaklasan.length} yaklaşan</span> ` : ''}${o.geciken.length ? `<span class="pill p-red">${o.geciken.length} gecikmiş</span>` : ''}</td>` : ''}<td class="small">${o.fys.length ? 'FY' + String(o.fys[0]).slice(2) + '–' + String(o.last).slice(2) : '–'}</td><td class="small">${esc(o.sls.join(', '))}</td><td class="small muted">${o.won.length ? esc(SLS().filter(k => !o.sls.includes(k)).join(', ')) : ''}</td></tr>`).join('')}</tbody></table></div>${rows.length > 600 ? '<p class="src">İlk 600 müşteri; tamamı Excel\'de.</p>' : ''}`;
  } else if (V === 'pivot') {
    const PF = H.val === 'deger' ? VF : fmtN, Pv = hamPivot(L, H.row, H.col, H.val), ck = Pv.ck.slice(0, 16), rk = Pv.rk.slice(0, 50), mx = Math.max(1, ...rk.flatMap(r => ck.map(c => Pv.get(r, c))));
    body = `<div class="card"><div class="toolbar"><label>Satır<select data-ham="row">${Object.entries(BF).map(([k, l]) => `<option value="${k}" ${H.row === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
     <label>Sütun<select data-ham="col">${Object.entries(BF).map(([k, l]) => `<option value="${k}" ${H.col === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
     <label>Değer<select data-ham="val"><option value="n" ${H.val === 'n' ? 'selected' : ''}>Kayıt sayısı</option><option value="musteri" ${H.val === 'musteri' ? 'selected' : ''}>Farklı müşteri sayısı</option>${degerVar() ? `<option value="deger" ${H.val === 'deger' ? 'selected' : ''}>Contracted value (${PB()})</option>` : ''}</select></label>
     <span class="small muted" style="align-self:flex-end">Hücreye tıklayınca o kayıtlar listelenir; satır/sütun başlığına tıklayınca filtrelenir.</span></div>
    <div class="scroll" style="max-height:560px"><table class="t"><thead><tr><th>${esc(BF[H.row])} ╲ ${esc(BF[H.col])}</th>${ck.map(c => `<th class="n click" ${hdAttr([[H.col, c]])}>${esc(c)}</th>`).join('')}${Pv.ck.length > ck.length ? '<th class="n">…</th>' : ''}<th class="n">Toplam</th></tr></thead><tbody>
    ${rk.map(r => `<tr><td class="click" ${hdAttr([[H.row, r]])}><b>${esc(r)}</b></td>${ck.map(c => { const v = Pv.get(r, c); return `<td class="n ${v ? 'click' : ''}" ${v ? hdAttr([[H.row, r], [H.col, c]], 'liste') : ''} style="${v ? `background:rgba(255,230,0,${(0.12 + 0.75 * v / mx).toFixed(2)})` : ''}">${v ? PF(v) : ''}</td>`; }).join('')}${Pv.ck.length > ck.length ? '<td></td>' : ''}<td class="n click" ${hdAttr([[H.row, r]], 'liste')}><b>${PF(Pv.rt(r))}</b></td></tr>`).join('')}
    <tr><td><b>Toplam</b></td>${ck.map(c => `<td class="n"><b>${PF(Pv.ct(c))}</b></td>`).join('')}${Pv.ck.length > ck.length ? '<td></td>' : ''}<td class="n"><b>${PF(Pv.tt)}</b></td></tr></tbody></table></div>
    <p class="src">${rk.length < Pv.rk.length ? `İlk ${rk.length} satır (toplam ${Pv.rk.length}). ` : ''}${ck.length < Pv.ck.length ? `İlk ${ck.length} sütun. ` : ''}Bir kayıt birden fazla kategoriye/hizmete düşebilir; her birinde sayılır, "Toplam" kaydı bir kez sayar.</p></div>`;
  } else {
    body = `<div class="card"><h3>Kayıtlar <small>${fmtN(L.length)}${L.length > 500 ? ' · ilk 500 (tamamı Excel\'de)' : ''} · müşteri adına tıklayınca müşteri kartı açılır</small></h3><div class="scroll" style="max-height:620px"><table class="t"><thead><tr><th>FY</th><th>Kategori</th><th>Client</th><th>Engagement</th><th>Service line</th><th>Sub SL / SMU</th>${pc('<th>Partner</th><th>Manager</th>')}<th>Durum tarihi</th>${degerVar() ? '<th>Eff close</th><th class="n">Contracted value</th>' : ''}<th>ISO firması</th><th>Tekrar / sonuç</th><th>Kaynak</th></tr></thead><tbody>
    ${L.slice().sort((p, q) => (q.r.fy || 0) - (p.r.fy || 0)).slice(0, 500).map(x => `<tr><td>${x.r.fy || '–'}</td><td>${x.d.kat.map(katPill).join(' ')}</td><td class="click" data-client="${esc(keyName(x.r.client))}"><a href="#">${esc(x.r.client)}</a>${x.r.account ? `<div class="src">${esc(x.r.account)}</div>` : ''}</td><td>${esc(x.r.ename)}<div class="src">${esc(x.r.eid || '')}</div></td><td class="small">${esc(x.r.sl)}</td><td class="small">${esc(x.r.ssl)}</td>${pc(`<td class="small">${esc(x.r.partner)}</td><td class="small">${esc(x.r.manager)}</td>`)}<td class="small">${esc(x.r.statusDate || '')}</td>${degerVar() ? `<td class="small">${esc(x.r.closeDate ? x.r.closeDate.split('-').reverse().join('.') : '')}</td><td class="n">${x.r.value != null ? fmtPara(x.r.value) : ''}</td>` : ''}<td class="small">${x.f ? `<a href="#" data-fid="${x.fid}">${esc(x.f.name)}</a><div class="src">${esc(x.f.il || '')} · ${esc(x.f.eySek)}</div>` : `<span class="muted">${esc(x.d.iso)}</span>`}</td><td class="small">${esc(x.r.tekrar === 'firsat' ? (SONUC[x.r.sonuc] || '') : (TEKRAR[x.r.tekrar] || ''))}</td><td class="src">${esc(x.r.src)}</td></tr>`).join('')}</tbody></table></div></div>`;
  }
  $('#view').innerHTML = ust + body;
}
