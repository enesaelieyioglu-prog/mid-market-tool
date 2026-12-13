# Geçici: KAP "Özet finansal bilgiler" sayfasının yapısını incelemek için (toplayıcı yazılınca silinecek)
import re, json, sys, time, urllib.request
sys.path.insert(0, 'toplayicilar/denetim'); import kap_denetci as kd
html = kd.indir(kd.KAYNAK_URL); K = kd.cozumle(html)
print('şirket', len(K))
for kod in ['THYAO', 'MAVI', 'BIMAS']:
    r = next((x for x in K if x['kod'].split(',')[0].strip() == kod), None)
    if not r: print('yok', kod); continue
    url = f"https://www.kap.org.tr/tr/sirket-finansal-bilgileri/{r['oid']}"
    print('==', kod, url); time.sleep(2)
    h = kd.indir(url); print('boyut', len(h))
    t = h.replace('\\\\"', '"').replace('\\"', '"')
    for k in ['Hasılat', 'Satış Gelirleri', 'Özkaynaklar', 'Toplam Varlıklar', 'Dönem Karı', 'FAAL', 'netSales', 'revenue']:
        for m in list(re.finditer(re.escape(k), t))[:2]: print(k, '::', t[max(0, m.start() - 200): m.start() + 400].replace('\n', ' ')[:600]); print('--')
    keys = sorted(set(re.findall(r'"([a-zA-Z]{4,40})"\s*:', t)))
    print('anahtarlar', keys[:200])
