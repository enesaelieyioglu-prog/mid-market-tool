#!/usr/bin/env python3
"""Capital 500 toplayıcısı (Mid Market Tool · firma listeleri katmanı).

Ne yapar
  Capital dergisinin herkese açık "Türkiye'nin En Büyük 500 Özel Şirketi" PDF tablolarını indirir.
  Tablolar PDF'te metin değil çizim olarak durduğu için sayfalar görüntüye çevrilip OCR (tesseract, Türkçe)
  ile okunur; sütunlar başlık satırındaki konumlara göre ayrılır. Her firma için:
    ad, il, sektor, yil, ciro (TL), kar (vergi öncesi kâr, TL), ihr (ihracat, USD), calisan, sira
  çıkarılır ve data/katman_firmalar.js dosyasına KATMAN_FIRMALAR olarak yazılır. Dosyadaki başka
  kaynakların (Fortune, Bilişim 500, KAP…) kayıtlarına dokunulmaz.

OCR notu
  OCR hatasız değildir: sayı ve unvanlarda arada bir yanlış okuma olabilir. Uygulama bu kayıtları
  İSO firmalarıyla adından eşleştirir; şüpheli bir değer görürseniz firma kartındaki kaynaktan kontrol edin.

Kullanım
  python3 toplayicilar/listeler/capital500.py                 # listeler sayfasındaki PDF'leri indir ve oku
  python3 toplayicilar/listeler/capital500.py --tsv-dizin D   # önceden üretilmiş tesseract TSV'lerinden oku (geliştirme)
Gerekenler: poppler-utils (pdftoppm), tesseract-ocr, tesseract-ocr-tur
"""
import argparse, csv, datetime, difflib, glob, json, os, re, subprocess, sys, tempfile, unicodedata, urllib.request

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CIKTI = os.path.join(KOK, 'data', 'katman_firmalar.js')
KAYNAK = 'Capital 500'
SAYFA = 'https://www.capital.com.tr/listeler/capital-500'
# Sayfada bulunamazsa kullanılacak bilinen PDF'ler
PDFLER = ['https://www.capital.com.tr/pdf/500ciro2026-7.pdf', 'https://www.capital.com.tr/pdf/500TABLO_ciro_2024w.pdf',
          'https://www.capital.com.tr/pdf/2023_CAP500(ciro).pdf']
UA = 'mid-market-tool-collector (internal analysis; runs monthly)'
ILLER = ['Adana', 'Adıyaman', 'Afyonkarahisar', 'Ağrı', 'Aksaray', 'Amasya', 'Ankara', 'Antalya', 'Ardahan', 'Artvin', 'Aydın', 'Balıkesir', 'Bartın', 'Batman',
         'Bayburt', 'Bilecik', 'Bingöl', 'Bitlis', 'Bolu', 'Burdur', 'Bursa', 'Çanakkale', 'Çankırı', 'Çorum', 'Denizli', 'Diyarbakır', 'Düzce', 'Edirne', 'Elazığ',
         'Erzincan', 'Erzurum', 'Eskişehir', 'Gaziantep', 'Giresun', 'Gümüşhane', 'Hakkâri', 'Hatay', 'Iğdır', 'Isparta', 'İstanbul', 'İzmir', 'Kahramanmaraş', 'Karabük',
         'Karaman', 'Kars', 'Kastamonu', 'Kayseri', 'Kilis', 'Kırıkkale', 'Kırklareli', 'Kırşehir', 'Kocaeli', 'Konya', 'Kütahya', 'Malatya', 'Manisa', 'Mardin', 'Mersin',
         'Muğla', 'Muş', 'Nevşehir', 'Niğde', 'Ordu', 'Osmaniye', 'Rize', 'Sakarya', 'Samsun', 'Siirt', 'Sinop', 'Sivas', 'Şanlıurfa', 'Şırnak', 'Tekirdağ', 'Tokat',
         'Trabzon', 'Tunceli', 'Uşak', 'Van', 'Yalova', 'Yozgat', 'Zonguldak']

def sade(s):
    s = s.replace('İ', 'i').replace('I', 'ı').lower()
    s = s.translate(str.maketrans('çğıöşüâîû', 'cgiosuaiu'))
    return re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFKD', s))
IL_SADE = {sade(i): i for i in ILLER}

def il_bul(metin):
    k = sade(metin)
    if len(k) < 3: return None
    if k in IL_SADE: return IL_SADE[k]
    m = difflib.get_close_matches(k, IL_SADE.keys(), n=1, cutoff=0.8)
    return IL_SADE[m[0]] if m else None

SAYI_RE = re.compile(r'^-?\d{1,3}(?:[.,]\d{3})+$|^-?\d{1,6}$')
def sayi(t):
    t = t.strip('()|;:«»—–_ ').replace('O', '0') if re.search(r'\d', t) else t
    t = re.sub(r'^[^\d-]+', '', t); t = re.sub(r'[^\d]+$', '', t)
    if not SAYI_RE.match(t): return None
    return int(re.sub(r'[.,]', '', t))

