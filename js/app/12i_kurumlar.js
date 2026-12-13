/* Mid Market Tool — 12i_kurumlar.js
   KURUM KATMANI: İSO listelerinde olmayan kuruluşlar (oteller, hastaneler, özel üniversiteler, hizmet ihracatçıları,
   ticaret/sanayi odası üyeleri vb.). Excel ile yüklenir (ileride veri toplayıcı da aynı biçimde yazar), bu bilgisayarda saklanır.
   İL GÖRÜNÜMÜ: seçilen ildeki tüm olasılıklar (İSO sanayi firmaları + kurum katmanı) tek listede; tür, oda ve oda türüne göre süzülür. */
'use strict';

const KR_TURLER = ['Otel / konaklama', 'Seyahat / tur operatörü', 'Hastane / sağlık', 'Özel üniversite / eğitim', 'Bilişim / yazılım', 'Lojistik / taşımacılık', 'Ticaret / perakende', 'İnşaat / müteahhitlik', 'Enerji / altyapı hizmeti',
  'Finans / sigorta', 'Holding / yatırım', 'Hizmet ihracatçısı', 'Diğer hizmet', 'Sanayi (İSO dışı)', 'Ticaret odası üyesi', 'Sanayi odası üyesi', 'Diğer'];
const KR_SUT = { // Excel başlığı (sadeleştirilmiş) → alan
  tur: ['tur', 'kurumturu', 'tip', 'kategori'], ad: ['kurumadi', 'firmaadi', 'unvan', 'ad', 'kurulusadi', 'isletmeadi', 'tesisadi'],
  il: ['il', 'sehir'], ilce: ['ilce'], oda: ['baglioldugoda', 'baglioda', 'oda', 'odaadi', 'uyeoldugoda'], calisan: ['calisan', 'calisansayisi', 'personel', 'personelsayisi'],
  ciro: ['ciro', 'cirotl', 'netsatistl', 'netsatis', 'gelirtl'], ihr: ['hizmetihracatiusd', 'ihracatusd', 'ihracat', 'hizmetihracati'],
  kapasite: ['kapasite', 'yatak', 'yataksayisi', 'odasayisi', 'ogrencisayisi'], web: ['web', 'webadresi', 'internetadresi'], kaynak: ['kaynak', 'liste'], yil: ['yil', 'veriyili', 'donem'],
  sektor: ['sektor', 'faaliyetalani', 'sektoru', 'alan'], sira: ['sira', 'siralama', 'rank'], ciroOnceki: ['oncekiyilciro', 'ciroonceki', 'oncekiyilnetsatis', 'gecenyilciro'],
  favok: ['favok', 'favoktl', 'ebitda'], kar: ['kar', 'vergioncesikar', 'vergioncesikartl', 'vok'], net_kar: ['netkar', 'netkartl', 'donemnetkari', 'donemkari'], esas_faaliyet_kari: ['esasfaaliyetkari', 'faaliyetkari', 'ebit'], aktif: ['aktif', 'aktiftoplami', 'toplamvarlik', 'toplamaktif'],
  ozkaynak: ['ozkaynak', 'ozkaynaklar', 'ozsermaye'], vkn: ['vkn', 'vergino', 'vergikimlikno'], kod: ['borsakodu', 'kod', 'hisse']
};
// Kaydın yıllık finansalları: kayit.yillar[yıl] = {ciro, calisan, ihr, favok, kar, aktif, ozkaynak, sira, kaynak}
const KR_FIN = ['ciro', 'calisan', 'ihr', 'favok', 'esas_faaliyet_kari', 'kar', 'net_kar', 'aktif', 'ozkaynak', 'sira', 'kapasite'];
const KR = {list: [], dosyalar: []};
const odaTuru = o => { const s = String(o || ''); if (!s) return 'Bilinmiyor'; if (s === 'Kamu') return 'Kamu';
  if (/ticaret ve sanayi odas/i.test(s)) return 'Ticaret ve sanayi odası'; if (/sanayi odas/i.test(s)) return 'Sanayi odası'; if (/ticaret odas/i.test(s)) return 'Ticaret odası'; return 'Diğer'; };
