# Mid Market Tool — Benioku

Mid Market Tool, EY Opportunities uygulamasının üzerine kurulmuş ayrı bir araçtır: eski uygulamanın yaptığı her şeyi yapar, buna ek olarak **mid market tanımını siz kurarsınız**. Kendi verisini ayrı tutar (tarayıcıda `mid-market-tool` veritabanı); eski uygulamanın verisini taşımak için eski uygulamada **Veri Yönetimi ▸ Tam yedek al**, burada aynı yerden yedeği geri yükleyin.

## 2. sürüm (dal: surum-2)
Eski sürüm `surum-1` dalında olduğu gibi duruyor.
- **Çalışma alanı** (üst çubuk): Sanayi (yalnız İSO 500 + İkinci 500), Borsa (halka açık firmalar), Hizmet ve turizm, Tümü. Harita, il sıralaması ve büyüme yalnız seçili alanın firmalarıyla hesaplanır.
- **Liste** artık çoklu seçim: İSO 500, İkinci 500, Capital 500, KAP, KTB ve elle yüklenen listeler ayrı ayrı işaretlenir; "İSO 1 + 2" hazır düğmesi var.
- **Hazır tanım**: "Denetime tabi, halka açık değil" (TTK eşikleri, iki yıl üst üste 3 ölçütün 2'si). Varsayılan görünüm filtresizdir; tanım sol üstteki Tanım seçicisinden açılır. Tanım ekranında "Bağımsız denetim" seçeneği.
- **Odak çalışma alanı** (Fırsat ▸ Odak çalışma alanı): firma kartından ya da Firmalar listesinden eklenen firmalar için firma bilgi formu ve Excel şablonu, denetçi döngüsü gün sayacı (genel kurul, teklif penceresi, rotasyon), gerekçeli hizmet önerileri, benzer iş (benzer firmalarda EY işleri; EY müşterisine benzeyen, EY'nin olmadığı firmalar). Bilgiler yalnız bu bilgisayarda; Excel ile SharePoint'te paylaşılabilir.
- **Harita**: yıl ve karşılaştırma yılı seçicileri; tanım açıkken il sıralamasında "Δ liste" (tanımsız gerçek değişim) sütunu.
- **Bağımsızlık uyarısı**: KAP denetçisi Güney (EY) olan, credential'da denetim işi bulunan ya da elle işaretlenen firmalarda firma kartında kırmızı uyarı ve listede "Bağımsızlık" etiketi.
- Capital 500 PDF okumasından gelen hatalı çalışan sayıları (250 binin üstü) artık yok sayılıyor.

## Mid market tanımı (yeni)
- Menü ▸ **Keşfet ▸ Mid market tanımı**. Net satış, çalışan sayısı, ihracat ve FAVÖK marjı için alt/üst sınır; sahiplik, halka açıklık, EY sektörü ve bölge grubu seçimi.
- Net satış **TL (nominal)** veya **USD** (yıllık ortalama kur, `js/buyume_kurallari.js` → `usdTryOrtalama`) olarak girilebilir. Yıllar arası karşılaştırmada USD önerilir.
- Sonuç anında görünür: tanıma uyan firma sayısı, net satış dağılımı (tanım bandı sarı), yıllara göre sayı ve **segment hareketleri** (tanıma girenler, çıkanlar, üst segmente geçenler).
- **Kaydet** ile tanım saklanır, **Aktif yap** ile üst çubuktaki "Tanım" seçicisine gelir. Aktif tanım Harita, Firmalar, Fırsatlar, Özet, Sektörler ve diğer analiz sayfalarındaki firma setini daraltır. "Tüm firmalar (filtresiz)" seçilince filtre kalkar.
- Tanım kuralları `js/app/12h_tanim.js` dosyasındadır (yeni ölçüt eklemek için `TN_SAYISAL`).

- Tanımda **bağlı oda türü** (Sanayi odası, Ticaret ve sanayi odası, Ticaret odası, Kamu) ve **belirli odalar** da seçilebilir.

## İl görünümü ve kurum katmanı (yeni)
- Menü ▸ **Keşfet ▸ İl görünümü**: seçilen ildeki tüm olasılıklar tek listede — İSO sanayi firmaları ve yüklediğiniz kurumlar (otel, hastane, özel üniversite, hizmet ihracatçısı, ticaret/sanayi odası üyeleri).
- Tür, bağlı oda ve oda türüne göre süzülür; İSO firmasına tıklayınca firma kartı açılır.
- **Kurum listesi yükle**: Excel/CSV; "Kurum adı" zorunlu, İl, İlçe, Bağlı oda, Çalışan, Ciro (TL), Hizmet ihracatı (USD), Kapasite, Web, Kaynak, Yıl varsa okunur. **Kurum şablonu indir** boş şablonu verir. Aynı dosya tekrar yüklenirse kayıtlar güncellenir.
- Kurum listeleri tam yedeğe dahildir. Aşama 2'deki veri toplayıcı bu listeleri aynı biçimde otomatik üretecek.

## Sektör sınıflandırması: EY veya Turquality (yeni)
- Üst çubuk ▸ **Sektör**: "EY" ya da "Turquality". Turquality seçilince tüm sayfalarda (harita, sektörler, fırsatlar, tanım, odak puanı…) sektör olarak ihracat sınıflandırması kullanılır.
- Mal ihracatı sektörleri TİM ihracatçı birlikleri ayrımına dayanır; İSO firmaları ISIC sektör adı, NACE kodu ve firma adı kurallarıyla eşlenir. Hizmet ihracatı sektörleri (turizm, sağlık turizmi, eğitim, bilişim, lojistik…) kurum katmanındaki türlere bağlanır.
- Eşleme kuralları `js/turquality_sektorleri.js` dosyasında; değiştirip F5 yapmanız yeterli. Elle yapılan EY sektörü düzeltmeleri yalnızca EY görünümünde geçerlidir.

## Odak puanı (yeni)
- Menü ▸ **Fırsat ▸ Odak puanı**: odaklanılacak firma ve sektörleri formülle sıralar.
- Ölçütler: büyüklük (USD net satış), büyüme (USD yıllık bileşik), istihdam artışı, ihracat yoğunluğu, kârlılık (FAVÖK marjı), ihtiyaç sinyali, EY boşluğu. Her biri set içindeki yüzdelik sıraya (0–100) çevrilir.
- **Odak puanı = Σ (ağırlık × ölçüt puanı) ÷ Σ ağırlık.** Ağırlıkları kaydırıcılarla değiştirin; sıralama anında güncellenir. Eksik veri 50 sayılır ve satırda yazılır.
- Sektör puanı = sektördeki firmaların ortalama odak puanı; ayrıca en iyi %25'e giren firma sayısı. Excel'e aktarımda ölçüt puanları ve ağırlıklar da yer alır.

---

# EY Opportunities'ten devralınan işlevler

## Nasıl açılır?
Klasörü olduğu gibi bilgisayarınıza kopyalayın ve **index.html** dosyasını çift tıklayın (Edge veya Chrome).
İki sürüm vardır ve aynı veriyi, ayarları kullanır:
- **index.html**: kapsamlı sürüm (tüm analiz ekranları).
- **sade.html**: sade sürüm. Pano, Firmalar, Odak listesi, İl görünümü ve veri ayarları; daha az filtre, daha net görünüm.

Kurulum, sunucu ya da internet gerekmez. Klasör yapısını bozmayın: index.html; css, js, data, lib ve img klasörleriyle birlikte durmalı.

> Not: `template.html` gibi başka bir dosyayı açarsanız sayfa biçimsiz ve "Yükleniyor…" olarak kalır. Daima **index.html** ya da **sade.html** açılmalı.

## Klasör yapısı
| Dosya | Ne işe yarar | Düzenlenir mi? |
|---|---|---|
| `index.html` | Sayfa iskeleti: üst menü, sekmeler | Evet — menü adı, başlık |
| `css/app.css` | Tüm görünüm. En üstteki `:root` bölümünde EY renkleri (`--ey-yellow`, `--ey-dark`) | Evet |
| `js/kurallar.js` | İhtiyaç segmenti kuralları: sektör listeleri, eşikler, puanlar (sürdürülebilirlik, organizasyon, yönetişim, dönüşüm, ihracat) | **Evet — en sık düzenlenecek dosya** |
| `js/yorum_kurallari.js` | Credential yorumlama: engagement adlarındaki anahtar kelimeler (İngilizce + Türkçe), tema ve hizmet tipi etiketleri, sinyal eşikleri | **Evet** — "Sınıflandırılamayan engagement'lar" listesine bakarak kelime ekleyin |
| `js/sektor_tasnifi.js` | EY sektör tasnifi (NACE → EY sektörü/alt sektör/lider), çekirdek bölge tanımı, il → EY ofisi | Evet |
| `js/app.js` | Uygulamanın tüm mantığı (sekmeler, eşleştirme, fırsatlar) | Evet — aşağıya bakın |
| `data/iso_veri.js` | Gömülü İSO verisi 2021–2025 | Hayır (yeni yıllar uygulamadan yüklenir) |
| `data/harita.js` | 81 il harita sınırları | Hayır |
| `lib/xlsx.full.min.js` | Excel okuma/yazma kütüphanesi (SheetJS) | Hayır |
| `img/` | EY logosu (koyu ve beyaz) | Gerekirse |

## Sık yapılacak değişiklikler (js/app.js)
- **Eşleştirme eşikleri:** `const AUTO = 0.88, REVIEW = 0.55;` — otomatik eşleşme ve onaya düşme sınırları.
- **Göz ardı edilen unvan kelimeleri:** `const STOP = new Set(...)` — A.Ş., Ltd., Sanayi, Holding gibi.
- **Credential sütun adları:** `const CRED_COLS = [...]` — export'unuzdaki başlık farklıysa buraya ekleyin.
- **Harita göstergeleri:** `const METRICS = {...}`.
- **Fırsat öncelik puanı:** `renderFirsatlar` içindeki `x.sc = ...` satırı (büyüklük %50, sıra yükselişi %30, çalışan artışı %20).
- **Yeni sekme:** index.html'deki `<nav>` içine buton ekleyin, app.js'de bir `renderXxx` fonksiyonu yazıp `VIEWS` nesnesine ekleyin.

Değişiklikten sonra sayfayı yenilemeniz (F5) yeterli. Hata olursa F12 ▸ Console sekmesi nedenini gösterir.
Kodları Copilot ile değiştirirken ilgili dosyayı açıp "app.js içindeki AUTO eşiğini 0.85 yap" gibi net talimat verin.

## Veriler nerede saklanır?
Yüklenen credential'lar, eşleştirme kararları ve yeni İSO yılları tarayıcının yerel veritabanında (IndexedDB) tutulur; hiçbir yere gönderilmez.
Tarayıcı verisi temizlenirse silinebilir — **Veri Yönetimi ▸ Tam yedek al** ile düzenli yedek alın. Yedek dosyası credential verisi içerir; EY dışına çıkarmayın.

## Yeni yıl (2026 ve sonrası)
Veri Yönetimi ▸ "Yeni İSO dosyası yükle". İSO'nun yayımladığı Excel'i olduğu gibi yükleyin; firmalar unvan ve önceki yıl sıra no ile otomatik bağlanır.
"Güncel master veriyi Excel'e aktar" tüm yılları tek Excel'e yazar.

## Ortak çalışma (ekip)
Veri Yönetimi ▸ Ortak çalışma. Ekibin SharePoint/Teams klasörünü OneDrive ile bilgisayara senkronlayın.
1. Herkes kendi adını girip kaydeder (değişiklik geçmişinde görünür).
2. Bir kişi "Yeni ortak dosya oluştur" ile `ISO500_EY_ortak_calisma.json` dosyasını o klasöre kaydeder.
3. Diğerleri "Mevcut ortak dosyayı seç" ile aynı dosyayı seçer.
Sonrasında elle değişiklikler, eşleştirme kararları, firma ek bilgileri ve tasnif ayarları otomatik paylaşılır (değişiklikten ~2 sn sonra gönderilir, dosya dakikada bir kontrol edilir). Ham credential dosyaları paylaşılmaz.
Sayfa yeniden açıldığında tarayıcı izin isteyebilir: "Yeniden bağlan ve eşitle".
Aynı alanı iki kişi değiştirirse en son yapılan geçerli olur; Ayarlar ▸ Değişiklik geçmişi'nde ikisi de görünür ve "Geri al" ile döndürülebilir.
Tarayıcı veya şirket politikası doğrudan dosya erişimine izin vermezse "Elle yöntem": ortak dosyayı indirip klasöre koyun / klasördeki dosyadan birleştirin.

## Credential kategorileri (Brand New Win · Recurring · Expansion · Multiple Services · Open Opportunities)
- Credential Excel'inde bu adlarla **ayrı sayfalar** varsa (sütunlar aynı), her sayfa kendi kategorisiyle okunur. Tek sayfada "Category / Kategori" sütunu da kullanılabilir.
- Sayfa adı tanıma kelimeleri `js/yorum_kurallari.js` → `kategoriler` bölümündedir (ör. "BNW", "Pipeline" eklenebilir).
- **Open Opportunities EY ilişkisi sayılmaz**: firma "EY yok" kalır, yanında "Açık fırsat" etiketi çıkar; Fırsatlar ▸ Açık fırsatlar listesinde izlenir.
- Aynı Engagement ID hem Open Opportunities hem kazanım sayfasındaysa kazanılmış sayılır ve "fırsattan dönüştü" olarak işaretlenir.

## Partner performansı ve yıllık tekrarlar
- **Tekil iş**: mükerrer kayıtlar çıkarıldıktan sonraki kazanılmış engagement.
- **Yeni iş / Yıllık tekrar**: aynı müşteri + aynı iş (adındaki yıl/FY/rakamlar yok sayılır) + aynı service line önceki bir FY'da da varsa "yıllık tekrar".
- **Olası mükerrer**: aynı müşteri + aynı iş + aynı FY ama farklı Engagement ID. Analizlerde sayılmaz; Partnerler sayfasındaki düğmeyle kalıcı olarak çıkarılabilir.
- **Fırsat akıbeti**: açık fırsatın FY'ında veya sonrasında aynı müşteride (aynı service line) kazanılmış iş varsa "dönüştü"; 2+ FY eskiyse "sonuçsuz".
- Varsayılan partner listesi `js/sektor_tasnifi.js` → `partnerler` (Serhat Akmeşe, Mert Saraçözü). Credential'daki "AKMEŞE, SERHAT" gibi yazımlar otomatik birleştirilir.

## Özet sayfası ve sayfa görünümü
- **Özet**: açılış sayfası. Ana göstergeler, ana mesajlar, sektör (büyüme × EY erişimi), ilk 10 il, öncelikli fırsatlar, açık fırsatlar, partner performansı, credential kategorileri. "Yazdır / PDF" ile tek belge olarak alınır.
- **Ayarlar ▸ Sayfa görünümü**: menüdeki sayfaları ve Özet bölümlerini gizle/aç. "Partner sunumu görünümü" Credentials, Eşleştirme, Veri Yönetimi ve Kılavuz'u gizler. Ayarlar sayfası gizlenemez.
- Bu tercih yalnızca o bilgisayarda saklanır, ortak dosyayla paylaşılmaz; veriler silinmez.

## Giriş portalı, service line odağı ve hizmet kataloğu
- Uygulama **Giriş** sayfasıyla açılır: Consulting (ana odak), Assurance ve Tax kartları ve her birinin hizmet listesi.
- Seçilen **odak** (varsayılan Consulting) tüm hesaplamaları o service line'ın credential'larına göre yapar: EY erişimi, fırsatlar, Özet, Partnerler. "Tüm EY" odaksızdır. Odak üst çubuktaki "Odak" bağlantısından değişir; bu bilgisayarda hatırlanır.
- Credential'daki "Engagement Service Line" değeri `slEslesme` kelimelerine göre Consulting / Assurance / Tax'a ayrılır; hiçbirine uymayanlar (ör. Strategy and Transactions) "Diğer" olur ve yalnızca Tüm EY görünümünde sayılır.
- Hizmet satırına tıklayınca **Fırsatlar ▸ Hizmet bazında**: o service line ile ilişkisi olmayan, hizmetin ihtiyaç temasında güçlü sinyal taşıyan firmalar ve EY'nin başka service line'da çalışıp çalışmadığı (çapraz satış).
- Hizmetler, açıklamaları, ilgili ihtiyaç temaları ve anahtar kelimeleri: `js/hizmet_katalogu.js`.

## Sektörler (9 EY sektörü)
İleri Üretim, Otomotiv ve Mobilite · Havacılık ve Savunma Sanayii · Enerji ve Kaynaklar · Tüketici Ürünleri ve Perakende · Teknoloji, Medya ve Telekom · Sağlık ve Yaşam Bilimleri · Gayrimenkul, İnşaat ve Turizm · Finansal Hizmetler · Özel Sermaye ve Yatırım Fonları (+ Kamu katmanı).
Tanım, alt sektör ve kapsamlar `js/sektor_tasnifi.js` → `aciklamalar`; uygulamada **Sektörler** sayfası. Eski sektör adlarıyla yapılmış elle değişiklikler otomatik yeni adlara taşınır.

## İl eşleştirmesi: coğrafi bölge, bölge grubu, EY ofisi
- **Ayarlar ▸ İl eşleştirmesi (bölge · grup · ofis)**: her il için coğrafi bölge, bölge grubu (Çekirdek Marmara / Diğer bölgeler veya "Grup ekle" ile kendi gruplarınız) ve sorumlu EY ofisi seçilir, **Kaydet** ile tüm analizlere yansır. "Varsayılana dön" hepsini sıfırlar.
- Tek bir firmanın ili veya grubu yanlışsa: firma detayı ▸ **Düzenle** ▸ "İl (düzeltme)" / "Bölge grubu" (toplu düzenlemede de var). İl düzeltmesi o firmanın tüm yıllarına uygulanır; harita ve il tabloları buna göre sayar.
- Değişiklikler değişiklik geçmişine yazılır ve ortak dosyayla ekiple paylaşılır.

## Ham Veri Analizi
Credential Excel'indeki tüm kayıtlar (Brand New Win, Recurring, Expansion, Multiple Services, Open Opportunities) — ISO ile eşleşsin eşleşmesin.
- Kategori kartları: kayıt, müşteri, ISO firması, FY aralığı, en çok görülen service line ve partner; Open Opportunities için dönüşen / açık sayısı. Karta tıklayınca o kategori seçilir (birden fazla seçilebilir).
- Filtreler: FY, service line grubu, partner, ISO eşleşmesi, EY sektörü, metin arama, olası mükerrerleri hariç tut.
- Çapraz tablo: satır ve sütun boyutu seçilir (kategori, FY, service line, Sub SL, partner, manager, client, client sector, EY sektörü, il, hizmet, tekrar durumu, fırsat sonucu); değer = kayıt veya farklı müşteri sayısı. Kategori × FY ise grafik de çizilir.
- Ham kayıt listesi ve "Excel'e aktar" (çapraz tablo + filtreli ham kayıtlar + uygulanan filtreler).
- Open Opportunities'ten kazanıma dönüşen kayıtlar burada hem Open Opportunity hem kazanım kategorisinde görünür (kaynak sayfası korunur). Service line odağı bu sayfada uygulanmaz.
- Partner sunumu görünümünde bu sayfa gizlenir (ham credential verisi içerir).

## Harita: gösterim seviyesi ve kapsam
- **Gösterim**: İl bazında · Coğrafi bölge · Bölge grubu. Bölge/grup görünümünde her il bağlı olduğu bölgenin/grubun değeriyle boyanır; sağdaki sıralama ve alttaki tablo bölge/grup bazındadır. Bir ile veya satıra tıklayınca o bölgenin/grubun illerine inilir.
- **Kapsam**: Tümü · Marmara · Marmara dışı · Çekirdek Marmara · Çekirdek dışı (+ kendi bölge gruplarınız ve her coğrafi bölge). Kapsam dışı iller soluk gösterilir; göstergeler, il tablosu ve ilk kart yalnızca kapsamdaki firmalarla hesaplanır, Türkiye payı ise her zaman Türkiye toplamına göre verilir.
- Bölge ve grup atamaları Ayarlar ▸ İl eşleştirmesi'nden değiştirilir.

## Partner bilgisi: seçenekli ve partnersiz sürüm
- **EY_Opportunities** (seçenekli): partner adları varsayılan olarak **gizli**. Ayarlar ▸ Sayfa görünümü ▸ "Partner bilgilerini göster" açılınca Partnerler sayfası, partner/manager sütunları, partner performansı, "Sorumlu partner" alanı ve partner değişimi sinyali görünür; Excel/Power BI dışa aktarımına partner adları yazılır. Tercih bilgisayara özeldir.
- **EY_Opportunities_Partnersiz**: partner/manager bilgisi hiçbir ekranda ve dışa aktarımda yoktur, seçenek de yoktur. Paylaşım ve sunum için bu sürümü kullanın. (Fark yalnızca `js/surum.js` → `partnerSecenegi`.)
- Veri silinmez: credential'daki partner sütunu yerel olarak saklanmaya devam eder; yalnızca gösterilmez.

## Ham Veri Analizi: dashboard, müşteri analizi, tıklayarak detay
- Görünümler: **Dashboard · Müşteri analizi · Çapraz tablo · Kayıtlar**.
- Çubuklara, sütunlara, tablo hücrelerine tıklayınca filtre eklenir (etiket olarak görünür, ✕ ile kaldırılır); müşteri adına tıklayınca **müşteri kartı** açılır: ISO içi/dışı, durum (aktif / uyuyan / yalnız fırsat), FY × kategori, service line, tüm kayıtlar ve otomatik yorum (ilişki süresi, uyuyan, yıllık tekrar, çalışılmayan service line → çapraz satış, en çok verilen hizmetler, fırsat sonuçları, bağımsızlık uyarısı).
- Excel'e aktar: çapraz tablo + müşteri analizi (otomatik yorumlarla) + ham kayıtlar + filtreler.

## Hikaye: tıklanabilir grafikler ve sektör gelişim paneli
Kabarcıklar, pay/çalışan çubukları, ana mesajlardaki sektör adları ve tablo satırları tıklanabilir. Açılan panel: otomatik yorum, "Nereye gidebiliriz?" (odaktaki service line hizmetleri ve potansiyel firma sayısı), ihtiyaç profili, büyümeyi sürükleyenler, en çok yükselenler, yeni girenler, alt sektör kırılımı, il dağılımı, açık fırsatlar, ilk temas listesi.

## Ham Veri Analizi ▸ Excel sayfaları (tüm satırlar)
- Credential Excel'indeki her sayfa (Brand New Win, Recurring, Expansion, Multiple Services, Open Opportunities ve diğerleri) **olduğu gibi**, tüm satır ve sütunlarıyla listelenir; sayfa düğmesinde satır sayısı yazar.
- Sayfada arama, ISO firması / ISO dışı süzme, başlığa tıklayarak sıralama; müşteri adına tıklayınca müşteri kartı açılır; sağda eşleşen ISO firması gösterilir.
- "Bu sayfayı Excel'e aktar": sayfanın tüm satırları + ISO firması, il, EY sektörü sütunları.
- Bu özellikten önce yüklenmiş dosyalar için sayfalar görünmez: aynı Excel'i bir kez daha yükleyin (kayıtlar çoğalmaz).
- Partner bilgisi kapalıyken partner ve manager sütunları gizlenir.

## Kişiler ve eski EY'liler

**EY verisi ▸ Kişiler · eski EY'liler** sayfasından kişi listesi yükleyin (Excel/CSV): EY alumni dizini dışa aktarımı, LinkedIn ▸ Verilerinizin kopyası ▸ Bağlantılar (`Connections.csv`) ya da Sales Navigator'da bulduğunuz kişilerden derlediğiniz liste. Araç "güncel şirket" alanını İSO firmaları ve kurumlarla otomatik eşleştirir; önceki şirketlerinde EY / Ernst & Young / Güney geçenleri **eski EY'li**, unvanında müdür/direktör/manager vb. geçenleri **yönetici** olarak işaretler. Firma kartında eşleşen kişiler ve LinkedIn'de hazır arama bağlantıları (eski EY'liler, yöneticiler, tüm çalışanlar) görünür.

LinkedIn otomatik taranmaz (kullanım koşulları ve KVKK). Kişi verisi yalnızca bu bilgisayarda (tarayıcı belleği ve yedek dosyası) tutulur; depoya ve ortak çalışma dosyasına gitmez.

## Hizmet firmaları ve diğer listeler (Veri katmanları)

**Yönetim ▸ Veri katmanları** sayfası tüm kaynakları katman katman gösterir. **Firma / kurum listesi yükle** ile Fortune 500 Türkiye, Capital 500, Bilişim 500, HİB, KAP finansalları ya da otel/hastane/üniversite listelerini Excel/CSV olarak ekleyin. Okunan sütunlar: Firma adı (zorunlu), İl, Sektör, Yıl, Ciro (TL), Önceki yıl ciro, Çalışan, FAVÖK, Net kâr, Aktif, Özkaynak, Hizmet ihracatı (USD), Kapasite, Kaynak, VKN, Borsa kodu.

- İSO'da zaten olan firma yeni firma olmaz; firma kartına **Diğer kaynaklar** olarak eklenir (çift sayım yok).
- İSO'da olmayanlar **Diğer listeler** olarak eklenir; Firmalar, Harita, Mid market tanımı, Odak puanı ve diğer sayfalar bunları da kullanır.
- Tür (otel, sağlık, bilişim, lojistik, perakende, enerji, finans, sanayi…) sektör metninden ya da unvandan tahmin edilir.
- Üst çubuktaki **Kapsam** seçimi: Tümü / Sanayi (mal) / Hizmet. **Liste** seçimine "Diğer listeler" eklenir.
- GitHub toplayıcıları `data/katman_firmalar.js` dosyasını (KATMAN_FIRMALAR) doldurduğunda uygulama açılışta okur.

### Otomatik firma listeleri (GitHub toplayıcısı)

`toplayicilar/listeler/capital500.py`, Capital 500 PDF tablolarını (2022, 2023, 2025 verileri; yeni yıl yayımlanınca kendiliğinden) OCR ile okuyup `data/katman_firmalar.js` dosyasına yazar. GitHub ▸ Actions ▸ **Firma listelerini topla** ayda bir kendiliğinden çalışır, istediğinizde **Run workflow** ile elle de çalıştırabilirsiniz. Güncel veriyi almak için depoyu çekmeniz (GitHub Desktop ▸ Pull) yeterli. OCR nadiren yanlış okuyabilir; şüpheli değeri firma kartındaki kaynaktan kontrol edin. Fortune 500 Türkiye otomatik erişime kapalı; Excel ile yükleyin.

**KAP finansalları:** `toplayicilar/listeler/kap_finansal.py` her ay borsa şirketlerinin KAP'taki özet finansal bilgilerini (hasılat, brüt kâr, esas faaliyet kârı, vergi öncesi kâr, net kâr, aktif, özkaynak; 2023–2025) toplar. İSO'daki şirketlerin kartında "Diğer kaynaklar" altında, İSO dışındakiler (oteller, hastaneler, perakende, enerji, holdingler…) "Diğer listeler" firması olarak görünür.
