# EY Opportunities — Copilot talimatları

Bu dosya, bu depoda kod değiştiren her yapay zekâ asistanı (GitHub Copilot, Microsoft 365 Copilot) için kurallardır.
Microsoft 365 Copilot kullanıyorsanız: her yeni sohbetin başında bu dosyanın tamamını yapıştırın.

## Uygulama nedir?
ISO 500 ve İkinci 500 firmalarını (2021–2025, yeni yıllar uygulamadan yüklenir) il, sektör ve büyüme bazında analiz eden,
EY credential Excel'leriyle eşleştirip fırsatları gösteren **tamamen çevrimdışı** bir HTML uygulaması.
Kurulum, sunucu, derleme adımı yoktur: `index.html` tarayıcıda (Edge/Chrome) açılır.

## Kesin kurallar (ihlal eden değişiklik yapma)
1. **İnternet bağlantısı yok.** `fetch`, `XMLHttpRequest`, `WebSocket`, CDN `<script src="https://…">`, harici font/görsel ekleme. `index.html`'deki Content-Security-Policy (`connect-src 'none'`) değiştirilmez.
2. **Gizli veri koda yazılmaz.** Credential verisi (müşteri adı, engagement adı, partner/manager adı) hiçbir dosyaya, örneğe, yoruma yazılmaz; yalnızca kullanıcı uygulamada yükler ve tarayıcının IndexedDB'sinde kalır. Örnek gerekiyorsa "Örnek Kurgusal Sanayi A.Ş." gibi kurgusal adlar kullan.
3. **Partner bilgisi isteğe bağlıdır.** Partner/manager adını ekrana veya dışa aktarıma yazan her yeni kod `P()` kontrolünden geçmeli: HTML için `pc('<td>…</td>')`, mantık için `if (P()) …`. Partnersiz sürümde (`js/surum.js` → `partnerSecenegi: false`) hiçbir partner adı görünmemeli.
4. **Kütüphane ekleme.** Yalnızca mevcut SheetJS (`lib/xlsx.full.min.js`) kullanılır; grafikler kendi SVG/HTML çizicilerimizle (`CH.*`, `barList`, `stackCols`) yapılır. React/Chart.js vb. yok.
5. **Kullanıcıya görünen tüm metinler Türkçe.** Sayılar Türkçe biçimde: `fmtN`, `fmtP`, `fmtPct`, `fmtTL`, `fmtUSD` yardımcılarını kullan.
6. **HTML'e giden her veri `esc()` ile kaçışlanır** (XSS önlemi): `${esc(f.name)}`.
7. **Power BI dışa aktarım şeması sabittir** (`exportPowerBI` içindeki sayfa ve sütun adları). Sütun silme/yeniden adlandırma yapma; yalnızca sona yeni sütun eklenebilir ve o zaman `powerbi/` sorgu dosyası da güncellenmelidir.
8. **Küçük ve odaklı değişiklik.** İstenen dışında dosya/fonksiyon değiştirme; mevcut davranışı bozma.

## Dosya haritası — neyi nerede değiştiririm?
| Değişiklik | Dosya |
|---|---|
| İhtiyaç segmenti kuralları, eşikler, puanlar (ESG, organizasyon, yönetişim, dönüşüm, ihracat) | `js/kurallar.js` |
| Credential etiketleme kelimeleri, kategori sayfa adları (Brand New Win…), sinyal eşikleri | `js/yorum_kurallari.js` |
| EY sektörleri, alt sektörler, açıklamalar, liderler, NACE eşlemesi, il → ofis, çekirdek bölge, varsayılan partnerler | `js/sektor_tasnifi.js` |
| Consulting / Assurance / Tax hizmet kataloğu, varsayılan service line odağı | `js/hizmet_katalogu.js` |
| Büyüme alanları (growth heads): ağırlıklar, eşikler, yıllık ortalama USD/TRY kurları; sektör/firma rol eşikleri (`roller`) | `js/buyume_kurallari.js` |
| Güncel sektör gündemi (rapor/düzenleme notları, kaynak linkleri) — firma önerilerini besler | `js/sektor_gundem.js` |
| Partner seçenekli / partnersiz sürüm | `js/surum.js` |
| Renkler ve görünüm | `css/app.css` (`:root` içindeki EY renkleri) |
| Menü (sekme) adları ve sırası, dosya yükleme sırası | `index.html` |
| Uygulama mantığı | `js/app/` altındaki 19 dosya (aşağıda) |
| Gömülü İSO verisi 2021–2025 | `data/iso_veri.js` — **elle düzenlenmez** |
| Harita sınırları | `data/harita.js` — elle düzenlenmez |

