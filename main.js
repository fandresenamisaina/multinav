const { app, BrowserWindow, WebContentsView, ipcMain, screen } = require('electron');
const path = require('path');
const fs = require('fs');

const ACCUEIL = 'https://www.google.com';
const GAUCHE = 84, HAUT = 8, BARRE = 40, MAX = 9;
const preload = path.join(__dirname, 'preload.js');

let fenetre, menu, effet, finEffet, suivi;
let vues = [];
let choisi = 0, focus = false, survol = -1, menuOuvert = false, panneau = false;

const fichier = () => path.join(app.getPath('userData'), 'nombre.txt');
function lireNombre() {
  try { return Number(fs.readFileSync(fichier(), 'utf8')) || 2; } catch { return 2; }
}

function envoyer(canal, ...args) {
  if (fenetre && !fenetre.isDestroyed()) fenetre.webContents.send(canal, ...args);
}

function versUrl(texte) {
  const t = texte.trim();
  if (/^https?:\/\//i.test(t)) return t;
  if (/^[^\s]+\.[a-z]{2,}([\/:?#].*)?$/i.test(t)) return 'https://' + t;
  return 'https://www.google.com/search?q=' + encodeURIComponent(t);
}

let cases = [];
function placer() {
  if (!vues.length || fenetre.isDestroyed()) return;
  const [L, H] = fenetre.getContentSize();
  const n = focus ? 1 : vues.length;
  const col = n === 4 ? 2 : Math.min(n, 3);
  const lig = Math.ceil(n / col);
  const w = Math.floor((L - GAUCHE - 4) / col);
  const h = Math.floor((H - HAUT - 4) / lig);
  cases = vues.map((v, i) => {
    const visible = !focus || i === choisi;
    v.setVisible(visible && !panneau);
    const k = focus ? 0 : i;
    const c = { x: GAUCHE - 4 + (k % col) * w, y: HAUT + Math.floor(k / col) * h, w, h, visible, url: v.webContents.getURL() };
    c.x += 4; c.w -= 8; c.h -= 8;
    if (visible) v.setBounds({ x: c.x + 3, y: c.y + BARRE, width: Math.max(c.w - 6, 0), height: Math.max(c.h - BARRE - 3, 0) });
    return c;
  });
  placerMenu();
  envoyer('cases', { cases, choisi, focus });
}

function placerMenu() {
  if (!menu) return;
  const [L, H] = fenetre.getContentSize();
  const [w, h] = menuOuvert ? [240, 268] : [64, 64];
  menu.setBounds({ x: L - w - 12, y: H - h - 12, width: w, height: h });
}

function choisir(i) {
  if (i === choisi || !vues[i]) return;
  choisi = i;
  if (focus) placer(); else envoyer('choisi', i);
}

function creerVue(i) {
  // Une partition par compte : cookies et connexions séparés
  const v = new WebContentsView({ webPreferences: { partition: fs.existsSync(marque()) ? 'persist:partage' : `persist:compte${i + 1}`, sandbox: true } });
  fenetre.contentView.addChildView(v);
  const wc = v.webContents;
  const adresse = () => envoyer('adresse', i, wc.getURL());
  wc.on('did-navigate', adresse);
  wc.on('did-navigate-in-page', adresse);
  wc.on('did-start-loading', () => envoyer('charge', i, true));
  wc.on('did-stop-loading', () => envoyer('charge', i, false));
  wc.on('focus', () => choisir(i));
  wc.loadURL(ACCUEIL).catch(() => {});
  return v;
}

function changerNombre(n) {
  n = Math.min(Math.max(Math.floor(n) || 1, 1), MAX);
  while (vues.length < n) vues.push(creerVue(vues.length));
  while (vues.length > n) {
    const v = vues.pop();
    fenetre.contentView.removeChildView(v);
    v.webContents.close();
  }
  if (choisi >= n) choisi = 0;
  focus = false;
  fs.writeFileSync(fichier(), String(n));
  // Le menu repasse au-dessus des comptes
  fenetre.contentView.addChildView(menu);
  if (effet) fenetre.contentView.addChildView(effet);
  placer();
}

function creerSurcouche(fichierHtml, options) {
  const v = new WebContentsView({ webPreferences: { preload, sandbox: true } });
  v.setBackgroundColor('#00000000');
  v.webContents.loadFile(fichierHtml, options);
  return v;
}

function arreterEffet() {
  clearTimeout(finEffet);
  if (!effet) return;
  fenetre.contentView.removeChildView(effet);
  effet.webContents.close();
  effet = null;
}

function lancerEffet(mode, duree) {
  arreterEffet();
  effet = creerSurcouche('overlay.html', { query: { mode } });
  if (mode === 'intro') effet.setBackgroundColor('#0b0a14');
  fenetre.contentView.addChildView(effet);
  const [width, height] = fenetre.getContentSize();
  effet.setBounds({ x: 0, y: 0, width, height });
  finEffet = setTimeout(arreterEffet, duree);
}

// Détecte le compte survolé par la souris
function suivreSouris() {
  if (fenetre.isDestroyed()) return;
  const p = screen.getCursorScreenPoint();
  const b = fenetre.getContentBounds();
  const x = p.x - b.x, y = p.y - b.y;
  const i = fenetre.isFocused() && !panneau
    ? cases.findIndex((c) => c.visible && x >= c.x && x < c.x + c.w && y >= c.y && y < c.y + c.h)
    : -1;
  if (i !== survol) { survol = i; envoyer('survol', i); }
}

app.whenReady().then(() => {
  fenetre = new BrowserWindow({
    icon: path.join(__dirname, 'icon.png'),
    width: 1400, height: 850, minWidth: 900, minHeight: 600,
    title: 'Multi Navigateur', autoHideMenuBar: true, backgroundColor: '#0b0a14',
    webPreferences: { preload }
  });
  fenetre.loadFile('index.html');
  menu = creerSurcouche('menu.html');
  let debut = true;
  fenetre.webContents.on('did-finish-load', () => {
    changerNombre(vues.length || lireNombre());
    if (debut) { debut = false; lancerEffet('intro', 3800); }
  });
  fenetre.on('resize', () => {
    placer();
    if (effet) { const [width, height] = fenetre.getContentSize(); effet.setBounds({ x: 0, y: 0, width, height }); }
  });
  suivi = setInterval(suivreSouris, 80);
  fenetre.on('closed', () => { clearInterval(suivi); clearTimeout(finEffet); app.quit(); });
});

ipcMain.on('nombre', (_e, n) => changerNombre(n));
ipcMain.on('choisir', (_e, i) => choisir(i));
ipcMain.on('aller', (_e, i, t) => {
  if (vues[i] && t.trim()) vues[i].webContents.loadURL(versUrl(t)).catch(() => {});
});
ipcMain.on('action', (_e, i, a) => {
  const wc = vues[i] && vues[i].webContents;
  if (!wc) return;
  if (a === 'retour') wc.navigationHistory.goBack();
  if (a === 'avant') wc.navigationHistory.goForward();
  if (a === 'recharger') wc.reload();
});
ipcMain.on('menu', (_e, ouvert) => { menuOuvert = ouvert; placerMenu(); });
ipcMain.on('focus', () => { focus = !focus; placer(); });
ipcMain.on('toutRecharger', () => vues.forEach((v) => v.webContents.reload()));
ipcMain.on('confettis', () => lancerEffet('confettis', 2600));
ipcMain.on('finEffet', arreterEffet);
// Les pages Contact et À propos s'affichent dans la fenêtre : on masque les comptes
ipcMain.on('panneau', (_e, ouvert) => {
  panneau = !!ouvert;
  menu.setVisible(!panneau);
  placer();
});
app.on('window-all-closed', () => app.quit());

require('./extras');

require('./plus');

const marque = () => path.join(app.getPath('userData'), 'partage.txt');
ipcMain.on('partage', async () => {
  const actif = fs.existsSync(marque());
  const { response } = await require('electron').dialog.showMessageBox(fenetre, {
    type: 'question', buttons: ['Annuler', 'Confirmer'], cancelId: 0,
    message: actif ? 'Revenir aux comptes séparés ?' : 'Activer le compte partagé ?',
    detail: 'Les zones vont être rechargées.'
  });
  if (response !== 1) return;
  if (actif) fs.unlinkSync(marque()); else fs.writeFileSync(marque(), '1');
  const n = vues.length;
  vues.forEach(v => { fenetre.contentView.removeChildView(v); v.webContents.close(); });
  vues = [];
  changerNombre(n);
});