const ODA_TURLERI = ['Sanayi odası', 'Ticaret ve sanayi odası', 'Ticaret odası', 'Kamu'];
async function krYukle() { KR.list = (await IDB.get('kurumlar')) || []; KR.dosyalar = (await IDB.get('kurumDosyalar')) || []; }
async function krKaydet() { await IDB.set('kurumlar', KR.list); await IDB.set('kurumDosyalar', KR.dosyalar); }

async function krDosyaOku(file, varsayilanTur, varsayilanKaynak) {
  const wb = XLSX.read(await file.arrayBuffer(), {type: 'array'}); const out = [];
  for (const sn of wb.SheetNames) {
    const aoa = XLSX.utils.sheet_to_json(wb.Sheets[sn], {header: 1, raw: true, defval: null});
    const hi = aoa.findIndex(r => r && r.some(c => KR_SUT.ad.includes(keyName(c)))); if (hi < 0) continue;
    const map = aoa[hi].map(c => { const k = keyName(c); for (const [f, al] of Object.entries(KR_SUT)) if (al.includes(k)) return f; return null; });
    for (let i = hi + 1; i < aoa.length; i++) { const a = aoa[i]; if (!a) continue; const o = {}; map.forEach((f, j) => { if (f && a[j] != null && a[j] !== '') o[f] = a[j]; });
      if (!o.ad) continue;
      const il = o.il ? (ilFromText(o.il) || String(o.il).trim()) : (o.oda ? ilFromOda(o.oda) : null);
      const tur = KR_TURLER.find(t => trl(t).startsWith(trl(String(o.tur || '')).slice(0, 4)) && o.tur) || varsayilanTur;
      const yil = numv(o.yil) || (typeof S !== 'undefined' && S.years ? Math.max(...S.years.filter(y => y < 2100)) : null);
      const rec = {id: 'K' + keyName(o.ad).slice(0, 40) + '-' + keyName(il || ''), tur: o.tur ? tur : (typeof hzTurTahmin === 'function' ? hzTurTahmin(o.ad, o.sektor) || varsayilanTur : varsayilanTur), ad: String(o.ad).trim(), il, ilce: o.ilce ? String(o.ilce).trim() : null, oda: o.oda ? String(o.oda).trim() : null,
        calisan: numv(o.calisan), ciro: numv(o.ciro), ihr: numv(o.ihr), kapasite: numv(o.kapasite), favok: numv(o.favok), kar: numv(o.kar), net_kar: numv(o.net_kar), esas_faaliyet_kari: numv(o.esas_faaliyet_kari), aktif: numv(o.aktif), ozkaynak: numv(o.ozkaynak), sira: numv(o.sira),
        sektor: o.sektor ? String(o.sektor).trim() : null, vkn: o.vkn ? String(o.vkn).trim() : null, kod: o.kod ? String(o.kod).trim() : null, web: o.web ? String(o.web) : null, yil,
        kaynak: o.kaynak ? String(o.kaynak) : (varsayilanKaynak || file.name.replace(/\.(xlsx|xls|csv)$/i, '')), dosya: file.name};
      rec.yillar = {}; if (yil) { rec.yillar[yil] = {kaynak: rec.kaynak}; for (const k of KR_FIN) if (rec[k] != null) rec.yillar[yil][k] = rec[k];
        const co = numv(o.ciroOnceki); if (co != null) rec.yillar[yil - 1] = {ciro: co, kaynak: rec.kaynak}; }
      out.push(rec); }
  }
  if (!out.length) throw new Error('Dosyada "Kurum adı" (veya Firma adı / Unvan / Tesis adı) başlıklı bir sütun bulunamadı.');
  const yeni = new Map(KR.list.map(k => [k.id, k]));
  for (const k of out) { const e = yeni.get(k.id); if (!e) { yeni.set(k.id, k); continue; }
    const yl = Object.assign({}, e.yillar || {}); for (const [y, v] of Object.entries(k.yillar)) yl[y] = Object.assign(yl[y] || {}, v);
    const sonY = Math.max(...Object.keys(yl).map(Number)); Object.assign(e, k, {yillar: yl});
    // üst düzey alanlar en son yılı yansıtsın
    if (yl[sonY]) for (const f of KR_FIN) e[f] = yl[sonY][f] ?? (k.yil === sonY ? k[f] : e[f]); e.yil = sonY; }
  KR.list = [...yeni.values()]; KR.dosyalar = KR.dosyalar.filter(d => d.ad !== file.name).concat([{ad: file.name, n: out.length, tur: varsayilanTur, at: new Date().toISOString()}]);
  await krKaydet(); return out.length;
}
function krSablonIndir() {
  const ws = XLSX.utils.aoa_to_sheet([['Tür', 'Kurum adı', 'İl', 'İlçe', 'Bağlı oda', 'Çalışan', 'Ciro (TL)', 'Hizmet ihracatı (USD)', 'Kapasite', 'Web', 'Kaynak', 'Yıl'],
    ['Otel / konaklama', 'Örnek Otel A.Ş.', 'Antalya', 'Manavgat', 'Antalya Ticaret ve Sanayi Odası', 420, null, null, 850, 'www.ornek.com', 'KTB belgeli tesis listesi', 2025]]);
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Kurumlar'); XLSX.writeFile(wb, 'Mid_Market_kurum_sablonu.xlsx');
}

