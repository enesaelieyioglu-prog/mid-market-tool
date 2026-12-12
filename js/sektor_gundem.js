/* =========================================================================
   SEKTÖR GÜNDEMİ — güncel rapor ve düzenlemelerden derlenen sektör notları
   Firma önerileri ve sektör panelindeki "Neden şimdi?" gerekçeleri buradan gelir.
   Derleme: Aralık 2026 (İSO 500 / İSO İkinci 500 2025 sonuçları, KGK, AB Komisyonu,
   TİM, OSD/OİB, SSB, TÜRKBESD, TÜSİAD-RGE). Yeni rapor çıktıkça satır ekleyin / güncelleyin.

   Alanlar
     kapsam : hangi firmalara uygulanır. hepsi:true → tüm firmalar.
              sek   → EY sektörü adları (sektor_tasnifi.js ile aynı yazım)
              alt   → EY alt sektörü adları
              isic  → İSO sektör adları (ISO listesindeki "Sektör" sütunu)
              Biri eşleşirse kayıt firmaya uygulanır.
     etki   : 'firsat' (talep artıyor) · 'baski' (maliyet / talep baskısı) · 'duzenleme' (yeni yükümlülük)
     temalar: ilgili ihtiyaç temaları (surdurulebilirlik, organizasyon, yonetisim, donusum, ihracat)
     hizmetler: hizmet_katalogu.js'teki hizmet adları (önerilen EY hizmeti için)
     agirlik: 1–3, öneri puanına katkısı (3 = doğrudan yükümlülük / güçlü tetikleyici)
     kosul  : (isteğe bağlı) 'ihracatci' → yalnızca ihracatı olan firmalara; 'buyuk' → TSRS eşiklerini aşan firmalara
   Metinler kaynakların özeti olup birebir alıntı değildir; rakamları kullanmadan önce kaynağı açın.
   ========================================================================= */
