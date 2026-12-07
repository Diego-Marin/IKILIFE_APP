(() => {
  'use strict';
  const root = document.getElementById('iki-ai');
  if (!root) return;
  root.innerHTML = `<details class="iai-card" open><summary><span class="iai-spark" aria-hidden="true">✧</span><span><strong>IKILIFE AI</strong><small>Tu brújula personal</small></span></summary>
    <div class="iai-body"><p class="iai-caption" id="iai-status" role="status" aria-live="polite">Comprobando tu cuenta…</p>
    <form id="iai-login" hidden><label>Correo<input type="email" name="email" autocomplete="username" required></label><label>Contraseña de Supabase<input type="password" name="password" autocomplete="current-password" required></label><button type="submit">Conectar cuenta</button></form>
    <form id="iai-ask" hidden><div class="iai-prompts"><button type="button" data-question="¿Qué debería hacer hoy?">Mi día</button><button type="button" data-question="¿Cómo han sido mis hábitos esta semana?">Mis hábitos</button><button type="button" data-question="¿Qué compromisos próximos debo preparar?">Mi agenda</button></div><label for="iai-question">¿Qué tienes en mente?</label><textarea id="iai-question" name="question" maxlength="2000" rows="3" required placeholder="Pregúntame sobre tu día…"></textarea><label class="iai-check"><input type="checkbox" name="details"> Permitir que Gemini lea los títulos de mi agenda</label><p class="iai-caption">Tu pregunta y los conteos de hábitos se envían a Gemini. Sin esta opción, los títulos no se envían. No se guarda el chat.</p><div class="iai-actions"><button type="submit" class="iai-primary">Preguntar</button><button type="button" id="iai-mic" hidden>Dictar</button><button type="button" id="iai-out">Desconectar</button></div></form>
    <div id="iai-answer" hidden aria-live="polite"><strong>Tu brújula</strong><div id="iai-text"></div><div id="iai-metrics" class="iai-caption"></div></div></div></details>`;
  const $ = id => root.querySelector('#iai-'+id);
  const login=$('login'), ask=$('ask'), question=$('question'), out=$('out');
  const status = msg => { $('status').textContent=msg; };
  const clear = () => { $('answer').hidden=true; $('text').textContent=''; $('metrics').textContent=''; };
  let auth, session, busy=false, generation=0, controller, recognition;
  const owner='8c546182-a28c-424a-a505-7ef6f8e2bcaf';
  function render(s){
    session=s?.user?.id===owner?s:null;
    login.hidden=!!session; ask.hidden=!session;
    if(!session){generation++;controller?.abort(); recognition?.abort();clear();question.value='';ask.elements.details.checked=false;busy=false;}
    if(!busy)status(session?'Cuenta conectada. Pregunta sobre tu agenda y hábitos.':s?'Esta cuenta no tiene acceso al asistente. Conecta tu cuenta de IKILIFE.':'Conecta la misma cuenta que utilizas para el dictado.');
    ask.querySelector('button[type=submit]').disabled=busy;
  }
  async function init(){try{auth=window.getIkilifeAuth();const {data,error}=await auth.auth.getSession();if(error)throw error;render(data.session);auth.auth.onAuthStateChange((_event,s)=>render(s));}catch(e){status(e.message||'No se pudo conectar con Supabase.');}}
  login.addEventListener('submit',async e=>{e.preventDefault();if(!auth)return;const b=login.querySelector('button');b.disabled=true;status('Conectando…');try{const {data,error}=await auth.auth.signInWithPassword({email:login.elements.email.value.trim(),password:login.elements.password.value});if(error)throw error;render(data.session);}catch(e){status(e.message||'No se pudo iniciar sesión.');}finally{login.elements.password.value='';b.disabled=false;}});
  out.addEventListener('click',async()=>{if(!auth)return;generation++;controller?.abort();try{const {error}=await auth.auth.signOut({scope:'local'});if(error)throw error;render(null);}catch(e){status(e.message);}});
  ask.addEventListener('click',e=>{const b=e.target.closest('[data-question]');if(b){question.value=b.dataset.question;question.focus();}});
  ask.addEventListener('submit',async e=>{
    e.preventDefault();if(busy||!session)return;const q=question.value.trim();if(!q)return;
    busy=true;const id=++generation;clear();status('Consultando tu agenda y hábitos…');const button=ask.querySelector('button[type=submit]');button.disabled=true;controller=new AbortController();const timer=setTimeout(()=>controller.abort(),65000);
    try{
      const {data,error}=await auth.auth.getSession();if(error||!data.session||data.session.user.id!==owner)throw Error('Sesión no válida. Desconecta y vuelve a iniciar sesión.');
      const response=await fetch(_supabase.supabaseUrl.replace(/\/$/,'')+'/functions/v1/ikilife-ai',{method:'POST',headers:{Authorization:'Bearer '+data.session.access_token,apikey:_supabase.supabaseKey,'Content-Type':'application/json'},body:JSON.stringify({question:q,shareDetails:ask.elements.details.checked}),cache:'no-store',signal:controller.signal});
      const result=await response.json().catch(()=>({}));if(id!==generation)return;
      if(!response.ok||result.ok!==true)throw Error(`HTTP ${response.status}: ${String(result.error||result.message||'No se pudo ejecutar ikilife-ai').slice(0,300)}${result.codigo?' (Gemini '+result.codigo+')':''}`);
      if(typeof result.respuesta!=='string'||!result.respuesta.trim())throw Error('La función no devolvió una respuesta válida.');
      $('text').textContent=result.respuesta;
      const days=Object.values(result.habitos||{});const registered=days.reduce((n,d)=>n+(Number(d.registrados)||0),0);const completed=days.reduce((n,d)=>n+(Number(d.completados)||0),0);
      $('metrics').textContent=`${Array.isArray(result.agenda)?result.agenda.length:0} compromisos consultados · ${completed}/${registered} registros de hábitos completados${result.modelo?' · '+result.modelo:''}`;
      $('answer').hidden=false;status('Respuesta recibida de Supabase y Gemini.');
    }catch(e){if(id===generation)status(e.name==='AbortError'?'La consulta fue cancelada o tardó demasiado.':e.message||'Error de conexión.');}
    finally{clearTimeout(timer);if(id===generation){busy=false;button.disabled=false;}}
  });
  const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(Speech){const mic=$('mic');mic.hidden=false;mic.addEventListener('click',()=>{if(recognition){recognition.stop();return;}if(!confirm('El dictado del navegador puede procesar audio en un servicio externo. ¿Continuar?'))return;const r=new Speech();recognition=r;r.lang='es-CO';r.onresult=e=>{question.value=(question.value+' '+e.results[0][0].transcript).trim().slice(0,2000);};r.onerror=()=>status('No se pudo dictar. Puedes escribir tu pregunta.');r.onend=()=>{recognition=null;mic.textContent='Dictar';};try{r.start();mic.textContent='Detener';}catch{recognition=null;status('No se pudo iniciar el micrófono.');}});}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)recognition?.abort();});
  window.addEventListener('pagehide',()=>{generation++;controller?.abort();recognition?.abort();});
  init();
})();
