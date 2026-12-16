// Schule › Prüfungen ohne Datum: vormerken („muss ich noch schreiben“), sehen (Prüfungen, Heute, Fach), später Datum eintragen,
// als geschrieben abhaken; nicht bei den Hausaufgaben. Handy und PC-Breiten.
const { chromium } = require('playwright');
const wait = ms => new Promise(r => setTimeout(r, ms));
const OUT = process.env.SG_BILDER || '';
let bad = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) bad++; };
(async () => {
  const b = await chromium.launch(process.env.SG_CHROME ? { executablePath: process.env.SG_CHROME } : {});
  for (const [W, H] of [[412, 915], [1280, 720], [1366, 768], [1920, 1080]]) {
    const p = await b.newPage({ viewport: { width: W, height: H } }), errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/^Failed to load resource: net::ERR_/.test(m.text())) errs.push(m.text()); });
    await p.goto('http://localhost:8765/planer/schule/?einzeln=1'); await wait(1800);
    await p.evaluate(() => { db.subjects = [{ id: 'sm', name: 'Mathe', short: 'M', color: '#d33' }, { id: 'se', name: 'Englisch', short: 'E', color: '#33d' }];
      db.homework.push({ id: 'hNorm', subject: 'se', text: 'Vokabeln lernen', kind: 'ha', due: '', done: false });
      setSetting('setupDone', true); ui.view = 'aufgaben'; ui.auf = 'pruef'; save(); render(); });
    await wait(300);
    // 1. vormerken über den Reiter Prüfungen
    await p.click('[data-a="pendNew"]'); await wait(400);
    ok(await p.evaluate(() => formState.nodate === true && !document.querySelector('.sheet [data-f="date"]') && !!document.querySelector('.sheet [data-f="nodate"]:checked')), W + ': Formular „Prüfung vormerken“ ohne Datumsfeld');
    await p.click('.sheet [data-a="fsubj"][data-v="sm"]'); await wait(150);
    await p.fill('.sheet [data-f="notes"]', 'Bruchrechnen, Prozent'); await wait(100);
    await p.click('.sheet [data-a="save"]'); await wait(500);
    const st = await p.evaluate(() => { const h = db.homework.find(x => x.pending); return h && { kind: h.kind, pending: h.pending, text: h.text, due: h.due, notes: h.notes }; });
    ok(st && st.pending === 'sa' && st.kind === 'sonst' && st.text === 'Schulaufgabe Mathe' && !st.due && /Bruch/.test(st.notes), W + ': gespeichert als Vormerkung ' + JSON.stringify(st));
    const v1 = await p.evaluate(() => document.querySelector('#view').innerText);
    ok(/Datum offen/.test(v1) && /Schulaufgabe Mathe/.test(v1), W + ': Reiter Prüfungen zeigt „Noch zu schreiben · Datum offen“');
    if (OUT) await p.screenshot({ path: OUT + '/pend-' + W + '-pruef.png' });
    // 2. nicht bei den Hausaufgaben, aber auf Heute und beim Fach
    await p.evaluate(() => { ui.auf = 'offen'; render(); });
    const v2 = await p.evaluate(() => document.querySelector('#view').innerText);
    ok(/Vokabeln lernen/.test(v2) && !/Schulaufgabe Mathe/.test(v2), W + ': nicht in der Aufgabenliste');
    await p.evaluate(() => { ui.view = 'heute'; render(); }); await wait(200);
    ok(/Datum offen/.test(await p.evaluate(() => document.querySelector('#view').innerText)), W + ': auf Heute sichtbar');
    if (OUT) await p.screenshot({ path: OUT + '/pend-' + W + '-heute.png' });
    await p.evaluate(() => openSubject('sm')); await wait(300);
    ok(/Noch zu schreiben/.test(await p.evaluate(() => document.querySelector('.sheet').innerText)), W + ': beim Fach sichtbar');
    await p.evaluate(() => closeSheet());
    // 3. Datum eintragen → richtige Prüfung, Vormerkung weg
    await p.evaluate(() => { ui.view = 'aufgaben'; ui.auf = 'pruef'; render(); }); await wait(200);
    await p.click('[data-a="pendDate"]'); await wait(400);
    const d = await p.evaluate(() => addDays(todayStr(), 10));
    ok(await p.evaluate(() => !!document.querySelector('.sheet [data-f="date"]') && /Bruch/.test(formState.notes)), W + ': „Datum eintragen“ öffnet Formular mit Datum und Lernstoff');
    if (OUT) await p.screenshot({ path: OUT + '/pend-' + W + '-datum.png' });
    await p.fill('.sheet [data-f="date"]', d); await wait(100);
    await p.click('.sheet [data-a="save"]'); await wait(500);
    const st2 = await p.evaluate(d => ({ ev: db.events.filter(e => e.type === 'sa' && e.subject === 'sm' && e.date === d && /Bruch/.test(e.notes)).length, pend: db.homework.filter(x => x.pending).length, del: Object.keys(db.deleted).length }), d);
    ok(st2.ev === 1 && st2.pend === 0, W + ': wird Schulaufgabe am ' + d + ', Vormerkung entfernt ' + JSON.stringify(st2));
    ok(/Schulaufgabe/.test(await p.evaluate(() => document.querySelector('#view').innerText)) && !/Datum offen ·|Noch zu schreiben/.test(await p.evaluate(() => document.querySelector('#view').innerText)), W + ': steht jetzt mit Countdown bei den Prüfungen');
    // 4. bestehende Prüfung → „Datum steht noch nicht fest“ (verschoben)
    await p.evaluate(() => { openForm(db.events.find(e => e.type === 'sa')); }); await wait(300);
    await p.click('.sheet [data-f="nodate"]'); await wait(200);
    await p.click('.sheet [data-a="save"]'); await wait(400);
    ok(await p.evaluate(() => db.events.filter(e => e.type === 'sa').length === 0 && db.homework.filter(x => x.pending && !x.done).length === 1), W + ': verschobene Prüfung wird wieder Vormerkung');
    // 5. als geschrieben abhaken
    await p.click('[data-a="pendDone"]'); await wait(300);
    ok(await p.evaluate(() => db.homework.filter(x => x.pending && !x.done).length === 0 && !/Noch zu schreiben/.test(document.querySelector('#view').innerText)), W + ': abhaken nimmt sie aus der Liste');
    // 6. Schnelleingabe im Formular: „Englisch KA“ ohne Datum
    await p.click('[data-a="pendNew"]'); await wait(300);
    await p.fill('#qa', 'KA Englisch'); await wait(200);
    ok(await p.evaluate(() => formState.type === 'ka' && formState.subject === 'se' && formState.nodate), W + ': Schnelleingabe setzt Art und Fach, Datum bleibt offen');
    await p.click('.sheet [data-a="save"]'); await wait(300);
    ok(await p.evaluate(() => db.homework.some(x => x.pending === 'ka' && x.subject === 'se')), W + ': KA Englisch vorgemerkt');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), W + ': kein seitliches Scrollen');
    ok(!errs.length, W + ': keine Fehler ' + errs.join(' | '));
    await p.evaluate(() => localStorage.clear()); await p.close();
  }
  await b.close(); console.log(bad ? bad + ' Fehler' : 'Prüfungen ohne Datum grün'); process.exit(bad ? 1 : 0);
})();
