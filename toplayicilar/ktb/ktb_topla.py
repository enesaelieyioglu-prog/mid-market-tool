#!/usr/bin/env python3
"""Kültür ve Turizm Bakanlığı (KTB) toplayıcısı · Mid Market Tool, opsiyonel "Turizm (KTB)" katmanı.

Ne yapar
  1) KTB Yatırım ve İşletmeler Genel Müdürlüğü'nün herkese açık sayfalarını (yigm.ktb.gov.tr) gezer ve
     "Bakanlık belgeli konaklama tesisi istatistikleri" dosyalarını (xls/xlsx) bulur.
  2) En güncel dosyayı okur: il bazında İşletme belgeli / Yatırım belgeli / Basit konaklama belgeli
     tesis, oda ve yatak sayıları → data/katman_ktb.js (KATMAN_KTB.iller).
  3) Tesis bazlı (firma adlı) bir liste dosyası bulursa onu da okur → KATMAN_KTB.tesisler
     (ad, il, ilce, tur, sinif, oda, yatak, isletmeci). Bulamazsa yalnız il katmanı yazılır.
  Gezdiği sayfa ve dosyaların özeti toplayicilar/ktb/kesif.json'a yazılır (kaynak değişirse buradan bakılır).

Kullanım:  python3 toplayicilar/ktb/ktb_topla.py [--dosya yerel.xlsx]
Gerekenler: openpyxl, xlrd (eski .xls için)
Saygılı tarama: sayfalar arasında 1,5 sn beklenir, en fazla 60 sayfa gezilir.
"""
import argparse, datetime, io, json, os, re, sys, time, urllib.parse, urllib.request
from html.parser import HTMLParser

KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
CIKTI = os.path.join(KOK, 'data', 'katman_ktb.js')
KESIF = os.path.join(KOK, 'toplayicilar', 'ktb', 'kesif.json')
UA = 'mid-market-tool-collector (internal analysis; runs monthly)'
BASLA = ['https://yigm.ktb.gov.tr/', 'https://yigm.ktb.gov.tr/TR-9851/konaklama-istatistikleri.html', 'https://www.ktb.gov.tr/']
ALAN = ('yigm.ktb.gov.tr', 'www.ktb.gov.tr', 'ktb.gov.tr')
ILGI = re.compile(r'istatisti|konaklama|belgeli|tesis|yat[ıi]r[ıi]m ve i[şs]letme', re.I)
DOSYA = re.compile(r'\.(xlsx?|csv)(\?|$)', re.I)
ILLER = ['Adana', 'Adıyaman', 'Afyonkarahisar', 'Ağrı', 'Aksaray', 'Amasya', 'Ankara', 'Antalya', 'Ardahan', 'Artvin', 'Aydın', 'Balıkesir', 'Bartın', 'Batman',
         'Bayburt', 'Bilecik', 'Bingöl', 'Bitlis', 'Bolu', 'Burdur', 'Bursa', 'Çanakkale', 'Çankırı', 'Çorum', 'Denizli', 'Diyarbakır', 'Düzce', 'Edirne', 'Elazığ',
         'Erzincan', 'Erzurum', 'Eskişehir', 'Gaziantep', 'Giresun', 'Gümüşhane', 'Hakkâri', 'Hatay', 'Iğdır', 'Isparta', 'İstanbul', 'İzmir', 'Kahramanmaraş', 'Karabük',
         'Karaman', 'Kars', 'Kastamonu', 'Kayseri', 'Kilis', 'Kırıkkale', 'Kırklareli', 'Kırşehir', 'Kocaeli', 'Konya', 'Kütahya', 'Malatya', 'Manisa', 'Mardin', 'Mersin',
         'Muğla', 'Muş', 'Nevşehir', 'Niğde', 'Ordu', 'Osmaniye', 'Rize', 'Sakarya', 'Samsun', 'Siirt', 'Sinop', 'Sivas', 'Şanlıurfa', 'Şırnak', 'Tekirdağ', 'Tokat',
         'Trabzon', 'Tunceli', 'Uşak', 'Van', 'Yalova', 'Yozgat', 'Zonguldak']

def sade(s):
    s = str(s or '').replace('İ', 'i').replace('I', 'ı').lower()
    return re.sub(r'[^a-z0-9 ]+', ' ', s.translate(str.maketrans('çğıöşüâîû', 'cgiosuaiu'))).strip()
IL_SADE = {sade(i): i for i in ILLER}
IL_SADE.update({'hakkari': 'Hakkâri', 'afyon': 'Afyonkarahisar', 'k maras': 'Kahramanmaraş', 'kahramanmaras': 'Kahramanmaraş', 'icel': 'Mersin', 'sanliurfa': 'Şanlıurfa'})

