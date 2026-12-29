// Extensions Chrome (dossiers décompressés), compte par compte
const { app, session, dialog, BrowserWindow } = require('electron');
const path = require('path');
const fs = require('fs');

const registre = () => path.join(app.getPath('userData'), 'extensions.json');
const lire = () => { try { return JSON.parse(fs.readFileSync(registre(), 'utf8')); } catch { return {}; } };
const ecrire = (d) => fs.writeFileSync(registre(), JSON.stringify(d, null, 2));
const cle = (s) => path.basename(s.storagePath);
const api = (s) => s.extensions || s;
const prets = new WeakSet();
const erreur = (m, e) => dialog.showErrorBox(m, String((e && e.message) || e));

app.on('web-contents-created', (_e, wc) => {
  const s = wc.session;
  if (s === session.defaultSession || !s.storagePath || prets.has(s)) return;
  prets.add(s);
  const dossiers = lire()[cle(s)] || [];
  if (!dossiers.length) return;
  Promise.allSettled(dossiers.map((d) => api(s).loadExtension(d))).then((res) => {
    res.forEach((r, i) => { if (r.status === 'rejected') erreur('Extension non chargée : ' + dossiers[i], r.reason); });
    if (!wc.isDestroyed()) wc.reload();
  });
});

async function ajouter(wc) {
  const { canceled, filePaths } = await dialog.showOpenDialog(BrowserWindow.getFocusedWindow(), {
    title: 'Dossier de l’extension (avec manifest.json)', properties: ['openDirectory']
  });
  if (canceled) return;
  const dossier = filePaths[0];
  try { await api(wc.session).loadExtension(dossier); }
  catch (e) { return erreur('Impossible d’ajouter cette extension', e); }
  const d = lire(), k = cle(wc.session);
  d[k] = [...new Set([...(d[k] || []), dossier])];
  ecrire(d);
  wc.reload();
}

function retirer(wc, dossier) {
  const ext = api(wc.session).getAllExtensions().find((x) => path.resolve(x.path) === path.resolve(dossier));
  if (ext) api(wc.session).removeExtension(ext.id);
  const d = lire(), k = cle(wc.session);
  d[k] = (d[k] || []).filter((x) => x !== dossier);
  ecrire(d);
  wc.reload();
}

exports.menu = (wc) => [
  { label: 'Ajouter une extension…', click: () => ajouter(wc) },
  ...(lire()[cle(wc.session)] || []).map((d) => ({
    label: 'Retirer ' + path.basename(d), click: () => retirer(wc, d)
  }))
];