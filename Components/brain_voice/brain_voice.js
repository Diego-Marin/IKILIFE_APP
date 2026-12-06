(() => {
  'use strict';
  const root = document.querySelector('#view-ideas .idea-header');
  if (!root || document.getElementById('iki-voice-button')) return;
  const btn = document.createElement('button');
  btn.type = 'button'; btn.id = 'iki-voice-button'; btn.className = 'add-habit-btn';
  btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6"/></svg> Dictar';
  root.insertBefore(btn, root.children[1] || null);
  const dialog = document.createElement('dialog'); dialog.id = 'iki-voice-dialog';
  dialog.innerHTML = `<h2>BrainDump · Dictado</h2><p id="iki-voice-status" role="status" aria-live="polite">Listo para hablar.</p>
    <div id="iki-voice-login" hidden><p>Inicia sesión una vez para habilitar el servicio de voz.</p><input id="iki-voice-email" type="email" autocomplete="username" placeholder="Correo"><input id="iki-voice-password" type="password" autocomplete="current-password" placeholder="Contraseña"><button id="iki-voice-signin" type="button">Conectar</button></div>
    <textarea id="iki-voice-text" aria-label="Pensamiento" placeholder="Tus pensamientos aparecerán aquí…"></textarea><p id="iki-voice-partial" aria-hidden="true"></p>
    <div class="voice-actions"><button id="iki-voice-start" type="button">Hablar</button><button id="iki-voice-save" class="primary" type="button">Finalizar y guardar</button><button id="iki-voice-close" type="button">Cerrar</button></div><p>Solo se guarda el texto. El audio se envía a Azure para transcribirlo.</p>`;
  document.body.append(dialog);
  const $ = id => document.getElementById('iki-voice-'+id);
  const draft = $('text'), partial = $('partial');
  let auth, db, sdkPromise, recognizer, audio, timer, phase = 'idle', finalizing = false, operation = 0;
  const status = msg => { $('status').textContent = msg; };
  function state(next) {
    phase = next;
    $('start').disabled = next !== 'idle';
    $('save').disabled = ['starting','stopping','saving'].includes(next);
    $('close').disabled = ['starting','stopping','saving'].includes(next);
    draft.readOnly = next === 'recording' || next === 'stopping';
  }
  function clients() {
    if (auth) return;
    if (typeof _supabase === 'undefined' || !window.supabase?.createClient) throw Error('No se encontró el cliente Supabase de IKILIFE. Revisa la integración de main.js.');
    db = _supabase;
    // Separate auth storage: does not change the app's existing Supabase session or lock.
    auth = window.supabase.createClient(db.supabaseUrl, db.supabaseKey, {auth:{storageKey:'ikilife-voice-auth-v1',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
  }
  function sdk() {
    if (window.SpeechSDK) return Promise.resolve(window.SpeechSDK);
    if (!sdkPromise) sdkPromise = new Promise((resolve,reject) => {
      const s = document.createElement('script'); s.src = 'https://aka.ms/csspeech/jsbrowserpackageraw'; s.async = true;
      s.onload = () => window.SpeechSDK ? resolve(window.SpeechSDK) : reject(Error('SDK no disponible'));
      s.onerror = () => {s.remove();reject(Error('No se pudo cargar Azure Speech SDK'));};
      document.head.append(s);
    }).catch(err => { sdkPromise = null; throw err; });
    return sdkPromise;
  }
  async function token() {
    const {data,error} = await auth.auth.getSession();
    if (error || !data.session) throw Error('Inicia sesión para dictar.');
    const {data: result,error: failure} = await auth.functions.invoke('speech-token',{body:{}});
    if (failure || !result?.token) throw Error('No se pudo obtener el token de Azure. Verifica la Edge Function, tu usuario y la cuota.');
    return result;
  }
  const append = value => { if (value?.trim()) {draft.value = [draft.value.trimEnd(),value.trim()].filter(Boolean).join(' ');draft.scrollTop=draft.scrollHeight;} };
  function cleanup() {
    clearInterval(timer); timer = null;
    const r = recognizer, a = audio; recognizer = null; audio = null;
    try {r?.close();} catch {} try {a?.close();} catch {}
    partial.textContent = '';
  }
  function interrupted(msg, r) {
    if (r !== recognizer || finalizing) return;
    ++operation; cleanup(); state('idle'); status(msg+' Puedes continuar o guardar el texto recibido.');
  }
  async function start() {
    if (phase !== 'idle') return;
    state('starting'); const op = ++operation; status('Conectando con Azure…');
    try {
      clients();
      if (!(await auth.auth.getSession()).data.session) { $('login').hidden=false; state('idle'); status('Conecta tu cuenta para empezar.'); return; }
      $('login').hidden = true;
      const [SpeechSDK, access] = await Promise.all([sdk(),token()]);
      if (op !== operation) return;
      const config = SpeechSDK.SpeechConfig.fromAuthorizationToken(access.token,access.region);
      config.speechRecognitionLanguage = 'es-CO';
      audio = SpeechSDK.AudioConfig.fromDefaultMicrophoneInput();
      const r = recognizer = new SpeechSDK.SpeechRecognizer(config,audio);
      r.recognizing = (_,e) => {if (r===recognizer) partial.textContent = e.result.text || '';};
      r.recognized = (_,e) => {if(r===recognizer && e.result.reason===SpeechSDK.ResultReason.RecognizedSpeech){append(e.result.text);partial.textContent='';}};
      r.canceled = (_,e) => interrupted('Dictado interrumpido: '+(e.errorDetails || 'servicio detenido')+'.',r);
      r.sessionStopped = () => interrupted('La sesión de voz terminó.',r);
      await new Promise((resolve,reject) => r.startContinuousRecognitionAsync(resolve,reject));
      if(op !== operation || recognizer!==r) return;
      state('recording'); status('Escuchando… habla con naturalidad.');
      timer=setInterval(async()=>{
        try {const next = await token();if(recognizer===r) r.authorizationToken=next.token;}
        catch {if(recognizer===r) status('No se pudo renovar el token. Finaliza pronto para conservar el texto.');}
      },7*60*1000);
    } catch(err) {if(op===operation){cleanup();state('idle');status(String(err.message||err));}}
  }
  async function stop() {
    if (!recognizer) return;
    state('stopping'); finalizing=true; status('Finalizando dictado…');
    const r=recognizer;
    try {await new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(Error('Azure no confirmó el cierre. Revisa el texto antes de guardarlo.')),15000);
      r.stopContinuousRecognitionAsync(()=>{clearTimeout(timeout);resolve();},e=>{clearTimeout(timeout);reject(Error(String(e)));});
    });} finally {cleanup();finalizing=false;state('idle');}
  }
  async function save() {
    if (['starting','stopping','saving'].includes(phase)) return;
    try {
      await stop();
      const content=draft.value.trim(); if(!content){status('Aún no hay texto para guardar.');return;}
      clients();state('saving');status('Guardando pensamiento…');
      // Existing app's database access and schema. Do not change its RLS policies.
      const {error}=await db.from('ideas_logs').insert([{content}]);
      if(error) throw error;
      draft.value='';partial.textContent='';state('idle');status('Pensamiento guardado.');
      try {if(typeof randomIdeaCache!=='undefined') randomIdeaCache=[];} catch {}
      try {if(typeof loadIdeas==='function') await loadIdeas();} catch(e){console.warn('BrainDump: guardado, no se pudo actualizar la vista',e);}
      dialog.close();
    } catch(err){state('idle');status('No se completó el guardado: '+(err.message||err)+'. El texto sigue aquí.');}
  }
  $('signin').onclick=async()=>{
    $('signin').disabled=true;status('Conectando cuenta…');
    try{clients();const {error}=await auth.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});if(error)throw error;$('password').value='';$('login').hidden=true;status('Cuenta conectada. Presiona Hablar.');}
    catch(e){status(e.message||String(e));}finally{$('signin').disabled=false;}
  };
  $('start').onclick=start; $('save').onclick=save;
  $('close').onclick=async()=>{if(['starting','stopping','saving'].includes(phase))return;try{await stop();}catch(e){status(e.message||String(e));return;} dialog.close();};
  dialog.addEventListener('cancel',e=>{e.preventDefault();$('close').click();});
  btn.onclick=()=>{dialog.showModal();start();};
  window.addEventListener('pagehide',()=>{++operation;cleanup();state('idle');});
  state('idle');
})();
