/* =========================================================================
   ÇALIŞMA ALANLARI ve ÇOKLU LİSTE SEÇİMİ (2. sürüm)
   Veri karışmasın diye araç üç ayrı alanda çalışır; harita, il sıralaması, büyüme ve
   tüm sayfalar yalnız seçili alanın firmalarıyla hesaplanır.
   - Sanayi: yalnız İSO 500 + İkinci 500 (sanayi odası listeleri)
   - Borsa: halka açık firmalar (İSO'daki halka açıklar + KAP / BIST)
   - Hizmet ve turizm: hizmet firmaları (Capital, KAP, KTB, elle yüklenen listeler; oteller, hastaneler…)
   - Tümü: bütün kaynaklar birlikte
   Liste seçimi çoklu: hangi kaynakların firma evrenine gireceği (İSO 500, İkinci 500, Capital 500,
   KAP, KTB, elle yüklenen) işaretlenir. Seçim 12o_katmanlar.js'teki katman anahtarlarıyla aynıdır.
   ========================================================================= */
const ALANLAR = [
  {k: 'sanayi', ad: 'Sanayi', kisa: 'İSO 500 + İkinci 500', acik: 'Yalnız İSO 500 ve İkinci 500. Harita ve il sıralaması sanayi firmalarıyla hesaplanır.'},
  {k: 'borsa', ad: 'Borsa', kisa: 'Halka açık firmalar', acik: 'İSO\'daki halka açık firmalar ve KAP / BIST\'te kodu olan firmalar.'},
  {k: 'hizmet', ad: 'Hizmet ve turizm', kisa: 'Oteller, hastaneler, hizmet', acik: 'Capital 500, KAP, Kültür ve Turizm Bakanlığı ve elle yüklenen listelerdeki hizmet firmaları.'},
  {k: 'tumu', ad: 'Tümü', kisa: 'Tüm kaynaklar', acik: 'Bütün kaynaklar birlikte. İl ve büyüme karşılaştırmalarında kaynak farkına dikkat.'}
];
const alanAktif = () => (S.gor && S.gor.alan) || 'sanayi';
const alanTanim = () => ALANLAR.find(a => a.k === alanAktif()) || ALANLAR[0];
// Holding ve finans kuruluşları (aracı kurum, banka, sigorta): "hasılat"ları ciroyla karşılaştırılamaz (aracı kurumda menkul kıymet satış hacmi)
// ve holding konsolide cirosu bağlı şirketleri ikinci kez sayar. Varsayılan: firma evreninde yok; Liste penceresinden eklenebilir.
const FIN_TUR = new Set(['Finans / sigorta', 'Holding / yatırım']);
const finDahil = () => !!((S.gor && S.gor.katman) || {}).finDahil;
function alanUygun(r) {
  if (r.l === 2 && FIN_TUR.has(r.tur) && !finDahil()) return false;
  const a = alanAktif();
  if (a === 'tumu') return true;
  if (a === 'sanayi') return r.l < 2;
  if (a === 'hizmet') return !!r.hz;
  if (a === 'borsa') { const f = S.firms.get(r.id); return !!(f && halkaAcikMi(f)); }
  return true;
}
const listeEtiketi = () => { const a = alanTanim(); const kap = listeKaynaklari().filter(x => x.uygun && x.on); return a.ad + (kap.length && kap.length < listeKaynaklari().filter(x => x.uygun).length ? ' · ' + kap.map(x => x.kisa).join(' + ') : ''); };