def al(url, ikili=False):
    rq = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Language': 'tr'})
    with urllib.request.urlopen(rq, timeout=60) as r:
        b = r.read(); return b if ikili else b.decode(r.headers.get_content_charset() or 'utf-8', 'replace')

class Linkler(HTMLParser):
    def __init__(s): super().__init__(); s.l = []; s._a = None; s._t = []
    def handle_starttag(s, t, a):
        if t == 'a': s._a = dict(a).get('href'); s._t = []
    def handle_data(s, d):
        if s._a is not None: s._t.append(d)
    def handle_endtag(s, t):
        if t == 'a' and s._a: s.l.append((s._a, ' '.join(''.join(s._t).split()))); s._a = None

def kesfet(sinir=60):
    gor, kuyruk, sayfalar, dosyalar = set(), list(BASLA), [], []
    while kuyruk and len(sayfalar) < sinir:
        u = kuyruk.pop(0)
        if u in gor: continue
        gor.add(u)
        try: h = al(u)
        except Exception as e: sayfalar.append({'url': u, 'hata': str(e)[:120]}); continue
        p = Linkler(); p.feed(h); sayfalar.append({'url': u, 'baslik': (re.search(r'<title>(.*?)</title>', h, re.S | re.I) or [None, ''])[1].strip()[:120], 'link': len(p.l)})
        for href, txt in p.l:
            v = urllib.parse.urljoin(u, href); host = urllib.parse.urlparse(v).netloc.lower()
            if not any(host == a or host.endswith('.' + a) for a in ALAN): continue
            if DOSYA.search(v): dosyalar.append({'url': v, 'metin': txt, 'sayfa': u}); continue
            if ILGI.search(txt + ' ' + v) and v not in gor and v not in kuyruk and not re.search(r'\.(pdf|docx?|jpe?g|png|zip)(\?|$)', v, re.I): kuyruk.append(v)
        time.sleep(1.5)
    tek = {}
    for d in dosyalar:  # aynı ek dosya (Eklenti/<no>) iki alan adında da görünür; birini tut
        k = re.sub(r'^https?://[^/]+', '', d['url']).lower()
        if k not in tek or (not tek[k]['metin'] and d['metin']): tek[k] = d
    def oncelik(d):
        m = sade(d['metin'] + ' ' + d['url'])
        if re.search(r'bakanlik belgeli konaklama tesisi istatistik|bakanlik belgelixlsx', m): return 0
        if 'belgeli' in m and ('konaklama' in m or 'tesis' in m) and 'cevreye' not in m and 'belediye' not in m: return 1
        return 2
    return sayfalar, sorted(tek.values(), key=oncelik)

def tablo_oku(b, url):
    """xls/xlsx → [[hücre…]…] (ilk sayfa ve diğer sayfalar birleşik, sayfa adıyla)"""
    out = []
    try:
        import openpyxl
        wb = openpyxl.load_workbook(io.BytesIO(b), data_only=True, read_only=True)
        for ws in wb.worksheets: out.append((ws.title, [list(r) for r in ws.iter_rows(values_only=True)]))
        return out
    except Exception: pass
    import xlrd
    wb = xlrd.open_workbook(file_contents=b)
    for ws in wb.sheets(): out.append((ws.name, [ws.row_values(i) for i in range(ws.nrows)]))
    return out

def sayi(v):
    if v is None or v == '': return None
    if isinstance(v, (int, float)): return int(v)
    s = re.sub(r'[^\d]', '', str(v)); return int(s) if s else None

def il_tablosu(sayfalar):
    """İl satırları + (Tesis, Oda, Yatak) üçlüleri. Başlıktaki belge türü gruplarını sırayla eşler."""
    iller = {}
    for ad, rows in sayfalar:
        gruplar = None
        for r in rows[:20]:  # başlık satırı: "Tesis", "Oda", "Yatak" ayrı hücrelerde
            m = [sade(c) for c in r]
            ts = [i for i, c in enumerate(m) if 'tesis' in c and 'yatak' not in c and 'oda' not in c and len(c) < 30]
            ys = [i for i, c in enumerate(m) if 'yatak' in c and 'tesis' not in c and len(c) < 30]
            if ts and ys: gruplar = ts; break
        ust = ' '.join(sade(c) for r in rows[:10] for c in r if c)
        turler = [t for t in (('isletme', r'isletme belgeli'), ('yatirim', r'yatirim belgeli'), ('basit', r'basit konaklama')) if re.search(t[1], ust)]
        if not gruplar: continue
        adlar = [t[0] for t in turler] if len(turler) == len(gruplar) else (['isletme', 'yatirim', 'basit'][:len(gruplar)] if len(gruplar) <= 3 else [f'g{i}' for i in range(len(gruplar))])
        for r in rows:
            il = next((IL_SADE[sade(c)] for c in r[:3] if sade(c) in IL_SADE), None)
            if not il: continue
            d = iller.setdefault(il, {})
            for g, k in zip(adlar, gruplar):
                t, o, y = (sayi(r[k + j]) if k + j < len(r) else None for j in range(3))
                if t is not None: d[g] = {'tesis': t, 'oda': o, 'yatak': y}
        if iller: return iller, ad
    return iller, None

