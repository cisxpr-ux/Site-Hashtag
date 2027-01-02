// « Ma carte » sans WordPress, pour l'essayer et la montrer : la boutique du jour, les vrais gestes.
// Rien n'est enregistré.
// Ce fichier joue le rôle de WordPress (wp.apiFetch, wp.media) ; l'écran est exactement celui de l'extension.
// Recharger remet tout.
(() => {
  const BOUTIQUE = new URL('../boutique.json', location.href);
  let carte,
    reste = 0;
  const photos = new Map(); // une image prise sur l'appareil : son adresse, le temps de la visite
  const voir = cle =>
    cle &&
    Object.fromEntries(
      ['u', 'v', 'a'].map(t => [t, new URL(`photos/${cle}${t === 'u' ? '' : '-' + t}.webp`, BOUTIQUE).href]),
    );
  async function lire() {
    const b = await (await fetch(BOUTIQUE, { cache: 'no-cache' })).json(),
      noms = b.rayons.flatMap(r => r.plats.map(p => p.nom));
    let id = 0;
    carte = {
      rayons: b.rayons.map(({ id: i, titre }) => ({ id: i, titre })),
      plats: b.rayons.flatMap(r =>
        r.plats
          .filter(p => !/^news/i.test(r.titre) || noms.indexOf(p.nom) === noms.lastIndexOf(p.nom))
          .map(p => ({
            id: ++id,
            rayon: r.id,
            prix: p.prix,
            dispo: p.dispo,
            boutique: { nom: p.nom, texte: p.texte, photo: voir(p.photo) },
            site: { nom: '', texte: '', mot: '', photo: null, cache: false },
          })),
      ),
      scrapz: { actif: true, lecture: false, vu: '3 heures', erreur: null, doute: null },
      ouvert: false,
      journal: [],
      ingredients: [],
    };
  }
  // Ce que WordPress ferait à chaque appel.
  const gestes = {
    bureau: () => {},
    // Scrapz, joué : deux questions, puis la carte est à jour.
    lire: () => ((reste = 2), (carte.scrapz.lecture = true)),
    etat: () => {
      reste -= 1;
      if (reste < 1) Object.assign(carte.scrapz, { lecture: false, vu: 'un instant' });
    },
    actif: ({ actif }) => Object.assign(carte.scrapz, { actif, lecture: false }),
    ouvrir: ({ ouvert }) => (carte.ouvert = ouvert),
    ingredients: ({ mot, nom, image, photo, retirer }) => {
      const cle = mot.toLowerCase();
      carte.ingredients = carte.ingredients.filter(x => x.mot !== cle);
      if (!retirer)
        carte.ingredients.push({
          mot: cle,
          nom: nom ?? mot,
          ...(photo ? { u: photos.get(photo).u, pleine: true } : { image }),
        });
    },
    plats: ({ image, ...mots }, id) => {
      const p = carte.plats.find(x => x.id === +id);
      Object.assign(p.site, mots);
      for (const c of ['nom', 'texte']) if (p.site[c] === p.boutique[c]) p.site[c] = '';
      if (image) p.site.photo = photos.get(image) ?? null;
    },
  };
  window.wp = {
    async apiFetch({ path, data }) {
      if (!carte) await lire();
      const [, geste, id] = path.match(/v1\/(\w+)\/?(\d*)/);
      gestes[geste](data ?? {}, id);
      return structuredClone(path.startsWith('/scrapz') ? carte.scrapz : carte);
    },
    media() {
      const suite = {},
        champ = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' });
      let prise;
      champ.onchange = () => {
        const u = URL.createObjectURL(champ.files[0]),
          id = photos.size + 1;
        photos.set(id, { u, v: u, a: u });
        prise = { id, url: u };
        suite.select();
        suite.close();
      };
      champ.oncancel = () => suite.close();
      return {
        on: (quand, f) => (suite[quand] = f),
        open: () => champ.click(),
        state: () => ({ get: () => ({ first: () => ({ toJSON: () => prise }) }) }),
      };
    },
  };
})();
