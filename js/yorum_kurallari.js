/* =========================================================================
   CREDENTIAL YORUM KURALLARI
   Credential yüklendiğinde her engagement; Engagement Name + Service Line +
   Sub Service Line/SMU metnine göre aşağıdaki etiketleri alır.
   - Büyük/küçük harf ve Türkçe karakter farkı (İ/I/ı, Ş/S, Ü/U…) önemsizdir.
   - 4 harf ve daha kısa kelimeler (ESG, ERM, TOM, SAP…) tam kelime olarak aranır;
     uzunlar kelime başından aranır ("sustainab" → sustainability, sustainable).
   - Etiketler Engagement Name + Sub Service Line/SMU metninden çıkarılır; Service Line
     yalnızca hiçbir etiket bulunamazsa yedek olarak kullanılır.
   - "haric": bu ifadelerden biri geçiyorsa o etiket verilmez (ör. "internal audit" bağımsız denetim değildir).
   Yeni kelime eklemek için listeye ekleyip kaydedin ve sayfayı yenileyin (F5).
   Uygulama ▸ EY Credentials ▸ "Sınıflandırılamayan engagement'lar" listesi hangi
   kelimelerin eksik olduğunu gösterir.
   ========================================================================= */
const YORUM = {
  // ---- İhtiyaç temalarına karşılık gelen hizmet etiketleri (segment teması ile eşleşir) ----
  temalar: {
    ESG: {ad: 'Sürdürülebilirlik / ESG', segment: 'surdurulebilirlik',
      kelimeler: ['sustainab', 'esg', 'tsrs', 'csrd', 'esrs', 'issb', 'ifrs s1', 'ifrs s2', 'carbon', 'climate', 'ghg', 'emission', 'cbam', 'skdm',
        'decarbon', 'net zero', 'scope 3', 'green', 'taxonomy', 'biodiversity', 'tcfd', 'cdp', 'energy efficiency', 'circular', 'water footprint',
        'surdurulebilir', 'karbon', 'iklim', 'emisyon', 'yesil', 'sera gazi', 'ayak izi']},
    ORG: {ad: 'Organizasyon / İnsan', segment: 'organizasyon',
      kelimeler: ['organization', 'organisation', 'org design', 'operating model', 'tom', 'people', 'human capital', 'human resource', 'hr', 'talent',
        'performance management', 'compensation', 'reward', 'job evaluation', 'grading', 'workforce', 'culture', 'change management', 'competenc',
        'leadership', 'succession', 'onboarding', 'employee', 'payroll design', 'learning', 'organizasyon', 'insan kaynak', 'ik', 'ucret', 'yetkinlik',
        'kariyer', 'norm kadro', 'gorev tanim']},
    GOV: {ad: 'Yönetişim / Risk / Uyum', segment: 'yonetisim',
      kelimeler: ['governance', 'board', 'internal audit', 'internal control', 'icfr', 'sox', 'risk', 'erm', 'compliance', 'kvkk', 'gdpr', 'fraud',
        'forensic', 'investigation', 'family constitution', 'family business', 'policy', 'procedure', 'whistleblow', 'ethics', 'anti bribery',
        'yonetisim', 'kurumsal yonetim', 'ic denetim', 'ic kontrol', 'uyum', 'aile anayasa', 'yonetim kurulu', 'suistimal'],
      haric: ['tax compliance', 'vergi uyum', 'tax risk']},
    DIG: {ad: 'Dönüşüm / Dijital / Operasyon', segment: 'donusum',
      kelimeler: ['digital', 'transformation', 'erp', 'sap', 's 4hana', 'oracle', 'ifs', 'dynamics', 'data', 'analytics', 'ai', 'artificial intelligence',
        'automation', 'rpa', 'cyber', 'it audit', 'technology', 'cloud', 'crm', 'process', 'supply chain', 'operations', 'procurement', 'cost reduction',
        'performance improvement', 'lean', 'strategy', 'roadmap', 'pmo', 'implementation', 'finance transformation', 'dijital', 'donusum', 'surec',
        'tedarik zinciri', 'strateji', 'verimlilik', 'otomasyon']},
    TRQ: {ad: 'Turquality / Devlet destekleri / İhracat', segment: 'ihracat',
      kelimeler: ['turquality', 'government grant', 'government incentive', 'grant', 'incentive', 'export', 'brand', 'branding', 'market entry',
        'target market', 'internationali', 'tubitak', 'r d', 'kosgeb', 'ebrd', 'investment incentive', 'devlet destek', 'tesvik', 'ihracat',
        'marka', 'hedef pazar', 'arge', 'ar ge', 'yatirim tesvik', 'hibe']}
  },

  // ---- Hizmet tipi etiketleri (tema dışı; portföyü anlamak için) ----
  hizmetTipleri: {
    AUDIT: {ad: 'Bağımsız denetim / Güvence', kelimeler: ['statutory', 'audit', 'ifrs reporting', 'limited review', 'review engagement', 'agreed upon',
        'aup', 'assurance', 'group reporting', 'reporting package', 'bagimsiz denetim', 'denetim', 'sinirli denetim'],
      haric: ['internal audit', 'it audit', 'ic denetim', 'sustainab', 'esg', 'tsrs', 'climate', 'carbon', 'ghg', 'surdurulebilir']},
    TAX: {ad: 'Vergi', kelimeler: ['tax', 'transfer pricing', 'tp', 'vat', 'customs', 'payroll', 'withholding', 'tax compliance', 'tax advisory',
        'vergi', 'kdv', 'gumruk', 'transfer fiyat', 'beyanname', 'tam tasdik', 'ozel amacli']},
    CONS: {ad: 'Danışmanlık (diğer)', kelimeler: []},   // yalnızca service line yedeği için
    DEALS: {ad: 'Birleşme-satın alma / Finansal danışmanlık', kelimeler: ['due diligence', 'dd', 'valuation', 'm a', 'merger', 'acquisition', 'transaction',
        'buy side', 'sell side', 'financial model', 'restructuring', 'post merger', 'pmi', 'ipo', 'carve out', 'degerleme', 'satin alma', 'birlesme', 'halka arz']}
  },

  // Service line metnine göre yedek tip (yukarıdakilerden hiçbiri bulunamazsa)
  serviceLineYedek: [
    ['assurance', 'AUDIT'], ['tax', 'TAX'], ['strategy and transactions', 'DEALS'], ['sat', 'DEALS'], ['consulting', 'CONS']
  ],

  // ---- Credential kategorileri ----
  // Credential Excel'indeki sayfa adından (ör. "Brand New Win", "Recurring", "Expansion", "Multiple Services",
  // "Open Opportunities") veya varsa "Category / Kategori" sütunundan okunur. "kazanim: false" olanlar (açık fırsatlar)
  // EY ilişkisi sayılmaz; ayrı "açık fırsat" olarak izlenir.
  // Sıra önemlidir: ilk eşleşen kategori alınır. "Won Opportunities" geçen sayfa adları açık fırsat SAYILMAZ.
  kategoriler: [
    {ad: 'Brand New Win', kisa: 'Yeni kazanım', kazanim: true, kelimeler: ['brand new', 'new win', 'new client', 'bnw', 'yeni musteri', 'yeni kazanim']},
    {ad: 'Recurring / Expansion', kisa: 'Tekrar/genişleme', kazanim: true, kelimeler: ['recurring expansion', 'recurring and expansion', 'recurring ve expansion', 'expansion recurring']},
    {ad: 'Open Opportunity', kisa: 'Açık fırsat', kazanim: false, kelimeler: ['open opp', 'open pipeline', 'pipeline', 'acik firsat', 'acik firsatlar']},
    {ad: 'Recurring', kisa: 'Tekrarlayan', kazanim: true, kelimeler: ['recurring', 'repeat', 'tekrarlayan', 'yinelenen']},
    {ad: 'Expansion', kisa: 'Genişleme', kazanim: true, kelimeler: ['expansion', 'upsell', 'cross sell', 'genisleme']},
    {ad: 'Multiple Services', kisa: 'Çoklu hizmet', kazanim: true, kelimeler: ['multiple service', 'multi service', 'multiple', 'coklu hizmet']}
  ],

  // ---- Contracted value (sözleşme değeri) ve kurlar ----
  // Credential Excel'indeki "Contracted Value" sütununun para birimi ve çevrim kurları.
  // Uygulamada Ayarlar ▸ Kur ve para birimi'nden de değiştirilebilir (oradaki değer bunu ezer).
  deger: {
    kaynakParaBirimi: 'USD',          // Contracted Value sütununun para birimi: 'USD' | 'TRY' | 'EUR'
    kurlar: {USDTRY: 50.3, USDEUR: 0.9}, // 1 USD = 50,3 TL · 1 USD = 0,9 EUR
    yaklasanGun: 90                   // açık fırsatlarda "yaklaşan kapanış" penceresi (gün)
  },

  // ---- Sinyal eşikleri ----
  sinyal: {
    uyuyanYil: 2,          // son engagement en güncel FY'den ≥ 2 yıl önceyse "uyuyan"
    tekHatMinEngagement: 3, // tek service line ile ≥ 3 engagement → bağımlılık sinyali
    temaYenilemeYil: 2      // bir temadaki son iş ≥ 2 yıl önceyse "yenileme fırsatı"
  }
};
