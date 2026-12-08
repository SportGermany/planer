#!/usr/bin/env python3
"""Schreibt Bücher, Kapitel- und Verszahlen aus bibel/kath.json in werkzeuge/quellen/bibelstelle.js.
Aufruf: python3 -I stelle.py <planer-Ordner>"""
import sys, json, re, os
R = sys.argv[1]
K = json.load(open(os.path.join(R, "bibel/kath.json"), encoding="utf-8"))["books"]
AL = {  # Abkürzungen (Einheitsübersetzung/Loccum) + alte Elberfelder-/Luther-Namen
 "Genesis": "gen 1mo 1mos 1mose", "Exodus": "ex exo 2mo 2mos 2mose", "Levitikus": "lev 3mo 3mos 3mose", "Numeri": "num 4mo 4mos 4mose",
 "Deuteronomium": "dtn 5mo 5mos 5mose", "Josua": "jos", "Richter": "ri richt", "Rut": "rt ruth", "1. Samuel": "1sam 1sm", "2. Samuel": "2sam 2sm",
 "1. Könige": "1kon 1koe 1kg 1kge 1konige", "2. Könige": "2kon 2koe 2kg 2kge 2konige", "1. Chronik": "1chr 1chron 1chronika", "2. Chronik": "2chr 2chron 2chronika",
 "Esra": "esr", "Nehemia": "neh", "Tobit": "tob tobias", "Judit": "jdt judith", "Ester": "est esther", "1. Makkabäer": "1makk 1mak 1makkabaer",
 "2. Makkabäer": "2makk 2mak 2makkabaer", "Ijob": "ijob hi hiob job", "Psalm": "ps psa psalmen", "Sprichwörter": "spr sprichworter sprueche spruche",
 "Kohelet": "koh pred prediger", "Hoheslied": "hld hl hohelied", "Weisheit": "weish", "Jesus Sirach": "sir sirach", "Jesaja": "jes", "Jeremia": "jer",
 "Klagelieder": "klgl klag", "Baruch": "bar", "Ezechiel": "ez hes hesekiel", "Daniel": "dan", "Hosea": "hos", "Joel": "joe", "Amos": "am",
 "Obadja": "obd ob", "Jona": "jon", "Micha": "mi mich", "Nahum": "nah", "Habakuk": "hab", "Zefanja": "zef zeph zephanja", "Haggai": "hag",
 "Sacharja": "sach", "Maleachi": "mal", "Matthäus": "mt mat matth matthaeus", "Markus": "mk mar mark", "Lukas": "lk luk", "Johannes": "joh jo",
 "Apostelgeschichte": "apg", "Römer": "rom roem", "1. Korinther": "1kor", "2. Korinther": "2kor", "Galater": "gal", "Epheser": "eph",
 "Philipper": "phil php", "Kolosser": "kol", "1. Thessalonicher": "1thess 1th", "2. Thessalonicher": "2thess 2th", "1. Timotheus": "1tim",
 "2. Timotheus": "2tim", "Titus": "tit", "Philemon": "phlm phm", "Hebräer": "hebr heb", "Jakobus": "jak", "1. Petrus": "1petr 1pt",
 "2. Petrus": "2petr 2pt", "1. Johannes": "1joh", "2. Johannes": "2joh", "3. Johannes": "3joh", "Judas": "jud", "Offenbarung": "offb off apk"}
assert set(AL) == {b[0] for b in K}, set(AL) ^ {b[0] for b in K}
B = ", ".join('["%s", "%s"]' % (b[0], AL[b[0]]) for b in K)
CH = json.dumps([len(b[2]) for b in K], separators=(", ", ":"))
VC = json.dumps([[len(c) for c in b[2]] for b in K], separators=(",", ":"))
p = os.path.join(R, "werkzeuge/quellen/bibelstelle.js"); s = open(p, encoding="utf-8").read()
s = re.sub(r"  var B = \[.*?\n  \];", "  var B = [\n    " + B + "\n  ];", s, flags=re.S)
s = re.sub(r"  var CH = \[.*?\];", "  var CH = " + CH + ";", s)
s = re.sub(r"  var VC = \[.*?\]\];", "  var VC = " + VC + ";", s)
open(p, "w", encoding="utf-8").write(s)
print("ok", len(K))