// İl görünümü için tek tip kayıt listesi (İSO + kurumlar)
function ilKayitlari() {
  const y = S.ui.year, L = [];
  for (const f of S.firms.values()) { const r = f.by[y]; if (!r || r.l === 2 || !inList(r) || isHaric(f.id)) continue;
    L.push({fid: f.id, tur: 'Sanayi (İSO ' + (r.l === 0 ? '500' : 'İkinci 500') + ')', ad: f.name, il: f.il, ilce: f.ilce, oda: f.oda, calisan: r.emp, ciro: r.ns, ihr: r.ihr != null ? r.ihr * 1e3 : null, kaynak: 'İSO ' + y}); }
  for (const k of KR.list) if (!k._isoFid) L.push({kid: k.id, tur: k.tur, ad: k.ad, il: k.il, ilce: k.ilce, oda: k.oda, calisan: k.calisan, ciro: k.ciro, ihr: k.ihr, kapasite: k.kapasite, kaynak: k.kaynak});
  return L;
}

const KR_RENK = {'Sanayi (İSO 500)': '#23232C', 'Sanayi (İSO İkinci 500)': '#6B6B78', 'Otel / konaklama': '#2457A6', 'Seyahat / tur operatörü': '#5B86C9', 'Hastane / sağlık': '#147A4A', 'Özel üniversite / eğitim': '#7A4FB5',
  'Hizmet ihracatçısı': '#C27C0E', 'Ticaret odası üyesi': '#0F6E8C', 'Sanayi odası üyesi': '#8C5A3C', 'Diğer': '#A3A3B0'};
