// Liaison avec Supabase. Chargé seulement quand on joue en ligne.
import { createClient } from '@supabase/supabase-js';
import { cle, direct, url } from './config.js';

const client = createClient(url, cle, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });

export const transport = {
  async appeler(nom, args) {
    const { data, error } = await client.rpc(nom, args).abortSignal(AbortSignal.timeout(12000));
    if (error) throw new Error(error.message);
    return data;
  },
  suivre(code, surMaj, surDirect) {
    if (!direct) return () => {};
    const canal = client.channel(`partie:${code}`)
      .on('broadcast', { event: 'maj' }, surMaj)
      .subscribe((etat) => surDirect(etat === 'SUBSCRIBED'));
    return () => client.removeChannel(canal);
  },
};
