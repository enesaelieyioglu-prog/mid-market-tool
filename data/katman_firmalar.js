// Firma listeleri katmanı (Mid Market Tool). GitHub toplayıcıları (toplayicilar/listeler/) bu dosyayı günceller.
// Biçim: {ad, guncelleme, kaynaklar: [{ad, url}], kayitlar: [{ad, il, sektor, tur, yil, ciro, ciroOnceki, calisan, favok, kar, aktif, ozkaynak, ihr, sira, kaynak, vkn, kod}]}
// Tutarlar TL (ihr: USD). Boşsa uygulama yalnızca elle yüklenen listeleri kullanır.
const KATMAN_FIRMALAR = {ad: 'Firma listeleri', guncelleme: null, kaynaklar: [], kayitlar: []};