const krRenk = t => KR_RENK[t] || '#A3A3B0';
const odaKisa = o => String(o || '').replace(' Ticaret ve Sanayi Odası', ' TSO').replace(' Sanayi Odası', ' SO').replace(' Ticaret Odası', ' TO');
function renderIlGorunumu() {
  const U = S.ui.ilg || (S.ui.ilg = {il: '', tur: [], oda: '', odaTur: [], q: ''});
  const tum = ilKayitlari(), iller = [...new Set(tum.map(x => x.il).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
  const ilde = tum.filter(x => !U.il || x.il === U.il);
  const q = trl(U.q || '');
  const L = ilde.filter(x => (!U.tur.length || U.tur.includes(x.tur)) && (!U.oda || x.oda === U.oda) && (!U.odaTur.length || U.odaTur.includes(odaTuru(x.oda))) && (!q || trl(x.ad).includes(q)))
    .sort((a, b) => (b.ciro || 0) - (a.ciro || 0) || (b.calisan || 0) - (a.calisan || 0) || a.ad.localeCompare(b.ad, 'tr'));
  // tür dağılımı (seçili ildeki tümü; tıklayınca süzer)
  const turSay = {}; for (const x of ilde) turSay[x.tur] = (turSay[x.tur] || 0) + 1;
  const turler = Object.entries(turSay).sort((a, b) => b[1] - a[1]), top = ilde.length || 1;
  const odaSay = {}; for (const x of ilde.filter(x => (!U.tur.length || U.tur.includes(x.tur)))) if (x.oda) odaSay[x.oda] = (odaSay[x.oda] || 0) + 1;
  const odalar = Object.entries(odaSay).sort((a, b) => b[1] - a[1]), omx = Math.max(1, ...odalar.map(o => o[1]));
  const sanayi = ilde.filter(x => x.fid), kurum = ilde.filter(x => x.kid);
  const sekOf = x => x.fid ? (S.firms.get(x.fid) || {}).eySek : (S.gor.sekSis === 'tq' ? (TQ_SEKTOR.kurumTur[x.tur] || '') : '');
  const filtreVar = U.tur.length || U.oda || U.odaTur.length || U.q;
  $('#view').innerHTML = `<div class="page-head"><div><h2>İl görünümü</h2><p class="sub">Bir ildeki tüm olasılıklar: İSO sanayi firmaları ve yüklediğiniz oteller, hastaneler, üniversiteler, hizmet ihracatçıları, oda üyeleri.</p></div>
    <div class="row"><button class="b" data-krsablon>Şablon indir</button><button class="b pri" data-krekle>Kurum listesi yükle</button></div></div>
  <div class="ilg-ust">
    <label class="ilg-il"><span>İl</span><select data-ilg="il"><option value="">Tüm Türkiye</option>${iller.map(i => `<option ${i === U.il ? 'selected' : ''}>${esc(i)}</option>`).join('')}</select></label>
    <div class="ilg-kpi"><b>${fmtN(ilde.length)}</b><span>kayıt</span></div>
    <div class="ilg-kpi"><b>${fmtN(sanayi.length)}</b><span>İSO sanayi firması</span></div>
    <div class="ilg-kpi"><b>${fmtN(kurum.length)}</b><span>diğer kurum</span></div>
    <div class="ilg-kpi"><b>${fmtN(sum(ilde.map(x => x.calisan)))}</b><span>çalışan (açıklayanlar)</span></div>
    ${(() => { const iller2 = U.il ? [U.il] : Object.keys((ktbVeri() || {}).iller || {}); const t = iller2.map(ktbIl).filter(x => x && x.tesis > 0); return t.length ? `<div class="ilg-kpi" title="Kültür ve Turizm Bakanlığı belgeli konaklama tesisleri (işletme + yatırım + basit konaklama belgeli)"><b>${fmtN(sum(t.map(x => x.tesis)))}</b><span>belgeli konaklama tesisi · ${fmtN(sum(t.map(x => x.oda)))} oda</span></div>` : ''; })()}
  </div>
  <div class="ilg-grid">
    <section class="card">
      <h3>Türlere göre <small>tıklayınca süzer</small></h3>
      <div class="ilg-bar" role="list">${turler.map(([t, n]) => `<button role="listitem" class="ilg-seg ${U.tur.length && !U.tur.includes(t) ? 'soluk' : ''}" style="flex:${n};background:${krRenk(t)}" data-ilgtur="${esc(t)}" title="${esc(t)}: ${fmtN(n)}"></button>`).join('')}</div>
      <div class="ilg-lej">${turler.map(([t, n]) => `<button class="ilg-lj ${U.tur.includes(t) ? 'on' : ''}" data-ilgtur="${esc(t)}"><i style="background:${krRenk(t)}"></i>${esc(t)} <b>${fmtN(n)}</b> <span>${fmtPct(n / top)}</span></button>`).join('')}</div>
      ${kurum.length ? '' : `<p class="ilg-ipucu">Yalnızca İSO sanayi firmaları var. Otel, hastane, üniversite, hizmet ihracatçısı veya oda üyesi listelerini <b>Kurum listesi yükle</b> ile ekleyin.</p>`}
      <div class="ilg-odatur"><span class="tn-ad">Oda türü</span><div class="seg">${[['', 'Tümü'], ...ODA_TURLERI.map(t => [t, t])].map(([v, l]) => `<button class="${(v === '' ? !U.odaTur.length : U.odaTur.includes(v)) ? 'on' : ''}" data-ilgodatur="${esc(v)}">${esc(l)}</button>`).join('')}</div></div>
    </section>
    <section class="card">
      <h3>Bağlı odalar <small>${U.il ? esc(U.il) : 'Türkiye'} · tıklayınca süzer</small></h3>
      <div class="ilg-odalar">${odalar.slice(0, 10).map(([o, n]) => `<button class="ilg-oda ${U.oda === o ? 'on' : ''}" data-ilgoda="${esc(o)}"><span class="ilg-oda-ad">${esc(odaKisa(o))}</span><span class="ilg-oda-b"><i style="width:${(n / omx * 100).toFixed(1)}%"></i></span><b>${fmtN(n)}</b></button>`).join('') || '<p class="muted">Oda bilgisi yok.</p>'}</div>
      ${odalar.length > 10 ? `<label class="ilg-tumoda">Diğer odalar<select data-ilg="oda"><option value="">Tümü</option>${odalar.map(([o]) => `<option ${o === U.oda ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>` : ''}
    </section>
  </div>
  <div class="ilg-liste-ust"><div><b>${fmtN(L.length)}</b> kayıt${filtreVar ? ` <button class="b sm" data-ilgtemiz>Filtreleri temizle</button>` : ''}</div><input type="search" data-ilg="q" value="${esc(U.q || '')}" placeholder="Kurum ara…" aria-label="Kurum ara"></div>
  <div class="scroll" style="max-height:680px"><table class="t ilg-t"><thead><tr><th>Kurum</th><th>İlçe</th><th>Bağlı oda</th><th>${sekSisAd()}</th><th class="n">Çalışan</th><th class="n">Ciro</th><th class="n">İhracat</th></tr></thead><tbody>
  ${L.slice(0, 1500).map(x => `<tr class="${x.fid ? 'click' : ''}" ${x.fid ? `data-fid="${esc(x.fid)}"` : ''}><td><div class="ilg-ad">${esc(x.ad)}</div><div class="ilg-tur"><i style="background:${krRenk(x.tur)}"></i>${esc(x.tur)} · <span>${esc(x.kaynak || '')}</span></div></td><td>${esc(x.ilce || (U.il ? '–' : x.il || '–'))}${!U.il && x.ilce ? `<div class="src">${esc(x.il || '')}</div>` : ''}</td><td>${x.oda ? esc(odaKisa(x.oda)) : '<span class="muted">–</span>'}</td><td class="small">${esc(sekOf(x) || '–')}</td><td class="n">${fmtN(x.calisan)}</td><td class="n">${fmtTL(x.ciro)}</td><td class="n">${x.ihr == null ? '–' : fmtUSD(x.ihr / 1e3)}</td></tr>`).join('')}
  </tbody></table></div>
  ${KR.dosyalar.length ? `<details class="card ilg-dosyalar"><summary><b>Yüklenen kurum listeleri</b> <span class="muted">${KR.dosyalar.length} dosya</span></summary><table class="t"><thead><tr><th>Dosya</th><th>Varsayılan tür</th><th class="n">Kayıt</th><th>Yüklenme</th><th></th></tr></thead><tbody>${KR.dosyalar.map(d => `<tr><td>${esc(d.ad)}</td><td>${esc(d.tur)}</td><td class="n">${fmtN(d.n)}</td><td>${esc(d.at.slice(0, 10))}</td><td><button class="b sm no" data-krsil="${esc(d.ad)}">Sil</button></td></tr>`).join('')}</tbody></table></details>` : ''}
  <input type="file" id="fKurum" accept=".xlsx,.xls,.csv" hidden>`;
}
function krYukleModal() {
  $('#mbody').innerHTML = `<h2>Kurum / firma listesi yükle</h2><p class="sub">Excel veya CSV: otel, hastane, üniversite listeleri ya da Fortune 500 Türkiye, Capital 500, Bilişim 500, HİB, KAP finansalları gibi firma listeleri. "Kurum adı / Firma adı / Unvan" sütunu zorunlu; İl, Sektör, Yıl, Ciro (TL), Önceki yıl ciro, Çalışan, FAVÖK, Net kâr, Aktif, Özkaynak, Hizmet ihracatı (USD), Kapasite, Kaynak varsa okunur. İSO'da zaten olan firmalar otomatik eşleşir ve çift sayılmaz; diğerleri firma listelerine eklenir. "Tür" sütunu yoksa sektörden tahmin edilir, edilemezse aşağıdaki tür kullanılır.</p>
    <div class="toolbar"><label>Kaynak<select id="krKaynak"><option value="">Dosya adı</option>${['Fortune 500 Türkiye', 'Capital 500', 'Bilişim 500', 'HİB hizmet ihracatçıları', 'KAP finansalları', 'KTB belgeli tesisler', 'YÖK vakıf üniversiteleri', 'Sağlık Bakanlığı özel hastaneler', 'Oda üye listesi'].map(t => `<option>${esc(t)}</option>`).join('')}</select></label><label>Tür (sütun yoksa, tahmin edilemezse)<select id="krTur">${KR_TURLER.map(t => `<option ${t === 'Diğer hizmet' ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label><button class="b pri" data-krsec>Dosya seç</button></div>`;
  $('#modal').style.display = 'flex';
}

document.addEventListener('click', async e => {
  const q = s => e.target.closest(s); let el;
  if (q('[data-krsablon]')) { krSablonIndir(); return; }
  if (q('[data-krekle]')) { krYukleModal(); return; }
  if (q('[data-krsec]')) { const tur = $('#krTur').value, kay = $('#krKaynak').value, inp = $('#fKurum') || Object.assign(document.body.appendChild(document.createElement('input')), {type: 'file', id: 'fKurum', hidden: true}); inp.value = ''; inp.onchange = async () => { try { const n = await krDosyaOku(inp.files[0], tur, kay); $('#modal').style.display = 'none'; modelYenile(); toast(`${fmtN(n)} kayıt yüklendi.`); } catch (err) { toast('Yüklenemedi: ' + err.message, 6000); } }; inp.click(); return; }
  if ((el = q('[data-ilgtur]'))) { const U = S.ui.ilg, t = el.dataset.ilgtur; U.tur = U.tur.includes(t) ? U.tur.filter(x => x !== t) : [...U.tur, t]; render(); return; }
  if ((el = q('[data-ilgoda]'))) { const U = S.ui.ilg; U.oda = U.oda === el.dataset.ilgoda ? '' : el.dataset.ilgoda; render(); return; }
  if ((el = q('[data-ilgodatur]'))) { const U = S.ui.ilg, v = el.dataset.ilgodatur; U.odaTur = !v ? [] : U.odaTur.includes(v) ? U.odaTur.filter(x => x !== v) : [...U.odaTur, v]; render(); return; }
  if (q('[data-ilgtemiz]')) { Object.assign(S.ui.ilg, {tur: [], oda: '', odaTur: [], q: ''}); render(); return; }
  if ((el = q('[data-krsil]'))) { const ad = el.dataset.krsil; if (!confirm(`"${ad}" dosyasından yüklenen kurumlar silinsin mi?`)) return; KR.list = KR.list.filter(k => k.dosya !== ad); KR.dosyalar = KR.dosyalar.filter(d => d.ad !== ad); await krKaydet(); modelYenile(); toast('Silindi.'); return; }
});
document.addEventListener('change', e => {
  const el = e.target; if (!S.ui.ilg) return;
  if (el.dataset.ilg) { S.ui.ilg[el.dataset.ilg] = el.value; if (el.dataset.ilg === 'il') S.ui.ilg.oda = ''; render(); return; }
  if (el.dataset.ilgc) { const a = el.dataset.ilgc; S.ui.ilg[a] = el.checked ? [...new Set([...S.ui.ilg[a], el.value])] : S.ui.ilg[a].filter(x => x !== el.value); render(); return; }
});
let ilgT; document.addEventListener('input', e => { if (e.target.dataset.ilg === 'q') { clearTimeout(ilgT); ilgT = setTimeout(() => { S.ui.ilg.q = e.target.value; render(); const i = $('[data-ilg=q]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); } });
