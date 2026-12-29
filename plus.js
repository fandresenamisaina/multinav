const { app, BrowserWindow, Notification, session } = require('electron');
const comptes = [], suivis = new WeakSet();
let actif = null;
const fenetre = () => BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows()[0];
app.setAppUserModelId('com.fandresena.multinavigateur');

// Téléchargements : choix du dossier et progression dans la barre des tâches
function telechargements(s) {
  if (suivis.has(s)) return;
  suivis.add(s);
  s.on('will-download', (_e, item) => {
    item.setSaveDialogOptions({ defaultPath: require('path').join(app.getPath('downloads'), item.getFilename()) });
    const barre = v => BrowserWindow.getAllWindows().forEach(w => w.setProgressBar(v));
    item.on('updated', () => {
      const total = item.getTotalBytes();
      barre(total ? item.getReceivedBytes() / total : 2);
    });
    item.once('done', (_ev, etat) => {
      barre(-1);
      if (etat !== 'cancelled') new Notification({
        title: etat === 'completed' ? 'Téléchargement terminé' : 'Téléchargement interrompu',
        body: item.getFilename() }).show();
    });
  });
}

// Adresse personnalisée
function adresse() {
  const cible = actif || comptes[0];
  if (!cible) return;
  const w = new BrowserWindow({ width: 480, height: 130, parent: fenetre(), modal: true, autoHideMenuBar: true });
  const page = `<meta charset="utf-8"><title>Adresse</title><body style="background:#14142a">
    <form onsubmit="document.title='go:'+a.value;return false">
    <input id="a" autofocus placeholder="exemple.com puis Entrée" style="width:100%;padding:12px"></form>`;
  w.loadURL('data:text/html,' + encodeURIComponent(page));
  w.webContents.on('page-title-updated', (_e, titre) => {
    if (!titre.startsWith('go:')) return;
    let url = titre.slice(3).trim();
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
    if (!cible.isDestroyed()) cible.loadURL(url).catch(() => {});
    w.close();
  });
}

app.on('web-contents-created', (_e, wc) => {
  // Raccourcis : Ctrl+1 à Ctrl+9, et Ctrl+L pour une adresse
  wc.on('before-input-event', (e, t) => {
    if (t.type !== 'keyDown' || !t.control || t.alt) return;
    const n = (t.code.match(/^(?:Digit|Numpad)([1-9])$/) || [])[1];
    if (n && comptes[n - 1]) {
      e.preventDefault();
      actif = comptes[n - 1];
      actif.focus();
      actif.executeJavaScript(`document.documentElement.style.outline='4px solid #22d3ee';
        setTimeout(()=>document.documentElement.style.outline='',900)`).catch(() => {});
    } else if (t.code === 'KeyL') { e.preventDefault(); adresse(); }
  });

  // Comptes : suivi, notifications, téléchargements
  let ajoute = false, avant = 0;
  wc.on('did-start-loading', () => {
    if (ajoute || wc.session === session.defaultSession) return;
    ajoute = true;
    comptes.push(wc);
    telechargements(wc.session);
  });
  wc.on('focus', () => { if (ajoute) actif = wc; });
  wc.on('page-title-updated', (_ev, titre) => {
    if (!ajoute) return;
    const m = titre.match(/^\((\d+)/);
    if (!m) return;
    const n = Number(m[1]);
    if (n > avant && !wc.isFocused())
      new Notification({ title: 'Nouveau message', body: titre }).show();
    avant = n;
  });
  wc.on('destroyed', () => {
    const i = comptes.indexOf(wc);
    if (i >= 0) comptes.splice(i, 1);
    if (actif === wc) actif = null;
  });
});

// Mise à jour automatique (application installée uniquement)
app.whenReady().then(() => {
  if (app.isPackaged) require('electron-updater').autoUpdater
    .checkForUpdatesAndNotify().catch(() => {});
});