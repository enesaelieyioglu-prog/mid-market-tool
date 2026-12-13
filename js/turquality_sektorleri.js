/* =========================================================================
   TURQUALITY / İHRACAT SEKTÖR SINIFLANDIRMASI (düzenlenebilir)
   Üst çubukta "Sektör: Turquality" seçilince tüm sayfalarda EY sektörü yerine bu sınıflandırma kullanılır.
   - mal: Mal ihracatı sektörleri (TİM ihracatçı birlikleri sektör ayrımına dayanır).
     İSO firmaları "ISIC Sektör Tanımı" adıyla (isic) eşlenir; eşleşmezse NACE 2 hane (nace) kullanılır.
   - hizmet: Hizmet ihracatı sektörleri (Ticaret Bakanlığı hizmet sektörleri destek mevzuatındaki başlıklara dayanır).
     Kurum katmanındaki kayıtlar "kurumTur" ile hizmet sektörüne bağlanır.
   Eşleşmeler yaklaşıktır; bir firmanın sektörünü Firmalar ▸ firma ▸ Düzenle ile elle değiştirebilirsiniz.
   ========================================================================= */
const TQ_SEKTOR = {
  mal: {
    isic: {
      'Gıda Maddeleri Sanayi': 'Gıda, tarım ve hayvansal ürünler',
      'Başka Yerde Sınıflandırılmamış Gıda Maddeleri Sanayi': 'Gıda, tarım ve hayvansal ürünler',
      'İçki Sanayi (Alkollü ve Alkolsüz)': 'Gıda, tarım ve hayvansal ürünler',
      'Tütün İşleme Sanayi': 'Tütün ve tütün mamulleri',
      'Dokuma Sanayi': 'Tekstil ve hammaddeleri',
      'Giyim Eşya Sanayi': 'Hazırgiyim ve konfeksiyon',
      'Taşıt Araçları Sanayi': 'Otomotiv endüstrisi',
      'Elektrik Makineleri, Aletleri ve Cihazları Sanayi': 'Elektrik ve elektronik',
      'Makine Sanayi (Elektrikli Olanlar Hariç)': 'Makine ve aksamları',
      'Demir-Çelik Ana Metal Sanayi': 'Çelik',
      'Demir-Çelik Dışında Ana Metal Sanayi': 'Demir ve demir dışı metaller',
      'Metal Eşya Sanayi': 'Demir ve demir dışı metaller',
      'Ana Kimya Sanayi': 'Kimyevi maddeler ve mamulleri',
      'Diğer Kimyasal Ürünler Sanayi': 'Kimyevi maddeler ve mamulleri',
      'Başka Yerde Sınıflandırılmamış Plastik Ürünler Sanayi': 'Kimyevi maddeler ve mamulleri',
      'Lastik Ürünleri Sanayi': 'Kimyevi maddeler ve mamulleri',
      'Petrol Ürünleri Sanayi': 'Kimyevi maddeler ve mamulleri',
      'Taş ve Toprağa Dayalı Diğer Sanayi': 'Çimento, cam, seramik ve toprak ürünleri',
      'Çanak, Çömlek, Çini, Porselen Sanayi': 'Çimento, cam, seramik ve toprak ürünleri',
      'Cam ve Camdan Mamul Eşya Sanayi': 'Çimento, cam, seramik ve toprak ürünleri',
      'Kağıt ve Kağıt Ürünleri Sanayi': 'Mobilya, kağıt ve orman ürünleri',
      'Ağaç ve Mantar Ürünleri Sanayi': 'Mobilya, kağıt ve orman ürünleri',
      'Ağaç, Mobilya ve Mefruşat Sanayi': 'Mobilya, kağıt ve orman ürünleri',
      'Basım Sanayi': 'Mobilya, kağıt ve orman ürünleri',
      'Madencilik ve Taşocakçılığı': 'Madencilik ürünleri',
      'Elektrik Sektörü': 'Enerji (ihracat dışı)',
      'Mesleki, Bilimsel, Sağlık Amaçlı Aletler ve Malzemeler Sanayi': 'Elektrik ve elektronik',
      'Diğer İmalat Sanayi': 'Diğer sanayi ürünleri'
    },
    // NACE 2 hane → sektör (isic eşleşmezse)
    nace: {'01': 'Gıda, tarım ve hayvansal ürünler', '03': 'Gıda, tarım ve hayvansal ürünler', '10': 'Gıda, tarım ve hayvansal ürünler', '11': 'Gıda, tarım ve hayvansal ürünler',
      '12': 'Tütün ve tütün mamulleri', '13': 'Tekstil ve hammaddeleri', '14': 'Hazırgiyim ve konfeksiyon', '15': 'Deri ve deri mamulleri', '16': 'Mobilya, kağıt ve orman ürünleri',
      '17': 'Mobilya, kağıt ve orman ürünleri', '18': 'Mobilya, kağıt ve orman ürünleri', '19': 'Kimyevi maddeler ve mamulleri', '20': 'Kimyevi maddeler ve mamulleri',
      '21': 'Kimyevi maddeler ve mamulleri', '22': 'Kimyevi maddeler ve mamulleri', '23': 'Çimento, cam, seramik ve toprak ürünleri', '24': 'Çelik', '25': 'Demir ve demir dışı metaller',
      '26': 'Elektrik ve elektronik', '27': 'Elektrik ve elektronik', '28': 'Makine ve aksamları', '29': 'Otomotiv endüstrisi', '30': 'Savunma ve havacılık sanayi',
      '31': 'Mobilya, kağıt ve orman ürünleri', '32': 'Mücevher ve diğer', '05': 'Madencilik ürünleri', '07': 'Madencilik ürünleri', '08': 'Madencilik ürünleri', '35': 'Enerji (ihracat dışı)'},
    // Firma adına göre öncelikli kurallar (ör. savunma firmaları "Taşıt Araçları" altında görünse de)
    isim: [['aselsan', 'Savunma ve havacılık sanayi'], ['tusaş', 'Savunma ve havacılık sanayi'], ['roketsan', 'Savunma ve havacılık sanayi'], ['havelsan', 'Savunma ve havacılık sanayi'],
      ['otokar', 'Savunma ve havacılık sanayi'], ['fnss', 'Savunma ve havacılık sanayi'], ['bmc', 'Otomotiv endüstrisi'], ['halı', 'Halı'], ['kilim', 'Halı'], ['deri', 'Deri ve deri mamulleri'],
      ['mücevher', 'Mücevher ve diğer'], ['kuyum', 'Mücevher ve diğer'], ['tersane', 'Gemi, yat ve hizmetleri'], ['denizcilik', 'Gemi, yat ve hizmetleri'], ['klima', 'İklimlendirme sanayi'],
      ['iklimlendirme', 'İklimlendirme sanayi'], ['zeytin', 'Gıda, tarım ve hayvansal ürünler'], ['fındık', 'Gıda, tarım ve hayvansal ürünler']]
  },
  hizmet: ['Turizm ve konaklama', 'Sağlık turizmi ve sağlık hizmetleri', 'Eğitim', 'Bilişim ve yazılım', 'Film, dizi ve yayıncılık', 'Oyun ve e-spor',
    'Lojistik ve taşımacılık', 'Yönetim danışmanlığı', 'Tasarım', 'Yurt dışı müteahhitlik, mühendislik ve mimarlık', 'Diğer hizmetler'],
  // Kurum katmanındaki tür → hizmet sektörü
  kurumTur: {'Otel / konaklama': 'Turizm ve konaklama', 'Seyahat / tur operatörü': 'Turizm ve konaklama', 'Hastane / sağlık': 'Sağlık turizmi ve sağlık hizmetleri', 'Özel üniversite / eğitim': 'Eğitim',
    'Hizmet ihracatçısı': 'Diğer hizmetler', 'Ticaret odası üyesi': 'Diğer hizmetler', 'Sanayi odası üyesi': null, 'Diğer': null}
};
