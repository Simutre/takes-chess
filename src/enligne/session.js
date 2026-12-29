// Une partie en ligne vue d'un joueur : jeton, envois, mises à jour. Aucun lien avec l'affichage.

/** Refus motivé par la base (inutile de réessayer), par opposition à une panne de réseau. */
export class Refus extends Error {}

const MOTIFS = ['introuvable', 'complete', 'pas_joueur', 'coup_invalide', 'finie', 'adversaire_absent', 'position_differente', 'pas_ton_tour', 'trop_de_parties'];
export const motif = (e) => MOTIFS.find((m) => e?.message?.includes(m)) ?? null;
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

export class Session {
  /**
   * @param transport { appeler(fonction, arguments) -> Promise, suivre(code, surMaj) -> arreter }
   * @param memoire   { lire() -> { code: jeton }, ecrire(code, jeton) }
   */
  constructor(transport, memoire, { pause = 1000 } = {}) {
    Object.assign(this, { transport, memoire, pause });
    this.code = null;
    this.jeton = null;
    this.camp = null; // 'w', 'b', ou null pour un spectateur
    this.etat = null;
    this.surEtat = () => {};
    this.surLien = () => {}; // (connecté) => void
  }

  async appeler(nom, args) {
    try {
      return await this.transport.appeler(nom, args);
    } catch (e) {
      const m = motif(e);
      throw m ? new Refus(m) : e;
    }
  }

  recevoir(etat) {
    // Une réponse en retard ne doit pas faire reculer la partie.
    if (this.etat?.code === etat.code && etat.coups.length < this.etat.coups.length) return;
    if (etat.jeton) { this.jeton = etat.jeton; this.memoire.ecrire(etat.code, etat.jeton); }
    this.code = etat.code;
    this.camp = etat.camp ?? null;
    this.etat = etat;
    this.surEtat(etat);
  }

  async creer(camp) { this.recevoir(await this.appeler('creer_partie', { p_camp: camp })); }

  async ouvrir(code) {
    this.jeton = this.memoire.lire()[code] ?? null;
    this.recevoir(await this.appeler('lire_partie', { p_code: code, p_jeton: this.jeton }));
  }

  async rejoindre() { this.recevoir(await this.appeler('rejoindre_partie', { p_code: this.code })); }

  /** Relit la partie ; renvoie false si le réseau ne répond pas. */
  async relire() {
    try {
      this.recevoir(await this.appeler('lire_partie', { p_code: this.code, p_jeton: this.jeton }));
      this.lien(true);
      return true;
    } catch (e) {
      if (e instanceof Refus) throw e;
      this.lien(false);
      return false;
    }
  }

  lien(ok) {
    if (ok === (this.connecte ?? true)) return;
    this.connecte = ok;
    this.surLien(ok);
  }

  /** Envoie un coup jusqu'à ce que la base l'ait reçu. Renvoyer le même est sans effet côté base. */
  async jouer(n, coup) {
    for (let essai = 0; ; essai++) {
      try {
        const etat = await this.appeler('jouer_coup', { p_code: this.code, p_jeton: this.jeton, p_n: n, p_coup: coup });
        this.lien(true);
        this.recevoir(etat);
        return;
      } catch (e) {
        if (e instanceof Refus) throw e;
        this.lien(false);
        await attendre(Math.min(8, 2 ** essai) * this.pause);
      }
    }
  }

  async abandonner() { this.recevoir(await this.appeler('abandonner_partie', { p_code: this.code, p_jeton: this.jeton })); }

  /** Crée la revanche (ou retrouve celle déjà proposée) et renvoie son code. */
  async revanche() {
    const etat = await this.appeler('revanche_partie', { p_code: this.code, p_jeton: this.jeton });
    this.memoire.ecrire(etat.code, this.jeton);
    return etat.code;
  }

  /** Suit la partie : annonces instantanées, et relecture régulière par sécurité. */
  suivre() {
    let direct = false, minuteur = null, fini = false;
    const relire = async () => {
      clearTimeout(minuteur);
      if (!globalThis.document?.hidden) await this.relire().catch(() => {});
      if (!fini) { clearTimeout(minuteur); minuteur = setTimeout(relire, direct ? 8000 : 2500); }
    };
    const arreter = this.transport.suivre(this.code, relire, (ok) => { direct = ok; if (ok) relire(); });
    const reveil = () => { if (!document.hidden) relire(); };
    document.addEventListener('visibilitychange', reveil);
    addEventListener('online', reveil);
    minuteur = setTimeout(relire, 3000);
    return () => {
      fini = true;
      clearTimeout(minuteur);
      document.removeEventListener('visibilitychange', reveil);
      removeEventListener('online', reveil);
      arreter();
    };
  }
}