def tesis_listesi(sayfalar):
    """Tesis adı içeren satır listesi (ör. 'Tesis Adı | İl | İlçe | Türü | Sınıfı | Oda | Yatak')."""
    out = []
    for ad, rows in sayfalar:
        for hi, r in enumerate(rows[:12]):
            m = [sade(c) for c in r]
            ia = next((i for i, c in enumerate(m) if re.search(r'tesis(in)? ad|isletme ad|unvan', c)), None)
            if ia is None: continue
            bul = lambda rx: next((i for i, c in enumerate(m) if re.search(rx, c)), None)
            ii, ic, it, isn, io_, iy, iis = bul(r'^il$|^il |sehir'), bul(r'ilce'), bul(r'tur'), bul(r'sinif|yildiz'), bul(r'oda'), bul(r'yatak'), bul(r'isletmeci|sirket|firma')
            for rr in rows[hi + 1:]:
                g = lambda i: rr[i] if i is not None and i < len(rr) else None
                if not g(ia): continue
                out.append({'ad': str(g(ia)).strip(), 'il': IL_SADE.get(sade(g(ii)), str(g(ii) or '').strip() or None), 'ilce': g(ic), 'tur': g(it), 'sinif': g(isn),
                            'oda': sayi(g(io_)), 'yatak': sayi(g(iy)), 'isletmeci': g(iis)})
            if out: return out
    return out

def yaz(veri):
    with open(CIKTI, 'w', encoding='utf-8') as f:
        f.write('/* Kültür ve Turizm Bakanlığı belgeli konaklama tesisleri · toplayicilar/ktb/ktb_topla.py üretir; elle düzenlemeyin. */\n')
        f.write('const KATMAN_KTB = ' + json.dumps(veri, ensure_ascii=False, separators=(',', ':')) + ';\n')

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--dosya'); a = ap.parse_args()
    rapor = {'tarih': datetime.date.today().isoformat()}
    if a.dosya: adaylar = [{'url': a.dosya, 'metin': os.path.basename(a.dosya)}]
    else:
        sayfalar, adaylar = kesfet(); rapor['sayfalar'] = sayfalar; rapor['dosyalar'] = adaylar
        print(f'{len(sayfalar)} sayfa gezildi, {len(adaylar)} tablo dosyası bulundu')
        for d in adaylar: print('  ', d['metin'][:70], '|', d['url'])
    il_v, tesis_v, okunan = {}, [], []
    for d in adaylar:
        if il_v and tesis_v: break
        if il_v and okunan and len(okunan) > 6: break
        try: b = open(d['url'], 'rb').read() if os.path.exists(d['url']) else al(d['url'], True); S = tablo_oku(b, d['url'])
        except Exception as e: okunan.append({'url': d['url'], 'hata': str(e)[:120]}); continue
        bas = [[str(c)[:30] for c in r if c not in (None, '')] for _, rows in S for r in rows[:10]]
        okunan.append({'url': d['url'], 'sayfa': [n for n, _ in S], 'ilk_satirlar': bas[:10]})
        print('okundu:', d.get('metin', '')[:60]); [print('    ', x) for x in bas[:10]]
        if not il_v:
            iv, sh = il_tablosu(S)
            iv = {k: v for k, v in iv.items() if v}
            if len(iv) >= 40: il_v = iv; rapor['il_kaynak'] = {'url': d['url'], 'metin': d.get('metin'), 'sayfa': sh}
        if not tesis_v:
            tv = tesis_listesi(S)
            if len(tv) >= 50: tesis_v = tv; rapor['tesis_kaynak'] = {'url': d['url'], 'metin': d.get('metin')}
        time.sleep(1.5)
    rapor['okunan'] = okunan
    os.makedirs(os.path.dirname(KESIF), exist_ok=True)
    json.dump(rapor, open(KESIF, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'il: {len(il_v)}  tesis: {len(tesis_v)}')
    if not il_v and not tesis_v: print('Uygun tablo bulunamadı; kesif.json\'a bakın.'); return
    donem = (rapor.get('il_kaynak') or rapor.get('tesis_kaynak') or {}).get('metin') or ''
    yaz({'ad': 'Kültür ve Turizm Bakanlığı · belgeli konaklama tesisleri', 'kaynak': (rapor.get('il_kaynak') or rapor.get('tesis_kaynak') or {}).get('url'),
         'donem': donem, 'guncelleme': rapor['tarih'], 'iller': il_v, 'tesisler': tesis_v})

if __name__ == '__main__': main()
