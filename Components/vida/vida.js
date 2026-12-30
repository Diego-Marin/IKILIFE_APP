/* IKI LIFE · Hábitos, Manual de vida y Aprender */
(() => {
'use strict';
const store=window.IkiStore, $=id=>document.getElementById(id);
const esc=escapeHtml, titleOf=n=>cleanHabitName(n)||n, now=()=>formatDateLocal(new Date());
const uid=()=>crypto.randomUUID?.() || Date.now()+'-'+Math.random().toString(36).slice(2);
const paths={
 plus:'M12 5v14M5 12h14', back:'m14 6-6 6 6 6', arrow:'M5 12h14m-6-6 6 6-6 6',
 edit:'M15 5l4 4M4 20l4-1L20 7a2.83 2.83 0 0 0-4-4L4 15Z',
 check:'m4 12 5 5L20 6', close:'M6 6l12 12M6 18 18 6',
 book:'M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14',
 topic:'M3 6 12 2l9 4-9 4ZM3 12l9 4 9-4M3 18l9 4 9-4',
 skill:'m14 3 7 7-4 4-7-7ZM11 8l-8 8v5h5l8-8',
 idea:'M12 2l2.65 7.35L22 12l-7.35 2.65L12 22l-2.65-7.35L2 12l7.35-2.65ZM19 2v4m-2-2h4',
 settings:'M3 7h5m4 0h9M3 17h9m4 0h5M8 5h4v4H8zm4 10h4v4h-4z',
 photo:'M3 4h18v16H3zM3 16l6-6 6 6 3-3 3 3M16 8h.1',
 bookmark:'M6 3h12v18l-6-4-6 4Z', pause:'M8 5v14m8-14v14',
 calendar:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-12 5h.1m4 0h.1m4 0h.1',
 play:'M6 4v16l13-8Z', dots:'M5 12h.1m6.9 0h.1m6.9 0h.1',
 circle:'M21 12a9 9 0 1 1-9-9m9 0-9 9m9-9v6m0-6h-6',
 cycle:'M4 10a8 8 0 0 1 14-3l2 3m0-5v5h-5m5 4a8 8 0 0 1-14 3l-2-3m0 5v-5h5'
};
function icon(key,size=18){
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${key==='dots'?3.3:1.7}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[key]||paths.bookmark}"/></svg>`;
}
const btn=(act,label,cls='',id='',attr='')=>`<button type="button" class="iv-btn ${cls}" data-iv="${act}" data-id="${esc(id)}" ${attr}>${label}</button>`;
const mini=(act,key,title,id='')=>btn(act,icon(key),'iv-icon',id,`aria-label="${esc(title)}" title="${esc(title)}"`);
const add=(act,title)=>btn(act,icon('plus',16)+'Añadir','iv-add','',`aria-label="${title}"`);
const top=(title,actions,back='')=>`<div class="iv-head"><h2>${back}${title}</h2><div class="iv-actions">${actions}</div></div>`;
const tabs=(act,values,selected)=>`<div class="iv-tabs">${Object.entries(values).map(([k,v])=>btn(act,v,'',k,`aria-pressed="${selected===k}"`)).join('')}</div>`;
const muted=t=>`<p class="iv-sub">${esc(t)}</p>`;
const notice=(message,action='')=>`<div class="iv-notice">${muted(message)}${action}</div>`;
const status=()=>`<p class="iv-sync" data-iv-sync>${esc(store.status())}</p>`;
const safeUrl=x=>{try{const url=new URL(x);return ['https:','http:'].includes(url.protocol)?url.href:'';}catch{return '';}};
const actionMap=Object.create(null);
let timer;
function toast(message){
    let node=$('iv-toast');
    if(!node){node=document.createElement('div');node.id='iv-toast';node.setAttribute('role','status');document.body.append(node);}
    node.hidden=false;node.textContent=message;clearTimeout(timer);
    timer=setTimeout(()=>node.hidden=true,3000);
}
const dialog=document.createElement('dialog');
dialog.className='iv iv-dialog';
dialog.setAttribute('aria-labelledby','iv-dialog-title');
document.body.append(dialog);
function alertError(e) {
    const text=e?.message || 'No se pudo guardar. Intenta de nuevo.';
    if(dialog.open)dialog.querySelector('[role=alert]').textContent=text;
    else toast(text);
}
function sheet(title,body,save,saveLabel='Guardar'){
    dialog.innerHTML=`<form><div class="iv-head"><h2 id="iv-dialog-title">${esc(title)}</h2>${mini('cancel','close','Cerrar')}</div>
    <div class="iv-fields">${body}</div><div class="iv-error" role="alert"></div>
    ${save?`<button class="iv-btn iv-primary iv-submit" type="submit">${saveLabel}</button>`:''}</form>`;
    const form=dialog.firstElementChild;
    form.onsubmit=async e=>{
        e.preventDefault();
        if(!save)return;
        const button=form.querySelector('[type=submit]');
        if(button.disabled)return;
        button.disabled=true;
        const values=Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,typeof v==='string'?v.trim():v]));
        try{ await save(values); if(dialog.firstElementChild===form)dialog.close(); }
        catch(err){alertError(err);}
        finally{button.disabled=false;}
    };
    if(!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
}
actionMap.cancel=()=>dialog.close();
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
document.addEventListener('click',async e=>{
    const b=e.target.closest('[data-iv]');
    if(!b||b.disabled)return;
    const fn=actionMap[b.dataset.iv];
    if(!fn)return;
    try{await fn(b.dataset.id,b);}catch(err){alertError(err);}
});
new MutationObserver(()=>{if($('auth-lock-overlay').classList.contains('auth-lock-active')) dialog.close();})
    .observe($('auth-lock-overlay'),{attributes:true,attributeFilter:['class']});
