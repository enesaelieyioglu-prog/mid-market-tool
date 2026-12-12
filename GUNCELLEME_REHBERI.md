# EY Opportunities — GitHub + Microsoft 365 Copilot ile güncelleme rehberi

Bilgisayarınıza Git veya program kurmanız gerekmez; her şey tarayıcıdan yapılır.

---

## A. Depoyu bir kez kurun (≈10 dk)

1. github.com'da **New repository** → ad: `EY-Opportunities` → **Private** seçin → *Create repository*.
2. Açılan sayfada **uploading an existing file** bağlantısına tıklayın.
3. Bu paketin içindeki **tüm dosya ve klasörleri** sürükleyip bırakın (`index.html`, `css`, `js`, `data`, `lib`, `img`, `sablon`, `araclar`, `.github`, `.gitignore` ve .md dosyaları).
   - `.github` ve `.gitignore` gizli görünebilir: Windows Gezgini ▸ Görünüm ▸ *Gizli öğeler* işaretli olsun.
4. Alttaki kutuya "İlk sürüm" yazıp **Commit changes**.

> Depoya **asla** credential Excel'i, "Tam yedek" .json dosyası, ortak çalışma dosyası veya Power BI veri Excel'i yüklemeyin. `.gitignore` bunları Git ile engeller, ama web'den sürükle-bırak yaparken dikkat sizde.

## B. Uygulamayı kullanmak
- Depo sayfasında **Code ▸ Download ZIP** → zip'i açın → `index.html` (veya `Uygulamayi_Ac.bat`).
- Yüklediğiniz credential'lar tarayıcıda kalır; yeni sürümü indirip aynı tarayıcıda açtığınızda veriler yerinde durur (aynı klasör yolunu kullanmanız önerilir).

## C. Microsoft 365 Copilot ile değişiklik döngüsü

**1) Hangi dosya?** `.github/copilot-instructions.md` içindeki "Dosya haritası" tablosuna bakın. Ayar değişikliklerinin çoğu küçük dosyalarda: `js/kurallar.js`, `js/sektor_tasnifi.js`, `js/hizmet_katalogu.js`, `js/yorum_kurallari.js`.

**2) Copilot'a bağlamı verin.** Yeni bir Copilot sohbeti açın ve önce `.github/copilot-instructions.md` dosyasının tamamını yapıştırın.

**3) Dosyayı verin.** GitHub'da dosyayı açın → sağ üstteki **Copy raw file** düğmesi → Copilot'a yapıştırın ve isteğinizi yazın (aşağıdaki şablonlar).
- Büyük dosyalarda (js/app/ altındakiler 13–42 KB) yalnızca ilgili **fonksiyonu** verin: GitHub'da dosyada `Ctrl+F` → `function renderHikaye` gibi arayın, fonksiyonun başından bir sonraki `function` satırına kadar kopyalayın.

**4) Sonucu geri koyun.** GitHub'da dosyayı açın → kalem simgesi (**Edit**) → değişen kısmı değiştirin → **Commit changes** (açıklama: ne değişti).

**5) Test edin.** Code ▸ Download ZIP → `index.html` → F12 ▸ Console'da kırmızı hata olmamalı → değişen sayfaya bakın.

**6) Bir şey bozulursa geri alın.** GitHub'da dosya ▸ **History** → önceki sürümü açın → içeriği kopyalayıp dosyaya geri yapıştırın ve commit edin.

---

## Copilot istek şablonları

**Ayar değişikliği (küçük dosya)**
```
Aşağıdaki js/sektor_tasnifi.js dosyasında şu değişikliği yap: [ör. "Havacılık ve Savunma Sanayii" liderini "Ad Soyad" yap].
Kurallar: JSON yapısını, tırnakları ve virgülleri bozma; başka hiçbir şeyi değiştirme.
Dosyanın TAMAMINI değiştirilmiş haliyle ver.
[dosya içeriği]
```

**Sayfaya yeni sütun / bilgi ekleme**
```
EY Opportunities uygulamasında, aşağıdaki renderFirsatlar fonksiyonunun "uyuyan" bölümündeki tabloya [sütun adı] sütunu ekle.
Kurallar: copilot-instructions'taki kurallara uy (esc(), Türkçe metin, fmt yardımcıları, partner için pc()).
Yalnızca değiştirdiğin satırları "ÖNCE / SONRA" olarak ver; tam satırı yaz ki GitHub'da bulup değiştirebileyim.
[fonksiyon]
```

