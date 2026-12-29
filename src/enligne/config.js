// Projet Supabase du jeu. Ces deux valeurs sont publiques par nature : la sécurité est dans supabase/schema.sql.
// Ne JAMAIS mettre ici une clé « secret » (sb_secret_...) ou « service_role ».
const URL_PROJET = 'https://fixqqfpkwtcnglgyodiw.supabase.co'; // https://xxxxxxxx.supabase.co
const CLE_PUBLIQUE = 'sb_publishable_6alDc9lmKFDltsRtpGFAaA_TSqEzWte'; // sb_publishable_...

import { PORTAIL } from '../langue.js';

// Sans projet, le serveur de développement fournit une base locale (outils/base-locale.js).
const local = import.meta.env.DEV && !URL_PROJET;
export const url = local ? location.origin : URL_PROJET;
export const cle = local ? 'local' : CLE_PUBLIQUE;
// Sur un portail de jeux, un lien d’invitation vers ce site serait un lien sortant : pas de partie en ligne.
export const disponible = !PORTAIL && Boolean(url && cle);
export const direct = !local;
