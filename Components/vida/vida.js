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
 course:'m2 9 10-5 10 5-10 5Zm4 3v5q6 5 12 0v-5m4-3v7',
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
const options={active:'En práctica',paused:'En pausa',manual:'Al manual'};
const hkey=n=>'h:'+n;
const meta=n=>store.get(hkey(n)) || {id:hkey(n),state:'active',goal:7};
const active=n=>meta(n).state==='active';
const goal=n=>Math.min(7,Math.max(1,parseInt(meta(n).goal,10)||7));
let mode='practice',openToday=false,items=[],learnMode='list',filter='',sequence=0;
const cats=()=>Object.fromEntries(Object.values(HABIT_CATEGORIES).map(c=>[c.tag,c.label.toLowerCase().replace(/^./,x=>x.toUpperCase())]));
function week(){
    const d=new Date(); d.setHours(12,0,0,0); d.setDate(d.getDate()-((d.getDay()+6)%7));
    return Array.from({length:7},()=>{const day=formatDateLocal(d);d.setDate(d.getDate()+1);return day;});
}
function summarize(logs,dates=week()){
    const categories=cats(),byName=new Map(),today=now();
    for(const row of logs){
        const name=row.habit_name,tag=resolveHabitTag(name,row.project_tag);
        if(!name || !Object.hasOwn(categories,tag))continue;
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
    const list=summarize(raw.allHabitsData,dates);
    for(const h of list)h.rules=raw.ruleImages.filter(r=>r.habit_name===h.name);
    _habitRulesById=Object.fromEntries(raw.ruleImages.map(r=>[r.id,r]));
    return list;
}
async function weekSummary(){
    await store.ready;
    const raw=await fetchHabitsRawData(week());
    if(!raw)return {pct:0,error:true};
    const list=summarize(raw.allHabitsData).filter(h=>active(h.name));
    const total=list.reduce((n,h)=>n+goal(h.name),0);
    const done=list.reduce((n,h)=>n+Math.min(h.count,goal(h.name)),0);
    return {list,total,done,pct:total?Math.round(100*done/total):0};
}
function mountToday(summary){
    const bar=$('iv-week'),box=$('iv-today');
    if(!summary.total){
        bar.remove();
        if(summary.error){box.hidden=false;box.innerHTML=notice('No se pudieron consultar los hábitos.',btn('retry','Reintentar'));}
        return;
    }
    function show(){bar.setAttribute('aria-expanded',String(openToday));box.hidden=!openToday;}
    bar.onclick=()=>{
        openToday=!openToday;show();
        if(openToday&&box.getBoundingClientRect().bottom>innerHeight-80)
            bar.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
    };
    show();
    box.innerHTML=`<div class="iv-line"><strong>Hoy</strong>${btn('gotoHabits','Ver hábitos '+icon('arrow',14),'iv-text')}</div>`+
        summary.list.map(h=>`<div class="iv-line"><span>${esc(titleOf(h.name))} <small>${h.count}/${goal(h.name)}</small></span>${todayBtn(h)}</div>`).join('');
}
actionMap.retry=()=>loadEspejoDelAlma();
actionMap.gotoHabits=()=>switchBottomTab('tracking');
const pendingDays=new Set();
async function mark(name,button){
    if(!active(name))return;
    const date=button.dataset.date,tag=button.dataset.tag,done=button.getAttribute('aria-pressed')==='true';
    if(date>now()||!week().includes(date))return;
    const id=JSON.stringify([name,date]);
    if(pendingDays.has(id))return;
    pendingDays.add(id);
    button.disabled=true;
    try{
        const {data,error}=await _supabase.from('habit_logs').select('id').eq('habit_name',name).eq('log_date',date);
        if(error)throw error;
        const r=data.length?await _supabase.from('habit_logs').update({is_completed:!done}).eq('habit_name',name).eq('log_date',date):
            await _supabase.from('habit_logs').insert([{habit_name:name,project_tag:tag,log_date:date,is_completed:true}]);
        if(r.error)throw r.error;
        button.setAttribute('aria-pressed',String(!done));
        button.classList.toggle('iv-done',!done);
        if(button.classList.contains('iv-today-btn'))button.innerHTML=icon('check',15)+(done?'Hoy':'Hecho');
        invalidateHabitsCache();
        await refresh();
        if($('view-home').classList.contains('active'))await updateToday();
    }finally{button.disabled=false;pendingDays.delete(id);}
}
async function updateToday(){
    const summary=await weekSummary(),bar=$('iv-week');
    if(!bar||!summary.total)return loadEspejoDelAlma();
    bar.querySelector('.espejo-habitos-count-done').textContent=summary.done;
    bar.querySelector('.espejo-ring-pct').textContent=summary.pct+'%';
    bar.querySelector('.espejo-bar-fill').style.width=summary.pct+'%';
    bar.querySelector('.espejo-ring-fill').setAttribute('stroke-dashoffset',2*Math.PI*32*(1-summary.pct/100));
    mountToday(summary);
}
actionMap.mark=mark;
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
function habitCard(h,editor=false){
    const target=goal(h.name),name=esc(titleOf(h.name)),paused=meta(h.name).state==='paused';
    const days=h.dates.map((date,i)=>btn('mark',['L','M','X','J','V','S','D'][i],
        'iv-day'+(date===now()?' iv-current':'')+(h.days.has(date)?' iv-done':''),h.name,dayAttr(h,date))).join('');
    return `<article class="iv-card iv-habit">
        <div class="iv-line"><div><span class="iv-kicker">${esc(cats()[h.tag])}</span>
        <h3>${name}</h3></div><div class="iv-actions">
        ${paused?btn('resume','Retomar','iv-accent',h.name):todayBtn(h)}
        ${mini('manage','dots','Opciones de '+titleOf(h.name),h.name)}</div></div>
        ${photos(h.rules,editor?h.name:'')}
        ${paused?'':`<div class="iv-days">${days}</div>`}
        <div class="iv-line iv-foot"><span><b>${h.count}/${target}</b> esta semana</span>
          <span>${h.month} este mes · ${h.total} total</span></div>
    </article>`;
}
function categoryCard(name,list,dates,logs,rules,tag,stats){
    const h={name,tag,rules,dates,...(stats||{month:0,total:0}),days:new Set(dates.filter(d=>d<=now()&&isHabitDoneOnDate(logs,name,d)))};
    h.count=h.days.size;
    list.insertAdjacentHTML('beforeend',`<li class="iv">${habitCard(h,true)}</li>`);
}
function renderHabits(){
    const section=$('vida-habits');
    $('view-tracking').dataset.lifeMode=mode;
    const list=items.filter(h=>meta(h.name).state===(mode==='paused'?'paused':'active'));
    const header=top('En construcción',(mode==='categories'?mini('batch','settings','Organizar hábitos'):'')+add('newHabit','Nuevo hábito'))+
        tabs('hMode',{practice:'En práctica',paused:'En pausa',categories:'Categorías'},mode);
    if(mode==='categories'){
        section.innerHTML=header;
        const current=document.querySelector('#view-tracking .camino-tab-active[data-subtab]')||document.querySelector('#view-tracking [data-subtab]');
        if(current)switchTrackingTab(current.dataset.subtab,current);
        return;
    }
    const count=list.filter(h=>h.count>=goal(h.name)).length;
    section.innerHTML=header+(list.length?`<div class="iv-line iv-caption"><span>${mode==='paused'?'Sin seguimiento diario':`${count} de ${list.length} ${list.length===1?'meta semanal':'metas semanales'}`}</span>${btn('batch','Organizar','iv-text')}</div>
        <div class="iv-stack">${list.map(h=>habitCard(h)).join('')}</div>`:
        notice(mode==='paused'?'Aquí podrás retomar los hábitos que pongas en pausa.':'Elige algo que te gustaría practicar esta semana.',mode==='practice'?btn('newHabit','Crear hábito','iv-accent'):''))+status();
}
async function habits(){
    mode='practice';
    $('view-tracking').dataset.lifeMode=mode;
    $('vida-habits').innerHTML=muted('Consultando tu semana…');
    await refresh();
}
async function refresh(){
    const tab=$('view-tracking').classList.contains('active'),manual=$('view-manual').classList.contains('active');
    if(!tab&&!manual)return;
    const ticket=++sequence;
    try{
        const next=await fetchItems();
        if(ticket!==sequence)return;
        items=next;
        if(tab)renderHabits();
        if(manual)renderManual();
    }catch(e){
        if(manual)renderManual(true);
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
    if($('view-manual').classList.contains('active'))renderManual();
    if($('view-movies').classList.contains('active'))renderLearn();
    if($('view-home').classList.contains('active'))loadEspejoDelAlma();
}
actionMap.batch=()=>{
    if(!items.length)return toast('Añade primero un hábito.');
    const list=items.filter(h=>meta(h.name).state!=='manual');
    if(!list.length)return toast('Tus hábitos dominados están en Manual.');
    sheet('Organizar hábitos',muted('Pasa al manual lo que ya dominas. Puedes recuperar cualquier hábito con su historial.')+
        list.map((h,i)=>`<div class="iv-select-row">${select(titleOf(h.name),'h'+i,options,meta(h.name).state)}</div>`).join(''),v=>{
        store.save(list.flatMap((h,i)=>v['h'+i]===meta(h.name).state?[]:[{...meta(h.name),state:v['h'+i],tag:h.tag}]));
        rerender();toast('Seguimiento actualizado');
    },'Guardar cambios');
};
actionMap.newHabit=()=>sheet('Nuevo hábito',field('¿Qué quieres practicar?','name','','Leer antes de dormir','maxlength="100" required')+
    select('Categoría','tag',cats(),inCategories()?selectedTag():'')+goalSelect(3),async v=>{
    if(!v.name||!v.tag)throw Error('Elige un nombre y una categoría.');
    if(await nameTaken(v.name))throw Error('Ya existe ese hábito. Revisa también En pausa y Manual.');
    const {error}=await _supabase.from('habit_logs').insert([{habit_name:v.name,log_date:now(),is_completed:false,project_tag:v.tag}]);
    if(error)throw error;
    saveHabit(v.name,{state:'active',goal:Number(v.goal),tag:v.tag});
    if(!inCategories()||selectedTag()!==v.tag)mode='practice';
    refreshActiveHabitsList();toast('Hábito añadido');
});
actionMap.manage=async n=>{
    const h=items.find(h=>h.name===n);
    const paused=meta(n).state==='paused';
    sheet(titleOf(n),goalSelect(goal(n))+
        `<div class="iv-tools">
        ${btn('master',icon('bookmark')+'Ya lo domino · Pasar al manual','iv-accent',n)}
        ${btn(paused?'resume':'pause',icon(paused?'play':'pause')+(paused?'Retomar seguimiento':'Poner en pausa'),'',n)}
        ${h&&!paused?btn('editPhotos',icon('photo')+'Imágenes y referencias','',n):''}
        ${btn('rename',icon('edit')+'Cambiar nombre','',n)}
        ${btn('deleteHabit','Eliminar con su historial','iv-danger',n)}</div>`,v=>{
        saveHabit(n,{goal:Number(v.goal)});rerender();toast('Meta semanal actualizada');
    },'Guardar objetivo');
};
actionMap.rename=n=>{dialog.close();return editHabit(n)};
actionMap.deleteHabit=n=>{dialog.close();return deleteHabit(n)};
actionMap.editPhotos=n=>{
    const h=items.find(x=>x.name===n);
    if(h)sheet('Imágenes y referencias',photos(h.rules,n)+muted('Toca una imagen para editarla.'));
};
for(const [act,state] of [['pause','paused'],['resume','active']])actionMap[act]=n=>{
    saveHabit(n,{state});dialog.close();rerender();toast(state==='active'?'De vuelta en Hábitos':'En pausa. Tu historial se conserva.');
};
function rename(old,name){
    const prev=store.get(hkey(old));if(!prev)return;
    store.save([{id:prev.id,deleted:true},{...prev,id:hkey(name)}]);
}
function forget(names){store.save(names.filter(n=>store.get(hkey(n))).map(n=>({id:hkey(n),deleted:true})))}
async function hasSavedHabits(tag){
    const list=await fetchItems();return list.some(h=>h.tag===tag&&!active(h.name));
}

// Manual. Las referencias vinculadas no duplican las imágenes ni el historial.
function checkImage(file){
    if(file&&/[\/\\:]/.test(file))throw Error('Escribe solo el nombre del archivo que está en assets/images.');
}
function manual(){
    const open=()=>{
        filter='';
        openHeaderView('view-manual',async()=>{
            await store.ready;
            renderManual();
            await refresh();
        });
    };
    if(typeof window.requireAuth==='function')return window.requireAuth(open);
    toast('No se pudo verificar el acceso. Recarga la página.');
}
function references(){
    return store.all().filter(r=>r.id.startsWith('r:')||r.state==='manual').map(r=>{
        const name=r.id.startsWith('h:')?r.id.slice(2):'';
        const h=name?items.find(x=>x.name===name):null;
        return {...r,title:r.title||titleOf(name),name,h,group:r.group||cats()[h?.tag||r.tag]||'Personal'};
    }).sort((a,b)=>b.rev-a.rev);
}
function renderManual(unavailable=false){
    const all=references();
    const groups=[...new Set(all.map(r=>r.group))];
    if(!groups.includes(filter))filter='';
    const visible=all.filter(r=>!filter||r.group===filter);
    const chips=groups.length>1?`<div class="iv-filters">${['',...groups].map(g=>btn('refFilter',esc(g||'Todo'),g===filter?'iv-selected':'',g)).join('')}</div>`:'';
    $('vida-manual').innerHTML=top('Manual de vida',add('newRef','Nueva referencia'),mini('back','back','Volver'))+
        `<div class="iv-line iv-caption"><span>${all.length===1?'1 referencia':all.length+' referencias'}</span>${btn('boards','Mis tableros '+icon('arrow',15),'iv-text')}</div>`+chips+
        (unavailable?notice('No se cargaron las fotos del historial.',btn('reloadHabits','Reintentar')):'')+
        `<div class="iv-stack">${visible.map(r=>`<article class="iv-card iv-ref">
            <div class="iv-line"><div><span class="iv-kicker">${esc(r.group)}</span><h3>${esc(r.title)}</h3></div>
            ${mini('editRef','edit','Editar '+r.title,r.id)}</div>
            ${photos(r.h?.rules||[],'',r.image)}
            ${r.frequency?`<p class="iv-rule">${icon('calendar',15)}<span>${esc(r.frequency)}</span></p>`:''}
            ${r.product?`<p class="iv-product">${esc(r.product)}</p>`:''}
            ${r.note?`<p class="iv-note">${esc(r.note)}</p>`:''}
            ${!r.note&&!r.product&&!r.frequency?btn('editRef','Añadir mis preferencias','iv-text',r.id):''}
            ${r.name?`<div class="iv-line iv-foot"><span>${r.h?(r.h.total===1?'1 día registrado':r.h.total+' días registrados'):'Hábito dominado'}</span>
                ${r.h?btn('resume','Volver a practicar','iv-text',r.name):''}</div>`:''}
        </article>`).join('')}</div>`+
        (!all.length?notice('Guarda aquí lo que te funciona, como el largo de tu barba o el champú que prefieres.',btn('newRef','Crear mi primera referencia','iv-accent')):'')+status();
}
actionMap.refFilter=value=>{filter=value;renderManual()};
actionMap.back=()=>closeHeaderView('view-manual');
actionMap.boards=()=>openMetasBoard();
actionMap.master=n=>{
    dialog.close();
    const target=Number(dialog.querySelector('[name=goal]')?.value)||goal(n);
    const edit=()=>refForm({...meta(n),goal:target,tag:items.find(h=>h.name===n)?.tag},n);
    if(window.requireAuth)window.requireAuth(edit);else toast('Recarga la página para verificar el acceso.');
};
function refForm(r,name=''){
    const linked=!!name;
    const title=r.title||(name?titleOf(name):'');
    sheet(linked?'Mi referencia':r.title?'Editar referencia':'Nueva referencia',
        field('Título','title',title,'Mi barba','maxlength="120" required')+
        field('Categoría','group',r.group||cats()[r.tag]||'','Cuidado personal','maxlength="45"')+
        field('Mi pauta','frequency',r.frequency,'Me gusta con cuatro días de crecimiento','maxlength="200"')+
        field('Producto o herramienta','product',r.product,'Nombre, marca o referencia','maxlength="200"')+
        area('Lo que me funciona','note',r.note,'Qué quiero recordar la próxima vez…')+
        field('Imagen opcional en assets/images','image',r.image,'barba.jpg','maxlength="190"')+
        (linked?muted('Se conservan tus fotos y tus registros. Queda fuera del conteo semanal.'):
        r.title?btn('deleteRef','Eliminar referencia','iv-danger',r.id):''),v=>{
            if(!v.title)throw Error('Escribe un título.');
            checkImage(v.image);
            store.save([{...r,...v,state:linked?'manual':'reference'}]);
            filter='';rerender();toast('Guardado en Manual de vida');
        },linked?'Guardar en el manual':'Guardar');
}
actionMap.newRef=()=>refForm({id:'r:'+uid()});
actionMap.editRef=id=>refForm(store.get(id),id.startsWith('h:')?id.slice(2):'');
actionMap.deleteRef=id=>{
    if(confirm('¿Eliminar esta referencia del manual?')){
        store.save([{id,deleted:true}]);dialog.close();renderManual();
    }
};

// Aprender. Las ideas se eligen en el dispositivo según el tiempo y la lista actual.
const types={course:'Curso',book:'Libro',skill:'Habilidad',idea:'Experiencia'};
const units={course:['lección','lecciones'],book:['capítulo','capítulos'],skill:['práctica','prácticas'],idea:['paso','pasos']};
const states={now:'En curso',next:'Después',done:'Terminados'};
const projects=()=>store.all().filter(r=>r.id.startsWith('l:')).sort((a,b)=>b.rev-a.rev);
function learnCard(p){
    const unit=units[p.type]||units.idea,pct=Math.round(p.done*100/p.total);
    const link=safeUrl(p.link);
    const action=p.courseId?btn('openCourse',icon('play',14)+'Abrir curso','iv-text',p.courseId):
        link?`<a class="iv-btn iv-text" href="${esc(link)}" target="_blank" rel="noreferrer">Abrir recurso ${icon('arrow',14)}</a>`:'';
    return `<article class="iv-card iv-learn iv-${esc(p.type)}">
        <div class="iv-line"><div class="iv-item-head">
            <div class="iv-glyph">${icon(p.type,21)}</div>
            <div><span class="iv-kicker">${esc(types[p.type])}</span><h3>${esc(p.title)}</h3></div>
        </div>${mini('editLearn','dots','Editar '+p.title,p.id)}</div>
        ${p.step&&p.state!=='done'?`<p class="iv-note">${esc(p.step)}</p>`:''}
        ${p.state!=='next'?`<div class="iv-progress"><div class="iv-line"><span>${esc(p.done)} de ${esc(p.total)} ${unit[p.total===1?0:1]}</span><b>${pct}%</b></div><progress max="${esc(p.total)}" value="${esc(p.done)}" aria-label="Progreso de ${esc(p.title)}"></progress></div>`:''}
        <div class="iv-line iv-foot">${action||'<span></span>'}
        ${p.state==='now'?btn('advance',p.done+1>=p.total?icon('check',15)+'Terminar':icon('plus',15)+'1 '+unit[0],'iv-accent',p.id):
        btn(p.state==='next'?'begin':'undoStep',p.state==='next'?'Empezar '+icon('arrow',15):'Reabrir','iv-text',p.id)}</div>
    </article>`;
}
let minutes='15',ideaIndex=0;
const ideas=[
    ['15','Practica una conversación','Piensa en una situación reciente. Escribe dos maneras de iniciar una conversación y una pregunta que harías con curiosidad.','skill'],
    ['15','Ensaya una historia en inglés','Graba un minuto contando algo que te pasó ayer. Escúchalo y vuelve a intentarlo con una frase nueva.','skill'],
    ['15','Lee y pon algo en práctica','Lee cinco páginas. Elige una idea que puedas probar hoy y anota cómo lo harás.','book'],
    ['5','Mira tu día con otros ojos','Haz una foto de algo cotidiano desde tres ángulos. Quédate con el que mejor cuenta la historia.','idea'],
    ['5','Pon a prueba lo que aprendiste','Sin abrir tus apuntes, explica la última lección con tus propias palabras. Después comprueba qué te faltó.','skill'],
    ['5','Aprende una expresión','Elige una frase que uses a diario, busca cómo se dice en inglés y úsala en dos situaciones distintas.','skill'],
    ['30','Crea una pequeña mejora','Escoge una tarea repetitiva de soporte, dibuja los pasos y escribe una función que te ahorre uno. Pruébala con datos de ejemplo.','skill'],
    ['30','Descubre una calle de Medellín','Elige una zona que conozcas poco. Haz un recorrido corto de día y anota un lugar al que quieras volver.','idea'],
    ['30','Estudia una escena de cine','Vuelve a ver una escena que te guste sin sonido. Fíjate en los encuadres, luego activa el audio y compara.','idea']
];
function suggestions(){
    const list=projects(),names=new Set(list.map(x=>x.title.toLowerCase()));
    const own=list.filter(x=>x.state!=='done').map(p=>({id:p.id,type:p.type,title:p.title,
        step:p.step||`Dedica ${minutes} minutos a ${p.type==='book'?'leer':'practicar'} y anota una idea para la próxima vez.`}));
    const picks=ideas.filter(([t,title])=>t===minutes&&!names.has(title.toLowerCase())).map(([,title,step,type])=>({title,step,type}));
    const sequence=[];
    for(let i=0;i<Math.max(own.length,picks.length);i++){
        if(picks[i])sequence.push(picks[i]);
        if(own[i])sequence.push(own[i]);
    }
    return sequence;
}
function ideaPanel(){
    const options=suggestions(),p=options[ideaIndex%options.length];
    return `<div class="iv-line iv-caption"><span>Tiempo disponible</span><div class="iv-actions">${['5','15','30'].map(t=>btn('minutes',t+' min',t===minutes?'iv-selected':'',t)).join('')}</div></div>`+
    (p?`<article class="iv-card iv-idea-panel"><div class="iv-kicker">${icon('idea')} ${p.id?'De tu lista':'Para probar hoy'}</div>
    <h3>${esc(p.title)}</h3><p class="iv-note">${esc(p.step)}</p><div class="iv-line">
    ${btn('another',icon('cycle',15)+'Otra idea','iv-text','',options.length<2?'disabled':'')}
    ${btn('useIdea',p.id?'Ver en Mi lista':'Añadir a Mi lista','iv-accent')}</div></article>`:notice('Ya guardaste estas ideas. Prueba otra duración.'));
}
function renderLearn(){
    const list=projects();
    $('movies-root').hidden=learnMode!=='library';
    const menu=top('Aprender',add('newLearn','Añadir a Mi lista'))+tabs('lMode',{list:'Mi lista',ideas:'Ideas',library:'Cursos'},learnMode);
    const groups=Object.entries(states).map(([s,label])=>{
        const subset=list.filter(p=>p.state===s);
        if(!subset.length)return '';
        const body=`<div class="iv-stack">${subset.map(learnCard).join('')}</div>`;
        return s==='done'?`<details class="iv-complete"><summary>Terminados · ${subset.length}</summary>${body}</details>`:
            `<p class="iv-caption">${label} · ${subset.length}</p>${body}`;
    }).join('');
    $('vida-learn').innerHTML=menu+(learnMode==='ideas'?ideaPanel():learnMode==='library'?'':(groups||
        notice('Un curso que quieres terminar, un libro pendiente o algo que te gustaría probar.',btn('newLearn','Crear mi lista','iv-accent')))+status());
    if(learnMode==='library')loadCourses();
}
async function learn(){await store.ready;learnMode='list';renderLearn()}
actionMap.lMode=id=>{learnMode=id;ideaIndex=0;renderLearn()};
actionMap.minutes=t=>{minutes=t;ideaIndex=0;renderLearn()};
actionMap.another=()=>{ideaIndex++;renderLearn()};
actionMap.useIdea=()=>{
    const list=suggestions(),p=list[ideaIndex%list.length];
    if(!p)return;
    if(p.id){learnMode='list';renderLearn();document.querySelector('.iv-learn [data-id="'+CSS.escape(p.id)+'"]')?.closest('article')?.scrollIntoView({block:'center'});}
    else learnForm({...p,total:1,state:'next'});
};

function learnForm(p={}){
    const existing=!!p.id;
    const type=p.type||'course';
    sheet(existing?'Editar aprendizaje':'Quiero aprender',
        field('Título','title',p.title,'Terminar mi curso de seducción','required maxlength="160"')+
        `<div class="iv-duo">${select('Tipo','type',types,type)}${select('Estado','state',{...states,done:'Terminado'},p.state||'now')}</div>`+
        field('Siguiente paso','step',p.step,'Ver la lección sobre la primera cita','maxlength="400"')+
        `<div class="iv-duo">${field('Completados','done',p.done||0,'','type="number" required min="0" max="99999"') }
        ${field('Total de '+units[type][1],'total',p.total||1,'','type="number" required min="1" max="99999"')}</div>`+
        (p.courseId?muted('Vinculado a Mis cursos.'):field('Enlace opcional','link',p.link,'https://…','type="url" maxlength="1200"'))+
        (existing?btn('removeLearn','Quitar de Mi lista','iv-danger',p.id):''),v=>{
        if(!v.title)throw Error('Escribe el título.');
        if(v.link&&!safeUrl(v.link))throw Error('Utiliza un enlace web válido.');
        const total=Number(v.total),done=v.state==='done'?total:Number(v.done);
        if(done>total)throw Error('El avance no puede superar el total.');
        const state=done===total?'done':v.state;
        store.save([{...p,...v,id:p.id||'l:'+uid(),done,total,state}]);
        learnMode='list';renderLearn();toast(state==='done'?'Guardado en Terminados':'Guardado en Mi lista');
    });
    const f=dialog.querySelector('form');
    f.elements.type.onchange=()=>{f.elements.total.parentNode.firstChild.textContent='Total de '+units[f.elements.type.value][1]};
    f.elements.state.onchange=()=>{
        if(f.elements.state.value==='done')f.elements.done.value=f.elements.total.value;
        else if(f.elements.total.value===f.elements.done.value)f.elements.done.value=Math.max(0,+f.elements.total.value-1);
    };
}
actionMap.newLearn=()=>learnForm();
actionMap.editLearn=id=>learnForm(store.get(id));
actionMap.removeLearn=id=>{
    if(confirm('¿Quitar este elemento de Mi lista? El recurso original se conserva.')){
        store.save([{id,deleted:true}]);dialog.close();renderLearn();
    }
};
function updateProgress(id,delta){
    const p=store.get(id);if(!p)return;
    const done=Math.max(0,Math.min(p.total,p.done+delta));
    store.save([{...p,state:done===p.total?'done':'now',done}]);renderLearn();
    if(done===p.total)toast('¡Lo terminaste! Lo encuentras en Terminados.');
}
actionMap.begin=id=>updateProgress(id,0);
actionMap.advance=id=>updateProgress(id,1);
actionMap.undoStep=id=>updateProgress(id,-1);
const hasCourse=id=>projects().some(p=>p.courseId===String(id));
function addCourse(course,count){
    if(hasCourse(course.id)){learnMode='list';renderLearn();return;}
    learnForm({type:'course',title:course.title,courseId:String(course.id),total:count});
}
actionMap.openCourse=async id=>{
    if(!await openIkiCourse(id))toast('No se pudo abrir el curso. Revisa el catálogo.');
};
async function backupDialog(){
    await store.ready;
    sheet('Mis datos',status()+muted('Incluye el manual, los objetivos, las pausas y la lista de aprendizaje. El historial de hábitos se exporta por separado.')+
        btn('exportBackup','Descargar copia JSON','iv-accent')+
        '<label>Restaurar desde una copia<input type="file" accept=".json" name="file" required></label>'+
        muted('Se añaden los elementos que faltan y se conservan los cambios más recientes.'),async v=>{
        const json=JSON.parse(await v.file.text());
        const data=json.tablas?.iki_vida||json.items;
        if(json.app!=='IKILIFE'||!Array.isArray(data)||!data.every(r=>store.valid(r)&&!r.deleted&&Number.isSafeInteger(r.rev)&&(!r.id.startsWith('l:')||(Object.hasOwn(types,r.type)&&Number.isInteger(r.done)&&Number.isInteger(r.total)&&r.done>=0&&r.total>=r.done&&r.total>0))))throw Error('La copia no es válida.');
        const edits=data.filter(x=>store.isNewer(x));
        if(edits.length&&confirm('¿Incorporar '+edits.length+' elementos a este perfil?')){
            store.save(edits);rerender();toast('Datos restaurados');
        }else if(!edits.length)toast('Esta copia no tiene cambios nuevos.');
    },'Restaurar copia');
}
actionMap.exportBackup=()=>descargarArchivo(JSON.stringify({app:'IKILIFE',items:store.all()},null,2),'IKI-Vida-'+now()+'.json','application/json');
window.addEventListener('iki-vida-change',()=>{rerender();refresh()});
window.addEventListener('iki-vida-user',()=>{
    dialog.close();items=[];filter='';mode='practice';
    $('vida-manual').replaceChildren();$('vida-habits').replaceChildren();$('vida-learn').replaceChildren();
    switchBottomTab('home');
});
window.IkiVida={manual,learn,habits,active,inCategories,weekSummary,mountToday,refresh,categoryCard,
    rename,forget,nameTaken,hasSavedHabits,addCourse,hasCourse,backup:()=>store.all(),backupDialog};
})();

