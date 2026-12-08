#!/usr/bin/env python3
"""Baut bibel/kath.json aus der Grünewald-Bibel (HTML-Kapitel von github.com/bibel/Gruenewald).
Aufruf: python3 -I bau.py <gw-Ordner> <elb1905.json> <ziel.json>"""
import sys, os, re, json, html

GW, ELB, ZIEL = sys.argv[1:4]
# (Datei-Kürzel, Name in der App, AT/NT) – katholische Reihenfolge und Namen wie in der Einheitsübersetzung
BUCH = [
 ("Gen","Genesis"),("Ex","Exodus"),("Lev","Levitikus"),("Num","Numeri"),("Dtn","Deuteronomium"),("Jos","Josua"),("Ri","Richter"),("Rut","Rut"),
 ("1Sam","1. Samuel"),("2Sam","2. Samuel"),("1Kön","1. Könige"),("2Kön","2. Könige"),("1Chr","1. Chronik"),("2Chr","2. Chronik"),("Esra","Esra"),("Neh","Nehemia"),
 ("Tob","Tobit"),("Jdt","Judit"),("Est","Ester"),("1Makk","1. Makkabäer"),("2Makk","2. Makkabäer"),("Ijob","Ijob"),("Ps","Psalm"),("Spr","Sprichwörter"),
 ("Koh","Kohelet"),("Hld","Hoheslied"),("Weish","Weisheit"),("Sir","Jesus Sirach"),("Jes","Jesaja"),("Jer","Jeremia"),("Klgl","Klagelieder"),("Bar","Baruch"),
 ("Ez","Ezechiel"),("Dan","Daniel"),("Hos","Hosea"),("Joel","Joel"),("Amos","Amos"),("Obd","Obadja"),("Jona","Jona"),("Mi","Micha"),("Nah","Nahum"),
 ("Hab","Habakuk"),("Zef","Zefanja"),("Hag","Haggai"),("Sach","Sacharja"),("Mal","Maleachi"),
 ("Mt","Matthäus"),("Mk","Markus"),("Lk","Lukas"),("Joh","Johannes"),("Apg","Apostelgeschichte"),("Röm","Römer"),("1Kor","1. Korinther"),("2Kor","2. Korinther"),
 ("Gal","Galater"),("Eph","Epheser"),("Phil","Philipper"),("Kol","Kolosser"),("1Thess","1. Thessalonicher"),("2Thess","2. Thessalonicher"),("1Tim","1. Timotheus"),
 ("2Tim","2. Timotheus"),("Tit","Titus"),("Phlm","Philemon"),("Hebr","Hebräer"),("Jak","Jakobus"),("1Petr","1. Petrus"),("2Petr","2. Petrus"),("1Joh","1. Johannes"),
 ("2Joh","2. Johannes"),("3Joh","3. Johannes"),("Jud","Judas"),("Offb","Offenbarung")]
NT_AB = BUCH.index(("Mt","Matthäus"))
VRE = re.compile(r'<div class="v" id="v(\d+)">(.*?)</div>\s*(?=<div class="v"|</div>)', re.S)
WORDS = 260

def sauber(s):
    s = re.sub(r'<h\d[^>]*>.*?</h\d>', ' ', s, flags=re.S)          # Zwischenüberschriften
    s = re.sub(r'<sup class="fnm">.*?</sup>', '', s, flags=re.S)    # Fußnotenzeichen
    s = re.sub(r'<span class="vn">.*?</span>', '', s, flags=re.S)   # Versnummer
    s = re.sub(r'<br\s*/?>', ' ', s)
    s = re.sub(r'<[^>]+>', '', s)
    s = html.unescape(s).replace(' ', ' ')
    s = re.sub(r'\s+', ' ', s).strip()
    s = re.sub(r'\s+([,.;:!?])', r'\1', s)
    s = s.replace('»;', '»').replace('Hebâ\x80\u00b2', "Heb'").replace('Hebâ\u00b2', "Heb'")
    s = deutsch(s.replace('`', "'").replace('´', "'"))
    if s in ('-', '–'): s = ''                                      # Vers fehlt im Grundtext (so auch in der Einheitsübersetzung)
    return s

def deutsch(s):
    # gerade/englische Anführungszeichen → deutsche: „…“ und ‚…‘ (Apostroph wie in „ist's“ bleibt)
    out = []
    for i, ch in enumerate(s):
        prev = s[i-1] if i else ' '
        nxt = s[i+1] if i + 1 < len(s) else ' '
        auf = prev in ' ([/-–:„‚' or i == 0
        if ch == '"': ch = '„' if auf and not nxt.isspace() else '“'
        elif ch == '‘': ch = '‚' if auf else '‘'
        elif ch == '’' and not (prev.isalpha() and nxt.isalpha()): ch = '‘' if not auf else '‚'
        elif ch == "'" and not (prev.isalpha() and nxt.isalpha()):
            if auf and nxt.isalpha(): ch = '‚'
            elif prev in '.,!?;:': ch = '‘'
        out.append(ch)
    return ''.join(out)

def wc(t): return max(1, len(t.split()))

def chunks(verses):
    out, n, w = [], 0, 0
    for t in verses:
        x = wc(t)
        if w + x > WORDS and n: out.append([n, w]); n, w = 0, 0
        n += 1; w += x
    if n: out.append([n, w])
    return out

books, leer, fehl = [], [], []
for bi, (ab, name) in enumerate(BUCH):
    d = "nt" if bi >= NT_AB else "ot"
    nums = sorted(int(m.group(1)) for f in os.listdir(os.path.join(GW, d)) for m in [re.match(re.escape(ab) + r'_(\d+)\.html$', f)] if m)
    chs = []
    for c in range(1, max(nums) + 1):
        p = os.path.join(GW, d, f"{ab}_{c}.html")
        if not os.path.exists(p): fehl.append(f"{ab} {c}"); chs.append([]); continue
        src = open(p, encoding="utf-8").read()
        body = src.split('id="verses">', 1)[1].split('<div class="biblehtmlcontent footnotes"', 1)[0]
        vs = {}
        for m in re.finditer(r'<div class="v" id="v(\d+)">(.*?)</div>\n', body, re.S):
            vs[int(m.group(1))] = sauber(m.group(2))
        mx = max(vs) if vs else 0
        arr = []
        for v in range(1, mx + 1):
            t = vs.get(v, "")
            if not t: leer.append(f"{name} {c},{v}"); t = "(Dieser Vers fehlt im Urtext.)"
            arr.append(t)
        chs.append(arr)
    if 0 in nums: print("Kapitel 0 bei", ab)
    books.append([name, "NT" if bi >= NT_AB else "AT", chs, [chunks(c) for c in chs]])

# Abschnittsgrenzen der bisherigen Elberfelder-Fassung (nur zum Übernehmen von Fortschritt und Notizen)
elb = json.load(open(ELB, encoding="utf-8"))
alt = [[b[0], b[1], b[3]] for b in elb["books"]]
out = {"text": "Grünewald-Bibel (Riessler/Storr, katholisch, aus den Ursprachen)", "books": books, "alt": alt}
json.dump(out, open(ZIEL, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("Bücher", len(books), "Kapitel", sum(len(b[2]) for b in books), "Verse", sum(len(c) for b in books for c in b[2]))
print("leer", len(leer), leer[:30]); print("fehlend", fehl)
print("Größe", os.path.getsize(ZIEL))