def satirlar(tsv):
    L = {}
    for r in csv.DictReader(open(tsv, encoding='utf-8'), delimiter='\t', quoting=csv.QUOTE_NONE):
        if r.get('level') != '5' or not (r.get('text') or '').strip(): continue
        k = (int(r['block_num']), int(r['par_num']), int(r['line_num']))
        L.setdefault(k, []).append((int(r['left']), int(r['left']) + int(r['width']), int(r['top']), r['text'].strip()))
    out = [sorted(v) for v in L.values()]
    out.sort(key=lambda l: sum(w[2] for w in l) / len(l))
    return out

def baslik(lines):
    """Başlık satırlarından sütun x konumları."""
    h = {}
    for l in lines:
        for x0, x1, y, t in l:
            s = sade(t)
            if s.startswith('firmaad'): h['ad'] = x0
            elif s in ('ciro', 'giro'): h.setdefault('ciro', x0)
            elif s == 'vergi': h['kar'] = x0
            elif s.startswith('degisim'): h['degisim'] = x0
            elif s.endswith('hracat'): h['ihr'] = x0
            elif s.startswith('calisan'): h['emp'] = x0
            elif s.startswith('sektor'): h['sek'] = x0
            elif s in ('ili', 'il'): h['il'] = x0
    return h if {'ad', 'ciro', 'kar', 'ihr', 'emp', 'sek', 'il'} <= h.keys() else None

def sayfa_oku(lines, h):
    sira = ['ciro'] + (['degisim'] if 'degisim' in h else []) + ['kar', 'ihr', 'emp']
    xs = [h[k] for k in sira] + [h['sek']]
    sinir = [(xs[i] + xs[i + 1]) / 2 for i in range(len(xs) - 1)]  # sütun sınırları
    kayit = []
    for l in lines:
        nums = [(x0, t) for x0, x1, y, t in l if x0 > h['ad'] and sayi(t) is not None and len(re.sub(r'\D', '', t)) >= 7]
        if not nums: continue
        cx = nums[0][0]
        if cx > h['kar']: continue  # ciro sütununda büyük sayı yok: tablo satırı değil
        ad = ' '.join(t for x0, x1, y, t in l if h['ad'] - 25 <= x0 < cx and re.search(r'[A-Za-zÇĞİÖŞÜçğıöşü]', t) and t not in ('o', 'O', '(o', 'oo', 'Oo'))
        ad = re.sub(r'\s*[|(©*]+\s*$', '', ad).strip(' |*©')
        o = {'ciro': sayi(nums[0][1])}
        sek_t, il_t = [], None
        for x0, x1, y, t in l:
            if x0 <= cx: continue
            if x0 >= h['sek'] - 60:
                if x0 >= h['il'] - 140 and il_bul(t): il_t = il_bul(t); continue
                if re.fullmatch(r'[A-Za-zÇĞİÖŞÜçğıöşüâ/\-]{3,}', t) and sade(t) not in ('ni', 'vi', 'ii', 'oo'): sek_t.append(t)
                continue
            v = sayi(t)
            if v is None: continue
            col = sira[min(sum(1 for s in sinir if x0 > s), len(sira) - 1)]
            if col == 'ciro' or col == 'degisim': continue
            if col == 'emp' and len(re.sub(r'\D', '', t)) > 7: continue
            if col == 'emp' and o.get('emp') is not None: continue
            o.setdefault(col, v if not t.lstrip('(|').startswith('-') else -abs(v))
        o['ad'] = ad if ad and ad not in ('*',) and len(sade(ad)) >= 3 else None
        o['sektor'] = ' '.join(sek_t) or None; o['il'] = il_t
        kayit.append(o)
    return kayit

def yil_bul(lines, varsayilan):
    for l in lines:
        m = re.search(r'\(?(20\d\d)\s*yıl\s*sonu', ' '.join(w[3] for w in l))
        if m: return int(m.group(1))
    return varsayilan

def pdf_listesi():
    try:
        req = urllib.request.Request(SAYFA, headers={'User-Agent': UA})
        html = urllib.request.urlopen(req, timeout=40).read().decode('utf-8', 'replace')
        bul = re.findall(r'href="([^"]+\.pdf)"', html)
        bul = [u if u.startswith('http') else 'https://www.capital.com.tr' + u for u in bul if 'ciro' in u.lower() or '500' in u]
        if bul: return list(dict.fromkeys(bul))
    except Exception as e:
        print('Liste sayfası okunamadı, bilinen PDF\'ler kullanılıyor:', e)
    return PDFLER

def ocr_pdf(url, dizin):
    pdf = os.path.join(dizin, 'c.pdf')
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    open(pdf, 'wb').write(urllib.request.urlopen(req, timeout=120).read())
    for f in glob.glob(os.path.join(dizin, 'p-*')): os.remove(f)
    subprocess.run(['pdftoppm', '-r', '300', '-gray', '-png', pdf, os.path.join(dizin, 'p')], check=True)
    tsvs = []
    for png in sorted(glob.glob(os.path.join(dizin, 'p-*.png'))):
        b = png[:-4]; subprocess.run(['tesseract', png, b, '-l', 'tur', '--psm', '6', 'tsv'], check=True, capture_output=True); tsvs.append(b + '.tsv')
    return tsvs

