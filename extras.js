const { app, session, Menu, dialog } = require('electron');

app.on('web-contents-created', (_e, wc) => {
  let endormi = null;
  const compte = () => wc.session !== session.defaultSession;

  const badge = () => {
    if (!compte()) return;
    const n = (wc.getTitle().match(/^\((\d+\+?)\)/) || [])[1] || '';
    wc.executeJavaScript(`(() => {
      let b = document.getElementById('mn-badge');
      if (!b) {
        b = document.createElement('div');
        b.id = 'mn-badge';
        b.style.cssText = 'position:fixed;top:8px;right:8px;z-index:2147483647;background:#e11d48;color:#fff;border-radius:12px;padding:2px 9px;font:bold 13px sans-serif;pointer-events:none';
        document.documentElement.append(b);
      }
      b.textContent = ${JSON.stringify(n)};
      b.style.display = b.textContent ? 'block' : 'none';
    })()`).catch(() => {});
  };
  wc.on('page-title-updated', () => setTimeout(badge, 100));
  wc.on('did-finish-load', badge);

  wc.on('context-menu', () => {
    if (!compte()) return;
    const zoom = d => wc.setZoomFactor(Math.min(2, Math.max(0.5, wc.getZoomFactor() + d)));
    Menu.buildFromTemplate([
      { label: wc.isAudioMuted() ? 'Remettre le son' : 'Couper le son',
        click: () => wc.setAudioMuted(!wc.isAudioMuted()) },
      { label: 'Zoom +', click: () => zoom(0.1) },
      { label: 'Zoom -', click: () => zoom(-0.1) },
      { label: 'Zoom normal', click: () => wc.setZoomFactor(1) },
      { label: 'Ouvrir dans Firefox', click: () => require('./firefox')(wc.getURL()) },
      { type: 'separator' },
      { label: 'Extensions', submenu: require('./extensions').menu(wc) },
      { label: endormi ? 'Réveiller' : 'Mettre en veille', click: () => {
        if (endormi) { wc.loadURL(endormi); endormi = null; }
        else { endormi = wc.getURL(); wc.loadURL('about:blank'); }
      } },
      { label: 'Déconnecter ce compte', click: async () => {
        const choix = dialog.showMessageBoxSync({
          type: 'warning', buttons: ['Annuler', 'Déconnecter'], cancelId: 0,
          message: 'Effacer la session de ce compte ?'
        });
        if (choix !== 1) return;
        await wc.session.clearStorageData();
        endormi = null;
        wc.reload();
      } }
    ]).popup();
  });
});
require('./extensions');
