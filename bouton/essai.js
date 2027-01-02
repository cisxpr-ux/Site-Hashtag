// Le robot, joué pour l'essai sans WordPress : deux questions, puis la carte est à jour.
(() => {
  const etat = { actif: true, lecture: false, vu: '3 heures', erreur: null, doute: null };
  let reste = 0;
  const gestes = {
    lire: () => ((reste = 2), (etat.lecture = true)),
    etat: () => {
      reste -= 1;
      if (reste > 0) return;
      Object.assign(etat, { lecture: false, vu: 'un instant' });
    },
    actif: ({ actif }) => Object.assign(etat, { actif, lecture: false }),
  };
  window.wp = {
    async apiFetch({ path, data }) {
      gestes[path.split('/').pop()](data);
      return { ...etat };
    },
  };
})();
