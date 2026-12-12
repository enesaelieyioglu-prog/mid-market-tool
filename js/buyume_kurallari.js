/* =========================================================================
   BÜYÜME ALANLARI (GROWTH HEADS) KURALLARI — Yönetici sayfasının mantığı
   Her "aday" bir EY sektörü × ihtiyaç teması çiftidir (ör. Otomotiv × Sürdürülebilirlik).
   Adaylar dört soruya göre puanlanır:
     1) PAZAR   — sektör gerçekten büyüyor mu? (USD bazında, aynı firma seti)
     2) İHTİYAÇ — sektördeki firmaların ne kadarında bu temada güçlü ihtiyaç sinyali var?
     3) KAZANMA — EY'nin bu sektörde / temada konumu (penetrasyon, referans, kazanma oranı)
     4) ÖDÜL    — hedef firma sayısı × tipik iş büyüklüğü × gerçekçi kazanma olasılığı
   Çekicilik = Pazar + İhtiyaç;  Kazanma gücü = EY konumu.  İkisi de 0–100 (sektörler arası sıra yüzdeliği).
   Değerleri değiştirip kaydedin ve sayfayı yenileyin (F5).
   ========================================================================= */
const BUYUME = {
  // Yıllık ortalama USD/TRY kuru (TL ciroyu USD'ye çevirip enflasyon etkisini ayıklamak için).
  // Yaklaşık değerlerdir; TCMB yıllık ortalamalarıyla güncelleyin. Yeni yıl eklenince buraya da ekleyin.
  usdTryOrtalama: {2019: 5.67, 2020: 7.01, 2021: 8.89, 2022: 16.57, 2023: 23.78, 2024: 32.84, 2025: 39.50, 2026: 45.00},

  // Çekicilik ağırlıkları (toplam 100)
  cekicilik: {
    usdBuyume: 30,      // aynı firmaların USD bazında yıllık bileşik büyümesi
    genislik: 10,       // sektörde USD bazında büyüyen firma oranı (büyüme birkaç devden mi geliyor?)
    olcek: 15,          // sektörün toplam ciro payı (pazarın büyüklüğü)
    karlilik: 5,        // FAVÖK marjı değişimi (iyileşen marj = harcama kapasitesi)
    ihtiyac: 40         // sektör firmalarında bu temada "Güçlü" ihtiyaç sinyali oranı
  },
  // Kazanma gücü ağırlıkları (toplam 100) — credential yüklü değilse hesaplanmaz
  kazanma: {
    penetrasyon: 35,    // sektördeki ISO firmalarının EY ilişkisi oranı
    temaReferansi: 45,  // bu sektörde bu temada kazanılmış iş (referans) sayısı
    kazanmaOrani: 20    // sektördeki açık fırsatların kazanıma dönüşme oranı
  },
  // Nihai skor (sıralama) ağırlıkları: 4 sorunun birleşimi. Ödül = beklenen gelirin adaylar arası sırası
  // (küçük ama hızlı büyüyen nişlerin, önemsiz gelirle büyüme alanı seçilmesini önler).
  skor: {cekicilik: 45, kazanma: 30, odul: 25},
  esik: {
    cekicilik: 50,      // ≥ bu puan "çekici"
    kazanma: 50,        // ≥ bu puan "güçlü konum"
    minFirma: 4,        // adayın listelenmesi için sektörde en az bu kadar güçlü ihtiyaçlı firma
    secimMinHedef: 8,   // büyüme alanı / yatırım bahsi seçilmesi için en az bu kadar hedef firma (yeni + çapraz)
    minSektorFirma: 5,  // en az bu kadar firması olan sektörler değerlendirilir
    buyumeAlaniSayisi: 4,   // "Hücum et" kutusundan seçilecek büyüme alanı sayısı
    yatirimBahsi: 1,        // "İnşa et" kutusundan eklenecek yatırım bahsi sayısı
    sektorBasinaEnFazla: 2  // aynı sektörden en fazla kaç büyüme alanı
  },
  // Ödül hesabı: hedef firma × medyan iş büyüklüğü × kazanma olasılığı
  odul: {
    kazanmaOlasiligi: {yeniMusteri: 0.15, caprazSatis: 0.30},
    // Credential'da o temada Contracted Value yoksa kullanılacak varsayılan medyan iş büyüklüğü (USD)
    varsayilanIsBuyuklugu: {surdurulebilirlik: 150000, organizasyon: 120000, yonetisim: 100000, donusum: 250000, ihracat: 80000}
  },
  // Kutu adları ve önerilen hamle
  kutular: {
    hucum: {ad: 'Hücum et', renk: '#168A52', hamle: 'Büyüme alanı: kaynak, partner sahipliği ve hedef listeyle aktif satış.'},
    insa: {ad: 'İnşa et', renk: '#FF9831', hamle: 'Yatırım bahsi: referans projesi, ekip ve pazarlama ile konum inşa et.'},
    savun: {ad: 'Savun', renk: '#2457A6', hamle: 'Mevcut müşterileri koru, çapraz satış ve yenileme odaklı ilerle.'},
    izle: {ad: 'İzle', renk: '#9FA0AD', hamle: 'Fırsatçı yaklaş; yatırım yapma, gelişmeleri izle.'}
  },
  // Sektör ve firma rolleri (Sektörler sayfası, Firma önerileri) — Gaziantep çalışmasıyla aynı mantık
  roller: {
    firmaHizliYuzdelik: 0.75,  // firma "hızlı" = USD YBBO bu yüzdeliğin üstünde (0.75 → en hızlı %25)
    sektorMinFirma: 5,         // en az bu kadar firması olan sektör sınıflanır
    sektorMinAyniFirma: 3      // USD büyümesi için iki yılda da listede olan en az firma sayısı
  }
};
