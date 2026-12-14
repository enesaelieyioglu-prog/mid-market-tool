// Türkiye toplam ciro — TÜİK Yıllık Sanayi ve Hizmet İstatistikleri (geçici sonuçlar, nominal TL).
// Kapsam: tarım ve finans dışındaki tüm girişimler. Sektör payları TÜİK bülteninden; sektör tutarı = toplam × pay.
// Yeni yıl: TÜİK her yıl Ağustos sonunda bir önceki yılı açıklar; buraya bir satır eklemek yeterli.
const TURKIYE_TOPLAM = {
  kaynak: 'TÜİK, Yıllık Sanayi ve Hizmet İstatistikleri',
  yillar: {
    2021: {ciro: 16.679e12, pay: {sanayi: 0.359, ticaret: 0.447, hizmet: 0.141}, url: 'https://www.alomaliye.com/2022/08/26/yillik-sanayi-ve-hizmet-istatistikleri-2021/'},
    2022: {ciro: 36.904e12, pay: {sanayi: 0.371, ticaret: 0.430, hizmet: 0.150}, url: 'https://www.alomaliye.com/2023/08/26/yillik-sanayi-ve-hizmet-istatistikleri-2022/'},
    2023: {ciro: 59.377e12, pay: {sanayi: 0.330, ticaret: 0.454, hizmet: 0.157}, url: 'https://www.alomaliye.com/2024/08/27/yillik-sanayi-ve-hizmet-istatistikleri-2023/'},
    2024: {ciro: 91.653e12, pay: {sanayi: 0.302, ticaret: 0.458, hizmet: 0.169}, url: 'https://www.alomaliye.com/2025/08/27/yillik-sanayi-ve-hizmet-istatistikleri-2024/'},
    2025: {ciro: 124.816e12, pay: {sanayi: 0.285, ticaret: 0.468, hizmet: 0.178}, url: 'https://www.alomaliye.com/2026/08/28/aktif-girisim-sayisi-4-milyonu-asti-2025/'}
  }
};
