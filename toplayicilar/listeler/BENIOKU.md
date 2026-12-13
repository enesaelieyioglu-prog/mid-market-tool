# Firma listeleri toplayıcıları

Çıktı: `data/katman_firmalar.js` → `KATMAN_FIRMALAR = {ad, guncelleme, kaynaklar, kayitlar}`.
Uygulama (js/app/12m_hizmet.js) kayıtları İSO firmalarıyla adından eşleştirir; eşleşen kayıt firma kartına "Diğer kaynaklar" olarak eklenir, eşleşmeyen "Diğer listeler" firması olur.

| Kaynak | Toplayıcı | Durum |
|---|---|---|
| Capital 500 (capital.com.tr PDF) | `capital500.py` | Otomatik, ayda bir. Tablolar görüntü olduğu için OCR ile okunur; ciro sıralamasına uymayan değerler düzeltilir ya da boş bırakılır (`ocr_duzeltme`). |
| Fortune 500 Türkiye | — | Site otomatik erişimi engelliyor (HTTP 403). Listeyi Excel olarak Veri katmanları ▸ Firma / kurum listesi yükle ile ekleyin. |
| Bilişim 500 | — | Dijital dergi biçiminde; firma tablosu henüz otomatik alınmıyor. Excel ile yüklenebilir. |
| KAP finansalları (BIST şirketleri, özet finansal bilgiler) | `kap_finansal.py` | Otomatik, ayda bir (7'si, ~60 dk). Yıllık hasılat, brüt kâr, esas faaliyet kârı, vergi öncesi kâr, net kâr, aktif, özkaynak; sunum birimine göre TL. Kod değişince 8 şirketlik deneme; commit mesajında `[tam]` varsa tam toplama. |

Elle çalıştırma: GitHub ▸ Actions ▸ "Firma listelerini topla" ▸ Run workflow.
Yerelde: `python3 toplayicilar/listeler/capital500.py` (poppler-utils ve tesseract-ocr-tur gerekir).
