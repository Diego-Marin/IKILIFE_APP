import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  const origin = Deno.env.get('IKILIFE_ORIGIN') || '';
  const headers = { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Vary': 'Origin', 'Cache-Control': 'no-store', 'Content-Type': 'application/json' };
  const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), {status, headers});
  if (!origin || req.headers.get('Origin') !== origin) return reply({error:'Origen no permitido'}, 403);
  if (req.method === 'OPTIONS') return new Response(null, {status:204,headers});
  if (req.method !== 'POST') return reply({error:'Método no permitido'},405);
  try {
    const key = Deno.env.get('AZURE_SPEECH_KEY');
    const region = Deno.env.get('AZURE_SPEECH_REGION');
    const allowed = Deno.env.get('IKILIFE_VOICE_USER_ID');
    if (!key || !region || !allowed || !/^[a-z0-9]+$/.test(region)) return reply({error:'Servicio sin configurar'},503);
    const jwt = req.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
    if (!jwt) return reply({error:'Sesión requerida'},401);
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {auth:{persistSession:false,autoRefreshToken:false}});
    const {data,error} = await supabase.auth.getUser(jwt);
    if (error || !data.user || data.user.id !== allowed) return reply({error:'Usuario no autorizado'},403);
    const result = await fetch(`https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`,{method:'POST',headers:{'Ocp-Apim-Subscription-Key':key}});
    if (!result.ok) return reply({error:'Azure no entregó el token; revisa la región, clave y cuota'},502);
    return reply({token:await result.text(),region});
  } catch { return reply({error:'No fue posible conectar con el servicio de voz'},502); }
});