**Yeni hizmet ekleme**
```
js/hizmet_katalogu.js dosyasında Consulting service line'ına şu hizmeti ekle:
ad: "...", açıklama: "...", temalar: [ilgili tema], kelimeler: [credential'da geçebilecek İngilizce ve Türkçe kelimeler].
Mevcut hizmetlerin biçimini aynen kullan. Dosyanın tamamını ver.
[dosya içeriği]
```

**Hata düzeltme**
```
Uygulamada [sayfa adı] açınca tarayıcı konsolunda şu hata çıkıyor: [F12 ▸ Console'daki kırmızı satır, dosya adı ve satır numarasıyla].
İlgili fonksiyon aşağıda. Hatanın nedenini açıkla ve en küçük düzeltmeyi ÖNCE / SONRA olarak ver.
[fonksiyon]
```

**Yeni sayfa / bölüm fikri (önce plan)**
```
EY Opportunities'e [ne istediğiniz] eklemek istiyorum. Kod yazmadan önce: hangi dosyalarda hangi fonksiyonlara
ne ekleneceğini maddeler halinde planla. Kurallara (çevrimdışı, partner seçeneği, Türkçe, esc) uyduğunu belirt.
```

---

## Paylaşım için tek dosya üretmek (isteğe bağlı)
Python yüklü bir bilgisayarda depo klasöründe:
```
python araclar/tek_dosya_uret.py               (partner seçenekli)
python araclar/tek_dosya_uret.py --partnersiz  (partnersiz)
```
Çıktı `cikti/` klasörüne yazılır (depoya eklenmez). Python yoksa klasör sürümünü zip'leyip paylaşın.

## Copilot'un yapamayacakları / dikkat
- Microsoft 365 Copilot GitHub'daki dosyayı **kendisi değiştiremez**; kopyala-yapıştır sizdedir.
- Copilot uzun dosyaların sonunu kesebilir: cevabın "…" ile bitmediğini, parantezlerin kapandığını kontrol edin. Emin değilseniz fonksiyon bazında çalışın.
- Copilot'a **gerçek credential verisi yapıştırmayın** (müşteri/engagement/partner adları). Hata ayıklarken kurgusal örnek kullanın.
- `data/iso_veri.js` ve `data/harita.js` çok büyüktür ve elle düzenlenmez; yeni İSO yılı uygulamadan (Veri Yönetimi) yüklenir.


## Büyüme alanı ağırlıklarını veya kurlarını değiştirmek
`js/buyume_kurallari.js` küçük bir ayar dosyasıdır. Copilot'a örnek istek:
> `js/buyume_kurallari.js` dosyasında `usdTryOrtalama` içine 2026 için 45.2 yaz ve `skor` ağırlıklarını cekicilik 40, kazanma 35, odul 25 yap; başka hiçbir şeye dokunma. Dosyanın tamamını ver.

## Sektör gündemine yeni rapor eklemek
`js/sektor_gundem.js` içindeki `kayitlar` listesine bir satır eklenir; firma önerileri ve sektör paneli otomatik güncellenir. Copilot'a örnek istek:
> `js/sektor_gundem.js` dosyasındaki `kayitlar` listesine şu kaydı mevcut kayıtlarla aynı biçimde ekle: id 'kimya-2026', başlık 'Kimya ihracatı rekor kırdı', etki 'firsat', ağırlık 2, kapsam isic ['Ana Kimya Sanayi', 'Diğer Kimyasal Ürünler Sanayi'], temalar ['ihracat', 'donusum'], hizmetler ['Müşteri ve büyüme'], tarih '2026-07', kaynak {ad: '...', url: '...'}; özeti kendi cümlelerinle iki cümle yaz. Başka hiçbir şeye dokunma. Dosyanın tamamını ver.

`kapsam` içindeki sektör adları uygulamadaki yazımla birebir aynı olmalı (Sektörler sayfasında İSO sektörü kırılımında görünür).

## Sektör rolü eşiklerini değiştirmek
> `js/buyume_kurallari.js` dosyasında `roller.firmaHizliYuzdelik` değerini 0.7, `roller.sektorMinFirma` değerini 8 yap; başka hiçbir şeye dokunma.

## Kur veya yaklaşan kapanış penceresini kalıcı değiştirmek
Uygulama içinden: **Ayarlar ▸ Kur ve para birimi** (yalnızca o bilgisayarda/ortak dosyada). Herkes için varsayılanı değiştirmek için Copilot'a:
> `js/yorum_kurallari.js` dosyasındaki `deger` bölümünde `USDTRY` değerini 52.0 yap; başka bir şeye dokunma.
