/* ============================================================
   INSTALACIÓN (PWA)
   Registra el service worker y, en iPhone y iPad, explica cómo
   llevar la app a la pantalla de inicio: iOS no deja ofrecer un
   botón que lo haga. Va aparte de app.js para que un fallo allí
   no impida que llegue la versión que lo arregla.
   ============================================================ */
(() => {
  // standalone solo existe en iOS: false es «en el navegador, sin instalar».
  if (navigator.standalone === false && navigator.maxTouchPoints > 1) {
    document.getElementById('notaInstalar').hidden = false;
  }

  /* En file:// no hay service worker. En localhost tampoco se registra, para
     que al desarrollar se vea cada cambio; se prueba en http://127.0.0.1:4173. */
  const conCopia = location.protocol === 'https:' || location.hostname === '127.0.0.1';
  if (!conCopia || !('serviceWorker' in navigator)) return;

  window.addEventListener('load', async () => {
    try {
      const yaInstalado = !!navigator.serviceWorker.controller;
      await navigator.serviceWorker.register('sw.js');
      // La primera vez, la propia instalación ya acaba de bajarlo todo.
      if (yaInstalado) navigator.serviceWorker.controller.postMessage('refrescar');
    } catch (e) { /* sin service worker la página funciona igual, con conexión */ }
  });
})();
