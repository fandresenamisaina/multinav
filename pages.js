(() => {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'node_modules/@fortawesome/fontawesome-free/css/all.min.css';
  const style = document.createElement('style');
  style.textContent = `
  .mn-page h1{background:linear-gradient(90deg,#22d3ee,#a78bfa);-webkit-background-clip:text;background-clip:text;color:transparent!important;-webkit-text-fill-color:transparent}
  .mn-card{background:linear-gradient(160deg,#a78bfa1f,#22d3ee0d)!important;border:1px solid #a78bfa40!important;transition:transform .25s,box-shadow .25s}
  .mn-card:hover{transform:translateY(-5px);box-shadow:0 12px 30px #7c3aed55}
  .mn-bloc{margin:36px 0 20px;color:#eee}
  .mn-bloc h2{margin-bottom:14px}
  .mn-grille{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px}
  .mn-grille div{padding:22px;border-radius:22px}
  .mn-grille i{font-size:26px;color:#22d3ee}
  .mn-grille p{opacity:.75}`;
  document.head.append(link, style);

  const icones = { '💡':'lightbulb', '🛠':'screwdriver-wrench', '🤝':'handshake',
    '📍':'location-dot', '✉':'envelope', 'ℹ':'circle-info' };
  const emoji = /(?![©®™])\p{Extended_Pictographic}[\uFE0F\u200D]*/gu;

  function nettoyer() {
    const marche = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const noeuds = [];
    while (marche.nextNode()) noeuds.push(marche.currentNode);
    noeuds.forEach(n => {
      if (n.parentElement.closest('script,style')) return;
      const trouves = n.textContent.match(emoji);
      if (!trouves) return;
      const nom = icones[trouves[0].replace(/[\uFE0F\u200D]/g, '')];
      n.textContent = n.textContent.replace(emoji, '');
      if (nom) {
        const i = document.createElement('i');
        i.className = `fa-solid fa-${nom}`;
        i.style.marginRight = '6px';
        n.before(i);
      }
    });
  }

  const blocs = {"Plusieurs comptes":["Les nouveautés",[["bell","Messages","Badge et notification quand le site signale un nouveau message."],["volume-xmark","Son et zoom","Clic droit pour régler chaque compte séparément."],["moon","Mise en veille","Endormez un compte pour économiser la mémoire."],["right-from-bracket","Déconnexion","Effacez la session d’un seul compte."],["keyboard","Raccourcis","Ctrl+1 à Ctrl+9 pour les comptes, Ctrl+L pour une adresse."],["download","Téléchargements","Choisissez le dossier et suivez la progression."],["globe","Autres sites","Ouvrez l’adresse de votre choix."],["arrows-rotate","Mises à jour","La version installée recherche les nouvelles versions."]]],"Parlons ensemble":["Votre avis sur les nouveautés",[["comment","Dites-le","Quelle nouveauté vous sert, et laquelle vous gêne ?"],["camera","Montrez","Joignez une capture sans mot de passe ni message privé."],["desktop","Précisez","Indiquez votre version de Windows et de l’application."]]]};
  function ameliorer() {
    nettoyer();
    document.querySelectorAll('h1').forEach(titre => {
      const cle = Object.keys(blocs).find(k => titre.textContent.includes(k));
      if (!cle) return;
      const page = titre.parentElement;
      page.classList.add('mn-page');
      if (!page.querySelector('.mn-bloc')) {
        const [nom, cartes] = blocs[cle];
        const s = document.createElement('section');
        s.className = 'mn-bloc';
        s.innerHTML = `<h2>${nom}</h2><div class="mn-grille">${cartes.map(([ic, t, p]) =>
          `<div class="mn-card"><i class="fa-solid fa-${ic}"></i><h3>${t}</h3><p>${p}</p></div>`).join('')}</div>`;
        page.append(s);
      }
      page.querySelectorAll('div,a,details').forEach(e => {
        if (parseFloat(getComputedStyle(e).borderTopLeftRadius) >= 16) e.classList.add('mn-card');
      });
    });
  }

  ameliorer();
  new MutationObserver(ameliorer).observe(document.body,
    { childList: true, subtree: true, characterData: true });
})();