// Liste seçicideki kaynaklar (katman anahtarları); alanın dışında kalan kaynak gri görünür
function listeKaynaklari() {
  const a = alanAktif();
  return katmanListesi().filter(x => x.grup === 'evren').map(x => ({...x, kisa: x.k === 'iso500' ? 'İSO 500' : x.k === 'iso2' ? 'İkinci 500' : x.k === 'ktb' ? 'KTB' : x.k === 'elle' ? 'Elle' : x.ad.replace(' finansalları', ''),
    on: !x.yok && katmanAcik(x.k), uygun: !x.yok && (a === 'tumu' || (a === 'sanayi' ? (x.k === 'iso500' || x.k === 'iso2') : a === 'hizmet' ? (x.k !== 'iso500' && x.k !== 'iso2') : true))}));
}
function alanSecici() {
  const a = alanAktif();
  return `<div class="alan-seg" role="tablist" aria-label="Çalışma alanı">${ALANLAR.map(x => `<button role="tab" aria-selected="${x.k === a}" class="${x.k === a ? 'on' : ''}" data-alan="${x.k}" title="${esc(x.acik)}">${esc(x.ad)}</button>`).join('')}</div>`;
}
function listeSecici() {
  const L = listeKaynaklari(), uy = L.filter(x => x.uygun), ac = uy.filter(x => x.on);
  const ozet = !uy.length ? 'Kaynak yok' : ac.length === uy.length ? (uy.length === 2 && uy.every(x => x.k.startsWith('iso')) ? 'İSO 1 + 2' : 'Tümü (' + uy.length + ')') : ac.length ? ac.map(x => x.kisa).join(' + ') : 'Hiçbiri';
  return `<details class="lsec" ${S.ui.lsecAcik ? 'open' : ''}><summary title="Firma evrenine girecek listeler"><span>Liste</span><b>${esc(ozet)}</b></summary>
    <div class="lsec-p">
      <div class="lsec-h">${alanAktif() !== 'hizmet' ? '<button class="b sm" data-lsechazir="iso">İSO 1 + 2</button>' : ''}<button class="b sm" data-lsechazir="hepsi">Hepsi</button></div>
      ${L.map(x => `<label class="lsec-s ${x.uygun ? '' : 'dis'}" title="${esc(x.uygun ? x.on ? 'Listeden çıkar' : 'Listeye ekle' : x.yok ? 'Bu kaynakta veri yok' : alanTanim().ad + ' alanında kullanılmaz')}" style="--kc:${x.renk}">
        <input type="checkbox" data-katman="${esc(x.k)}" ${x.on ? 'checked' : ''} ${x.uygun ? '' : 'disabled'}><i></i><span><b>${esc(x.ad)}</b><small>${esc(x.acik)}</small></span></label>`).join('')}
      <label class="lsec-s" style="--kc:#8A8F98" title="Aracı kurum ve bankaların hasılatı ciro gibi okunamaz; holding cirosu bağlı şirketleri ikinci kez sayar"><input type="checkbox" data-findahil ${finDahil() ? 'checked' : ''}><i></i><span><b>Holding ve finans kuruluşları</b><small>Varsayılan kapalı: konsolide ve finansal hasılat toplamı şişirir</small></span></label>
      <p class="small muted">${esc(alanTanim().acik)}</p>
    </div></details>`;
}
const alanFirmaMetni = () => ({sanayi: 'İSO 500 ve İkinci 500 firmalarının', borsa: 'halka açık firmaların', hizmet: 'hizmet ve turizm firmalarının', tumu: 'listelerdeki firmaların'})[alanAktif()];
const alanBaslik = () => alanAktif() === 'sanayi' ? 'İSO 500 ve İkinci 500' : alanTanim().ad;
// İSO dışı kaynakların (Capital, KAP) verisi 2022'den başlıyor: o alanlarda baz yılı daha eskiyse büyüme yanlış şişer
// Her etkin kaynağın ilk yılı; en geç başlayan kaynağın ilk yılı döner (KAP finansalları 2023'ten, Capital 2022'den: 2023)
function alanIlkYil() { const say = new Map(); // kaynak → yıl → kayıt sayısı; kaynağın "başladığı" yıl = en kalabalık yılının %30'una ulaştığı ilk yıl
  for (const r of S.rows) if (r.l === 2 && r.ns > 0 && katmanUygunMu(r)) for (const k of String(r.src || '').split(' · ')) { const m = say.get(k) || new Map(); say.set(k, m); m.set(r.y, (m.get(r.y) || 0) + 1); }
  const ilk = [...say.values()].map(m => { const mx = Math.max(...m.values()); return Math.min(...[...m].filter(([, n]) => n >= mx * 0.3).map(([y]) => y)); });
  return ilk.length ? Math.max(...ilk) : null; }
