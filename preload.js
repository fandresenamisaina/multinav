const { contextBridge, ipcRenderer } = require('electron');

const envoyer = (canal) => (...args) => ipcRenderer.send(canal, ...args);
const recevoir = (canal) => (f) => ipcRenderer.on(canal, (_e, ...args) => f(...args));

contextBridge.exposeInMainWorld('nav', {
  nombre: envoyer('nombre'),
  choisir: envoyer('choisir'),
  aller: envoyer('aller'),
  action: envoyer('action'),
  menu: envoyer('menu'),
  focus: envoyer('focus'),
  toutRecharger: envoyer('toutRecharger'),
  confettis: envoyer('confettis'),
  finEffet: envoyer('finEffet'),
  panneau: envoyer('panneau'),
  partage: envoyer('partage'),
  surCases: recevoir('cases'),
  surChoisi: recevoir('choisi'),
  surAdresse: recevoir('adresse'),
  surCharge: recevoir('charge'),
  surSurvol: recevoir('survol')
});
