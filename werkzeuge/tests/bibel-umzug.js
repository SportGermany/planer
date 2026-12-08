// Bibel 2.1: Umstieg Elberfelder → Grünewald-Bibel. Alter Stand (v:3, Elberfelder-Namen und -Abschnitte) muss
// mit Gelesenem, Notizen, Favoriten, Markierungen, Verlauf, Leseplan und Lese-Position übernommen werden.
// Aufruf (Server auf 8765 aus /home/user): node bibel-umzug.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ELB = JSON.parse(fs.readFileSync(path.join(__dirname, '../../bibel/elb1905.json'), 'utf8')).books;
// Abschnitts-IDs der alten Fassung in Lese-Reihenfolge
const OLD = [];
ELB.forEach(b => b[3].forEach((parts, ci) => { let at = 1; parts.forEach(p => { const s = at, e = at + p[0] - 1; at += p[0]; OLD.push(b[0] + ' ' + (ci + 1) + ',' + (s === e ? s : s + '–' + e)); }); }));
const of = ch => OLD.filter(id => id.startsWith(ch + ','));
const read = {}; [...of('1. Mose 1'), ...of('Psalm 23'), ...of('Hiob 19'), ...of('Johannes 3')].forEach(id => { read[id] = true; });
const posGen2 = OLD.indexOf(of('1. Mose 2')[0]) + 1;   // zuletzt gelesen: 1. Mose 2,1… → weiter danach
const st = {
  streak: 12, totalDays: 40, lastDate: '2026-01-01', v: 3, plan: 'bibel', dailyGoal: 2, filter: 'ALL', readMode: 'sequential',
  cursors: { 'bibel:ALL': posGen2 }, todayReadingRef: of('Hiob 19')[0], readLog: { '2026-01-01': 1 },
  history: [{ id: of('Hiob 19')[0], ts: 2 }, { id: of('Psalm 23')[0], ts: 1 }],
  favorites: { 'Psalm 23::1': true, 'Hiob 19::25': true, 'Johannes 3::16': true },
  highlights: { 'Prediger 3::1': 'gelb' },
  notes: { [of('Hiob 19')[0]]: 'Ich weiß, dass mein Erlöser lebt' },
  readChunks: read, lp: { id: 'pss', start: '2026-01-01', read: { [of('Sprüche 3')[0]]: 1 } },
  theme: 'dark', fontSize: 'md', fontStyle: 'serif', autoNight: false
};
let bad = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) bad++; };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.SG_CHROME || undefined });
  const c = await b.newContext({ viewport: { width: 412, height: 915 } }), p = await c.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.addInitScript(s => { if (!sessionStorage.getItem('x')) { sessionStorage.setItem('x', 1); localStorage.setItem('zweiminutenbibel_v2', s); } }, JSON.stringify(st));
  await p.goto('http://localhost:8765/planer/bibel/?einzeln=1');
  await p.waitForFunction(() => window.SGBibelReady, null, { timeout: 20000 });
  const n = await p.evaluate(() => JSON.parse(localStorage.getItem('zweiminutenbibel_v2')));
  ok(n.v === 4, 'Stand auf v4: ' + n.v);
  ok(n.streak === 12 && n.totalDays === 40 && n.readLog['2026-01-01'] === 1, 'Serie, Tage und Lese-Tage bleiben');
  const rk = Object.keys(n.readChunks);
  ok(rk.some(k => k.startsWith('Genesis 1,')) && !rk.some(k => k.startsWith('1. Mose')), 'Gelesen: 1. Mose → Genesis ' + rk.filter(k => k.startsWith('Genesis')).join(' '));
  ok(rk.some(k => k.startsWith('Ijob 19,')) && rk.some(k => k.startsWith('Psalm 23,')) && rk.some(k => k.startsWith('Johannes 3,')), 'Gelesen: Ijob 19, Psalm 23, Johannes 3');
  const chapAll = await p.evaluate(() => ['Genesis 1', 'Psalm 23', 'Johannes 3', 'Ijob 19'].map(r => document.querySelector('[data-chapterref="' + r + '"]') ? 1 : 0));
  ok(Object.keys(n.notes).length === 1 && Object.keys(n.notes)[0].startsWith('Ijob 19,') && /Erlöser/.test(Object.values(n.notes)[0]), 'Notiz übernommen: ' + Object.keys(n.notes)[0]);
  ok(n.favorites['Psalm 23::1'] && n.favorites['Ijob 19::25'] && n.favorites['Johannes 3::16'], 'Favoriten übernommen: ' + Object.keys(n.favorites).join(', '));
  ok(n.highlights['Kohelet 3::1'] === 'gelb', 'Markierung Prediger → Kohelet');
  ok(n.history.length === 2 && n.history[0].id.startsWith('Ijob 19,') && n.todayReadingRef.startsWith('Ijob 19,'), 'Verlauf und heutiger Abschnitt übernommen');
  ok(Object.keys(n.lp.read).length && Object.keys(n.lp.read)[0].startsWith('Sprichwörter 3,'), 'Leseplan: Sprüche → Sprichwörter ' + Object.keys(n.lp.read));
  const nextRef = await p.evaluate(c => { const r = document.getElementById('goBtn'); return r ? r.textContent : ''; });
  ok(n.cursors['bibel:ALL'] > 0, 'Lese-Position übernommen: ' + n.cursors['bibel:ALL'] + ' · ' + nextRef.trim());
  // Ansicht: Buchliste katholisch, 73 Bücher, Kapitel mit Häkchen
  const v = await p.evaluate(() => { document.querySelector('.tabbar [data-tab="bibliothek"]').click(); return { lab: document.getElementById('chapterCountLabel').textContent, books: [...document.querySelectorAll('.book .bn')].map(x => x.textContent), prog: document.getElementById('libProgressLabel').textContent }; });
  ok(/73 Bücher/.test(v.lab), 'Bücherzahl: ' + v.lab);
  ok(v.books[0] === 'Genesis' && v.books.includes('Jesus Sirach') && v.books.includes('Tobit') && v.books.includes('1. Makkabäer') && v.books.includes('Psalmen'), 'Bücher katholisch: ' + v.books.slice(0, 5).join(', ') + ' …');
  ok(/[1-9]/.test(v.prog), 'Fortschritt sichtbar: ' + v.prog);
  // Bibelstellen-Sprung aus der Planer-Suche: neu (k-Nummer) und alt (Elberfelder-Nummer 0–65)
  for (const [h, want] of [['stelle=k27.3.1', 'Jesus Sirach 3,'], ['stelle=17.19.25', 'Ijob 19,'], ['stelle=k46.5.3', 'Matthäus 5,']]) {
    await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(400);
    const t = await p.evaluate(() => { const o = document.getElementById('passageOverlayContent'); return o ? o.innerText.slice(0, 80) : ''; });
    ok(t.indexOf(want) >= 0, 'Sprung ' + h + ' → ' + t.split('\n')[0]);
    await p.keyboard.press('Escape'); await p.evaluate(() => { const x = document.querySelector('#passageOverlay .close, #overlayClose, [data-close]'); if (x) x.click(); });
  }
  // Text: katholischer Gottesname (Herr), kein Jehova
  const txt = await p.evaluate(() => fetch('kath.json').then(r => r.text()));
  ok(!/Jehova|Jahwe/.test(txt), 'kein „Jehova“/„Jahwe“ im Text');
  ok(!errs.length, 'keine Fehler ' + errs.join(' | '));
  await b.close();
  console.log(bad ? 'bibel-umzug: ' + bad + ' FEHLER' : 'bibel-umzug grün');
  process.exit(bad ? 1 : 0);
})();
