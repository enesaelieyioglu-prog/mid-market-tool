/* Mid Market Tool — 12i_kurumlar.js
   KURUM KATMANI: İSO listelerinde olmayan kuruluşlar (oteller, hastaneler, özel üniversiteler, hizmet ihracatçıları,
   ticaret/sanayi odası üyeleri vb.). Excel ile yüklenir (ileride veri toplayıcı da aynı biçimde yazar), bu bilgisayarda saklanır.
   İL GÖRÜNÜMÜ: seçilen ildeki tüm olasılıklar (İSO sanayi firmaları + kurum katmanı) tek listede; tür, oda ve oda türüne göre süzülür. */
'use strict';

const KR_TURLER = ['Otel / konaklama', 'Hastane / sağlık', 'Özel üniversite / eğitim', 'Hizmet ihracatçısı', 'Ticaret odası üyesi', 'Sanayi odası üyesi', 'Diğer'];
const KR_SUT = { // Excel başlığı (sadeleştirilmiş) → alan
  tur: ['tur', 'kurumturu', 'tip', 'kategori'], ad: ['kurumadi', 'firmaadi', 'unvan', 'ad', 'kurulusadi', 'isletmeadi', 'tesisadi'],
  il: ['il', 'sehir'], ilce: ['ilce'], oda: ['baglioldugoda', 'baglioda', 'oda', 'odaadi', 'uyeoldugoda'], calisan: ['calisan', 'calisansayisi', 'personel', 'personelsayisi'],
  ciro: ['ciro', 'cirotl', 'netsatistl', 'netsatis', 'gelirtl'], ihr: ['hizmetihracatiusd', 'ihracatusd', 'ihracat', 'hizmetihracati'],
  kapasite: ['kapasite', 'yatak', 'yataksayisi', 'odasayisi', 'ogrencisayisi'], web: ['web', 'webadresi', 'internetadresi'], kaynak: ['kaynak'], yil: ['yil', 'veriyili']
};
const KR = {list: [], dosyalar: []};
const odaTuru = o => { const s = String(o || ''); if (!s) return 'Bilinmiyor'; if (s === 'Kamu') return 'Kamu';
  if (/ticaret ve sanayi odas/i.test(s)) return 'Ticaret ve sanayi odası'; if (/sanayi odas/i.test(s)) return 'Sanayi odası'; if (/ticaret odas/i.test(s)) return 'Ticaret odası'; return 'Diğer'; };
const ODA_TURLERI = ['Sanayi odası', 'Ticaret ve sanayi odası', 'Ticaret odası', 'Kamu'];
async function krYukle() { KR.list = (await IDB.get('kurumlar')) || []; KR.dosyalar = (await IDB.get('kurumDosyalar')) || []; }
async function krKaydet() { await IDB.set('kurumlar', KR.list); await IDB.set('kurumDosyalar', KR.dosyalar); }

async function krDosyaOku(file, varsayilanTur) {
  const wb = XLSX.read(await file.arrayBuffer(), {type: 'array'}); const out = [];
  for (const sn of wb.SheetNames) {
    const aoa = XLSX.utils.sheet_to_json(wb.Sheets[sn], {header: 1, raw: true, defval: null});
    const hi = aoa.findIndex(r => r && r.some(c => KR_SUT.ad.includes(keyName(c)))); if (hi < 0) continue;
    const map = aoa[hi].map(c => { const k = keyName(c); for (const [f, al] of Object.entries(KR_SUT)) if (al.includes(k)) return f; return null; });
    for (let i = hi + 1; i < aoa.length; i++) { const a = aoa[i]; if (!a) continue; const o = {}; map.forEach((f, j) => { if (f && a[j] != null && a[j] !== '') o[f] = a[j]; });
      if (!o.ad) continue;
      const il = o.il ? (ilFromText(o.il) || String(o.il).trim()) : (o.oda ? ilFromOda(o.oda) : null);
      const tur = KR_TURLER.find(t => trl(t).startsWith(trl(String(o.tur || '')).slice(0, 4)) && o.tur) || varsayilanTur;
      out.push({id: 'K' + keyName(o.ad).slice(0, 40) + '-' + keyName(il || ''), tur, ad: String(o.ad).trim(), il, ilce: o.ilce ? String(o.ilce).trim() : null, oda: o.oda ? String(o.oda).trim() : null,
        calisan: numv(o.calisan), ciro: numv(o.ciro), ihr: numv(o.ihr), kapasite: numv(o.kapasite), web: o.web ? String(o.web) : null, yil: numv(o.yil),
        kaynak: o.kaynak ? String(o.kaynak) : file.name, dosya: file.name}); }
  }
  if (!out.length) throw new Error('Dosyada "Kurum adı" (veya Firma adı / Unvan / Tesis adı) başlıklı bir sütun bulunamadı.');
  const yeni = new Map(KR.list.map(k => [k.id, k])); for (const k of out) yeni.set(k.id, Object.assign(yeni.get(k.id) || {}, k));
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
  for (const f of S.firms.values()) { const r = f.by[y]; if (!r || !inList(r) || isHaric(f.id)) continue;
    L.push({fid: f.id, tur: 'Sanayi (İSO ' + (r.l === 0 ? '500' : 'İkinci 500') + ')', ad: f.name, il: f.il, ilce: f.ilce, oda: f.oda, calisan: r.emp, ciro: r.ns, ihr: r.ihr != null ? r.ihr * 1e3 : null, kaynak: 'İSO ' + y}); }
  for (const k of KR.list) L.push({kid: k.id, tur: k.tur, ad: k.ad, il: k.il, ilce: k.ilce, oda: k.oda, calisan: k.calisan, ciro: k.ciro, ihr: k.ihr, kapasite: k.kapasite, kaynak: k.kaynak});
  return L;
}

