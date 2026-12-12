#!/usr/bin/env python3
"""KAP bağımsız denetçi toplayıcısı (Mid Market Tool, Aşama 2 · denetim katmanı).

Ne yapar
  KAP'ın herkese açık "BIST Şirketleri" sayfasını TEK istekle okur ve her şirket için
  unvan, borsa kodu, şehir ve bağımsız denetim kuruluşunu çıkarır. Sonucu
  data/katman_denetim.js dosyasına KATMAN_DENETIM olarak yazar.

Geçmiş korunur
  Dosyada önceki yıllardan kayıt varsa silinmez; her yıl için ayrı satır tutulur.
  Böylece "denetçi değiştirdi" sinyali uygulamada görülebilir.

Nazik kullanım
  Tek sayfa, tek istek, zaman aşımı ve en fazla 3 deneme. Ayda bir çalıştırmak yeterli.
  Veri kurum içi analiz içindir; toplu olarak yeniden yayımlanmaz.

Kullanım
  python3 toplayicilar/denetim/kap_denetci.py                # KAP'tan çek
  python3 toplayicilar/denetim/kap_denetci.py --html sayfa.html   # tarayıcıda "Farklı kaydet" ile
                                                               # indirilmiş sayfadan oku (KAP erişimi yoksa)
"""
import argparse, datetime, json, os, re, sys, time, urllib.request

KAYNAK_URL = 'https://www.kap.org.tr/tr/bist-sirketler'
KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CIKTI = os.path.join(KOK, 'data', 'katman_denetim.js')
ALANLAR = ['kod', 'ad', 'il', 'denetci', 'denetci_grup', 'uye_turu', 'yil', 'kaynak_url', 'guncelleme']

# Denetçi unvanından kısa grup adı (uygulamadaki filtreler bunu kullanır)
GRUPLAR = [
    ('EY', r'^G[ÜU]NEY BA[ĞG]IMSIZ'),
    ('Deloitte', r'^DRT BA[ĞG]IMSIZ'),
    ('PwC', r'^PWC BA[ĞG]IMSIZ'),
    ('KPMG', r'^KPMG|AKİS BA[ĞG]IMSIZ'),
    ('BDO', r'^BDO '),
    ('Grant Thornton', r'GRANT THORNTON'),
    ('Mazars', r'MAZARS|FORV(I|İ)S'),
    ('Baker Tilly', r'BAKER T[İI]LLY'),
    ('PKF', r'^PKF '),
    ('RSM', r'^RSM '),
    ('Crowe', r'CROWE|HSY DANI'),
    ('Nexia', r'NEX[İI]A'),
]


def grup(denetci):
    d = (denetci or '').upper()
    for ad, desen in GRUPLAR:
        if re.search(desen, d):
            return ad
    return 'Diğer' if d else ''


def indir(url, deneme=3):
    hata = None
    for i in range(deneme):
        try:
            istek = urllib.request.Request(url, headers={
                'User-Agent': 'Mozilla/5.0 (compatible; mid-market-tool-collector/1.0)',
                'Accept-Language': 'tr-TR,tr;q=0.9'})
            with urllib.request.urlopen(istek, timeout=90) as y:
                return y.read().decode('utf-8', 'replace')
        except Exception as e:  # ağ hatası: bekle ve yeniden dene
            hata = e
            time.sleep(10 * (i + 1))
    raise SystemExit(f'KAP sayfası indirilemedi: {hata}')


def cozumle(html):
    """Sayfadaki Next.js veri parçalarından şirket nesnelerini çıkarır."""
    metin = html.replace('\\\\"', '"').replace('\\"', '"')
    kayitlar, gorulen = [], set()
    for m in re.finditer(r'\{"mkkMemberOid"\s*:\s*"[^{}]*\}', metin):
        try:
            o = json.loads(m.group(0))
        except ValueError:
            continue
        ad = (o.get('kapMemberTitle') or '').strip()
        if not ad or o.get('mkkMemberOid') in gorulen:
            continue
        gorulen.add(o.get('mkkMemberOid'))
        kayitlar.append({
            'oid': o.get('mkkMemberOid'),
            'kod': (o.get('stockCode') or '').strip(),
            'ad': ad,
            'il': (o.get('cityName') or '').strip(),
            'denetci': (o.get('relatedMemberTitle') or '').strip(),
            'uye_turu': o.get('kapMemberType') or '',
        })
    return kayitlar


def mevcut_oku():
    if not os.path.exists(CIKTI):
        return []
    t = open(CIKTI, encoding='utf-8').read()
    m = re.search(r'=\s*(\{.*\})\s*;?\s*$', t, re.S)
    if not m:
        return []
    k = json.loads(m.group(1))
    return [dict(zip(k['alanlar'], r)) for r in k.get('kayitlar', [])]


def yaz(kayitlar, simdi):
    kayitlar.sort(key=lambda r: (r['ad'], r['yil']))
    veri = {
        'ad': 'Bağımsız denetçi (KAP)',
        'kaynak': 'KAP – Kamuyu Aydınlatma Platformu, BIST şirketleri listesi',
        'kaynak_url': KAYNAK_URL,
        'guncelleme': simdi,
        'aciklama': 'Borsada işlem gören şirketlerin bağımsız denetim kuruluşu. Her yıl için ayrı satır; '
                    'yil = toplayıcının çalıştığı yıl. Kurum içi analiz içindir.',
        'alanlar': ALANLAR,
        'kayitlar': [[r.get(a) for a in ALANLAR] for r in kayitlar],
    }
    os.makedirs(os.path.dirname(CIKTI), exist_ok=True)
    with open(CIKTI, 'w', encoding='utf-8') as f:
        f.write('// Bağımsız denetim katmanı — toplayicilar/denetim/kap_denetci.py üretir. Elle düzenlemeyin.\n')
        f.write('const KATMAN_DENETIM = ')
        json.dump(veri, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--html', help='KAP sayfasının kaydedilmiş HTML dosyası (isteğe bağlı)')
    ap.add_argument('--en-az', type=int, default=300, help='Bundan az şirket çıkarsa dosyaya yazma (sayfa yapısı değişmiş olabilir)')
    a = ap.parse_args()

    html = open(a.html, encoding='utf-8', errors='replace').read() if a.html else indir(KAYNAK_URL)
    yeni = cozumle(html)
    if len(yeni) < a.en_az:
        raise SystemExit(f'Yalnızca {len(yeni)} şirket bulundu (beklenen en az {a.en_az}). '
                         'KAP sayfa yapısı değişmiş olabilir; dosya değiştirilmedi.')

    simdi = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    yil = int(simdi[:4])
    eski = [r for r in mevcut_oku() if r.get('yil') != yil]  # bu yılın satırları yenilenir
    for r in yeni:
        eski.append({
            'kod': r['kod'], 'ad': r['ad'], 'il': r['il'], 'denetci': r['denetci'],
            'denetci_grup': grup(r['denetci']), 'uye_turu': r['uye_turu'], 'yil': yil,
            'kaynak_url': KAYNAK_URL,
            'guncelleme': simdi,
        })
    yaz(eski, simdi)
    say = {}
    for r in yeni:
        g = grup(r['denetci']) or '(boş)'
        say[g] = say.get(g, 0) + 1
    print(f'{len(yeni)} şirket yazıldı → {os.path.relpath(CIKTI, KOK)}')
    print('Denetçi grupları:', ', '.join(f'{k} {v}' for k, v in sorted(say.items(), key=lambda x: -x[1])))


if __name__ == '__main__':
    main()
