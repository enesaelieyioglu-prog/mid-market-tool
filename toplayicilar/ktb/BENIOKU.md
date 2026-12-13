# Turizm (KTB) katmanı

`ktb_topla.py`, Kültür ve Turizm Bakanlığı Yatırım ve İşletmeler Genel Müdürlüğü'nün herkese açık
sayfalarından (yigm.ktb.gov.tr) "Bakanlık belgeli konaklama tesisi istatistikleri" dosyasını bulur ve
`data/katman_ktb.js` dosyasına yazar.

- **İl katmanı:** İşletme belgeli, yatırım belgeli ve basit konaklama belgeli tesislerin il bazında
  tesis, oda ve yatak sayıları. Uygulamada İl görünümü'nde "belgeli konaklama tesisi" kutusu olarak görünür.
- **Tesis listesi:** Bakanlık tesis adlı bir liste yayımlarsa otomatik okunur ve oteller "Diğer listeler"e eklenir.
  Şu an yayımlanan dosyalar yalnızca il toplamlarını içeriyor. Otel adlarını eklemek için Veri katmanları ▸
  Elle ekle ▸ "Firma listesi" (kaynak: KTB) kullanılabilir.
- **Çalışma:** GitHub Actions ▸ "KTB turizm katmanını topla". Her ayın 12'sinde kendiliğinden çalışır.
  Bakanlık siteleri bu toplayıcının çalıştığı ortam dışında erişilemeyebilir; sorun olursa `kesif.json`'a bakın.
- **Açma/kapatma:** Uygulamada Giriş ▸ Katmanlar ▸ "Kültür ve Turizm Bakanlığı".
