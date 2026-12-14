/* =========================================================================
   KATMAN AÇ / KAPAT — veriyi katman katman görmek için
   Her katman bu bilgisayarda açık ya da kapalı tutulur (S.gor.katman, IndexedDB 'gorunum').
   - Firma evreni: İSO 500, İSO İkinci 500, toplayıcı kaynakları (Capital 500, KAP finansalları…),
     Kültür ve Turizm Bakanlığı tesisleri, elle yüklenen kurum listeleri
   - Zenginleştirme: bağımsız denetçiler, kişiler, KTB il kapasitesi
   Kapalı katman hiçbir sayfada ve hesaplamada kullanılmaz; açınca geri gelir.
   ========================================================================= */
const katmanAcik = k => !((S.gor && S.gor.katman) || {})[k];
const KT_MODEL = k => k === 'elle' || k === 'ktb' || k.startsWith('src:'); // açılıp kapanınca model yeniden kurulur

function ktbVeri() { return typeof KATMAN_KTB !== 'undefined' && KATMAN_KTB ? KATMAN_KTB : null; }
function ktbIl(il) { const K = ktbVeri(); if (!K || !K.iller || !katmanAcik('ktb')) return null; const d = K.iller[il]; if (!d) return null;
  const t = {tesis: 0, oda: 0, yatak: 0}; for (const g of Object.values(d)) for (const a of ['tesis', 'oda', 'yatak']) t[a] += g[a] || 0; return {...t, d}; }
function ktbKayitlar() { // tesis bazlı liste → hariciKayitlar biçimi
  const K = ktbVeri(); if (!K || !Array.isArray(K.tesisler) || !katmanAcik('ktb')) return [];
  const y = +String(K.guncelleme || '').slice(0, 4) || new Date().getFullYear();
  return K.tesisler.filter(t => t.ad).map(t => ({id: 'T' + keyName(t.isletmeci || t.ad).slice(0, 40) + '-' + keyName(t.il || ''), ad: t.isletmeci || t.ad, il: t.il || null, ilce: t.ilce || null,
    sektor: [t.tur, t.sinif].filter(Boolean).join(' · ') || 'Konaklama', tur: 'Otel / konaklama', kaynak: 'Kültür ve Turizm Bakanlığı', web: null,
    tesis: t.isletmeci ? t.ad : null, yillar: {[y]: {kapasite: t.oda || null, kaynak: 'Kültür ve Turizm Bakanlığı'}}, _dosya: true}));
}

