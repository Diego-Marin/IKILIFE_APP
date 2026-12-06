/* Complemento: conserva los eventos y las rutas existentes de IKILIFE. */
(() => {
    'use strict';
    const labels = {
        'metas-header-btn': ['Metas', 'view-metas'],
        'sentimientos-header-btn': ['Sentimientos', 'view-sentimientos'],
        'english-header-btn': ['Inglés', 'view-english'],
        'export-json-btn': ['Exportar', 'view-export'],
        'ideas-header-btn': ['Brain Dump', 'view-ideas']
    };
    const coursesIcon = '<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 10-10-5L2 10l10 5 10-5Z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/><path d="M22 10v6"/></svg>';
    let navButton = null;
    let panel = null;
    const storageKey = 'ikilife.courses.v1:' + location.pathname;
    function prepareCourses() {
        const view = document.getElementById('view-movies');
        const cinema = document.getElementById('movies-root');
        if (!view || !cinema || panel) return;
        // Keep the original component and all its records untouched.
        cinema.classList.add('iki-cinema-hidden');
        panel = document.createElement('section');
        panel.id = 'iki-courses-panel';
        panel.innerHTML = `<div class="iki-courses-top"><h2 class="iki-courses-heading">Mis cursos</h2><button type="button" class="iki-course-add" aria-label="Añadir curso">＋ Añadir</button></div><form class="iki-course-form" hidden><label>Nombre del curso<input name="title" required maxlength="180" placeholder="Nombre del curso"></label><label>Enlace (opcional)<input name="url" type="url" maxlength="2000" placeholder="https://..."></label><div class="iki-course-actions"><button type="submit">Guardar</button><button type="button" data-cancel>Cancelar</button></div></form><p class="iki-course-status" role="status"></p><div class="iki-course-list"></div>`;
        view.insertBefore(panel, cinema);
        const list = panel.querySelector('.iki-course-list');
        const form = panel.querySelector('form');
        const status = panel.querySelector('.iki-course-status');
        const title = form.elements.namedItem('title');
        const url = form.elements.namedItem('url');
        let entries = [];
        let editing = null;
        let readable = true;
        try {
            const raw = localStorage.getItem(storageKey);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (!Array.isArray(parsed)) throw Error('Invalid catalog');
                entries = parsed.filter(x => x && typeof x.id === 'string' && typeof x.title === 'string' && typeof x.url === 'string');
            }
        } catch { readable = false; status.textContent = 'No se pudo leer la lista local. No se sobrescribirá.'; }
        function safeUrl(value) {
            if (!value) return '';
            try { const u = new URL(value); return ['https:', 'http:'].includes(u.protocol) ? u.href : ''; } catch { return ''; }
        }
        function save(next) {
            if (!readable) return false;
            try { localStorage.setItem(storageKey, JSON.stringify(next)); entries = next; status.textContent = ''; return true; }
            catch { status.textContent = 'No se pudo guardar en este dispositivo.'; return false; }
        }
        function closeForm() { form.reset(); form.hidden = true; editing = null; }
        function openForm(entry) {
            if (!readable) return;
            editing = entry?.id ?? null;
            title.value = entry?.title ?? '';
            url.value = entry?.url ?? '';
            form.hidden = false;
            title.focus();
        }
        function action(label, fn) {
            const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.addEventListener('click', fn); return b;
        }
        function render() {
            list.replaceChildren();
            if (!entries.length) {
                const empty = document.createElement('div'); empty.className = 'iki-courses-empty';
                empty.innerHTML = `${coursesIcon}<h3>Tu lista de aprendizaje</h3><p>Añade los cursos que quieres ver.</p>`;
                list.append(empty); return;
            }
            for (const entry of entries) {
                const card = document.createElement('article'); card.className = 'iki-course-card';
                const name = document.createElement('h3'); name.textContent = entry.title;
                const actions = document.createElement('div'); actions.className = 'iki-course-actions';
                const link = safeUrl(entry.url);
                if (link) { const a = document.createElement('a'); a.href = link; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = 'Abrir'; actions.append(a); }
                actions.append(action('Editar', () => openForm(entry)), action('Quitar', () => {
                    if (confirm('¿Quitar este curso de la lista?') && save(entries.filter(x => x.id !== entry.id))) { if (editing === entry.id) closeForm(); render(); }
                }));
                card.append(name, actions); list.append(card);
            }
        }
        panel.querySelector('.iki-course-add').addEventListener('click', () => openForm());
        panel.querySelector('[data-cancel]').addEventListener('click', closeForm);
        form.addEventListener('submit', event => {
            event.preventDefault();
            const name = title.value.trim(); const raw = url.value.trim(); const link = safeUrl(raw);
            if (!name || (raw && !link)) { status.textContent = 'Escribe un nombre y, si añades un enlace, usa http o https.'; return; }
            const id = editing ?? (globalThis.crypto?.randomUUID?.() || String(Date.now()) + Math.random());
            const item = {id, title: name, url: link};
            const next = editing ? entries.map(x => x.id === editing ? item : x) : [...entries, item];
            if (save(next)) { closeForm(); render(); }
        });
        render();
    }
    function updateHeader() {
        const header = document.querySelector('header.main-header');
        if (!header) return;
        header.classList.add('iki-symmetric-header');
        for (const [id, [name, viewId]] of Object.entries(labels)) {
            const button = document.getElementById(id);
            if (!button) continue;
            button.classList.add('iki-header-nav-item');
            if (!button.querySelector('.iki-nav-label')) {
                const span = document.createElement('span');
                span.className = 'iki-nav-label';
                span.textContent = name;
                button.append(span);
            }
            const selected = document.getElementById(viewId)?.classList.contains('active') || false;
            button.classList.toggle('iki-nav-selected', selected);
        }
    }
    function updateBottom() {
        const bar = document.querySelector('.bottom-nav-inner') || document.querySelector('.bottom-nav');
        if (!bar) return;
        const items = [...bar.querySelectorAll('.bottom-nav-item')];
        if (items.length === 5) bar.classList.add('iki-symmetric-bottom');
        if (!panel) return; // Do not rename if the destination could not be built.
        const button = items.find(b => {
            const label = (b.querySelector('.nav-label')?.textContent || b.textContent || '').trim().toLowerCase();
            return b.dataset.ikiCourses === 'true' || ['cine','películas','peliculas','cursos'].includes(label) || /movies|cine/i.test([b.dataset.view,b.dataset.tab,b.getAttribute('onclick'),b.getAttribute('href'),b.id].filter(Boolean).join(' '));
        });
        if (!button) return;
        if (navButton !== button) {
            navButton = button;
            button.dataset.ikiCourses = 'true';
            button.setAttribute('aria-label', 'Cursos');
            button.setAttribute('title', 'Cursos');
            const label = button.querySelector('.nav-label');
            if (label) label.textContent = 'Cursos';
            else { const span = document.createElement('span'); span.className = 'nav-label'; span.textContent = 'Cursos'; button.append(span); }
            const icon = button.querySelector('svg');
            if (icon) icon.outerHTML = coursesIcon;
            else button.insertAdjacentHTML('afterbegin', coursesIcon);
        }
    }
    function init() {
        updateHeader();
        prepareCourses();
        updateBottom();
        // The existing bottom nav is injected by its own script. Watch for it and for view changes.
        let scheduled = false;
        const observer = new MutationObserver(records => {
            if (scheduled || !records.some(r => r.type === 'childList' || (r.type === 'attributes' && r.target.classList.contains('bottom-view')))) return;
            scheduled = true;
            queueMicrotask(() => { scheduled = false; updateHeader(); prepareCourses(); updateBottom(); });
        });
        observer.observe(document.body, {childList: true, subtree: true, attributes: true, attributeFilter: ['class']});
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
    else init();
})();
