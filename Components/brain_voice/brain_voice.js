/* BrainDump: dictado directo, audio transitorio, texto guardado en ideas_logs. */
(() => {
  'use strict';
  const box = document.getElementById('ik-voice-home');
  if (!box || box.dataset.bound) return;
  box.dataset.bound = 'true';
  const $ = id => document.getElementById('iki-voice-' + id);
  const draft = $('text'), partial = $('partial'), toggle = $('toggle');
  const home = document.getElementById('view-home');
  const bars = Array.from({length:22}, () => document.createElement('i'));
  $('meter').append(...bars);
  let db, auth, sdkPromise, recognizer, audio, stream, context, analyser;
  let raf, renew, tick, started = 0, operation = 0, phase = 'idle', sessionToken, tokenExpiry = 0, tokenUser;
  let saving = false, ending = false;
  const status = message => { $('status').textContent = message; };
  const textError = e => e instanceof Error ? e.message : String(e?.message || e || 'Error desconocido');
  const hasDraft = () => !!draft.value.trim();
  const busy = () => ['connecting','stopping','saving'].includes(phase);
  function setPhase(next) {
    phase = next; box.dataset.phase = next;
    const recording = next === 'recording';
    toggle.disabled = busy() || next === 'login';
    toggle.setAttribute('aria-label', recording ? 'Finalizar y guardar dictado' : 'Iniciar dictado');
    toggle.title = recording ? 'Finalizar y guardar' : 'Iniciar dictado';
    $('meter').hidden = !recording; $('clock').hidden = !recording;
    $('draft').hidden = !recording && !hasDraft();
    $('actions').hidden = recording || busy() || !hasDraft();
    draft.readOnly = recording || busy();
    $('relogin').hidden = next !== 'error' || !$('login').hidden;
  }
  function clients() {
    if (auth) return;
    if (typeof _supabase === 'undefined' || !window.supabase?.createClient) throw Error('No se encontró el cliente Supabase de IKILIFE.');
    db = _supabase;
    auth = window.ikiSharedAuth();
  }
  function sdk() {
    if (window.SpeechSDK) return Promise.resolve(window.SpeechSDK);
    if (!sdkPromise) sdkPromise = new Promise((resolve,reject) => {
      const s = document.createElement('script');
      s.src = 'https://aka.ms/csspeech/jsbrowserpackageraw'; s.async = true;
      const timer = setTimeout(() => {s.remove();reject(Error('Azure Speech SDK tardó demasiado en cargar.'));},20000);
      s.onload = () => {clearTimeout(timer);window.SpeechSDK ? resolve(window.SpeechSDK) : reject(Error('Azure Speech SDK no disponible.'));};
      s.onerror = () => {clearTimeout(timer);s.remove();reject(Error('No se pudo cargar Azure Speech SDK.'));};
      document.head.append(s);
    }).catch(e => {sdkPromise = null;throw e;});
    return sdkPromise;
  }
  function timed(promise, ms, message) {
    let timer;
    return Promise.race([promise,new Promise((_, reject) => {timer=setTimeout(()=>reject(Error(message)),ms);})]).finally(()=>clearTimeout(timer));
  }
  async function getToken(force = false) {
    const {data,error} = await auth.auth.getSession();
    const session = data?.session;
    if(error || !session) throw Error('No hay una sesión de voz válida. Conecta tu cuenta.');
    if (!force && sessionToken && tokenUser===session.user.id && Date.now()<tokenExpiry-60000) return sessionToken;
    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(),18000);
    let res;
    try {
      res = await fetch(db.supabaseUrl.replace(/\/$/,'')+'/functions/v1/speech-token', {
        method:'POST', headers:{'Authorization':'Bearer '+session.access_token,'apikey':db.supabaseKey,'Content-Type':'application/json'},body:'{}',cache:'no-store',signal:controller.signal
      });
    } catch(e) {
      throw Error(e.name==='AbortError'?'speech-token no respondió a tiempo. Revisa Invocations en Supabase.':'No se pudo acceder a speech-token. Revisa la conexión y que IKILIFE_ORIGIN coincida con '+location.origin+'.');
    } finally {clearTimeout(timeout);}
    let result = {}; try {result=await res.json();} catch {}
    if (!res.ok || !result?.token || !result?.region) {
      const msg = typeof result.error==='string'? result.error : typeof result.message==='string'?result.message : 'Respuesta no válida';
      const upstream = Number(result.azureStatus || result.status);
      const azure = upstream>=400&&upstream<=599 ? ` · Azure HTTP ${upstream}` : '';
      const gateway = res.status===401 && !result.error ? ' · Revisa Verify JWT de speech-token y vuelve a conectar tu cuenta.' : '';
      throw Error(`speech-token HTTP ${res.status}${azure}: ${msg.slice(0,280)}${gateway}`);
    }
    sessionToken={token:result.token,region:result.region}; tokenUser=session.user.id;
    tokenExpiry=Date.now()+Math.min(600,Number(result.expiresIn)||600)*1000;
    return sessionToken;
  }
  function append(value) {
    if(!value?.trim()) return;
    draft.value=[draft.value.trimEnd(),value.trim()].filter(Boolean).join(' ');
    draft.scrollTop=draft.scrollHeight;
  }
  function meter() {
    if (!analyser || phase!=='recording') return;
    const samples=new Uint8Array(analyser.fftSize); analyser.getByteTimeDomainData(samples);
    bars.forEach((bar,i)=>{
      const a=Math.floor(i*samples.length/bars.length), b=Math.floor((i+1)*samples.length/bars.length);
      let sum=0; for(let j=a;j<b;j++) sum+=((samples[j]-128)/128)**2;
      const rms=Math.sqrt(sum/Math.max(1,b-a));
      bar.style.height=(3+Math.min(34,rms*120))+'px';
    });
    raf=requestAnimationFrame(meter);
  }
  function clock() {
    const n=Math.floor((Date.now()-started)/1000);
    $('clock').textContent=String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
  }
  function cleanup() {
    clearInterval(renew);clearInterval(tick);cancelAnimationFrame(raf);
    const r=recognizer, a=audio, m=stream, c=context;
    recognizer=audio=stream=context=analyser=null;
    try{r?.close();}catch{} try{a?.close();}catch{} try{m?.getTracks().forEach(t=>t.stop());}catch{}
    try{c?.close()?.catch(()=>{});}catch{}
    bars.forEach(b=>b.style.height='3px');partial.textContent='';
  }
  function interrupted(message,r) {
    if(r!==recognizer || ending) return;
    ++operation;
    // Only confirmed text is saved automatically. Keep uncertain last fragment for review.
    const pending=partial.textContent; if(pending) append(pending);
    cleanup();setPhase('error');status(message+(hasDraft()?' Revisa el texto y guárdalo o continúa.':''));
  }
  async function start() {
    if(busy()||phase==='recording'||phase==='login')return;
    const op=++operation;setPhase('connecting');status('Conectando…');
    try {
      clients();
      if(!(await auth.auth.getSession()).data.session){$('login').hidden=false;setPhase('login');status('Conecta tu cuenta de voz.');return;}
      $('login').hidden=true;
      if(!navigator.mediaDevices?.getUserMedia)throw Error('El micrófono requiere HTTPS y un navegador compatible.');
      const [SpeechSDK, access]=await Promise.all([sdk(),getToken()]);
      if(op!==operation)return;
      const m=await navigator.mediaDevices.getUserMedia({audio:true});
      if(op!==operation){m.getTracks().forEach(t=>t.stop());return;}
      stream=m;
      // The same stream feeds recognition and the visualizer, with no recording or playback.
      try {
        const AC=window.AudioContext||window.webkitAudioContext;
        if(AC){context=new AC();analyser=context.createAnalyser();analyser.fftSize=512;context.createMediaStreamSource(m).connect(analyser);context.resume().catch(()=>{});}
      } catch { /* Visualizer failure must not block recognition. */ }
      const config=SpeechSDK.SpeechConfig.fromAuthorizationToken(access.token,access.region);
      config.speechRecognitionLanguage='es-CO';
      audio=SpeechSDK.AudioConfig.fromStreamInput(m);
      const r=recognizer=new SpeechSDK.SpeechRecognizer(config,audio);
      r.recognizing=(_,e)=>{if(r===recognizer)partial.textContent=e.result.text||'';};
      r.recognized=(_,e)=>{if(r===recognizer&&e.result.reason===SpeechSDK.ResultReason.RecognizedSpeech){append(e.result.text);partial.textContent='';}};
      r.canceled=(_,e)=>interrupted('Azure interrumpió el dictado'+(e.errorDetails?': '+String(e.errorDetails).slice(0,280):'.'),r);
      r.sessionStopped=()=>interrupted('La sesión de voz terminó.',r);
      await timed(new Promise((resolve,reject)=>r.startContinuousRecognitionAsync(resolve,reject)),15000,'Azure no inició el reconocimiento a tiempo.');
      if(op!==operation||r!==recognizer)return;
      started=Date.now();setPhase('recording');status('Escuchando…');clock();tick=setInterval(clock,1000);meter();
      renew=setInterval(async()=>{try{const t=await getToken(true);if(r===recognizer)r.authorizationToken=t.token;}catch(e){if(r===recognizer)status('No se renovó el token. Finaliza y guarda. '+textError(e));}},7*60000);
    }catch(e){if(op===operation){cleanup();setPhase('error');status(textError(e));}}
  }
  async function stop() {
    if(!recognizer)return;
    setPhase('stopping');status('Finalizando…');ending=true;const r=recognizer;
    try {
      await timed(new Promise((resolve,reject)=>r.stopContinuousRecognitionAsync(resolve,reject)),15000,'Azure no confirmó el final del dictado.');
      if(partial.textContent.trim()){
        throw Error('Quedó texto provisional al detener el dictado. Revísalo antes de guardar.');
      }
    }catch(e){if(partial.textContent.trim())append(partial.textContent);throw e;}
    finally {cleanup();ending=false;setPhase('idle');}
  }
  async function save() {
    if(saving||busy()||phase==='login')return;
    saving=true;
    try{
      await stop();
      if(!hasDraft()){setPhase('idle');status('No se detectó texto. Toca el micrófono para intentarlo de nuevo.');return;}
      clients();setPhase('saving');status('Guardando…');
      // Preserve the existing IKILIFE database client and insert schema.
      const {error}=await db.from('ideas_logs').insert([{content:draft.value.trim()}]);
      if(error)throw error;
      draft.value='';setPhase('idle');status('Pensamiento guardado.');
      try{if(typeof randomIdeaCache!=='undefined')randomIdeaCache=[];}catch{}
      try{if(typeof loadIdeas==='function')await loadIdeas();}catch{console.warn('BrainDump: registro guardado; no se actualizó el historial.');}
    }catch(e){setPhase('error');status('No se completó el guardado: '+textError(e)+'. El texto sigue disponible.');}
    finally{saving=false;}
  }
  toggle.addEventListener('click',()=>{if(phase==='recording')save();else start();});
  $('save').addEventListener('click',save);
  $('discard').addEventListener('click',()=>{if(!busy()&&phase!=='recording'&&confirm('¿Descartar el texto sin guardar?')){draft.value='';partial.textContent='';setPhase('idle');status('Vacía tu mente. Solo habla.');}});
  $('login').addEventListener('submit',async e=>{
    e.preventDefault();if(phase!=='login')return;
    const submit=e.currentTarget.querySelector('button');submit.disabled=true;status('Conectando cuenta…');
    try{clients();const {error}=await auth.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});if(error)throw error;$('password').value='';$('login').hidden=true;sessionToken=null;setPhase('idle');status('Cuenta conectada. Toca el micrófono para hablar.');}
    catch(err){status(textError(err));}finally{submit.disabled=false;}
  });
  $('relogin').addEventListener('click',async()=>{
    if(busy()||phase==='recording')return;
    setPhase('connecting');try{clients();const {error}=await auth.auth.signOut({scope:'local'});if(error)throw error;sessionToken=null;$('login').hidden=false;setPhase('login');status('Conecta tu cuenta de voz.');}
    catch(e){setPhase('error');status(textError(e));}
  });
  // Leaving Inicio stops the microphone, but does not automatically save an unfinished thought.
  const homePanel=document.getElementById('iki-panel-today');
  const stopWhenHidden=async()=>{
    if(home?.classList.contains('active')&&!homePanel?.hidden)return;
    if(phase==='connecting'){++operation;cleanup();setPhase('idle');status('Dictado cancelado.');}
    else if(phase==='recording'&&!saving){try{await stop();status(hasDraft()?'Dictado detenido. Puedes guardar el texto.':'Dictado detenido.');}catch(e){setPhase('error');status(textError(e));}}
  };
  if(home)new MutationObserver(stopWhenHidden).observe(home,{attributes:true,attributeFilter:['class']});
  if(homePanel)new MutationObserver(stopWhenHidden).observe(homePanel,{attributes:true,attributeFilter:['hidden']});
  window.addEventListener('pagehide',()=>{++operation;cleanup();if(phase!=='saving')setPhase('idle');});
  setPhase('idle');
})();
