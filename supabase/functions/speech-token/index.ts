import { createClient } from "npm:@supabase/supabase-js@2";

Deno.serve(async (req) => {
  const rawOrigin = (Deno.env.get("IKILIFE_ORIGIN") || "").trim();
  let origin = "";
  try { const u = new URL(rawOrigin); if (u.protocol === "https:") origin = u.origin; } catch { /* invalid secret */ }
  const callerOrigin = req.headers.get("Origin");
  const headers = {
    "Access-Control-Allow-Origin": origin || "null",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-api-version",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Cache-Control": "no-store",
    "Vary": "Origin",
    "Content-Type": "application/json",
  };
  const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), {status, headers});
  const fail = (code: string, error: string, status: number, azureStatus?: number) => {
    console.warn("speech-token", code, azureStatus ?? "");
    return reply({code,error,...(azureStatus ? {azureStatus} : {})},status);
  };
  if (!origin) return fail("ORIGIN_CONFIG", "IKILIFE_ORIGIN no es una URL HTTPS válida.", 503);
  // Requests outside browsers can lack Origin; they still must pass JWT and UUID checks.
  if (callerOrigin && callerOrigin !== origin) return fail("ORIGIN_DENIED", "Origen distinto de IKILIFE_ORIGIN.", 403);
  if (req.method === "OPTIONS") return new Response(null,{status:204,headers});
  if (req.method !== "POST") return fail("METHOD", "Método no permitido.",405);
  try {
    const key = (Deno.env.get("AZURE_SPEECH_KEY") || "").trim();
    const region = (Deno.env.get("AZURE_SPEECH_REGION") || "").trim().toLowerCase();
    const allowed = (Deno.env.get("IKILIFE_VOICE_USER_ID") || "").trim().toLowerCase();
    const url = Deno.env.get("SUPABASE_URL");
    const anon = Deno.env.get("SUPABASE_ANON_KEY");
    if (!key || !url || !anon) return fail("CONFIG", "Faltan credenciales del servicio.",503);
    if (!/^[a-z][a-z0-9]{1,24}$/.test(region)) return fail("REGION", "AZURE_SPEECH_REGION debe ser el código de región, no una clave.",503);
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(allowed)) return fail("USER_CONFIG", "IKILIFE_VOICE_USER_ID debe ser el UUID del usuario.",503);
    const jwt = req.headers.get("Authorization")?.match(/^Bearer\s+([^\s]+)$/i)?.[1];
    if (!jwt) return fail("SESSION_REQUIRED", "Inicia sesión para dictar.",401);
    const client = createClient(url, anon, {auth:{persistSession:false,autoRefreshToken:false}});
    const {data,error} = await client.auth.getUser(jwt);
    if (error || !data.user) return fail("SESSION_INVALID", "La sesión de Supabase no es válida.",401);
    if (data.user.id.toLowerCase() !== allowed) return fail("USER_DENIED", "Este usuario no coincide con IKILIFE_VOICE_USER_ID.",403);
    const response = await fetch(`https://${region}.api.cognitive.microsoft.com/sts/v1.0/issueToken`, {
      method:"POST", headers:{"Ocp-Apim-Subscription-Key":key,"Content-Type":"application/x-www-form-urlencoded"}, body:"", signal:AbortSignal.timeout(12000)
    });
    if (!response.ok) {
      const s = response.status;
      const message = s === 401 || s === 403 ? "Azure rechazó las credenciales o el acceso al recurso. Revisa Clave 1, región y restricciones de red." : s === 429 ? "Azure limitó las solicitudes. Revisa cuota y sesiones simultáneas." : s === 404 ? "Azure no encontró el endpoint. Revisa la región." : "Azure no entregó el token.";
      return fail("AZURE_TOKEN",message,502,s);
    }
    const token = (await response.text()).trim();
    if (!token) return fail("AZURE_EMPTY","Azure devolvió una respuesta vacía.",502);
    return reply({token,region,expiresIn:600});
  } catch (e) {
    console.warn("speech-token exception", e instanceof Error ? e.name : "unknown");
    return fail("UPSTREAM_NETWORK","No se pudo completar la conexión con Supabase o Azure.",502);
  }
});
