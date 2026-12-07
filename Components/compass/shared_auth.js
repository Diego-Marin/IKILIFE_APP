/* One session for Compass and BrainDump; preserves the existing voice storage key. */
window.ikiSharedAuth = (() => {
  let client;
  return () => client ||= window.supabase.createClient(_supabase.supabaseUrl, _supabase.supabaseKey, {auth:{storageKey:'ikilife-voice-auth-v1',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
})();
