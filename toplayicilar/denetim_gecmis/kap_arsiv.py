#!/usr/bin/env python3
"""KAP denetçi geçmişi toplayıcısı (Mid Market Tool, 2. sürüm).

Ne yapar
  KAP'ın herkese açık "BIST Şirketleri" sayfası her şirketin bağımsız denetim kuruluşunu listeler.
  Bu sayfanın geçmiş yıllardaki kopyaları internet arşivinde (Wayback Machine, web.archive.org)
  saklanır. Toplayıcı her yıl için BİR kopya okur ve şirket–denetçi eşleşmesini yıl yıl çıkarır.
  Uygulama bundan denetçinin kaç yıldır aynı olduğunu ve 7 yıllık rotasyonun ne zaman dolacağını hesaplar.

Nazik kullanım
  Yalnız archive.org'a gider (KAP'a hiç istek atmaz). Yıl başına tek sayfa, istekler arasında bekleme.

Çıktı
  data/katman_denetim_gecmis.js  → const KATMAN_DENETIM_GECMIS = {guncelleme, kaynak, yillar, sirketler}
  toplayicilar/denetim_gecmis/kesif.json → hangi yıl hangi kopya okundu, kaç şirket bulundu (hata ayıklama)
"""
import datetime, gzip, html as H, json, os, re, sys, time, urllib.request

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(KOK, 'toplayicilar', 'denetim'))
from kap_denetci import cozumle as yeni_cozumle, grup  # noqa: E402  (bugünkü sayfa biçimi)

HEDEF = 'kap.org.tr/tr/bist-sirketler'
CIKTI = os.path.join(KOK, 'data', 'katman_denetim_gecmis.js')
KESIF = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'kesif.json')
ORNEK = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ornek')
UA = {'User-Agent': 'Mozilla/5.0 (compatible; mid-market-tool-collector/1.0; archive reader)'}


def indir(url, deneme=4):
    hata = None
    for i in range(deneme):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=120) as y:
                b = y.read()
                if y.headers.get('Content-Encoding') == 'gzip':
                    b = gzip.decompress(b)
                return b.decode('utf-8', 'replace')
        except Exception as e:
            hata = e; time.sleep(8 * (i + 1))
    raise RuntimeError(f'{url}: {hata}')


def kopyalar():
    """Yıl başına bir arşiv kopyası: yılın ortasına en yakın, 200 dönen kopya."""
    url = ('https://web.archive.org/cdx/search/cdx?url=' + HEDEF + '&output=json&fl=timestamp,original,statuscode'
           '&filter=statuscode:200&collapse=timestamp:8')
    satir = json.loads(indir(url))[1:]
    yil = {}
    for ts, orig, _ in satir:
        yil.setdefault(int(ts[:4]), []).append((abs(int(ts[4:6]) - 6), ts, orig))
    # her yıl için yılın ortasına en yakın 3 kopya (biri indirilemezse sıradaki denenir)
    return {y: [(v[1], v[2]) for v in sorted(L)[:3]] for y, L in sorted(yil.items())}


DENETCI_RE = re.compile(r'(DENET[İI]M|DENETIM|AUDIT|YEM[İI]NL[İI] MAL[İI] M[ÜU]ŞAV[İI]R)', re.I)
KOD_RE = re.compile(r'^[A-Z0-9]{3,6}(\s*,\s*[A-Z0-9]{3,6})*$')


def eski_cozumle(sayfa):
    """Eski KAP sayfası (tablo). Etiketleri hücre sınırı sayıp sırayla: kod → unvan → (il) → denetçi."""
    govde = re.sub(r'(?is)<(script|style)[^>]*>.*?</\1>', ' ', sayfa)
    hucre = [H.unescape(re.sub(r'\s+', ' ', t)).strip() for t in re.split(r'<[^>]+>', govde)]
    hucre = [t for t in hucre if t]
    out, gor = [], set()
    for i, t in enumerate(hucre):
        if not KOD_RE.match(t) or t in gor:
            continue
        pencere = hucre[i + 1:i + 7]
        ad = next((x for x in pencere if re.search(r'A\.?\s?Ş|ANON[İI]M|T\.?A\.?Ş|LTD', x, re.I) and not DENETCI_RE.search(x)), None)
        den = next((x for x in pencere if DENETCI_RE.search(x) and re.search(r'A\.?\s?Ş|ŞİRKET|LTD|ANON', x, re.I)), None)
        if ad and den:
            gor.add(t)
            out.append({'kod': t.split(',')[0].strip(), 'ad': ad, 'denetci': den})
    return out


def main():
    simdi = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    K = kopyalar(); kesif = {'guncelleme': simdi, 'kopyalar': {}, 'notlar': []}
    sirket, yillar = {}, []
    os.makedirs(ORNEK, exist_ok=True)
    for y, adaylar in K.items():
        sayfa = None
        for ts, orig in adaylar:
            url = f'https://web.archive.org/web/{ts}id_/{orig}'
            try:
                sayfa = indir(url, deneme=2); break
            except Exception as e:
                kesif['kopyalar'][y] = {'ts': ts, 'hata': str(e)}; time.sleep(5)
        if sayfa is None:
            continue
        L = [{'kod': (r['kod'] or '').split(',')[0].strip(), 'ad': r['ad'], 'denetci': r['denetci']} for r in yeni_cozumle(sayfa) if r.get('denetci')]
        bicim = 'yeni'
        if len(L) < 100:
            L = eski_cozumle(sayfa); bicim = 'eski'
        kesif['kopyalar'][y] = {'ts': ts, 'url': url, 'bicim': bicim, 'sirket': len(L), 'boyut': len(sayfa), 'ornek': L[:3]}
        if len(L) < 100:  # biçim tanınmadı: ayrıştırıcıyı geliştirmek için sayfanın bir parçasını sakla
            i = max(0, sayfa.find('DENET') - 20000)
            with open(os.path.join(ORNEK, f'{y}.html'), 'w', encoding='utf-8') as f:
                f.write(sayfa[i:i + 60000])
        else:
            yillar.append(y)
            for r in L:
                if not r['kod']:
                    continue
                s = sirket.setdefault(r['kod'], {'ad': r['ad'], 'd': {}})
                s['ad'] = r['ad']; s['d'][str(y)] = r['denetci']
        time.sleep(4)
    for s in sirket.values():
        s['g'] = {y: grup(d) for y, d in s['d'].items()}
    with open(KESIF, 'w', encoding='utf-8') as f:
        json.dump(kesif, f, ensure_ascii=False, indent=1)
    print(json.dumps({y: {k: v for k, v in d.items() if k != 'ornek'} for y, d in kesif['kopyalar'].items()}, ensure_ascii=False, indent=1))
    if len(yillar) < 2:
        raise SystemExit('İki yıldan az okunabildi; veri dosyası yazılmadı (kesif.json ve ornek/ klasörüne bakın).')
    veri = {'ad': 'KAP denetçi geçmişi (internet arşivi)', 'kaynak': 'KAP BIST Şirketleri sayfasının web.archive.org kopyaları',
            'guncelleme': simdi, 'yillar': yillar, 'sirketler': sirket}
    with open(CIKTI, 'w', encoding='utf-8') as f:
        f.write('// KAP denetçi geçmişi — toplayicilar/denetim_gecmis/kap_arsiv.py üretir. Elle düzenlemeyin.\n')
        f.write('const KATMAN_DENETIM_GECMIS = '); json.dump(veri, f, ensure_ascii=False, separators=(',', ':')); f.write(';\n')
    print(f'{len(sirket)} şirket, yıllar: {yillar}')


if __name__ == '__main__':
    main()
