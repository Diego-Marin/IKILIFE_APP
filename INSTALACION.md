# IKILIFE — actualización PWA + BrainDump por voz

## 1. Copiar al repositorio
Haz un commit de respaldo de tu repositorio antes de aplicar la actualización. Descomprime este ZIP dentro de la carpeta que contiene tu index.html (la raíz publicada en GitHub Pages). Conserva todos los archivos y carpetas existentes que no estén incluidos en este ZIP. Reemplaza `index.html` y `theme_minimal.css` con los nuevos archivos; copia o actualiza los demás archivos incluidos. No borres tus otros componentes ni main.js, styles.css o settings.json.

El HTML ya incluye todos los enlaces y scripts de la actualización. El CSS del bloque `theme-minimal` del HTML compartido el 5 de diciembre de 2026 se trasladó íntegramente a `theme_minimal.css`, manteniendo su posición en la cascada. Se conserva el favicon anterior; el manifiesto incluye el icono de instalación propuesto. No tienes que editar index.html manualmente.

Si ya tienes otro service worker, revisa su lógica antes de reemplazarlo. Publica los cambios en GitHub Pages. En Android, abre IKILIFE en Chrome → menú ⋮ → Instalar aplicación (o Añadir a pantalla de inicio → Instalar). En iOS, Safari → Compartir → Añadir a pantalla de inicio. Requiere HTTPS e internet. El service worker no guarda datos privados ni ofrece la app completa sin conexión.

## 2. Configurar Azure y Supabase
En Azure Portal → tu recurso Speech → Keys and Endpoint, identifica la región y la clave. No publiques la clave en GitHub, HTML o JavaScript.
En Supabase → Authentication → Users, crea un usuario personal con correo y contraseña, confirmándolo si se crea manualmente. Si ya tienes uno, reutilízalo. Copia el UUID de ese usuario. El correo real es recomendable para poder recuperar la contraseña. Este login adicional protege el servicio de dictado y conserva la sesión en el navegador; no reemplaza el bloqueo actual de IKILIFE.

En Supabase → Edge Functions → Secrets, configura:
- `AZURE_SPEECH_KEY`: clave de tu recurso Speech.
- `AZURE_SPEECH_REGION`: región exacta, p. ej. `eastus`.
- `IKILIFE_VOICE_USER_ID`: UUID del usuario autorizado.
- `IKILIFE_ORIGIN`: origen exacto de GitHub Pages, p. ej. `https://tuusuario.github.io` (sin ruta ni barra final).

Crea la Edge Function `speech-token` y despliega el contenido de `supabase/functions/speech-token/index.ts`. La función verifica el JWT mediante getUser y el UUID autorizado. Si el gateway rechaza un JWT válido por incompatibilidad con las signing keys, desactiva solo la comprobación JWT del gateway de ESTA función; nunca la comprobación interna de getUser.

## 3. Probar dictado
Abre BrainDump → Dictar. Conecta el usuario autorizado la primera vez, pulsa Hablar y acepta el permiso de micrófono. Habla, pulsa Finalizar y guardar y verifica que aparece un único pensamiento en el historial. No se almacena audio; Azure recibe el sonido para transcribirlo.

La integración reutiliza el cliente `_supabase` y la tabla `ideas_logs`, guardando el campo `content`. No se pudo recuperar el main.js actual, por lo que hay que confirmar que conserva ese cliente, la función `loadIdeas()` y los campos requeridos en el insert de `addIdea()`. Si la tabla requiere un campo adicional, reproduce los campos del insert actual. No debilites las políticas RLS para que funcione. El nuevo login protege el token de Azure, no garantiza por sí mismo que los pensamientos estén protegidos. Revisa RLS y que el renderizador muestre el texto como texto, no como HTML.

Prueba permiso denegado, pausas, más de diez minutos, fallo de red y guardado fallido. Se intenta renovar el token cada siete minutos; el borrador confirmado permanece en memoria mientras no recargues la página. No se garantiza dictado con pantalla bloqueada ni recuperación de palabras no confirmadas por Azure. La integración se ha validado estáticamente, no contra tus servicios ni tu móvil.