def oku(tsvs, kaynak_url):
    kayit, yil = [], None
    for i, tsv in enumerate(sorted(tsvs)):
        lines = satirlar(tsv); h = baslik(lines)
        if not h: print('  başlık bulunamadı:', os.path.basename(tsv)); continue
        yil = yil_bul(lines, yil)
        rs = sayfa_oku(lines, h)
        for j, r in enumerate(rs): r['sira'] = i * 50 + j + 1 if len(rs) <= 50 else None
        kayit += rs
    # Ciro sıralı olmalı (liste ciroya göre): komşularıyla uyuşmayan OCR değerini düzelt ya da boş bırak
    for i, r in enumerate(kayit):
        onc = next((x['ciro'] for x in reversed(kayit[:i]) if x.get('ciro')), None)
        son = next((x['ciro'] for x in kayit[i + 1:] if x.get('ciro')), None)
        c = r.get('ciro')
        if c is None: continue
        ust, alt = (onc or c) * 1.02, (son or c) * 0.98
        if alt <= c <= ust: continue
        for d in (10, 100, 0.1):
            if alt <= c / d <= ust: r['ciro'] = round(c / d); r['ocr_duzeltme'] = 1; break
        else:
            if onc and son: r.pop('ciro'); r['ocr_duzeltme'] = 1
    for r in kayit: r['yil'] = yil; r['kaynak'] = KAYNAK; r['kaynak_url'] = kaynak_url
    return [r for r in kayit if r['ad']], yil

def yaz(yeni, yillar, kaynak=KAYNAK, url=SAYFA):
    eski = {'ad': 'Firma listeleri', 'guncelleme': None, 'kaynaklar': [], 'kayitlar': []}
    if os.path.exists(CIKTI):
        m = re.search(r'=\s*(\{.*\});?\s*$', open(CIKTI, encoding='utf-8').read(), re.S)
        if m:
            try: eski = json.loads(m.group(1))
            except Exception: pass
    kalan = [r for r in eski.get('kayitlar', []) if not (r.get('kaynak') == kaynak and r.get('yil') in yillar)]
    kayitlar = kalan + yeni
    kaynaklar = [k for k in eski.get('kaynaklar', []) if k.get('ad') != kaynak] + [{'ad': kaynak, 'url': url, 'yillar': sorted({r['yil'] for r in kayitlar if r.get('kaynak') == kaynak})}]
    veri = {'ad': 'Firma listeleri', 'guncelleme': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d'), 'kaynaklar': kaynaklar, 'kayitlar': kayitlar}
    with open(CIKTI, 'w', encoding='utf-8') as f:
        f.write('// Firma listeleri katmanı (Mid Market Tool). GitHub toplayıcıları (toplayicilar/listeler/) bu dosyayı günceller; elle düzenlemeyin.\n')
        f.write('// Biçim: {ad, guncelleme, kaynaklar, kayitlar: [{ad, il, sektor, yil, ciro, kar, ihr, calisan, sira, kaynak, kaynak_url}]}. Tutarlar TL, ihr USD; kar = vergi öncesi kâr; KAP kayıtlarında aktif/ozkaynak/net_kar da var.\n')
        f.write('const KATMAN_FIRMALAR = ' + json.dumps(veri, ensure_ascii=False, separators=(',', ':')) + ';\n')

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--tsv-dizin'); a = ap.parse_args()
    toplam, yillar = [], set()
    if a.tsv_dizin:
        gruplar = {}
        for t in glob.glob(os.path.join(a.tsv_dizin, '*.tsv')): gruplar.setdefault(re.sub(r'-\d+\.tsv$', '', os.path.basename(t)), []).append(t)
        for g, ts in sorted(gruplar.items()):
            k, y = oku(ts, 'yerel'); print(f'{g}: {len(k)} firma, yıl {y}'); toplam += k; yillar.add(y)
    else:
        with tempfile.TemporaryDirectory() as d:
            for u in pdf_listesi():
                try: k, y = oku(ocr_pdf(u, d), u)
                except Exception as e: print('Okunamadı:', u, e); continue
                print(f'{u}: {len(k)} firma, yıl {y}')
                if y and len(k) >= 300: toplam += k; yillar.add(y)
                else: print('  az kayıt veya yıl yok; atlandı')
    for r in toplam:
        r['calisan'] = r.pop('emp', None)
        c = r['calisan']
        if c is not None and (not (0 < c <= 250000) or (r.get('ciro') and c > 1000 and r['ciro'] / c < 1e5)): r['calisan'] = None  # OCR sütun kayması
        for f in [f for f, v in r.items() if v is None]: r.pop(f)
    if not toplam: print('Hiç kayıt yok; dosya değişmedi.'); sys.exit(1)
    yaz(toplam, yillar); print('Yazıldı:', CIKTI, len(toplam), 'kayıt')

if __name__ == '__main__':
    main()