function field(label,name,value='',placeholder='',attrs=''){
    return `<label>${label}<input name="${name}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${attrs}></label>`;
}
const area=(label,name,value='',example='')=>`<label>${label}<textarea name="${name}" rows="3" maxlength="2400" placeholder="${esc(example)}">${esc(value)}</textarea></label>`;
const select=(label,name,values,current)=>`<label>${esc(label)}<select name="${name}">${Object.entries(values).map(([k,v])=>`<option value="${esc(k)}" ${k===current?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`;
const goalSelect=goal=>select('Objetivo semanal','goal',Object.fromEntries([1,2,3,4,5,6,7].map(n=>[n,n===1?'1 día':n+' días'])),String(goal));
const options={active:'En práctica',paused:'En pausa',manual:'Dominado'};
const hkey=n=>'h:'+n;
const meta=n=>store.get(hkey(n)) || {id:hkey(n),state:'active',goal:7};
const active=()=>true; // Un solo feed: ya no hay pausa ni dominados.
const HABIT_LEVEL=30; // Días registrados para subir de nivel.
const goal=n=>Math.min(7,Math.max(1,parseInt(meta(n).goal,10)||7));
let mode='practice',openToday=false,items=[],sequence=0;
const cats=()=>Object.fromEntries(Object.values(HABIT_CATEGORIES).map(c=>[c.tag,c.label.toLowerCase().replace(/^./,x=>x.toUpperCase())]));
function week(){
    const d=new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()-((d.getDay()+6)%7));
    return Array.from({length:7},()=>{const day=formatDateLocal(d);d.setDate(d.getDate()+1);return day;});
}
function summarize(logs,dates=week()){
    const byName=new Map(),today=now();
    for(const row of logs){
        const name=row.habit_name,tag=resolveHabitTag(name,row.project_tag);
        if(!name || tag===LEARNINGS_TAG)continue;
        if(!byName.has(name))byName.set(name,{name,tag,days:new Set(),dates,rules:[]});
        if(row.is_completed && row.log_date && row.log_date<=today)byName.get(name).days.add(row.log_date);
    }
    for(const h of byName.values()) {
        h.count=dates.filter(d=>h.days.has(d)).length;
        h.total=h.days.size;h.month=[...h.days].filter(d=>d.startsWith(today.slice(0,7))).length;
    }
    return [...byName.values()].sort((a,b)=>a.name.localeCompare(b.name,'es'));
}
async function fetchItems(){
    await store.ready;
    const dates=week(),raw=await fetchHabitsRawData(dates);
    if(!raw)throw Error('No se pudieron cargar tus hábitos. Comprueba la conexión.');
    // Los adoptados salen de la lista, pero conservan su historial.
    const list=summarize(raw.allHabitsData,dates).filter(h=>!meta(h.name).adopted);
    for(const h of list)h.rules=raw.ruleImages.filter(r=>r.habit_name===h.name);
    _habitRulesById=Object.fromEntries(raw.ruleImages.map(r=>[r.id,r]));
    return list;
}
async function weekSummary(){
    await store.ready;
    const raw=await fetchHabitsRawData(week());
    if(!raw)return {pct:0,error:true};
    const list=summarize(raw.allHabitsData).filter(h=>active(h.name));
    for(const h of list)h.rules=(raw.ruleImages||[]).filter(r=>r.habit_name===h.name);
    const total=list.reduce((n,h)=>n+goal(h.name),0);
    const done=list.reduce((n,h)=>n+Math.min(h.count,goal(h.name)),0);
    return {list,total,done,pct:total?Math.round(100*done/total):0};
}
// Contador sin límite: cada doble toque suma un punto y cada HABIT_LEVEL sube un nivel.
// Antes del primer toque, el contador parte de los días ya registrados.
const habitPoints=h=>meta(h.name).points??h.total;
function levelBar(points){
    const n=points%HABIT_LEVEL,level=1+Math.floor(points/HABIT_LEVEL);
    return `<span class="iv-hbar" role="progressbar" aria-label="Avance al nivel ${level+1}" aria-valuemin="0" aria-valuemax="${HABIT_LEVEL}" aria-valuenow="${n}"><i style="width:${100*n/HABIT_LEVEL}%"></i></span>
        <span class="iv-hmeta"><b>Nivel ${level}</b><span>${n}/${HABIT_LEVEL}</span></span>`;
}
const habitImg=h=>h.rules[0]?`<img src="assets/images/${encodeURIComponent(h.rules[0].image_filename)}" alt="" loading="lazy">`:'';
const tapAttrs=h=>`data-habit="${esc(h.name)}" data-tag="${esc(h.tag)}" data-base="${h.total}" data-done="${h.days.has(now())}"`;
// Hábitos: al llegar a HABIT_GOAL se adoptan y se pueden quitar de la lista.
const HABIT_GOAL=100;
function habitBar(points){
    const n=Math.min(points,HABIT_GOAL);
    return `<span class="iv-hbar" role="progressbar" aria-label="Avance del hábito" aria-valuemin="0" aria-valuemax="${HABIT_GOAL}" aria-valuenow="${n}"><i style="width:${100*n/HABIT_GOAL}%"></i></span>
        <span class="iv-hmeta"><b>${n}/${HABIT_GOAL}</b></span>`;
}
function mountToday(summary){
    const box=$('iv-week');
    if(!box)return;
    if(summary.error){box.innerHTML=notice('No se pudieron consultar los hábitos.',btn('retry','Reintentar'));return;}
    const list=summary.list||[];
    box.innerHTML=`<div class="iv-line"><strong>Hábitos en construcción</strong>${btn('gotoHabits','Ver todos','iv-text')}</div>`+
        (list.length?`<div class="iv-orbs">${list.map(h=>{
            const p=habitPoints(h),level=1+Math.floor(p/HABIT_LEVEL),name=esc(titleOf(h.name));
            return `<button type="button" class="iv-orb" ${tapAttrs(h)} aria-label="${name}, nivel ${level}, ${p%HABIT_LEVEL} de ${HABIT_LEVEL}. Sumar un punto">
                <span class="iv-ring" style="--p:${100*(p%HABIT_LEVEL)/HABIT_LEVEL}%"><span>${habitImg(h)||name.charAt(0)}</span><b>${level}</b></span>
                <small>${name}</small></button>`;
        }).join('')}</div>`:muted('Aún no tienes hábitos.'));
}
actionMap.retry=()=>loadEspejoDelAlma();
actionMap.gotoHabits=()=>switchBottomTab('tracking');
const pendingDays=new Set();
// El primer punto del día también queda en el historial (habit_logs).
async function logDay(name,tag){
    const date=now(),id=JSON.stringify([name,date]);
    if(pendingDays.has(id))return;
    pendingDays.add(id);
    try{
        const {data,error}=await _supabase.from('habit_logs').select('id').eq('habit_name',name).eq('log_date',date);
        if(error)throw error;
        const r=data.length?await _supabase.from('habit_logs').update({is_completed:true}).eq('habit_name',name).eq('log_date',date):
            await _supabase.from('habit_logs').insert([{habit_name:name,project_tag:tag,log_date:date,is_completed:true}]);
        if(r.error)throw r.error;
        invalidateHabitsCache();
    }finally{pendingDays.delete(id);}
}
async function updateToday(){mountToday(await weekSummary())}
let habitTap=null;
document.addEventListener('click',e=>{
    const zone=e.target.closest?.('[data-habit]');
    if(!zone){habitTap=null;return}
    const {habit:name,tag,base,done}=zone.dataset,t=performance.now();
    const twice=e.detail===0||(habitTap?.name===name&&t-habitTap.at<=365);
    habitTap=twice?null:{name,at:t};
    if(!twice)return;
    try{saveHabit(name,{points:Math.min((meta(name).points??Number(base))+1,HABIT_GOAL)})}
    catch(err){return toast(err.message)}
    toast('+1');
    if(done!=='true')logDay(name,tag).catch(()=>toast('El punto se guardó, pero no el historial.'));
    if($('view-home').classList.contains('active'))updateToday();
    else renderHabits();
});
function dayAttr(h,date){
    const done=h.days.has(date);
    return `data-tag="${esc(h.tag)}" data-date="${date}" aria-pressed="${done}" aria-label="${esc(titleOf(h.name))}, ${date}, ${done?'hecho':'sin marcar'}" ${date>now()?'disabled':''}`;
}
function todayBtn(h){
    const done=h.days.has(now());
    return btn('mark',icon('check',15)+(done?'Hecho':'Hoy'),'iv-today-btn'+(done?' iv-done':''),h.name,dayAttr(h,now()));
}

function photos(rules,edit='',image=''){
    const tiles=[...rules];
    if(image&&!tiles.some(r=>r.image_filename===image))tiles.unshift({image_filename:image});
    if(!tiles.length&&!edit)return '';
    return `<div class="iv-photos">${tiles.map(r=>{
        const src='assets/images/'+encodeURIComponent(r.image_filename);
        return `<figure>${btn(edit?'photoEdit':'zoom',`<img src="${src}" alt="${esc(r.title||'Referencia')}" loading="lazy">`,'iv-photo',r.id||'',`aria-label="${edit?'Editar':'Ampliar'} imagen"`)}
        ${r.title?`<figcaption>${esc(r.title)}</figcaption>`:''}</figure>`;
    }).join('')}${edit?btn('photoNew',icon('photo')+'Imagen','iv-photo-add',edit):''}</div>`;
}
document.addEventListener('error',e=>{
    if(e.target.matches?.('.iv-photo img')){const b=e.target.parentNode;b.innerHTML=icon('photo')+'<span>Sin foto</span>';}
},true);
actionMap.zoom=(_,b)=>{
    const img=b.querySelector('img');
    if(img)sheet(img.alt,`<img class="iv-zoom" alt="${esc(img.alt)}" src="${esc(img.getAttribute('src'))}">`);
};
actionMap.photoNew=n=>{
    sheet('Añadir imagen',field('Archivo en assets/images','image','','referencia.jpg','required maxlength="220"')+
        field('Descripción','title','','','maxlength="150"'),async v=>{
        if(!v.image)throw Error('Escribe el nombre de la imagen.');
        checkImage(v.image);
        const sort=Object.values(_habitRulesById).filter(r=>r.habit_name===n).reduce((m,r)=>Math.max(m,r.sort_order||0),0)+1;
        const {error}=await _supabase.from('habit_rule_images').insert([{habit_name:n,image_filename:v.image,title:v.title,sort_order:sort}]);
        if(error)throw error;
        refreshActiveHabitsList();toast('Imagen añadida');
    });
};
actionMap.photoEdit=id=>{
    const r=_habitRulesById[id];
    if(!r)return;
    sheet('Imagen de referencia',field('Archivo en assets/images','image',r.image_filename,'','required maxlength="220"')+
        field('Descripción','title',r.title,'','maxlength="150"')+btn('removePhoto','Quitar imagen','iv-danger',id),async v=>{
        checkImage(v.image);
        const {error}=await _supabase.from('habit_rule_images').update({image_filename:v.image,title:v.title}).eq('id',id);
        if(error)throw error;
        refreshActiveHabitsList();
    });
};
actionMap.removePhoto=id=>{dialog.close();return deleteHabitRule(id)};
const selectedTag=()=>HABIT_CATEGORIES[document.querySelector('#view-tracking .camino-tab-active')?.dataset.subtab]?.tag;
const inCategories=()=>mode==='categories'&&$('view-tracking').classList.contains('active');
function habitCard(h){
    const img=habitImg(h),name=esc(titleOf(h.name));
    if(habitPoints(h)>=HABIT_GOAL)return `<article class="iv-card iv-habit iv-hcard">
        ${img?`<span class="iv-himg">${img}</span>`:''}<span class="iv-hbody"><span class="iv-htitle">${name}</span>${habitBar(HABIT_GOAL)}
        <span>✓ Ya es un hábito: se cumplió, lo adopté como parte de mí.</span>
        ${btn('adopted','Quitar de aquí','iv-accent',h.name)}</span>
    </article>`;
    return `<article class="iv-card iv-habit iv-hcard">
        <button type="button" class="iv-tap" ${tapAttrs(h)} aria-label="Sumar un punto a ${esc(titleOf(h.name))}">
        ${img?`<span class="iv-himg">${img}</span>`:''}<span class="iv-hbody"><span class="iv-htitle">${name}</span>${habitBar(habitPoints(h))}</span></button>
        ${mini('manage','dots','Opciones de '+titleOf(h.name),h.name)}
    </article>`;
}
function categoryCard(name,list,dates,logs,rules,tag,stats){
    const h={name,tag,rules,dates,...(stats||{month:0,total:0}),days:new Set(dates.filter(d=>d<=now()&&isHabitDoneOnDate(logs,name,d)))};
    h.count=h.days.size;
    list.insertAdjacentHTML('beforeend',`<li class="iv">${habitCard(h)}</li>`);
}
function renderHabits(){
    $('vida-habits').innerHTML=top('Nuevos hábitos',add('newHabit','Nuevo hábito'))+(items.length?
        `<div class="iv-stack">${items.map(habitCard).join('')}</div>`:
        notice('Crea tu primer hábito.',btn('newHabit','Crear hábito','iv-accent')))+status();
}
async function habits(){
    mode='practice';
    $('view-tracking').dataset.lifeMode=mode;
    $('vida-habits').innerHTML=muted('Consultando tu semana…');
    await refresh();
}
async function refresh(){
    const tab=$('view-tracking').classList.contains('active');
    if(!tab)return;
    const ticket=++sequence;
    try{
        const next=await fetchItems();
        if(ticket!==sequence)return;
        items=next;
        if(tab)renderHabits();
    }catch(e){
        if(tab)$('vida-habits').innerHTML=notice(e.message,btn('reloadHabits','Reintentar'));
    }
}
actionMap.hMode=id=>{mode=id;renderHabits()};
actionMap.reloadHabits=refresh;
async function nameTaken(name,except=''){
    const raw=await fetchHabitsRawData(week());
    if(!raw)throw Error('No se pudo comprobar el nombre. Revisa tu conexión.');
    return raw.allHabitsData.some(r=>r.habit_name!==except && titleOf(r.habit_name).toLowerCase()===titleOf(name).toLowerCase());
}
const saveHabit=(n,patch)=>store.save([{...meta(n),...patch}]);
function rerender(){
    if($('view-tracking').classList.contains('active'))renderHabits();
    if($('view-learn').classList.contains('active'))renderLearn();
    if($('view-home').classList.contains('active'))loadEspejoDelAlma();
}
actionMap.newHabit=()=>sheet('Nuevo hábito',field('¿Qué quieres practicar?','name','','Leer antes de dormir','maxlength="100" required'),async v=>{
    if(!v.name)throw Error('Escribe un nombre.');
    if(await nameTaken(v.name))throw Error('Ya existe ese hábito.');
    const {error}=await _supabase.from('habit_logs').insert([{habit_name:v.name,log_date:now(),is_completed:false,project_tag:'HABITOS'}]);
    if(error)throw error;
    refreshActiveHabitsList();toast('Hábito añadido');
},true);
actionMap.adopted=n=>{
    if(!confirm(`¿Quitar "${titleOf(n)}" de la lista? Su historial se conserva.`))return;
    saveHabit(n,{adopted:true});
    items=items.filter(h=>h.name!==n);
    renderHabits();
};
actionMap.manage=n=>{
    sheet(titleOf(n),`<div class="iv-tools">
        ${btn('habitImage',icon('photo')+'Imagen','',n)}
        ${btn('rename',icon('edit')+'Cambiar nombre','',n)}
        ${btn('deleteHabit','Eliminar con su historial','iv-danger',n)}</div>`);
};
actionMap.rename=n=>{dialog.close();return editHabit(n)};
actionMap.deleteHabit=n=>{dialog.close();return deleteHabit(n)};
actionMap.habitImage=n=>{
    const r=items.find(x=>x.name===n)?.rules[0];
    dialog.close();
    if(r)actionMap.photoEdit(r.id);else actionMap.photoNew(n);
};
function rename(old,name){
    const prev=store.get(hkey(old));if(!prev)return;
    store.save([{id:prev.id,deleted:true},{...prev,id:hkey(name)}]);
}
function forget(names){store.save(names.filter(n=>store.get(hkey(n))).map(n=>({id:hkey(n),deleted:true})))}
async function hasSavedHabits(tag){
    const list=await fetchItems();return list.some(h=>h.tag===tag&&!active(h.name));
}

// Las imágenes del hábito se conservan cuando deja de estar en práctica.
function checkImage(file){
    if(file&&/[\/\\:]/.test(file))throw Error('Escribe solo el nombre del archivo que está en assets/images.');
}
// Un punto por doble toque. El historial solo cambia por decisión del usuario.
const LEVEL_SIZE=HABIT_LEVEL;
const types={topic:'Tema',book:'Libro',skill:'Habilidad',idea:'Experiencia'};
const typeOf=p=>Object.hasOwn(types,p.type)?p.type:'topic';
const levelOf=p=>1+Math.floor(p.done/LEVEL_SIZE);
const points=p=>p.done===1?'1 punto':p.done+' puntos';
const position=p=>p.position??p.rev;
const projects=()=>store.all().filter(p=>p.id.startsWith('l:')).sort((a,b)=>position(b)-position(a)||a.id.localeCompare(b.id));
const entry=id=>id?.startsWith('l:')?store.get(id):null;
const liveTitle=p=>`Nivel ${levelOf(p)} · ${points(p)}`;
function normalized(p){
    // Se conservan los avances previos. El total de capítulos ya no limita el progreso.
    return {id:p.id,type:typeOf(p),title:p.title,step:p.step||'',link:safeUrl(p.link),done:p.done,
            state:p.state==='done'?'done':'now',position:position(p),finished:p.finished||null};
}
let lastTap=null;
function meter(p){
    const n=p.done%LEVEL_SIZE;
    return `<span class="iv-hbar" role="progressbar" aria-label="Avance al nivel ${levelOf(p)+1}" aria-valuemin="0" aria-valuemax="${LEVEL_SIZE}" aria-valuenow="${n}"><i style="width:${100*n/LEVEL_SIZE}%"></i></span>`;
}
function learningCard(p){
    const type=typeOf(p),title=esc(p.title),level=levelOf(p);
    const safe=safeUrl(p.link);
    return `<article class="iv-card iv-learn iv-${type}" data-topic="${esc(p.id)}">
        <div class="iv-line iv-topic-top">
          <div class="iv-item-head"><div class="iv-glyph" aria-label="${types[type]}" title="${types[type]}">${icon(type,20)}</div>
          <div><h3>${title}</h3>${p.step?`<p class="iv-note">${esc(p.step)}</p>`:''}</div></div>
          ${mini('editLearn','dots','Opciones de '+p.title,p.id)}
        </div>
        <button type="button" class="iv-score"
            aria-label="Sumar un punto a ${title}. ${liveTitle(p)}">${meter(p)}</button>
        <div class="iv-line iv-activity-foot">
          <div class="iv-points"><b>Nivel ${level}</b><span> · ${p.done%LEVEL_SIZE}/${LEVEL_SIZE}</span></div>
          <div class="iv-actions">
          ${safe?`<a class="iv-btn iv-icon" href="${esc(safe)}" rel="noopener noreferrer" target="_blank" aria-label="Abrir enlace de ${title}">${icon('arrow',15)}</a>`:''}
          ${btn('finish',icon('check',14)+'Terminar','iv-text',p.id,`aria-label="Terminar ${title}"`)}
          </div>
        </div>
    </article>`;
}
function archived(p){
    const date=p.finished?new Date(p.finished).toLocaleDateString('es-CO',{day:'numeric',month:'short',year:'numeric'}):'';
    return `<div class="iv-line iv-archived"><div><h3>${esc(p.title)}</h3>
        <span>${liveTitle(p)}${date?' · '+esc(date):''}</span></div>
        ${btn('restoreTopic','Retomar','iv-text',p.id,`aria-label="Retomar ${esc(p.title)}"`)}</div>`;
}
const root=$('vida-learn');
const cardFor=id=>[...root.querySelectorAll('[data-topic]')].find(el=>el.dataset.topic===id);
function renderLearn(){
    const list=projects(),live=list.filter(p=>p.state!=='done');
    const done=list.filter(p=>p.state==='done').sort((a,b)=>(b.finished||b.rev)-(a.finished||a.rev));
    const opened=root.querySelector('.iv-history')?.open;
    lastTap=null;
    root.innerHTML=top('Aprender',btn('newLearn',icon('plus',15)+'Nuevo tema','iv-add'))+
        `<div class="iv-line iv-learn-heading"><h3>En curso${live.length?` <span>· ${live.length}</span>`:''}</h3>
         ${live.length?'<span>Doble toque para sumar</span>':''}</div>`+
        (live.length?`<div class="iv-stack">${live.map(learningCard).join('')}</div>`:
            notice('¿Qué te gustaría aprender? Empieza con un libro, una habilidad o un tema que te dé curiosidad.',btn('newLearn','Añadir un tema','iv-accent')))+
        (done.length?`<details class="iv-complete iv-history" ${opened?'open':''}>
            <summary>Historial · ${done.length}</summary>${done.map(archived).join('')}</details>`:'')+status();
}
async function learn(){await store.ready;renderLearn()}
document.addEventListener('click',e=>{
    if(e.target.closest('.bottom-nav,.header-actions,.logo')){
        lastTap=null;
        if($('iv-toast'))$('iv-toast').hidden=true;
    }
},true);
function reveal(id){
    const card=cardFor(id);
    if(!card)return;
    card.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    card.classList.add('iv-highlight');
    setTimeout(()=>card.classList.remove('iv-highlight'),1400);
}
function saveTopic(values,p){
    const id=p?.id||'l:'+uid();
    const data=p?normalized(p):{id,done:0,position:Date.now(),state:'now'};
    store.save([{...data,...values}]);
    
    renderLearn();
    return id;
}
function learnForm(p){
    const existing=!!p;
    sheet(existing?'Editar tema':'Nuevo tema',
        field('¿Qué quieres aprender?','title',p?.title,'Un libro, una habilidad, un tema…','required maxlength="160"')+
        select('Tipo','type',types,existing?typeOf(p):'topic')+
        field('Siguiente paso (opcional)','step',p?.step,'Leer unas páginas antes de dormir','maxlength="400"')+
        `<details class="iv-extra" ${p?.link?'open':''}><summary>Enlace opcional</summary>${field('Dirección web','link',p?.link,'https://…','type="url" maxlength="1200"')}</details>`+
        (existing?`<div class="iv-line iv-correction"><span>${points(p)}</span><div class="iv-actions">
          ${btn('undoStep','− 1','',p.id,`aria-label="Restar un punto" ${p.done?'':'disabled'}`)}
          ${btn('addStep','+ 1','',p.id,'aria-label="Sumar un punto"')}</div></div>`:
        muted('Cada doble toque suma un punto. Con 30 puntos subes de nivel. Tú eliges cuándo terminar.')),values=>{
        if(!values.title)throw Error('Escribe un título.');
        if(values.link&&!safeUrl(values.link))throw Error('Revisa el enlace. Debe empezar por https:// o http://.');
        const live=existing?entry(p.id):null;
        if(existing&&(!live||live.state==='done'))throw Error('El tema ya no está activo.');
        if(live){
            const delta=Number(dialog.querySelector('.iv-correction').dataset.delta||0);
            values.done=Math.max(0,live.done+delta);
        }
        const id=saveTopic(values,live);
        if(!existing)requestAnimationFrame(()=>reveal(id));
    },existing?'Guardar cambios':'Añadir tema');
}
actionMap.newLearn=()=>learnForm();
actionMap.editLearn=id=>{const p=entry(id);if(p)learnForm(p)};
function vote(id){
    const p=entry(id);
    if(!p||p.state==='done')return;
    const next={...normalized(p),done:p.done+1};
    store.save([next]);
    const card=cardFor(id);
    if(card){
        const button=card.querySelector('.iv-score');
        button.innerHTML=meter(next);
        button.setAttribute('aria-label','Sumar un punto a '+next.title+'. '+liveTitle(next));
        card.querySelector('.iv-points b').textContent='Nivel '+levelOf(next);
        card.querySelector('.iv-points span').textContent=' · '+points(next);
        card.classList.remove('iv-bump');
        void card.offsetWidth;
        card.classList.add('iv-bump');
        clearTimeout(card.flashTimer);
        card.flashTimer=setTimeout(()=>card.classList.remove('iv-bump'),550);
    }
    toast(levelOf(next)>levelOf(p)?'¡Subiste al nivel '+levelOf(next)+'!':'+1 · '+next.title);
    clearTimeout(timer);
    timer=setTimeout(()=>{if($('iv-toast'))$('iv-toast').hidden=true},1250);
}
function adjust(id,delta){
    const p=entry(id);
    if(!p)return;
    const box=dialog.querySelector('.iv-correction');
    const n=Math.max(0,p.done+Number(box.dataset.delta||0)+delta);
    box.dataset.delta=n-p.done;
    box.querySelector('span').textContent=points({done:n});
    box.querySelector('[data-iv="undoStep"]').disabled=!n;
}
actionMap.addStep=id=>adjust(id,1);
actionMap.undoStep=id=>adjust(id,-1);
root.addEventListener('click',e=>{
    const card=e.target.closest('[data-topic]');
    const control=e.target.closest('button,a,summary');
    if(!card||(control&&!control.classList.contains('iv-score'))){lastTap=null;return}
    const id=card.dataset.topic;
    const t=performance.now();
    const keyboard=e.detail===0&&control?.classList.contains('iv-score');
    const twice=lastTap?.id===id&&t-lastTap.at<=365&&Math.hypot(e.clientX-lastTap.x,e.clientY-lastTap.y)<=42;
    if(keyboard||twice){
        lastTap=null;
        try{vote(id)}catch(err){alertError(err)}
    }else lastTap={id,at:t,x:e.clientX,y:e.clientY};
});
root.addEventListener('pointercancel',()=>{lastTap=null});
root.addEventListener('contextmenu',()=>{lastTap=null});
let finishedAt=-Infinity;
actionMap.finish=id=>{
    // El segundo toque no debe archivar el tema que acaba de ocupar el mismo lugar.
    if(performance.now()-finishedAt<380)return;
    const p=entry(id);if(!p||p.state==='done')return;
    store.save([{...normalized(p),state:'done',finished:Date.now()}]);
    finishedAt=performance.now();renderLearn();toast('Guardado en el historial');
};
actionMap.restoreTopic=id=>{
    const p=entry(id);if(p?.state!=='done')return;
    store.save([{...normalized(p),state:'now',finished:null}]);
    renderLearn();reveal(id);toast('Tema retomado');
};


async function backupDialog(){
    await store.ready;
    sheet('Mis datos',status()+muted('Incluye tus objetivos, hábitos en pausa y dominados, aprendizajes e historial de temas. El calendario de hábitos y los tableros se exportan por separado.')+
        btn('exportBackup','Descargar copia JSON','iv-accent')+
        '<label>Restaurar desde una copia<input type="file" accept=".json" name="file" required></label>'+
        muted('Se añaden los elementos que faltan y se conservan los cambios más recientes.'),async v=>{
        const json=JSON.parse(await v.file.text());
        const data=json.tablas?.iki_vida||json.items;
        if(json.app!=='IKILIFE'||!Array.isArray(data)||!data.every(r=>store.valid(r)&&!r.deleted&&Number.isSafeInteger(r.rev)))throw Error('La copia no es válida.');
        const edits=data.filter(x=>store.isNewer(x));
        if(edits.length&&confirm('¿Incorporar '+edits.length+' elementos a este perfil?')){
            store.save(edits);rerender();toast('Datos restaurados');
        }else if(!edits.length)toast('Esta copia no tiene cambios nuevos.');
    },'Restaurar copia');
}
actionMap.exportBackup=()=>descargarArchivo(JSON.stringify({app:'IKILIFE',items:store.all()},null,2),'IKI-Vida-'+now()+'.json','application/json');
window.addEventListener('iki-vida-change',()=>{rerender();refresh()});
window.addEventListener('iki-vida-user',()=>{
    dialog.close();items=[];mode='practice';lastTap=null;
    $('vida-habits').replaceChildren();$('vida-learn').replaceChildren();
    switchBottomTab('home');
});
window.IkiVida={learn,habits,active,inCategories,weekSummary,mountToday,refresh,categoryCard,
    rename,forget,nameTaken,hasSavedHabits,backup:()=>store.all(),backupDialog};
})();

