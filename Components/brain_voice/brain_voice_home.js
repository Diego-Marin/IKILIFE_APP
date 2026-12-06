/* IKILIFE — acceso a BrainDump desde Inicio.
 * Cargar después de brain_voice.js. No altera autenticación, voz ni BD.
 */
(() => {
  'use strict';
  function init() {
    const home = document.getElementById('view-home');
    const anchor = document.getElementById('habit-legend-yesterday') || document.getElementById('espejo-alma-container');
    const header = document.querySelector('#view-ideas .idea-header');
    if (!home || !anchor || !home.contains(anchor) || !header) {
      console.warn('[BrainDump Inicio] No se encontraron los contenedores esperados.');
      return;
    }
    if (document.getElementById('ik-voice-home')) return;
    const banner = document.createElement('button');
    banner.type = 'button';
    banner.id = 'ik-voice-home';
    banner.className = 'ik-voice-home';
    banner.disabled = true;
    banner.innerHTML = `
      <span class="ik-voice-home__symbol" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
          <rect x="9" y="2.5" width="6" height="12" rx="3"/>
          <path d="M5.5 11v1a6.5 6.5 0 0 0 13 0v-1M12 18.5v3M9 21.5h6"/>
        </svg>
      </span>
      <span class="ik-voice-home__body">
        <span class="ik-voice-home__title">BrainDump</span>
        <span class="ik-voice-home__subtitle">Vacía tu mente. Solo habla.</span>
      </span>
      <span class="ik-voice-home__action">Dictar
        <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>
      </span>`;
    banner.setAttribute('aria-label', 'BrainDump: dictar un pensamiento');
    anchor.insertAdjacentElement('afterend', banner);
    let source = null;
    let pending = false;
    function findSource() {
      return Array.from(header.querySelectorAll('button, [role="button"]')).find(el => {
        const hint = [el.id, el.textContent, el.getAttribute('aria-label'), el.getAttribute('title')].filter(Boolean).join(' ');
        return /\bdictar\b|\bdictado\b|brain[-_ ]?voice|speech[-_ ]?dictat/i.test(hint);
      }) || null;
    }
    function refresh() {
      pending = false;
      const next = findSource();
      if (source !== next) {
        if (source) source.classList.remove('ik-voice-home__source');
        source = next;
      }
      if (source) source.classList.add('ik-voice-home__source');
      const disabled = !source || !!source.disabled || source.getAttribute('aria-disabled') === 'true';
      if (banner.disabled !== disabled) banner.disabled = disabled;
      const title = !source ? 'Esperando el componente de dictado de BrainDump' : disabled ? 'Dictado no disponible en este momento' : 'Dictar un pensamiento';
      if (banner.title !== title) banner.title = title;
    }
    function schedule() {
      if (pending) return;
      pending = true;
      requestAnimationFrame(refresh);
    }
    banner.addEventListener('click', () => {
      // El botón original conserva su posición y sus listeners; solo se oculta.
      // La llamada es síncrona para conservar la activación del usuario.
      if (source && !source.disabled && source.getAttribute('aria-disabled') !== 'true') source.click();
    });
    const observer = new MutationObserver(schedule);
    observer.observe(header, {childList:true, subtree:true, attributes:true, attributeFilter:['disabled','aria-disabled','id','title','aria-label'], characterData:true});
    refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
