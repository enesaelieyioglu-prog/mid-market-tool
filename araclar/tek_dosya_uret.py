"""Klasör sürümünden tek dosyalık HTML üretir (paylaşım için).

Kullanım (depo kök klasöründe):
    python araclar/tek_dosya_uret.py              -> cikti/EY_Opportunities_tek_dosya.html
    python araclar/tek_dosya_uret.py --partnersiz -> cikti/EY_Opportunities_Partnersiz_tek_dosya.html
Python 3.8+ yeterlidir, ek paket gerekmez.
"""
import base64, os, re, sys

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
partnersiz = '--partnersiz' in sys.argv
oku = lambda p: open(os.path.join(KOK, p), encoding='utf-8').read()

html = oku('index.html')
html = re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>',
              '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; '
              'style-src \'unsafe-inline\'; img-src data: blob:; font-src data:; connect-src \'none\'; form-action \'none\'">', html)
html = html.replace('<link rel="stylesheet" href="css/app.css">', '<style>' + oku('css/app.css') + '</style>')
for img in re.findall(r'src="(img/[^"]+\.png)"', html):
    b = base64.b64encode(open(os.path.join(KOK, img), 'rb').read()).decode()
    html = html.replace(f'src="{img}"', f'src="data:image/png;base64,{b}"')

def gom(m):
    yol = m.group(1); js = oku(yol)
    if yol == 'js/surum.js' and partnersiz:
        js = re.sub(r'partnerSecenegi:\s*true\s*}', 'partnerSecenegi: false}', js)
    if '</script' in js.lower():
        sys.exit(f'HATA: {yol} içinde "</script" geçiyor; tek dosyaya gömülemez.')
    return '<script>' + js + '</script>'

html = re.sub(r'<script src="([^"]+)"></script>', gom, html)
os.makedirs(os.path.join(KOK, 'cikti'), exist_ok=True)
ad = 'EY_Opportunities_Partnersiz_tek_dosya.html' if partnersiz else 'EY_Opportunities_tek_dosya.html'
open(os.path.join(KOK, 'cikti', ad), 'w', encoding='utf-8').write(html)
print('Hazır: cikti/' + ad, round(len(html) / 1e6, 2), 'MB')
