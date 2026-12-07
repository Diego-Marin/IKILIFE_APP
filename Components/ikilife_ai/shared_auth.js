/* Separate from the legacy data client; shared by voice and AI. */
(() => {
  let client;
  window.getIkilifeAuth = () => {
    if (!client) {
      if (typeof _supabase === 'undefined' || !window.supabase?.createClient) throw new Error('Supabase no está disponible. Recarga IKILIFE.');
      client = window.supabase.createClient(_supabase.supabaseUrl, _supabase.supabaseKey, {
        auth: {storageKey:'ikilife-voice-auth-v1',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}
      });
    }
    return client;
  };
})();
