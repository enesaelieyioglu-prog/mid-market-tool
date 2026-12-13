#!/usr/bin/env python3
"""KAP özet finansal bilgiler toplayıcısı (Mid Market Tool · firma listeleri katmanı).

Ne yapar
  KAP'ın herkese açık "BIST Şirketleri" listesini okur (toplayicilar/denetim/kap_denetci.py ile aynı sayfa),
  sonra her şirketin herkese açık "Özet Finansal Bilgiler" sayfasını (kap.org.tr/tr/sirket-finansal-bilgileri/<oid>)
  sırayla, aralarında bekleyerek indirir. Yıllık (…/12) dönemler için:
    ciro (Hasılat), brut_kar, esas_faaliyet_kari, kar (vergi öncesi kâr), net_kar (dönem kârı), aktif, ozkaynak
  çıkarır; sunum para birimine (TL, 1000TL, 1000000TL) göre TL'ye çevirir ve data/katman_firmalar.js dosyasına
  "KAP finansalları" kaynağıyla yazar. Diğer kaynakların kayıtlarına dokunmaz.

Nazik kullanım
  Şirket başına tek istek, istekler arasında bekleme (varsayılan 1,5 sn), hata olursa en fazla 3 deneme.
  Ayda bir çalışır (~30 dk). Veri kurum içi analiz içindir; toplu olarak yeniden yayımlanmaz.

Kullanım
  python3 toplayicilar/listeler/kap_finansal.py [--limit 5] [--bekle 1.5]
"""
import argparse, html as H, os, re, sys, time
KOK = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(KOK, 'toplayicilar', 'denetim')); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kap_denetci as kd
from capital500 import yaz, il_bul

KAYNAK = 'KAP finansalları'
URL = 'https://www.kap.org.tr/tr/sirket-finansal-bilgileri/'
# Satır adı (sadeleştirilmiş) → alan; ilk eşleşen kullanılır
ALAN = [
    ('ciro', [r'^hasilat$', r'^satis gelirleri$', r'^hasilat \(net\)$']),
    ('brut_kar', [r'^brut kar \(zarar\)$', r'^ticari faaliyetlerden brut kar']),
    ('esas_faaliyet_kari', [r'^esas faaliyet kari \(zarari\)$']),
    ('kar', [r'^surdurulen faaliyetler vergi oncesi kari \(zarari\)$', r'^vergi oncesi kar', r'^surdurulen faaliyetler vergi oncesi k[aâ]r']),
    ('net_kar', [r'^donem kari \(zarari\)$', r'^donem net kari \(zarari\)$', r'^donem net k[aâ]r', r'^surdurulen faaliyetler donem kari \(zarari\)$', r'^donem kari\b']),
    ('aktif', [r'^toplam varliklar$', r'^varliklar toplami$', r'^toplam aktifler$', r'^aktif toplami$']),
    ('ozkaynak', [r'^toplam ozkaynaklar$', r'^ozkaynaklar$', r'^ozkaynaklar toplami$']),
]
CARP = {'tl': 1, '1000tl': 1e3, '1000000tl': 1e6}

def sade(s):
    s = H.unescape(re.sub(r'<[^>]+>', '', s)).strip()
    s = s.replace('İ', 'i').replace('I', 'ı').lower().translate(str.maketrans('çğıöşüâîû', 'cgiosuaiu'))
    return re.sub(r'\s+', ' ', s)

def sayi(t):
    t = H.unescape(re.sub(r'<[^>]+>', '', t)).strip().replace('.', '').replace(',', '.')
    try: return float(t)
    except ValueError: return None

def cozumle(html):
    """Sayfadaki tüm tablo satırlarını sırayla dolaşır; dönem başlıklarını ve para birimini izler."""
    out, donemler, birim = {}, [], []
    for row in re.findall(r'<tr.*?</tr>', html, re.S):
        hucre = re.findall(r'<t[hd][^>]*>(.*?)</t[hd]>', row, re.S)
        if not hucre: continue
        ad = sade(hucre[0]); deg = hucre[1:]
        ds = [H.unescape(re.sub(r'<[^>]+>', '', c)).strip() for c in deg]
        if ds and all(re.fullmatch(r'20\d\d/\d\d', d) for d in ds): donemler = ds; birim = [1] * len(ds); continue
        if ad.startswith('sunum para birimi'): birim = [CARP.get(d.lower().replace(' ', ''), None) for d in ds]; continue
        for alan, desenler in ALAN:
            if any(re.search(d, ad) for d in desenler):
                for i, c in enumerate(deg):
                    if i >= len(donemler) or not donemler[i].endswith('/12'): continue
                    v = sayi(c); b = birim[i] if i < len(birim) else None
                    if v is None or b is None: continue
                    y = int(donemler[i][:4]); out.setdefault(y, {}).setdefault(alan, round(v * b))
                break
    return out

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--limit', type=int); ap.add_argument('--bekle', type=float, default=1.5); a = ap.parse_args()
    sirketler = kd.cozumle(kd.indir(kd.KAYNAK_URL))
    print('KAP şirket sayısı:', len(sirketler))
    if a.limit: sirketler = sirketler[:a.limit]
    kayit, hata = [], 0
    for n, s in enumerate(sirketler, 1):
        time.sleep(a.bekle)
        try: fin = cozumle(kd.indir(URL + s['oid'], deneme=3))
        except SystemExit as e: hata += 1; print('  indirilemedi:', s['kod'], e); continue
        except Exception as e: hata += 1; print('  hata:', s['kod'], e); continue
        for y, v in sorted(fin.items()):
            if not v: continue
            r = {'ad': s['ad'], 'kod': s['kod'], 'il': il_bul(s['il']) or s['il'].title() or None, 'yil': y, 'kaynak': KAYNAK, 'kaynak_url': URL + s['oid']}
            r.update(v); kayit.append(r)
        if a.limit or n % 50 == 0: print(f'  {n}/{len(sirketler)} · {s["kod"]}: {sorted(fin)} {fin.get(max(fin)) if fin else ""}')
    print('Kayıt:', len(kayit), '· hata:', hata)
    if a.limit: return
    if len(kayit) < 500: print('Beklenenden az kayıt; dosya değişmedi.'); sys.exit(1)
    yaz(kayit, {r['yil'] for r in kayit}, KAYNAK, 'https://www.kap.org.tr/tr/bist-sirketler'); print('Yazıldı.')

if __name__ == '__main__':
    main()