### js/app/ dosyaları (yükleme sırası önemlidir; hepsi aynı global kapsamı paylaşır — 19 dosya)
| Dosya | İçerik | Önemli fonksiyonlar |
|---|---|---|
| `01_temel.js` | yardımcılar, IndexedDB, durum nesnesi `S`, İSO modeli, sektör/bölge tasnifi, İSO yükleme | `buildModel`, `eySektor`, `bolgeGrubu`, `eyOfis`, `loadIsoFile` |
| `02_eslestirme_credential.js` | isim eşleştirme, credential yükleme, kategoriler, partner seçeneği `P()`/`pc()`, service line odağı, tekrar/mükerrer | `matchName`, `loadCredFile`, `credTuret`, `recomputeMatches`, `buildFirmEY`, `slOf`, `hizmetBul` |
| `03_ihtiyac_yorum.js` | ihtiyaç puanları, ek bilgiler, credential yorum motoru, il toplama | `computeSegments`, `scoreFirm`, `tagEng`, `yorumla`, `ilAgg`, `ilGrowth` |
| `04_harita_firmalar_cred.js` | Harita, Firmalar, firma detay penceresi, EY Credentials sekmesi | `renderHarita`, `renderFirmalar`, `firmModal`, `renderCred` |
| `05_eslestirme_firsatlar_veri.js` | Eşleştirme, Fırsatlar, Veri Yönetimi, silme | `renderEslestirme`, `renderFirsatlar`, `renderVeri` |
| `06_ortak_calisma.js` | değişiklik günlüğü, ortak dosya eşitleme, geçmiş | `logChange`, `esitle`, `gecmisBolumu` |
| `07_kilavuz_disa_aktarma.js` | Kılavuz, Excel/Power BI dışa aktarma, düğme işlemleri | `renderKilavuz`, `exportPowerBI`, `act` |
| `08_duzenleme_grafikler.js` | elle düzenleme/ayar kaydı, SVG grafikler, sektör metrikleri | `applyAyar`, `saveOv`, `CH.hbar/vbar/line/bubble/donut`, `sektorMetrik` |
| `09_hikaye.js` | Hikaye sayfası, sektör gelişim paneli | `renderHikaye`, `hikayeDetay` |
| `10_ham_veri.js` | Ham Veri Analizi, müşteri kartı | `renderHam`, `clientModal`, `musteriYorum`, `hamPivot` |
| `11_giris_sektorler_ozet.js` | Giriş portalı, Özet | `renderGiris`, `renderOzet` |
| `12_partner_ayarlar.js` | Partnerler, Ayarlar, düzenleme kartı, toplu düzenleme | `renderPartner`, `renderAyarlar`, `duzenleKarti`, `ekAct` |
| `12e_growth_headroom.js` | Growth Headroom sayfası: kapsam (İstanbul dışı vb.) × ölçü (potansiyel, satış, çalışan), il haritası, headroom kartları | `hrHesapla`, `renderHeadroom`, `hrExport` |
| `12d_sektor_odak.js` | Sektör odak paneli: odaklar, notlar, EY'nin olduğu/olmadığı firmalar, "neye dayanıyor" açıklaması | `sektorOdakHesapla`, `sektorOdakModal`, `sektorOdakNotlar`, `kuralOzeti`, `sektorOdakListesi` |
| `12c_bolge_ey_harita.js` | Harita ekleri: bölge YBBO özeti, EY gelişim haritası, sektör odakları listesi | `bolgeBuyumeBolumu`, `eyIlHesapla`, `eyGelisimBolumu`, `bolgeExport`, `eyGelExport` |
| `12b_buyume_alanlari.js` | Büyüme Alanları yönetici sayfası: sektör × tema puanlama, matris, tez, hedef listesi | `buyumeHesapla`, `renderBuyume`, `ghDetay`, `ghTez`, `ghExport` |
| `12f_roller_oneriler.js` | Sektör/firma rolleri (Lokomotif, Yükselen, Olgun, Baskı altında, Yeni giren), Sektörler sayfası, Firma önerileri sayfası ve Excel'i, gündem eşleştirme | `firmaRolleri`, `sektorRolleri`, `gundemFirma`, `renderSektorler`, `oneriHesapla`, `renderOneriler` |
| `12g_cred_baglanti.js` | OneDrive'daki credential dosyasını bağlama (File System Access API, IndexedDB'de `credLink`), değişiklik kontrolü ve yeniden yükleme | `credLinkBagla`, `credLinkBaslat`, `clKontrol`, `credLinkKutu` |
| `13_yonlendirme_baslangic.js` | `render()`, sayfa listesi `VIEWS`, tıklama/değişiklik olayları, başlangıç | `render`, `init` |

