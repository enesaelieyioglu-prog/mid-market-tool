/* =========================================================================
   İHTİYAÇ SEGMENTİ KURALLARI
   Bu dosya yalnızca ayar içerir; puanlar buna göre hesaplanır.
   Eşikleri, sektör listelerini ve puan ağırlıklarını buradan değiştirebilirsiniz.
   Kaydedip sayfayı yenileyin (F5).
   Puan 0–100: ≥ GUCLU "Güçlü", ≥ ORTA "Orta", altı "Zayıf".
   ========================================================================= */
const IHTIYAC = {
  GUCLU: 50,
  ORTA: 30,

  // ---------------- 1) Sürdürülebilirlik / ESG ----------------
  surdurulebilirlik: {
    ad: 'Sürdürülebilirlik / ESG',
    kisa: 'ESG',
    // Enerji ve emisyon yoğun sektörler (İSO "ISIC Sektör Tanımı" adlarıyla birebir)
    yuksekEtkiSektor: ['Demir-Çelik Ana Metal Sanayi', 'Demir-Çelik Dışında Ana Metal Sanayi', 'Taş ve Toprağa Dayalı Diğer Sanayi',
      'Ana Kimya Sanayi', 'Petrol Ürünleri Sanayi', 'Elektrik Sektörü', 'Kağıt ve Kağıt Ürünleri Sanayi', 'Madencilik ve Taşocakçılığı',
      'Cam ve Camdan Mamul Eşya Sanayi', 'Çanak, Çömlek, Çini, Porselen Sanayi'],
    ortaEtkiSektor: ['Dokuma Sanayi', 'Giyim Eşya Sanayi', 'Gıda Maddeleri Sanayi', 'Taşıt Araçları Sanayi', 'Diğer Kimyasal Ürünler Sanayi',
      'Başka Yerde Sınıflandırılmamış Plastik Ürünler Sanayi', 'Lastik Ürünleri Sanayi', 'Metal Eşya Sanayi', 'İçki Sanayi (Alkollü ve Alkolsüz)'],
    // AB Sınırda Karbon Düzenleme Mekanizması (SKDM/CBAM) kapsamındaki ürün gruplarına denk gelen sektörler
    cbamSektor: ['Demir-Çelik Ana Metal Sanayi', 'Demir-Çelik Dışında Ana Metal Sanayi', 'Taş ve Toprağa Dayalı Diğer Sanayi', 'Ana Kimya Sanayi', 'Elektrik Sektörü'],
    buyukIhracatBinDolar: 50000,          // 50 milyon $ ve üzeri ihracat → tedarik zinciri / müşteri baskısı
    // KGK TSRS kapsam eşikleri (1.1.2025 ve sonrası dönemler): art arda iki dönemde 3 ölçütten en az 2'si aşılırsa kapsamda
    tsrs: {aktifTL: 1e9, netSatisTL: 2e9, calisan: 500},
    puan: {yuksekEtki: 40, ortaEtki: 20, cbamIhracatci: 25, buyukIhracat: 15, tsrs: 20}
  },

  // ---------------- 2) Organizasyonel yapılanma ----------------
  organizasyon: {
    ad: 'Organizasyonel yapılanma',
    kisa: 'Organizasyon',
    buyukCalisan: 1000, cokBuyukCalisan: 3000,
    calisanArtisOrani: 0.20,              // aynı firmada baz → son yıl çalışan artışı ≥ %20
    calisanArtisKisi: 300,                // veya ≥ 300 kişi
    siraYukselisi: 100,                   // birleşik sırada ≥ 100 basamak yükseliş
    puan: {buyukCalisan: 25, cokBuyukCalisan: 15, calisanArtisi: 30, siraYukselisi: 20, listeAtlama: 20}
  },

  // ---------------- 3) Kurumsal yönetişim ----------------
  yonetisim: {
    ad: 'Kurumsal yönetişim',
    kisa: 'Yönetişim',
    yasEsigi: 30, yasliEsik: 50,          // kuruluş yılı "Firma ek bilgileri"nden gelir
    buyukSira: 250,                       // birleşik sıra ≤ 250 → büyük ölçek
    puan: {yas30: 40, yas50: 10, aileOzel: 25, aileBeyan: 15, halkaAcik: 15, buyukOlcek: 10}
  },

  // ---------------- 4) Dönüşüm ----------------
  donusum: {
    ad: 'Dönüşüm (büyüme / verimlilik)',
    kisa: 'Dönüşüm',
    ybboYuzdelik: 0.80,                   // net satış YBBO'su tüm firmaların en üst %20'sinde
    siraYukselisi: 150,
    favokMarjDususPuan: 0.03,             // FAVÖK marjı baz yıla göre ≥ 3 puan düşmüş
    puan: {hizliBuyume: 35, siraYukselisi: 20, marjDusus: 25, zarar: 20}
  },

  // ---------------- 5) İhracat ve markalaşma (Turquality) ----------------
  ihracat: {
    ad: 'İhracat & markalaşma (Turquality)',
    kisa: 'İhracat',
    ihracatYbbo: 0.15,                    // $ bazında ihracat YBBO ≥ %15
    anlamliIhracatBinDolar: 20000,        // ≥ 20 milyon $
    markaSektor: ['Gıda Maddeleri Sanayi', 'Giyim Eşya Sanayi', 'Dokuma Sanayi', 'Ağaç, Mobilya ve Mefruşat Sanayi', 'Çanak, Çömlek, Çini, Porselen Sanayi',
      'Elektrik Makineleri, Aletleri ve Cihazları Sanayi', 'Taşıt Araçları Sanayi', 'İçki Sanayi (Alkollü ve Alkolsüz)', 'Başka Yerde Sınıflandırılmamış Gıda Maddeleri Sanayi',
      'Cam ve Camdan Mamul Eşya Sanayi', 'Makine Sanayi (Elektrikli Olanlar Hariç)'],
    puan: {ihracatBuyume: 40, anlamliIhracat: 20, yerliSermaye: 20, markaSektor: 20}
  }
};
