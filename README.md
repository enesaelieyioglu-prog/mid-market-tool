# Mid Market Tool

Kendi mid market tanımınızla ISO 500 ve İkinci 500 firmalarının il, sektör ve büyüme analizi ile EY credential eşleştirmesi (EY Opportunities üzerine kurulu) — **tamamen çevrimdışı** HTML uygulaması.

- **Çalıştırma:** `index.html` dosyasını Edge veya Chrome ile açın (veya `Uygulamayi_Ac.bat`). Kurulum yok.
- **Kullanım ve özellikler:** [BENIOKU.md](BENIOKU.md)
- **Copilot ile güncelleme:** [GUNCELLEME_REHBERI.md](GUNCELLEME_REHBERI.md) · kurallar ve dosya haritası: [.github/copilot-instructions.md](.github/copilot-instructions.md)
- **Credential şablonu:** `sablon/EY_Opportunities_credential_sablonu.xlsx` (kurgusal örnek satırlar)

> Bu depoya credential verisi, yedek dosyası, ortak çalışma dosyası veya Power BI veri dosyası **eklenmez**. Credential'lar yalnızca kullanıcının bilgisayarında, tarayıcının yerel deposunda işlenir.

## Klasör yapısı
```
index.html             sayfa iskeleti, menü, dosya yükleme sırası
css/app.css            görünüm (EY renkleri)
js/surum.js            partner seçenekli / partnersiz sürüm
js/kurallar.js         ihtiyaç segmenti kuralları              ← sık düzenlenir
js/yorum_kurallari.js  credential etiket kelimeleri            ← sık düzenlenir
js/sektor_tasnifi.js   EY sektörleri, NACE, il → ofis          ← sık düzenlenir
js/hizmet_katalogu.js  Consulting / Assurance / Tax hizmetleri ← sık düzenlenir
js/app/01…13_*.js      uygulama mantığı (sayfa sayfa bölünmüş)
data/                  gömülü İSO verisi ve harita (elle düzenlenmez)
lib/                   SheetJS (Excel okuma/yazma)
img/                   EY logosu
araclar/               tek dosya HTML üretici
sablon/                boş credential şablonu
```