const katmanUygunMu = r => typeof listeKapsam === 'function' ? listeKapsam(r) : true;
async function alanAyarla(k) {
  S.gor.alan = k; await IDB.set('gorunum', S.gor);
  let bazNot = ''; if (k !== 'sanayi') { const ilk = alanIlkYil(); if (ilk && S.ui.base < ilk && ilk < S.ui.year) { S.ui.base = ilk; bazNot = ` Baz yılı ${ilk} yapıldı: İSO dışı kaynakların verisi ${ilk}'den başlıyor.`; } }
  if (typeof SEG !== 'undefined') SEG.key = null; if (typeof YC !== 'undefined') YC.key = '';
  S.ui.list = 'all'; render(); const t = tnAktif();
  toast(`Çalışma alanı: ${alanTanim().ad}. ${alanTanim().acik}${k === 'borsa' && t && t.denetim ? ' Bu alandaki firmalar halka açık olduğu için tanımdaki “halka açık değil” şartı burada uygulanmaz.' : ''}${bazNot}`, 6000);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-alan]'); if (b) { alanAyarla(b.dataset.alan); return; }
  const h = e.target.closest('[data-lsechazir]'); if (h) { const m = {...(S.gor.katman || {})};
    for (const x of katmanListesi().filter(x => x.grup === 'evren')) { if (h.dataset.lsechazir === 'hepsi' || x.k === 'iso500' || x.k === 'iso2') delete m[x.k]; else m[x.k] = true; }
    katmanAyarla(m); }
  // açık liste penceresi dışına tıklanınca kapanır
  for (const d of document.querySelectorAll('details.lsec[open]')) if (!d.contains(e.target)) d.open = false;
});
document.addEventListener('change', e => { if (e.target.matches('[data-findahil]')) { const m = {...(S.gor.katman || {})}; if (e.target.checked) m.finDahil = true; else delete m.finDahil; katmanAyarla(m); } });
document.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('lsec')) S.ui.lsecAcik = e.target.open; }, true);

// ---------- Türkiye içindeki pay (TÜİK toplam cirosuna göre) ----------
// Sanayi alanı TÜİK sanayi cirosuyla (madencilik, imalat, enerji, su), diğer alanlar toplam ciroyla karşılaştırılır.
function turkiyePayi(y) {
  const T = typeof TURKIYE_TOPLAM !== 'undefined' && TURKIYE_TOPLAM.yillar[y]; if (!T) return null;
  const san = alanAktif() === 'sanayi', ref = san ? T.ciro * T.pay.sanayi : T.ciro;
  const ns = sum(rowsOf(y).map(r => r.ns || 0));
  return {y, ns, ref, pay: ref ? ns / ref : null, toplam: T.ciro, payToplam: ns / T.ciro, refAd: san ? 'Türkiye sanayi cirosu' : 'Türkiye toplam cirosu', url: T.url};
}
function turkiyePayiKarti() {
  if (typeof TURKIYE_TOPLAM === 'undefined') return '';
  const Y = S.years.map(turkiyePayi).filter(Boolean); if (!Y.length) return '';
  const son = Y.find(x => x.y === S.ui.year) || Y[Y.length - 1], mx = Math.max(...Y.map(x => x.pay || 0), 0.01);
  return `<section class="card tp"><div class="tp-ust"><div><h3>Türkiye içindeki payı <small>${esc(alanBaslik())}${tnAktif() ? ' · ' + esc(tnAktif().ad) : ''} · net satış, nominal TL</small></h3>
    <p class="small muted">Seçili alandaki firmaların net satışı, TÜİK'in açıkladığı ${son.refAd} ile karşılaştırılır. TÜİK kapsamı tarım ve finans dışındaki tüm girişimlerdir.</p></div>
    <div class="tp-big"><b>${fmtPct(son.pay)}</b><span>${son.y} · ${fmtTL(son.ns)} / ${fmtTL(son.ref)}</span></div></div>
    <table class="t"><thead><tr><th>Yıl</th><th class="n">Bu verinin net satışı</th><th class="n">${esc(son.refAd)}</th><th class="n">Payı</th><th style="width:30%"></th><th class="n">Türkiye toplam cirosu</th><th class="n">Toplamdaki payı</th></tr></thead><tbody>
    ${Y.map(x => `<tr${x.y === S.ui.year ? ' class="hl-row"' : ''}><td>${x.y}</td><td class="n">${fmtTL(x.ns)}</td><td class="n">${fmtTL(x.ref)}</td><td class="n"><b>${fmtPct(x.pay)}</b></td><td><div class="tp-bar"><i style="width:${(x.pay / mx * 100).toFixed(1)}%"></i></div></td><td class="n">${fmtTL(x.toplam)}</td><td class="n">${fmtPct(x.payToplam)}</td></tr>`).join('')}</tbody></table>
    ${turkiyeKirilim(son.y)}
    <p class="src">Kaynak: ${esc(TURKIYE_TOPLAM.kaynak)} (geçici sonuçlar; ${Y.map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${x.y}</a>`).join(', ')}). Sanayi cirosu = toplam ciro × TÜİK sanayi payı. Firmaların net satışı ticari faaliyetlerini de içerebildiği için pay üst sınır olarak okunmalıdır. İSO dışı listeler 2022'den itibaren vardır.</p></section>`;
}

