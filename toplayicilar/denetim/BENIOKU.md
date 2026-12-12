# Denetim katmanı (KAP)

`kap_denetci.py`, KAP'ın herkese açık **BIST şirketleri** sayfasını tek istekle okur ve her şirket için
unvan, borsa kodu, il ve **bağımsız denetim kuruluşunu** `data/katman_denetim.js` dosyasına yazar.

- **Çalıştırma:** GitHub ▸ Actions ▸ "Denetim katmanını topla" ▸ *Run workflow*. Ayın 3'ünde kendiliğinden de çalışır.
- **Geçmiş:** Her yıl için ayrı satır tutulur; denetçisi değişen şirketler uygulamada "Denetçi değişti" olarak işaretlenir.
- **KAP'a erişilemezse:** Sayfayı tarayıcıda açıp *Farklı kaydet* ile indirin, sonra
  `python toplayicilar/denetim/kap_denetci.py --html indirilen.html` çalıştırın.
- **Denetçi grupları** (EY, Deloitte, PwC, KPMG, BDO…) `GRUPLAR` listesinde; yeni bir ağ eklemek için oraya satır ekleyin.
- **Uygulamada:** *Fırsat ▸ Denetçiler* sayfası ve İSO firmalarının kartında "Bağımsız denetim" bölümü (`js/app/12j_denetim.js`).

Sınırlar: Halka açık olmayan şirketlerin denetim raporları Türkiye'de kamuya açık bir sicilde yayımlanmaz; bu yüzden liste
borsa şirketleriyle sınırlıdır. Veri kurum içi analiz içindir, toplu olarak yeniden yayımlanmaz.
Finansal tablolardan (hasılat, FAVÖK, çalışan) veri çekmek bir sonraki adımdır.
