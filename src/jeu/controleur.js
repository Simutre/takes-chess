// Relie la partie (la vérité) à la scène (un simple reflet).
// Le coup est toujours joué dans la partie AVANT l'animation ; à la fin, passée ou non,
// la scène est recalée sur la partie. Une animation ne peut donc rien changer au jeu.

export class Controleur {
  /**
   * @param scene  { animer(coup) -> Promise, passer(), synchroniser(plateau) }
   * @param options { animations: boolean, surChange: () => void }
   */
  constructor(partie, scene, { animations = true, surChange = () => {} } = {}) {
    this.partie = partie;
    this.scene = scene;
    this.animations = animations;
    this.surChange = surChange;
    this.occupe = false;
  }

  async jouer(demande) {
    if (this.occupe || this.partie.statut().fini) return null;
    const coup = this.partie.jouer(demande);
    if (!coup) return null;
    this.occupe = true;
    this.surChange(coup);
    try {
      await this.scene.animer(coup, this.animations);
    } finally {
      this.scene.synchroniser(this.partie.plateau());
      this.occupe = false;
      this.surChange();
    }
    return coup;
  }

  passer() {
    if (this.occupe) this.scene.passer();
  }

  /** Change la partie (annuler, nouvelle partie...) en arrêtant d'abord l'animation en cours. */
  modifier(action) {
    this.passer();
    action(this.partie);
    this.scene.synchroniser(this.partie.plateau());
    this.surChange();
  }
}
