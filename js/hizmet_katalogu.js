/* =========================================================================
   EY HİZMET KATALOĞU — Consulting · Assurance · Tax
   Uygulamanın giriş portalında listelenir. Her hizmet için:
   - "aciklama": portalda görünen kısa tanım
   - "temalar": hizmetin karşıladığı ihtiyaç temaları (js/kurallar.js):
       surdurulebilirlik · organizasyon · yonetisim · donusum · ihracat
     → bu temada "Güçlü" ihtiyacı olan ve o service line'da EY ilişkisi olmayan firmalar
       hizmetin "potansiyel firma" listesine girer.
   - "kelimeler": credential'da Engagement Name / Sub SL içinde bu kelimelerden biri geçerse
       engagement bu hizmete sayılır (büyük/küçük harf, İ/I farkı önemsiz).
   - "slEslesme": credential'daki "Engagement Service Line" değerinin bu service line'a
       ait sayılması için içinde geçmesi gereken ifadeler.
   Kaydedip F5. Yeni hizmet eklemek için ilgili listeye bir satır ekleyin.
   ========================================================================= */
const HIZMET = {
  varsayilanOdak: 'Consulting',   // uygulama bu service line odağıyla açılır ('Tümü' = tüm EY)
  serviceLines: {
    Consulting: {
      ad: 'Consulting', baslik: 'Danışmanlık', renk: '#FFE600',
      aciklama: 'Strateji, dönüşüm, teknoloji, risk ve insan odaklı danışmanlık hizmetleri.',
      slEslesme: ['consulting', 'danismanlik', 'advisory', 'business consulting', 'technology consulting', 'people advisory'],
      hizmetler: [
        {ad: 'Bulut çözümleri', aciklama: 'Yeni nesil bulut bilişimi ile iş planlarını hızlandırma ve uzun vadeli değer yaratma.', temalar: ['donusum'], kelimeler: ['cloud', 'bulut', 'azure', 'aws', 'migration']},
        {ad: 'Data ve analitik', aciklama: 'Veri stratejisi, analitik, raporlama ve yapay zekâ kullanım alanları.', temalar: ['donusum'], kelimeler: ['data', 'analytics', 'veri', 'analitik', 'ai', 'yapay zeka', 'bi', 'dashboard', 'power bi']},
        {ad: 'Dijital ve teknoloji dönüşümü', aciklama: 'ERP, CRM ve kurumsal sistem dönüşümleri; dijital yol haritası.', temalar: ['donusum'], kelimeler: ['digital', 'dijital', 'erp', 'sap', 's 4hana', 'oracle', 'ifs', 'crm', 'technology', 'teknoloji', 'roadmap', 'yol haritasi']},
        {ad: 'Finans danışmanlığı', aciklama: 'Finans fonksiyonu dönüşümü, bütçe-planlama, kapanış ve raporlama süreçleri.', temalar: ['donusum', 'yonetisim'], kelimeler: ['finance transformation', 'finans', 'budget', 'butce', 'fp a', 'closing', 'kapanis', 'cfo']},
        {ad: 'Finansal risk danışmanlığı', aciklama: 'Hazine, kredi ve piyasa riski, finansal risk modelleri.', temalar: ['yonetisim'], kelimeler: ['financial risk', 'treasury', 'hazine', 'credit risk', 'market risk', 'kredi riski']},
        {ad: 'İş dönüşümü ve inovasyon', aciklama: 'Strateji, iş modeli, maliyet ve performans iyileştirme, inovasyon programları.', temalar: ['donusum'], kelimeler: ['transformation', 'donusum', 'strategy', 'strateji', 'innovation', 'inovasyon', 'cost reduction', 'performance improvement', 'pmo']},
        {ad: 'İş gücü danışmanlığı', aciklama: 'Organizasyon tasarımı, ücret-performans, yetkinlik, değişim yönetimi ve İK dönüşümü.', temalar: ['organizasyon'], kelimeler: ['organization', 'organizasyon', 'operating model', 'tom', 'hr', 'insan kaynak', 'ik', 'reward', 'ucret', 'performance management', 'competenc', 'yetkinlik', 'workforce', 'change management', 'culture', 'kultur']},
        {ad: 'Müşteri ve büyüme', aciklama: 'Pazar ve müşteri stratejisi, satış-pazarlama, marka, ihracat ve hedef pazar (Turquality dahil).', temalar: ['ihracat'], kelimeler: ['customer', 'musteri', 'growth', 'buyume', 'marketing', 'pazarlama', 'sales', 'satis', 'brand', 'marka', 'turquality', 'market entry', 'hedef pazar', 'export', 'ihracat']},
        {ad: 'Risk danışmanlığı', aciklama: 'Kurumsal risk yönetimi, iç denetim, iç kontrol, uyum ve kurumsal yönetim.', temalar: ['yonetisim'], kelimeler: ['risk', 'erm', 'internal audit', 'ic denetim', 'internal control', 'ic kontrol', 'compliance', 'uyum', 'governance', 'yonetisim', 'kurumsal yonetim']},
        {ad: 'Siber güvenlik, gizlilik ve güvenilir teknolojiler', aciklama: 'Siber güvenlik olgunluğu, KVKK/GDPR, kimlik ve erişim yönetimi.', temalar: ['donusum', 'yonetisim'], kelimeler: ['cyber', 'siber', 'security', 'guvenlik', 'privacy', 'kvkk', 'gdpr', 'iso 27001']},
        {ad: 'Tedarik zinciri ve operasyonlar', aciklama: 'Satın alma, üretim planlama, lojistik, operasyonel verimlilik ve sürdürülebilir tedarik zinciri.', temalar: ['donusum', 'surdurulebilirlik'], kelimeler: ['supply chain', 'tedarik', 'operations', 'operasyon', 'procurement', 'satin alma', 'logistics', 'lojistik', 'planning', 'planlama', 'lean']}
      ]
    },
    Assurance: {
      ad: 'Assurance', baslik: 'Denetim ve Güvence', renk: '#2E2E38',
      aciklama: 'Bağımsız denetim, finansal muhasebe danışmanlığı, sürdürülebilirlik güvencesi ve usulsüzlük incelemeleri.',
      slEslesme: ['assurance', 'audit', 'denetim', 'fso assurance', 'ccass'],
      hizmetler: [
        {ad: 'Bağımsız denetim hizmetleri', aciklama: 'TFRS/UFRS finansal tablo denetimi ve sınırlı denetim.', temalar: ['yonetisim'], kelimeler: ['statutory', 'audit', 'bagimsiz denetim', 'denetim', 'limited review', 'sinirli denetim', 'ifrs reporting']},
        {ad: 'Finansal muhasebe danışmanlık hizmetleri', aciklama: 'UFRS dönüşümü, muhasebe politikaları, konsolidasyon, halka arz hazırlığı.', temalar: ['yonetisim'], kelimeler: ['ifrs', 'ufrs', 'tfrs', 'accounting', 'muhasebe', 'consolidation', 'konsolidasyon', 'ipo', 'fasa']},
        {ad: 'İklim değişikliği ve sürdürülebilirlik hizmetleri', aciklama: 'TSRS/CSRD raporlama, sürdürülebilirlik güvencesi, karbon ayak izi, SKDM/CBAM.', temalar: ['surdurulebilirlik'], kelimeler: ['sustainab', 'surdurulebilir', 'esg', 'tsrs', 'csrd', 'climate', 'iklim', 'carbon', 'karbon', 'ghg', 'cbam', 'skdm', 'emission']},
        {ad: 'Usulsüzlük incelemesi ve uyuşmazlık danışmanlığı hizmetleri', aciklama: 'Suistimal incelemesi, adli bilişim, uyuşmazlık ve tahkim desteği.', temalar: ['yonetisim'], kelimeler: ['forensic', 'fraud', 'suistimal', 'investigation', 'inceleme', 'dispute', 'uyusmazlik', 'whistleblow']},
        {ad: 'Teknoloji risk hizmetleri', aciklama: 'BT denetimi, BT genel kontrolleri, SOC raporları, sistem kontrolleri.', temalar: ['donusum', 'yonetisim'], kelimeler: ['it audit', 'bt denetim', 'itgc', 'soc', 'technology risk', 'teknoloji risk', 'cobit']}
      ]
    },
    Tax: {
      ad: 'Tax', baslik: 'Vergi', renk: '#188CE5',
      aciklama: 'Vergi uyum ve danışmanlığı, transfer fiyatlandırması, teşvikler, bordro ve sosyal güvenlik.',
      slEslesme: ['tax', 'vergi'],
      hizmetler: [
        {ad: 'Vergi Denetimi ve Tasdik Hizmetleri', aciklama: 'Tam tasdik, özel amaçlı vergi denetimi ve KDV iadesi raporları.', temalar: [], kelimeler: ['tam tasdik', 'tasdik', 'vergi denetim', 'kdv iade', 'ozel amacli']},
        {ad: 'Muhasebe Mevzuatına Uyum ve Raporlama Hizmetleri', aciklama: 'Yasal defter, beyanname ve muhasebe uyum hizmetleri.', temalar: [], kelimeler: ['compliance', 'beyanname', 'accounting compliance', 'mevzuat', 'reporting']},
        {ad: 'Küresel Bordro Operasyon Hizmetleri', aciklama: 'Bordro hesaplama ve operasyonları.', temalar: ['organizasyon'], kelimeler: ['payroll', 'bordro']},
        {ad: 'Vergi Muhasebesi ve Risk Danışmanlığı Hizmetleri', aciklama: 'Ertelenmiş vergi, vergi riski ve vergi muhasebesi.', temalar: ['yonetisim'], kelimeler: ['tax accounting', 'deferred tax', 'ertelenmis vergi', 'tax risk', 'vergi riski']},
        {ad: 'Vergi Danışmanlık Hizmetleri', aciklama: 'Kurumlar vergisi ve genel vergi danışmanlığı.', temalar: [], kelimeler: ['tax advisory', 'vergi danismanlik', 'corporate tax', 'kurumlar vergisi']},
        {ad: 'Vergi Uyuşmazlıkları Danışmanlık Hizmetleri', aciklama: 'Vergi incelemesi, uzlaşma ve dava süreçleri.', temalar: [], kelimeler: ['tax controversy', 'uzlasma', 'vergi uyusmazlik', 'tax dispute', 'inceleme']},
        {ad: 'Bireysel Vergi Hizmetleri', aciklama: 'Gerçek kişilerin vergi beyan ve danışmanlığı.', temalar: [], kelimeler: ['individual tax', 'bireysel vergi', 'gelir vergisi']},
        {ad: 'Vergi Teknolojileri ve Dönüşümü Hizmetleri', aciklama: 'E-dönüşüm, vergi teknolojisi ve veri analitiği.', temalar: ['donusum'], kelimeler: ['tax technology', 'e fatura', 'e donusum', 'vergi teknoloji', 'tax transformation']},
        {ad: 'Kantitatif Hizmetler', aciklama: 'Ekonometrik analiz, değerleme ve modelleme destekli vergi hizmetleri.', temalar: [], kelimeler: ['quantitative', 'kantitatif', 'econometric']},
        {ad: 'Teşvik Danışmanlık Hizmetleri', aciklama: 'Yatırım teşvikleri, Ar-Ge/tasarım merkezleri, devlet destekleri ve hibeler.', temalar: ['ihracat'], kelimeler: ['incentive', 'tesvik', 'grant', 'hibe', 'devlet destek', 'arge', 'ar ge', 'r d', 'tubitak', 'kosgeb', 'turquality', 'yatirim tesvik']},
        {ad: 'Uluslararası Vergi Danışmanlık Hizmetleri', aciklama: 'Yurt dışı yapılanma, çifte vergilendirme ve küresel minimum vergi (Pillar Two).', temalar: ['ihracat'], kelimeler: ['international tax', 'uluslararasi vergi', 'pillar two', 'beps', 'cifte vergi']},
        {ad: 'Küresel Transfer Fiyatlandırması ve Etkin İşletme Modeli Hizmetleri', aciklama: 'Transfer fiyatlandırması dokümantasyonu ve işletme modeli.', temalar: ['ihracat'], kelimeler: ['transfer pricing', 'transfer fiyat', 'tp documentation', 'operating model']},
        {ad: 'Satın Alma Danışmanlık ve Destek Hizmetleri', aciklama: 'Birleşme-satın alma işlemlerinde vergi due diligence ve yapılandırma.', temalar: [], kelimeler: ['tax due diligence', 'vergi due diligence', 'transaction tax', 'm a tax', 'merger']},
        {ad: 'Dolaylı Vergi Danışmanlık Hizmetleri', aciklama: 'KDV, ÖTV ve diğer dolaylı vergiler.', temalar: [], kelimeler: ['vat', 'kdv', 'indirect tax', 'dolayli vergi', 'otv']},
        {ad: 'Küresel Ticaret Danışmanlık Hizmetleri', aciklama: 'Gümrük, dış ticaret rejimleri ve ihracat-ithalat süreçleri.', temalar: ['ihracat'], kelimeler: ['customs', 'gumruk', 'global trade', 'dis ticaret', 'trade']},
        {ad: 'Uluslararası Görevlendirmeler Vergi ve Sosyal Güvenlik Hizmetleri', aciklama: 'Yurt dışı görevlendirmeler, expat vergi ve sosyal güvenlik.', temalar: ['organizasyon'], kelimeler: ['expat', 'mobility', 'gorevlendirme', 'assignment']},
        {ad: 'Sosyal Güvenlik ve İş Mevzuatı Hizmetleri', aciklama: 'SGK uyumu, SGK teşvikleri ve iş hukuku uyumu.', temalar: ['organizasyon'], kelimeler: ['social security', 'sosyal guvenlik', 'sgk', 'is mevzuat', 'labor law', 'is hukuku']}
      ]
    }
  }
};
