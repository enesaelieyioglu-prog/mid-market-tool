/* =========================================================================
   EY SEKTÖR TASNİFİ VE BÖLGE / OFİS KURALLARI
   - Firmalar NACE (2 hane) koduna göre EY sektörüne ve alt sektörüne atanır.
   - "isicKural": İSO sektör adında geçen ifadeye göre NACE atamasını ezer.
   - "isimKural": firma adında geçen ifadeye göre en son ezer (ör. savunma firmaları). İsteğe bağlı
     4. alan: kuralın geçerli olduğu NACE kodları (boşsa her NACE'de geçerli). Sonraki kural öncekini ezer.
   - Sahiplik = Kamu olan firmalar ayrıca "Kamu Sektörü" katmanıyla işaretlenir.
   - 9 EY sektörü (2026 güncel kırılım): İleri Üretim, Otomotiv ve Mobilite · Havacılık ve Savunma Sanayii · Enerji ve Kaynaklar ·
     Tüketici Ürünleri ve Perakende · Teknoloji, Medya ve Telekom · Sağlık ve Yaşam Bilimleri · Gayrimenkul, İnşaat ve Turizm ·
     Finansal Hizmetler · Özel Sermaye ve Yatırım Fonları. "aciklamalar": her sektörün tanımı, alt sektörleri ve kapsamı
     (uygulamada Sektörler sayfasında görünür). "eskiAdlar": eski sektör adlarıyla yapılmış elle değişiklikleri yeni adlara taşır.
   - Sektör liderleri ey.com/tr_tr "Yönetim Kadrosu" sayfasından alınmıştır; değişirse buradan güncelleyin.
   - "partnerler": varsayılan EY Türkiye partner listesi (hedef atama ve Partnerler sayfası için). Uygulamada
     Ayarlar ▸ Partner listesi'nden eklenip çıkarılabilir. Credential'daki yazım farkları (büyük harf, "SOYAD, AD")
     bu adlarla otomatik birleştirilir.
   - "cekirdek": potansiyel analizinde HARİÇ tutulan bölge (iller ve Kocaeli'nin Gebze bölgesi ilçeleri).
   - "ofis": her il için sorumlu EY ofisi (yakınlık/bölge varsayımı — ihtiyaca göre değiştirin).
   Bu blok JSON biçimindedir: tırnakları ve virgülleri koruyun. Kaydedip F5.
   ========================================================================= */
