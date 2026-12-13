# Geçici: KAP "Özet finansal bilgiler" sayfasının yapısını incelemek için (toplayıcı yazılınca silinecek)
import re, sys, time, html as H
sys.path.insert(0, 'toplayicilar/denetim'); import kap_denetci as kd
K = kd.cozumle(kd.indir(kd.KAYNAK_URL))
for kod in ['THYAO', 'MAVI', 'GARAN']:
    r = next((x for x in K if x['kod'].split(',')[0].strip() == kod), None)
    if not r: continue
    time.sleep(2); h = kd.indir(f"https://www.kap.org.tr/tr/sirket-finansal-bilgileri/{r['oid']}")
    i = h.find('<table'); j = h.rfind('</table>')
    body = h[i:j + 8]
    print('==', kod, 'tablo sayısı', body.count('<table'))
    for k in re.findall(r'(?i)(bin tl|milyon tl|tl\b[^<]{0,30}|para birimi[^<]{0,60}|sunum[^<]{0,60})', h)[:15]: print('birim?', k)
    for t in re.findall(r'<table.*?</table>', body, re.S)[:6]:
        rows = re.findall(r'<tr.*?</tr>', t, re.S)
        for row in rows[:40]:
            cells = [H.unescape(re.sub(r'<[^>]+>', '', c)).strip() for c in re.findall(r'<t[hd][^>]*>.*?</t[hd]>', row, re.S)]
            print(' | '.join(cells))
        print('------')
    # tablodan önceki başlıklar
    for m in re.finditer(r'<h[1-6][^>]*>(.*?)</h[1-6]>', h): print('H', re.sub(r'<[^>]+>', '', m.group(1))[:100])