## Çalışma mantığı
- Durum tek nesnede: `S` (credential `S.creds`, firmalar `S.firms`, elle değişiklikler `S.ov`, ayarlar `S.ayar`, arayüz `S.ui`, görünüm `S.gor`).
- Veri değişince: `buildModel()` → `recomputeMatches()` → `render()`.
- Her sayfa bir `renderXxx()` fonksiyonudur ve `#view` içine HTML yazar; `VIEWS` nesnesine ve `index.html`'deki `<nav>`'a eklenir, `SAYFALAR` listesine de eklenmelidir.
- Tıklamalar tek yerde: `13_yonlendirme_baslangic.js` içindeki `document.addEventListener('click', …)`; düğmeler `data-act="xxx"` ile `act()`/`ekAct()`'e gider.
- Kalıcı veri IndexedDB anahtarları: isoExtra, isoFiles, creds, credFiles, dict, extra, ov, ayar, log, shareHandle, kullanici, gorunum. Yeni anahtar eklenirse "tüm verileri sil" listesine de eklenmelidir.
- Elle yapılan değişiklikler `saveOv` / `saveAyar` / `logChange` ile kaydedilir (ortak çalışma geçmişine düşsün diye).

## Değişiklikten sonra kontrol listesi
1. `index.html`'i tarayıcıda açıp yenile (F5); F12 ▸ Console'da kırmızı hata olmamalı.
2. Değişen sayfayı ve şu akışı dene: Giriş → Özet → Harita (il tıkla) → Firmalar (firma aç) → Fırsatlar → Ayarlar.
3. Partner seçeneği kapalıyken partner adı görünmemeli.
4. Kurgusal bir credential dosyası (şablon) yükleyip EY Credentials ve Ham Veri Analizi'ni dene.
5. Yanıtında hangi dosyada hangi fonksiyonu değiştirdiğini ve neyi test ettiğini yaz.


## Contracted Value / Eff Close Date (değer analizi)
- Sütunlar `js/app/02_eslestirme_credential.js` ▸ `CRED_COLS` içinde `closeDate` ve `value` alanlarına eşlenir; sayılar `parseVal`, tarihler `parseDate` ile okunur (çıktı ISO `yyyy-aa-gg`).
- Para birimi çevrimi: `DEG()` (kur ayarları: `S.ayar.kur` → yoksa `js/yorum_kurallari.js` ▸ `deger`), `cevir(v, hedef)`, `fmtPara(v, hedef, hamMi)`. Gösterim para birimi `S.gor.pb` (USD/TRY/EUR).
- Kapanış durumu `kapDurum(r)` (`10_ham_veri.js`): Yaklaşan (≤ `DEG().gun` gün) / İleri tarihli / Gecikmiş (açık) / Kazanıldı / Eski.
- Değer dashboard'u `hamDegerBolumu(L)`; yorum cümleleri de orada üretilir. Yeni bir değer yorumu eklerken bu fonksiyondaki `Y` dizisine ekleyin.
- Sayfa adı → kategori eşlemesi `js/yorum_kurallari.js` ▸ `kategoriler` sırasına bağlıdır ("Recurring / Expansion", "Recurring" ve "Expansion"dan ÖNCE gelmelidir; "Won Opportunities" adlı sayfalar açık fırsat sayılmamalıdır).