const SEKTOR = {
  "liderler": {
    "İleri Üretim, Otomotiv ve Mobilite": "Arda Karaçelebi",
    "Havacılık ve Savunma Sanayii": "",
    "Enerji ve Kaynaklar": "Cem Çamlı",
    "Tüketici Ürünleri ve Perakende": "Kaan Birdal",
    "Teknoloji, Medya ve Telekom": "Emre Beşli",
    "Sağlık ve Yaşam Bilimleri": "Ahmet Sağlı",
    "Gayrimenkul, İnşaat ve Turizm": "",
    "Finansal Hizmetler": "Levent Atakan",
    "Özel Sermaye ve Yatırım Fonları": "Musa Gezer",
    "Kamu Sektörü": "Kerem Kaçar"
  },
  "partnerler": [
    "Serhat Akmeşe",
    "Mert Saraçözü"
  ],
  "nace": {
    "05": [
      "Enerji ve Kaynaklar",
      "Madencilik ve Metaller"
    ],
    "06": [
      "Enerji ve Kaynaklar",
      "Petrol ve Gaz"
    ],
    "07": [
      "Enerji ve Kaynaklar",
      "Madencilik ve Metaller"
    ],
    "08": [
      "Enerji ve Kaynaklar",
      "Madencilik ve Metaller"
    ],
    "10": [
      "Tüketici Ürünleri ve Perakende",
      "Gıda ve İçecek"
    ],
    "11": [
      "Tüketici Ürünleri ve Perakende",
      "Gıda ve İçecek"
    ],
    "12": [
      "Tüketici Ürünleri ve Perakende",
      "Tütün"
    ],
    "13": [
      "Tüketici Ürünleri ve Perakende",
      "Tekstil, Hazır Giyim ve Deri"
    ],
    "14": [
      "Tüketici Ürünleri ve Perakende",
      "Tekstil, Hazır Giyim ve Deri"
    ],
    "15": [
      "Tüketici Ürünleri ve Perakende",
      "Tekstil, Hazır Giyim ve Deri"
    ],
    "16": [
      "İleri Üretim, Otomotiv ve Mobilite",
      "Endüstriyel üretim"
    ],
    "17": [
      "İleri Üretim, Otomotiv ve Mobilite",
      "Endüstriyel üretim"
    ],
    "18": [
      "İleri Üretim, Otomotiv ve Mobilite",
      "Endüstriyel üretim"
    ],
    "19": [
      "Enerji ve Kaynaklar",
      "Petrol ve Gaz"
    ],
    "20": [
      "İleri Üretim, Otomotiv ve Mobilite",
      "Endüstriyel üretim"
    ],
    "21": [
      "Sağlık ve Yaşam Bilimleri",
      "İlaç"
    ],
    "22": [
      "İleri Üretim, Otomotiv ve Mobilite",
      "Endüstriyel üretim"
    ],
    "23": [
      "İleri Üretim, Otomotiv ve Mobilite",
      "Endüstriyel üretim"
    ],
    "24": [
      "Enerji ve Kaynaklar",
      "Madencilik ve Metaller"
    ],
    "25": [
      "İleri Üretim, Otomotiv ve Mobilite",
      "Makine ve ekipman"
    ],
    "26": [
      "Teknoloji, Medya ve Telekom",
      "Elektronik ve Teknoloji Donanımı"
    ],
    "27": [
      "İleri Üretim, Otomotiv ve Mobilite",
      "Makine ve ekipman"
    ],
    "28": [
      "İleri Üretim, Otomotiv ve Mobilite",
      "Makine ve ekipman"
    ],
    "29": [
      "İleri Üretim, Otomotiv ve Mobilite",
      "Otomotiv ve yan sanayi"
    ],
    "30": [
      "İleri Üretim, Otomotiv ve Mobilite",
      "Mobilite"
    ],
    "31": [
      "Tüketici Ürünleri ve Perakende",
      "Mobilya ve Ev Ürünleri"
    ],
    "32": [
      "Tüketici Ürünleri ve Perakende",
      "Diğer Tüketim Ürünleri"
    ],
    "33": [
      "İleri Üretim, Otomotiv ve Mobilite",
      "Makine ve ekipman"
    ],
    "35": [
      "Enerji ve Kaynaklar",
      "Elektrik ve Yenilenebilir Enerji"
    ]
  },
  "isicKural": [
    [
      "Sağlık Amaçlı",
      "Sağlık ve Yaşam Bilimleri",
      "Medikal Cihaz ve Hassas Aletler"
    ],
    [
      "Lastik Ürünleri",
      "İleri Üretim, Otomotiv ve Mobilite",
      "Otomotiv ve yan sanayi"
    ]
  ],
  "isimKural": [
    [
      "raylı",
      "İleri Üretim, Otomotiv ve Mobilite",
      "Raylı sistemler"
    ],
    [
      "vagon",
      "İleri Üretim, Otomotiv ve Mobilite",
      "Raylı sistemler"
    ],
    [
      "lokomotif",
      "İleri Üretim, Otomotiv ve Mobilite",
      "Raylı sistemler"
    ],
    [
      "savunma",
      "Havacılık ve Savunma Sanayii",
      "Savunma"
    ],
    [
      "roketsan",
      "Havacılık ve Savunma Sanayii",
      "Savunma"
    ],
    [
      "fnss",
      "Havacılık ve Savunma Sanayii",
      "Savunma"
    ],
    [
      "makina ve kimya endüstrisi",
      "Havacılık ve Savunma Sanayii",
      "Savunma"
    ],
    [
      "makine ve kimya endüstrisi",
      "Havacılık ve Savunma Sanayii",
      "Savunma"
    ],
    [
      "aselsan",
      "Havacılık ve Savunma Sanayii",
      "Savunma elektroniği"
    ],
    [
      "havelsan",
      "Havacılık ve Savunma Sanayii",
      "Savunma elektroniği"
    ],
    [
      "havacılık",
      "Havacılık ve Savunma Sanayii",
      "Havacılık",
      [
        "25",
        "26",
        "27",
        "28",
        "30",
        "33"
      ]
    ],
    [
      "uçak",
      "Havacılık ve Savunma Sanayii",
      "Havacılık",
      [
        "25",
        "26",
        "27",
        "28",
        "30",
        "33"
      ]
    ],
    [
      "tusaş",
      "Havacılık ve Savunma Sanayii",
      "Havacılık"
    ],
    [
      "uzay",
      "Havacılık ve Savunma Sanayii",
      "Uzay",
      [
        "26",
        "30"
      ]
    ],
    [
      "teknik a.ş",
      "Havacılık ve Savunma Sanayii",
      "MRO / havacılık bakım hizmetleri",
      [
        "30",
        "33"
      ]
    ],
    [
      "eti maden",
      "Enerji ve Kaynaklar",
      "Madencilik ve Metaller"
    ],
    [
      "ilaç",
      "Sağlık ve Yaşam Bilimleri",
      "İlaç"
    ],
    [
      "tarım ilaç",
      "İleri Üretim, Otomotiv ve Mobilite",
      "Endüstriyel üretim"
    ]
  ],
  "cekirdek": {
    "iller": [
      "İstanbul",
      "Bursa",
      "Tekirdağ"
    ],
    "ilceler": {
      "Kocaeli": [
        "Gebze",
        "Çayırova",
        "Darıca",
        "Dilovası"
      ]
    },
    "ad": "Çekirdek Marmara (İstanbul, Gebze bölgesi, Bursa, Tekirdağ)"
  },
  "ofis": {
    "varsayilanBolge": {
      "Marmara": "İstanbul",
      "Ege": "İzmir",
      "İç Anadolu": "Ankara",
      "Karadeniz": "Ankara",
      "Akdeniz": "Adana",
      "Güneydoğu Anadolu": "Adana",
      "Doğu Anadolu": "Ankara"
    },
    "ilIstisna": {
      "Bursa": "Bursa",
      "Balıkesir": "Bursa",
      "Bilecik": "Bursa",
      "Çanakkale": "Bursa",
      "Yalova": "Bursa",
      "Eskişehir": "Bursa",
      "Kütahya": "Bursa",
      "Düzce": "İstanbul",
      "Bolu": "İstanbul",
      "Sakarya": "İstanbul",
      "Kocaeli": "İstanbul",
      "Malatya": "Adana",
      "Elazığ": "Adana",
      "Antalya": "İzmir",
      "Isparta": "İzmir",
      "Burdur": "İzmir"
    }
  },
  "eskiAdlar": {
    "İleri Üretim ve Mobilite": "İleri Üretim, Otomotiv ve Mobilite",
    "Teknoloji, Medya ve Telekomünikasyon": "Teknoloji, Medya ve Telekom",
    "Özel Sermaye Fonları": "Özel Sermaye ve Yatırım Fonları",
    "Gayrimenkul ve İnşaat": "Gayrimenkul, İnşaat ve Turizm"
  },
  "aciklamalar": {
    "İleri Üretim, Otomotiv ve Mobilite": {
      "kisa": "Makine, endüstriyel üretim, otomotiv ve yan sanayi, raylı sistemler ve mobilite.",
      "alt": [
        "Makine ve ekipman",
        "Endüstriyel üretim",
        "Otomotiv ve yan sanayi",
        "Raylı sistemler",
        "Mobilite"
      ],
      "kapsam": "NACE 25, 27, 28, 33 (makine, elektrikli ekipman, metal ürün, bakım-onarım) · 29 (motorlu araçlar) · 30 (gemi, raylı araç; havacılık/savunma hariç) · 16–18, 20, 22, 23 (kağıt-ambalaj, kimya, plastik, yapı malzemeleri — endüstriyel üretim). Lastik üreticileri otomotiv yan sanayi."
    },
    "Havacılık ve Savunma Sanayii": {
      "kisa": "Havacılık, savunma, uzay, savunma elektroniği ve havacılık bakım (MRO).",
      "alt": [
        "Havacılık",
        "Savunma",
        "Uzay",
        "Savunma elektroniği",
        "MRO / havacılık bakım hizmetleri"
      ],
      "kapsam": "Firma adı kurallarıyla belirlenir: savunma, havacılık, uzay, uçak, Aselsan, Roketsan, Havelsan, TUSAŞ, MKE, FNSS vb. NACE 30'daki uçak/uzay üreticileri."
    },
    "Enerji ve Kaynaklar": {
      "kisa": "Elektrik ve yenilenebilir enerji, petrol-gaz ve rafineri, madencilik ve metaller (demir-çelik dahil).",
      "alt": [
        "Elektrik ve Yenilenebilir Enerji",
        "Petrol ve Gaz",
        "Madencilik ve Metaller"
      ],
      "kapsam": "NACE 05–08 (madencilik) · 19 (rafineri) · 24 (ana metal) · 35 (elektrik, gaz)."
    },
    "Tüketici Ürünleri ve Perakende": {
      "kisa": "Gıda-içecek, tütün, tekstil-hazır giyim-deri, mobilya ve diğer tüketim ürünleri.",
      "alt": [
        "Gıda ve İçecek",
        "Tütün",
        "Tekstil, Hazır Giyim ve Deri",
        "Mobilya ve Ev Ürünleri",
        "Diğer Tüketim Ürünleri"
      ],
      "kapsam": "NACE 10–15, 31, 32."
    },
    "Teknoloji, Medya ve Telekom": {
      "kisa": "Elektronik ve teknoloji donanımı, yazılım, medya ve telekomünikasyon.",
      "alt": [
        "Elektronik ve Teknoloji Donanımı"
      ],
      "kapsam": "NACE 26 (bilgisayar, elektronik, optik). Savunma elektroniği firmaları Havacılık ve Savunma'ya alınır."
    },
    "Sağlık ve Yaşam Bilimleri": {
      "kisa": "İlaç, medikal cihaz ve hassas aletler.",
      "alt": [
        "İlaç",
        "Medikal Cihaz ve Hassas Aletler"
      ],
      "kapsam": "NACE 21 · İSO sektörü 'Sağlık Amaçlı…' · adında 'ilaç' geçen firmalar (tarım ilaçları hariç)."
    },
    "Gayrimenkul, İnşaat ve Turizm": {
      "kisa": "Gayrimenkul, inşaat-taahhüt ve turizm. ISO sanayi listelerinde nadirdir; elle atama ile kullanılır.",
      "alt": [
        "Gayrimenkul",
        "İnşaat",
        "Turizm"
      ],
      "kapsam": "Varsayılan NACE eşlemesi yok; firma detayındaki Düzenle kartından veya toplu düzenleme ile atanır."
    },
    "Finansal Hizmetler": {
      "kisa": "Banka, sigorta, varlık yönetimi. ISO sanayi listelerinde yoktur; credential müşterileri için.",
      "alt": [
        "Bankacılık",
        "Sigorta",
        "Varlık Yönetimi"
      ],
      "kapsam": "Varsayılan NACE eşlemesi yok."
    },
    "Özel Sermaye ve Yatırım Fonları": {
      "kisa": "Özel sermaye ve yatırım fonları ile portföy şirketleri.",
      "alt": [
        "Özel Sermaye",
        "Yatırım Fonları"
      ],
      "kapsam": "Varsayılan NACE eşlemesi yok; fon portföyündeki firmalar elle işaretlenebilir."
    },
    "Kamu Sektörü": {
      "kisa": "Kamu sermayeli kuruluşlar (ayrı katman; firmanın asıl sektörü korunur).",
      "alt": [],
      "kapsam": "İSO verisinde kamu payı ≥ %50 olan firmalar."
    }
  }
};