function katmanListesi() {
  const y = S.ui.year, L = [];
  const n0 = S.rows.filter(r => r.y === y && r.l === 0).length, n1 = S.rows.filter(r => r.y === y && r.l === 1).length;
  L.push({k: 'iso500', grup: 'evren', ad: 'İSO 500', acik: `${y} listesi · ${fmtN(n0)} firma`, renk: '#23232C'});
  L.push({k: 'iso2', grup: 'evren', ad: 'İSO İkinci 500', acik: `${y} listesi · ${fmtN(n1)} firma`, renk: '#6B6B78'});
  if (typeof KATMAN_FIRMALAR !== 'undefined' && KATMAN_FIRMALAR && Array.isArray(KATMAN_FIRMALAR.kayitlar)) {
    const say = new Map(); for (const x of KATMAN_FIRMALAR.kayitlar) { const s = x.kaynak || 'Toplayıcı'; if (!say.has(s)) say.set(s, {ids: new Set(), yil: new Set()}); const a = say.get(s); a.ids.add(x.vkn || keyName(x.ad)); a.yil.add(x.yil); }
    const eslesen = new Map(); for (const f of S.firms.values()) { if (!f.harici) continue; const isoMu = Object.values(f.by).some(r => r.l < 2); for (const s of new Set(f.harici.map(k => k.kaynak))) { const e = eslesen.get(s) || {iso: 0, yeni: 0}; isoMu ? e.iso++ : e.yeni++; eslesen.set(s, e); } }
    for (const [s, a] of say) { const e = eslesen.get(s); const yl = [...a.yil].filter(Boolean).sort();
      L.push({k: 'src:' + s, grup: 'evren', ad: s, acik: `${fmtN(a.ids.size)} firma · ${yl.length ? yl[0] + (yl.length > 1 ? '–' + yl[yl.length - 1] : '') : ''}${e ? ` · ${fmtN(e.iso)} İSO firmasıyla eşleşti, ${fmtN(e.yeni)} yeni` : ''}`, renk: s.startsWith('KAP') ? '#0F6E8C' : '#2457A6'}); }
  }
  const K = ktbVeri();
  L.push({k: 'ktb', grup: 'evren', ad: 'Kültür ve Turizm Bakanlığı', renk: '#C27C0E',
    acik: K ? `${K.tesisler && K.tesisler.length ? fmtN(K.tesisler.length) + ' tesis · ' : ''}${K.iller ? Object.keys(K.iller).length + ' ilde belgeli konaklama kapasitesi' : ''}${K.donem ? ' · ' + K.donem : ''}` : 'Henüz toplanmadı (GitHub ▸ Actions ▸ KTB turizm katmanını topla)', yok: !K});
  L.push({k: 'elle', grup: 'evren', ad: 'Elle yüklenen kurum listeleri', acik: KR.list.length ? `${fmtN(KR.list.length)} kayıt · ${KR.dosyalar.length} dosya` : 'Yüklenmiş liste yok (Veri katmanları ▸ Elle ekle)', yok: !KR.list.length, renk: '#7A4FB5'});
  L.push({k: 'denetim', grup: 'zengin', ad: 'Bağımsız denetçiler (KAP)', acik: typeof KATMAN_DENETIM !== 'undefined' ? `${fmtN(KATMAN_DENETIM.kayitlar.length)} şirket–denetçi kaydı` : 'Veri yok', yok: typeof KATMAN_DENETIM === 'undefined', renk: '#B3261E'});
  L.push({k: 'kisiler', grup: 'zengin', ad: "Kişiler ve eski EY'liler", acik: typeof KS !== 'undefined' && KS.list.length ? `${fmtN(KS.list.length)} kişi (yalnız bu bilgisayarda)` : 'Yüklenmiş kişi yok', yok: !(typeof KS !== 'undefined' && KS.list.length), renk: '#147A4A'});
  return L;
}
function katmanPaneli(baslik) {
  const L = katmanListesi(), acikN = L.filter(x => !x.yok && katmanAcik(x.k)).length, varN = L.filter(x => !x.yok).length;
  const satir = x => `<div class="kp-s ${katmanAcik(x.k) && !x.yok ? 'on' : ''} ${x.yok ? 'yok' : ''}" style="--kc:${x.renk}">
    <label class="kp-sw" title="${katmanAcik(x.k) ? 'Kapat' : 'Aç'}"><input type="checkbox" data-katman="${esc(x.k)}" ${katmanAcik(x.k) ? 'checked' : ''} ${x.yok ? 'disabled' : ''}><i></i></label>
    <div class="kp-m"><b>${esc(x.ad)}</b><span>${esc(x.acik)}</span></div>
    ${x.yok ? '' : `<button class="lnk" data-katmanyalniz="${esc(x.k)}" title="Yalnız bu katmanı göster">yalnız bu</button>`}</div>`;
  return `<section class="card kp"><div class="kp-h"><div><h3>${esc(baslik || 'Katmanlar')} <small>${acikN}/${varN} açık · bu bilgisayarda saklanır</small></h3>
    <p class="small muted">Katmanları tek tek açıp kapatarak veriyi katman katman görün. Kapalı katman hiçbir sayfada ve hesaplamada kullanılmaz.</p></div>
    <div class="row"><button class="b sm" data-katmanhepsi>Tümünü aç</button>${sayfaAcik('katmanlar') ? `<button class="b sm" data-go="katmanlar">Veri katmanları ${IC.ok}</button>` : ''}</div></div>
    <div class="kp-g"><div><div class="kp-gl">Firma evreni</div>${L.filter(x => x.grup === 'evren').map(satir).join('')}</div>
    <div><div class="kp-gl">Zenginleştirme</div>${L.filter(x => x.grup === 'zengin').map(satir).join('')}
      <p class="small muted kp-not">İSO katmanları kapatılınca yalnız diğer listeler kalır (ör. yalnız hizmet firmaları). Toplayıcı ve KTB katmanları kapanınca o kaynaktan gelen firmalar ve firma kartındaki rakamları gizlenir.</p></div></div></section>`;
}
async function katmanAyarla(yeni) {
  const eski = {...(S.gor.katman || {})}; S.gor.katman = yeni; await IDB.set('gorunum', S.gor);
  const degisen = new Set([...Object.keys(eski), ...Object.keys(yeni)].filter(k => !!eski[k] !== !!yeni[k]));
  if ([...degisen].some(KT_MODEL)) { if (typeof DN !== 'undefined') DN.hazir = false; modelYenile(); } else { if (typeof SEG !== 'undefined') SEG.key = null; if (typeof YC !== 'undefined') YC.key = ''; render(); }
}
document.addEventListener('change', e => {
  const k = e.target.dataset && e.target.dataset.katman; if (!k) return;
  const m = {...(S.gor.katman || {})}; if (e.target.checked) delete m[k]; else m[k] = true; katmanAyarla(m);
});
document.addEventListener('click', e => {
  const y = e.target.closest('[data-katmanyalniz]'); if (y) { const L = katmanListesi(), hedef = L.find(x => x.k === y.dataset.katmanyalniz) || {}; const m = {...(S.gor.katman || {})}; for (const x of L) if (x.grup === hedef.grup) { if (x.k === hedef.k) delete m[x.k]; else m[x.k] = true; }
    // seçilen kaynak çalışma alanının dışındaysa (ör. Sanayi'de Capital 500) alan Tümü'ne geçer, yoksa liste boş kalır
    if (hedef.grup === 'evren' && typeof alanAktif === 'function' && ((alanAktif() === 'sanayi' && !hedef.k.startsWith('iso')) || (alanAktif() === 'hizmet' && hedef.k.startsWith('iso')))) S.gor.alan = 'tumu';
    katmanAyarla(m); toast('Yalnız “' + (katmanListesi().find(x => x.k === y.dataset.katmanyalniz) || {}).ad + '” açık. Tümünü açmak için: Katmanlar ▸ Tümünü aç.', 5000); return; }
  if (e.target.closest('[data-katmanhepsi]')) { katmanAyarla({}); }
});
