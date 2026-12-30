/* Preferencias de hábitos, referencias y lecturas. El historial sigue en habit_logs. */
(() => {
    'use strict';
    const table = 'iki_vida', prefix = 'ikilife.vida.v1.';
    let account = '', rows = new Map(), client, pending = false, syncing = false, mode = '';
    const key = () => prefix + (account || 'local');
    const changed = () => window.dispatchEvent(new Event('iki-vida-change'));
    const setMode = value => {
        mode = value;
        document.querySelectorAll('[data-iv-sync]').forEach(n => n.textContent = mode);
    };
    const valid = x => {
        if (!x || typeof x.id!=='string' || !/^(h|r|l|t):.+/.test(x.id)) return false;
        if (x.deleted === true) return true;
        if (['title','image','group','frequency','note','product','link','step','tag'].some(k=>x[k]!=null && typeof x[k]!=='string')) return false;
        if (x.id.startsWith('t:')) return true; // nombres de tableros de Manual
        if (x.id.startsWith('h:')) return ['active','paused','manual'].includes(x.state);
        if (!x.title?.trim()) return false;
        return x.id.startsWith('r:') ? x.state==='reference' :
            ['now','next','done'].includes(x.state) && ['topic','course','skill','idea','book'].includes(x.type) &&
            Number.isSafeInteger(x.done) && x.done>=0 &&
            (x.position==null || Number.isSafeInteger(x.position)) &&
            (x.finished==null || Number.isSafeInteger(x.finished));
    };
    function local() {
        try { return JSON.parse(localStorage.getItem(key()) || '[]').filter(valid); }
        catch { return []; }
    }
    function persist(items) {
        localStorage.setItem(key(), JSON.stringify([...items.values()]));
        rows = items;
    }
    function merge(items, incoming) {
        const next = new Map(items);
        for (const x of incoming) {
            if (valid(x) && (!next.has(x.id) || x.rev > next.get(x.id).rev)) next.set(x.id, x);
        }
        return next;
    }
    // Se escribe primero en este navegador. Las copias de otros usuarios nunca se mezclan.
    function save(items) {
        const next = merge(rows, local());
        for (const item of items) {
            if (!valid(item)) throw Error('Revisa los datos de la ficha.');
            const rev = Math.max(Date.now(), (next.get(item.id)?.rev || 0)+1);
            next.set(item.id, {...item,rev});
        }
        try { persist(next); }
        catch { throw Error('No se pudo guardar en este navegador. Revisa el espacio disponible.'); }
        sync();
    }
    async function sync() {
        if (!account || !client) {setMode('Guardado en este navegador'); return;}
        if (syncing) {pending=true;return;}
        const uid=account;
        syncing=true;
        setMode('Sincronizando…');
        try {
            let cloud=[];
            for(let i=0;;i+=500){
                const {data,error}=await client.from(table).select('item_id, payload').eq('owner_id',uid)
                    .order('item_id').range(i,i+499);
                if (account!==uid) return;
                if (error || !data) throw error;
                cloud.push(...data.map(r=>r.payload).filter(valid));
                if(data.length<500)break;
            }
            const remote=new Map(cloud.map(x=>[x.id,x]));
            const combined=merge(rows,cloud);
            if([...combined].some(([id,x])=>rows.get(id)!==x)) {
                persist(combined);
                changed();
            }
            const newer=[...rows.values()].filter(x=>x.rev>(remote.get(x.id)?.rev||0));
            if(newer.length){
                const {error}=await client.from(table).upsert(newer.map(x=>({
                    owner_id:uid,item_id:x.id,payload:x
                })),{onConflict:'owner_id,item_id'});
                if (error) throw error;
            }
            if(account===uid)setMode('Sincronizado con Supabase');
        } catch { if(account===uid)setMode('Guardado local · sin sincronizar'); }
        finally { syncing=false;if(pending){pending=false;sync();} }
    }
    let started=false;
    function selectUser(uid){
        if(started && uid===account)return;
        const notify=started;
        account=uid;
        rows=new Map(local().map(x=>[x.id,x]));
        started=true;
        if(notify) {window.dispatchEvent(new Event('iki-vida-user'));changed();}
        sync();
    }
    const ready=(async()=>{
        try {
            client=window.ikiSharedAuth();
            const {data}=await client.auth.getSession();
            selectUser(data.session?.user?.id || '');
            client.auth.onAuthStateChange((ev,session)=>{
                if (ev==='SIGNED_OUT'||session?.user) setTimeout(()=>selectUser(session?.user?.id||''),0);
            });
        } catch { selectUser(''); }
    })();
    window.addEventListener('storage',e=>{
        if(e.key!==key())return;
        rows=merge(rows,local()); changed();
    });
    window.addEventListener('online',sync);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
    window.IkiStore={
        ready,save,sync,valid,isNewer:x=>!rows.has(x.id)||rows.get(x.id).rev<x.rev,
        get:id=>rows.get(id)?.deleted ? null : rows.get(id),
        all:()=>[...rows.values()].filter(x=>!x.deleted),
        status:()=>mode
    };
})();
