/* Rechnet den Datei-Import (CSV, GPX, TCX) im Hintergrund – die Oberfläche bleibt flüssig. Wird von build.py erzeugt. */
importScripts('1-core.js?v=6.3.2.5b9ef4', '2-pools.js?v=6.3.2.5b9ef4', '3-sports.js?v=6.3.2.5b9ef4', '4-stretch.js?v=6.3.2.5b9ef4', '9-analysis.js?v=6.3.2.5b9ef4');
self.onmessage = function (ev) {
  try { var r = self.WK.parseFitnessFile(ev.data.name, ev.data.text); self.postMessage({ ok: true, res: r }); }
  catch (e) { self.postMessage({ ok: false, err: String(e) }); }
};