function renderIlGorunumu() {
  const U = S.ui.ilg || (S.ui.ilg = {il: '', tur: [], oda: '', odaTur: [], q: ''});
  const tum = ilKayitlari(), iller = [...new Set(tum.map(x => x.il).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
  const ilde = tum.filter(x => !U.il || x.il === U.il);
  const turler = [...new Set(ilde.map(x => x.tur))].sort((a, b) => a.localeCompare(b, 'tr'));
  const odalar = [...new Set(ilde.map(x => x.oda).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'tr'));
  const q = trl(U.q || '');
  const L = ilde.filter(x => (!U.tur.length || U.tur.includes(x.tur)) && (!U.oda || x.oda === U.oda) && (!U.odaTur.length || U.odaTur.includes(odaTuru(x.oda))) && (!q || trl(x.ad).includes(q)))
    .sort((a, b) => (b.ciro || 0) - (a.ciro || 0) || (b.calisan || 0) - (a.calisan || 0) || a.ad.localeCompare(b.ad, 'tr'));
  const sayTur = t => ilde.filter(x => x.tur === t).length;
  const chip = (alan, v, n) => `<label class="chip ${U[alan].includes(v) ? 'on' : ''}"><input type="checkbox" data-ilgc="${alan}" value="${esc(v)}" ${U[alan].includes(v) ? 'checked' : ''}>${esc(v)}${n != null ? ` <span class="chip-n">${fmtN(n)}</span>` : ''}</label>`;
  const turYok = KR.list.length === 0;
  $('#view').innerHTML = `<div class="page-head"><div><h2>İl görünümü</h2><p class="sub">Bir ildeki tüm olasılıklar tek listede: İSO sanayi firmaları ile yüklediğiniz oteller, hastaneler, üniversiteler, hizmet ihracatçıları ve oda üyeleri. Tür, bağlı oda ve oda türüne göre süzün.</p></div>
    <div class="row"><button class="b" data-krsablon>Kurum şablonu indir</button><button class="b pri" data-krekle>Kurum listesi yükle</button></div></div>
  <div class="toolbar">
    <label>İl<select data-ilg="il"><option value="">Tüm Türkiye</option>${iller.map(i => `<option ${i === U.il ? 'selected' : ''}>${esc(i)}</option>`).join('')}</select></label>
    <label>Bağlı oda<select data-ilg="oda"><option value="">Tümü</option>${odalar.map(o => `<option ${o === U.oda ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>
    <label>Ara<input type="search" data-ilg="q" value="${esc(U.q || '')}" placeholder="kurum adı…"></label>
  </div>
  <div class="ilg-filtre"><div class="tn-ad">Tür</div><div class="tn-chips">${turler.map(t => chip('tur', t, sayTur(t))).join('')}</div></div>
  <div class="ilg-filtre"><div class="tn-ad">Oda türü</div><div class="tn-chips">${ODA_TURLERI.map(t => chip('odaTur', t, ilde.filter(x => odaTuru(x.oda) === t).length)).join('')}</div></div>
  ${turYok ? `<div class="note">Şu an yalnızca İSO sanayi firmaları görünüyor. Otel, hastane, özel üniversite, hizmet ihracatçısı ya da oda üyesi listelerini <b>Kurum listesi yükle</b> ile ekleyin; şablondaki sütunlar yeterli, fazlası gerekmez.</div>` : ''}
  <p class="muted small">${fmtN(L.length)} kayıt${U.il ? ' · ' + esc(U.il) : ''}</p>
  <div class="scroll" style="max-height:640px"><table class="t"><thead><tr><th>Kurum</th><th>Tür</th><th>İl / ilçe</th><th>Bağlı oda</th><th class="n">Çalışan</th><th class="n">Ciro</th><th class="n">İhracat</th><th>Kaynak</th></tr></thead><tbody>
  ${L.slice(0, 1500).map(x => `<tr class="${x.fid ? 'click' : ''}" ${x.fid ? `data-fid="${esc(x.fid)}"` : ''}><td>${esc(x.ad)}</td><td><span class="pill ${x.fid ? 'p-500' : 'p-gec'}">${esc(x.tur)}</span></td><td>${esc(x.il || '–')}${x.ilce ? `<div class="src">${esc(x.ilce)}</div>` : ''}</td><td>${esc(x.oda || '–')}<div class="src">${esc(odaTuru(x.oda))}</div></td><td class="n">${fmtN(x.calisan)}</td><td class="n">${fmtTL(x.ciro)}</td><td class="n">${x.ihr == null ? '–' : fmtUSD(x.ihr / 1e3)}</td><td class="src">${esc(x.kaynak || '')}</td></tr>`).join('')}
  </tbody></table></div>
  ${KR.dosyalar.length ? `<div class="card" style="margin-top:16px"><h3>Yüklenen kurum listeleri</h3><table class="t"><thead><tr><th>Dosya</th><th>Varsayılan tür</th><th class="n">Kayıt</th><th>Yüklenme</th><th></th></tr></thead><tbody>${KR.dosyalar.map(d => `<tr><td>${esc(d.ad)}</td><td>${esc(d.tur)}</td><td class="n">${fmtN(d.n)}</td><td>${esc(d.at.slice(0, 10))}</td><td><button class="b sm no" data-krsil="${esc(d.ad)}">Sil</button></td></tr>`).join('')}</tbody></table></div>` : ''}
  <input type="file" id="fKurum" accept=".xlsx,.xls,.csv" hidden>`;
}
function krYukleModal() {
  $('#mbody').innerHTML = `<h2>Kurum listesi yükle</h2><p class="sub">Excel veya CSV. "Kurum adı" sütunu zorunlu; İl, İlçe, Bağlı oda, Çalışan, Ciro (TL), Hizmet ihracatı (USD), Kapasite, Web, Kaynak, Yıl varsa okunur. Dosyada "Tür" sütunu yoksa aşağıdaki tür kullanılır.</p>
    <div class="toolbar"><label>Varsayılan tür<select id="krTur">${KR_TURLER.map(t => `<option>${esc(t)}</option>`).join('')}</select></label><button class="b pri" data-krsec>Dosya seç</button></div>`;
  $('#modal').style.display = 'flex';
}

document.addEventListener('click', async e => {
  const q = s => e.target.closest(s); let el;
  if (q('[data-krsablon]')) { krSablonIndir(); return; }
  if (q('[data-krekle]')) { krYukleModal(); return; }
  if (q('[data-krsec]')) { const tur = $('#krTur').value, inp = $('#fKurum'); inp.value = ''; inp.onchange = async () => { try { const n = await krDosyaOku(inp.files[0], tur); $('#modal').style.display = 'none'; render(); toast(`${fmtN(n)} kurum yüklendi.`); } catch (err) { toast('Yüklenemedi: ' + err.message, 6000); } }; inp.click(); return; }
  if ((el = q('[data-krsil]'))) { const ad = el.dataset.krsil; if (!confirm(`"${ad}" dosyasından yüklenen kurumlar silinsin mi?`)) return; KR.list = KR.list.filter(k => k.dosya !== ad); KR.dosyalar = KR.dosyalar.filter(d => d.ad !== ad); await krKaydet(); render(); toast('Silindi.'); return; }
});
document.addEventListener('change', e => {
  const el = e.target; if (!S.ui.ilg) return;
  if (el.dataset.ilg) { S.ui.ilg[el.dataset.ilg] = el.value; if (el.dataset.ilg === 'il') S.ui.ilg.oda = ''; render(); return; }
  if (el.dataset.ilgc) { const a = el.dataset.ilgc; S.ui.ilg[a] = el.checked ? [...new Set([...S.ui.ilg[a], el.value])] : S.ui.ilg[a].filter(x => x !== el.value); render(); return; }
});
let ilgT; document.addEventListener('input', e => { if (e.target.dataset.ilg === 'q') { clearTimeout(ilgT); ilgT = setTimeout(() => { S.ui.ilg.q = e.target.value; render(); const i = $('[data-ilg=q]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); } });