const SEKTOR_GUNDEM = {
  guncelleme: 'Aralık 2026',
  kayitlar: [
    {id: 'finansman', baslik: 'Finansman yükü kârı eritiyor', etki: 'baski', agirlik: 2,
      kapsam: {hepsi: true},
      ozet: 'İSO 500\'de finansman giderleri 2025\'te faaliyet kârının %84,9\'una, İkinci 500\'de %86,7\'sine ulaştı. Kâr marjı düşük, borcu yüksek firmalarda maliyet, işletme sermayesi ve hazine yönetimi öncelikli gündem.',
      temalar: ['donusum', 'yonetisim'], hizmetler: ['Finans danışmanlığı', 'Finansal risk danışmanlığı', 'İş dönüşümü ve inovasyon'],
      tarih: '2026-07', kaynak: [{ad: 'Ekonomi Gazetesi — İSO 500 2025', url: 'https://www.ekonomigazetesi.com/ekonomi/finansman-maliyeti-devleri-frenliyor-81350'}, {ad: 'Dünya — İSO İkinci 500 2025', url: 'https://www.dunya.com/ekonomik-veriler/turkiyenin-ikinci-500-buyuk-sanayi-kurulusu-aciklandi-sanayicinin-kazanci-finansman-giderlerine-takildi-haberi-832906'}]},
    {id: 'tsrs', baslik: 'TSRS raporlama yükümlülüğü', etki: 'duzenleme', agirlik: 3, kosul: 'buyuk',
      kapsam: {hepsi: true},
      ozet: 'KGK Ocak 2026\'da TSRS kapsam eşiklerini aktif 1 milyar TL, net satış 2 milyar TL, 500 çalışan olarak güncelledi (3 ölçütten 2\'si, art arda iki yıl). 2026 raporlama dönemi muafiyetleri Ekim 2026\'da yayımlandı.',
      temalar: ['surdurulebilirlik'], hizmetler: ['İklim değişikliği ve sürdürülebilirlik hizmetleri'],
      tarih: '2026-01', kaynak: [{ad: 'Bloomberg HT — KGK eşik değerleri', url: 'https://www.bloomberght.com/surdurulebilirlik-raporlamasinda-sirket-kriterleri-guncellendi-3766494'}, {ad: 'Alomaliye — 2026 muafiyet duyurusu', url: 'https://www.alomaliye.com/2026/10/28/2026-yili-surdurulebilirlik-raporlamasi-muafiyetlerine-iliskin-kurul-kararlari-hakkinda-duyuru/'}]},
    {id: 'cbam', baslik: 'SKDM / CBAM kesin dönem başladı', etki: 'duzenleme', agirlik: 3, kosul: 'ihracatci',
      kapsam: {isic: ['Demir-Çelik Ana Metal Sanayi', 'Demir-Çelik Dışında Ana Metal Sanayi', 'Taş ve Toprağa Dayalı Diğer Sanayi', 'Ana Kimya Sanayi', 'Elektrik Sektörü', 'Metal Eşya Sanayi']},
      ozet: 'AB\'nin sınırda karbon düzenlemesi 1 Ocak 2026\'da kesin döneme geçti; demir-çelik, alüminyum, çimento, gübre, elektrik ve hidrojen ithalatında yetkili beyan ve doğrulanmış emisyon verisi gerekiyor. Türkiye AB\'ye en çok CBAM kapsamlı ürün satan ülkelerden biri.',
      temalar: ['surdurulebilirlik', 'ihracat'], hizmetler: ['İklim değişikliği ve sürdürülebilirlik hizmetleri', 'Küresel Ticaret Danışmanlık Hizmetleri', 'Tedarik zinciri ve operasyonlar'],
      tarih: '2026-01', kaynak: [{ad: 'AB Komisyonu — CBAM', url: 'https://taxation-customs.ec.europa.eu/carbon-border-adjustment-mechanism_en'}, {ad: 'Fastmarkets — Türkiye CBAM maliyeti', url: 'https://www.fastmarkets.com/insights/turkiye-is-well-placed-for-cbam-despite-a-potential-e1-7bn-bill/'}]},
    {id: 'celik-kota', baslik: 'AB çelik kotası yarıya indi', etki: 'baski', agirlik: 2, kosul: 'ihracatci',
      kapsam: {isic: ['Demir-Çelik Ana Metal Sanayi']},
      ozet: 'AB 1 Temmuz 2026\'dan itibaren gümrüksüz çelik ithalat kotasını 18,3 milyon tona indirdi ve kota üstü vergiyi %50\'ye çıkardı; eritme-döküm ülkesi beyanı da zorunlu. Pazar çeşitlendirme, ticaret uyumu ve maliyet programları gündemde.',
      temalar: ['ihracat', 'donusum'], hizmetler: ['Küresel Ticaret Danışmanlık Hizmetleri', 'Müşteri ve büyüme', 'Tedarik zinciri ve operasyonlar'],
      tarih: '2026-07', kaynak: [{ad: 'Dünya — AB çelik kotası', url: 'https://www.dunya.com/ekonomi/ab-celik-ithalatini-kota-ve-yuzde-50-vergiyle-sikilastiriyor-haberi-830436'}, {ad: 'AB Komisyonu — çelik koruma önlemi', url: 'https://trade.ec.europa.eu/access-to-markets/en/news/new-eu-safeguards-steel-imports-third-countries'}]},
    {id: 'otomotiv', baslik: 'Otomotiv ihracatı rekorda, AB bağımlılığı yüksek', etki: 'firsat', agirlik: 2,
      kapsam: {alt: ['Otomotiv ve yan sanayi'], isic: ['Taşıt Araçları Sanayi', 'Lastik Ürünleri Sanayi']},
      ozet: 'Otomotiv ihracatı 2025\'te 41,5 milyar dolarla rekor kırdı; ihracatın yaklaşık %72,5\'i AB\'ye gidiyor ve tedarik sanayi ana sanayiden yavaş büyüyor. AB yeşil dönüşüm kuralları ve tedarikçi ESG talepleri yan sanayiyi doğrudan etkiliyor.',
      temalar: ['surdurulebilirlik', 'donusum', 'ihracat'], hizmetler: ['Tedarik zinciri ve operasyonlar', 'İklim değişikliği ve sürdürülebilirlik hizmetleri', 'Dijital ve teknoloji dönüşümü'],
      tarih: '2026-01', kaynak: [{ad: 'Uzmanpara — OİB 2025 ihracatı', url: 'https://uzmanpara.milliyet.com.tr/uzmanpara/otomotiv-sektoru-2025te-rekor-kirdi-7516223'}]},
    {id: 'savunma', baslik: 'Savunma ve havacılık hızla ölçekleniyor', etki: 'firsat', agirlik: 3,
      kapsam: {sek: ['Havacılık ve Savunma Sanayii']},
      ozet: 'Savunma ve havacılık ihracatı 2025\'te yaklaşık %48 artışla 10 milyar doları aştı; 2026\'nın ilk yedi ayında da büyüme sürdü. Hızlı büyüme kapasite, organizasyon, proje yönetimi ve uyum ihtiyacını artırıyor.',
      temalar: ['organizasyon', 'yonetisim', 'ihracat'], hizmetler: ['İş gücü danışmanlığı', 'Risk danışmanlığı', 'Uluslararası Vergi Danışmanlık Hizmetleri', 'Teşvik Danışmanlık Hizmetleri'],
      tarih: '2026-01', kaynak: [{ad: 'Ekonomi Gazetesi — SSB 2025', url: 'https://www.ekonomigazetesi.com/sektor-haberleri/ssb-gorgun-2025te-179-milyar-dolarlik-yeni-sozlesme-imzalandi-71356'}, {ad: 'Ekonomi Gazetesi — 2026 ocak-temmuz', url: 'https://www.ekonomigazetesi.com/sektor-haberleri/savunma-10-milyar-dolar-bandina-oturdu-84727'}]},
    {id: 'hazir-giyim', baslik: 'Tekstil ve hazır giyimde küçülme', etki: 'baski', agirlik: 2,
      kapsam: {alt: ['Tekstil, Hazır Giyim ve Deri'], isic: ['Dokuma Sanayi', 'Giyim Eşya Sanayi']},
      ozet: 'Hazır giyim ihracatı 2025\'te %6,3 düşüşle 16,8 milyar dolara geriledi; son üç yılda yüz binlerce kişilik istihdam kaybı ve ithalat artışı yaşandı. Ayakta kalan büyük oyuncular için maliyet, otomasyon, üretim kaydırma ve marka/pazar stratejisi kritik.',
      temalar: ['donusum', 'ihracat', 'organizasyon'], hizmetler: ['İş dönüşümü ve inovasyon', 'Tedarik zinciri ve operasyonlar', 'Müşteri ve büyüme', 'Teşvik Danışmanlık Hizmetleri'],
      tarih: '2026-02', kaynak: [{ad: 'Bloomberg HT — TİM / hazır giyim', url: 'https://www.bloomberght.com/tim-baskani-gultepe-moda-endustrisini-feda-etmeyecegiz-3768335'}, {ad: 'Sözcü — istihdam kaybı', url: 'https://www.sozcu.com.tr/turk-tekstili-kan-agliyor-380-bin-kisi-issiz-kaldi-p285366'}]},
    {id: 'beyaz-esya', baslik: 'Beyaz eşyada üretim ve ihracat daralıyor', etki: 'baski', agirlik: 2,
      kapsam: {isic: ['Elektrik Makineleri, Aletleri ve Cihazları Sanayi'], alt: ['Mobilya ve Ev Ürünleri']},
      ozet: 'TÜRKBESD verilerine göre 2026\'nın ilk dokuz ayında beyaz eşya ihracatı %17, üretim %11 geriledi; GEKAP ve girdi maliyetleri ek baskı yaratıyor. Verimlilik, maliyet ve pazar çeşitlendirme programları öne çıkıyor.',
      temalar: ['donusum', 'ihracat'], hizmetler: ['İş dönüşümü ve inovasyon', 'Tedarik zinciri ve operasyonlar', 'Dolaylı Vergi Danışmanlık Hizmetleri'],
      tarih: '2026-10', kaynak: [{ad: 'Bloomberg HT — TÜRKBESD 9 ay', url: 'https://www.bloomberght.com/beyaz-esya-sektorunde-ihracat-ve-uretimde-daralma-surdu-3792861'}]},
    {id: 'gida', baslik: 'Gıdada maliyet bazlı rekabet kaybı', etki: 'baski', agirlik: 2,
      kapsam: {alt: ['Gıda ve İçecek'], isic: ['Gıda Maddeleri Sanayi', 'Başka Yerde Sınıflandırılmamış Gıda Maddeleri Sanayi', 'İçki Sanayi (Alkollü ve Alkolsüz)']},
      ozet: 'TÜSİAD-RGE\'ye göre 2026 ilk çeyreğinde en sert rekabet kaybı gıda imalatında yaşandı: yurt içi maliyetler rakiplerin yaklaşık beş katı hızla arttı. Gıda, ISO listelerinin en kalabalık sektörü; verimlilik, tedarik ve fiyatlama çalışmaları için geniş taban.',
      temalar: ['donusum', 'ihracat'], hizmetler: ['Tedarik zinciri ve operasyonlar', 'Data ve analitik', 'Müşteri ve büyüme'],
      tarih: '2026-06', kaynak: [{ad: 'TÜSİAD-RGE Sektörel 2026Ç1', url: 'https://www.tusiad.org/images/pdf/rekabet-gucu-endeksi/TUSIAD-RGE-SEKTOREL-2026C1.pdf'}, {ad: 'Dünya — gıdada maliyet', url: 'https://www.dunya.com/ekonomi/gidada-dengeyi-uc-etken-bozdu-haberi-832832'}]},
    {id: 'rekabet-genel', baslik: 'İmalatta rekabet gücü tarihi dipte', etki: 'baski', agirlik: 1,
      kapsam: {isic: ['Diğer Kimyasal Ürünler Sanayi', 'Ana Kimya Sanayi', 'Başka Yerde Sınıflandırılmamış Plastik Ürünler Sanayi', 'Makine Sanayi (Elektrikli Olanlar Hariç)', 'Elektrik Makineleri, Aletleri ve Cihazları Sanayi']},
      ozet: 'TÜSİAD-RGE 2026 ilk çeyreğinde kimya, kauçuk-plastik ve elektrikli teçhizatta belirgin, makine-teçhizatta süregelen rekabet gücü kaybı gösteriyor. Maliyet dönüşümü ve operasyonel verimlilik talebi artıyor.',
      temalar: ['donusum'], hizmetler: ['İş dönüşümü ve inovasyon', 'Tedarik zinciri ve operasyonlar'],
      tarih: '2026-06', kaynak: [{ad: 'TÜSİAD-RGE Sektörel 2026Ç1', url: 'https://www.tusiad.org/images/pdf/rekabet-gucu-endeksi/TUSIAD-RGE-SEKTOREL-2026C1.pdf'}]}
  ]
};