// Kaynak kırılımı: hangi katman Türkiye'nin hangi kısmını karşılıyor (seçili yıl, tanım uygulanmadan)
function turkiyeKirilim(y) {
  const T = TURKIYE_TOPLAM.yillar[y]; if (!T) return '';
  let iso = 0, dig = 0, digSan = 0; for (const r of S.rows) { if (r.y !== y || !(r.ns > 0) || String(r.id).startsWith('G')) continue;
    if (r.l < 2) { if (katmanAcik(r.l === 0 ? 'iso500' : 'iso2')) iso += r.ns; } else { dig += r.ns; if (!r.hz) digSan += r.ns; } }
  const san = T.ciro * T.pay.sanayi, tic = T.ciro * (T.pay.ticaret + T.pay.hizmet), kalan = Math.max(0, san - iso - digSan);
  const sat = (ad, pay, acik) => `<tr><td>${ad}</td><td class="n"><b>${fmtPct(pay)}</b></td><td class="small muted">${acik}</td></tr>`;
  return `<h4 style="margin:18px 0 6px">Kapsam kırılımı · ${y} <small class="muted">tanım uygulanmadan, açık katmanlarla</small></h4>
  <table class="t"><tbody>
    ${sat('İSO 500 + İkinci 500 / Türkiye sanayi cirosu', iso / san, `${fmtTL(iso)} / ${fmtTL(san)}. 1.000 firma sanayinin yaklaşık beşte ikisini yapıyor: yüksek yoğunlaşma.`)}
    ${sat('İSO 500 + İkinci 500 / Türkiye toplam cirosu', iso / T.ciro, `İSO yalnız sanayiyi kapsar; toplam cironun %${fmtN(Math.round((T.pay.ticaret + T.pay.hizmet) * 100))}'i ticaret ve hizmetten gelir.`)}
    ${dig ? sat('Diğer listeler (Capital 500, KAP…) / Türkiye ticaret + hizmet cirosu', (dig - digSan) / tic, `${fmtTL(dig - digSan)} hizmet ve ticaret firması satışı / ${fmtTL(tic)}.`) : ''}
    ${dig ? sat('Bütün açık katmanlar / Türkiye toplam cirosu', (iso + dig) / T.ciro, `${fmtTL(iso + dig)}. Katmanlar açıldıkça kapsama yükselir.`) : ''}
    ${sat('İSO listeleri dışında kalan sanayi', kalan / san, `${fmtTL(kalan)}: on binlerce KOBİ ve orta ölçekli sanayici. Mid market'in asıl alanı.`)}
  </tbody></table>
  <ul class="small muted" style="margin:8px 0 0;padding-left:18px">
    <li>İSO listelerine katılım gönüllüdür; başvurmayan büyük sanayiciler listede yoktur.</li>
    <li>TÜİK'in sanayi tanımında elektrik ve doğalgaz dağıtımı da var; bu şirketlerin çoğu İSO listelerinde yer almaz.</li>
    <li>Firma net satışı yurt içi ve yurt dışı bütün satışları, ticari mal satışlarını da içerir; TÜİK cirosu ise girişim bazındadır. Oranlar yaklaşık okunmalıdır.</li></ul>`;
}
