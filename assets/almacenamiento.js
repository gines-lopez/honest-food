/* ============================================================
   PERSISTENCIA
   Todo vive en el localStorage del navegador: no hay servidor,
   ni cuenta, ni nada que viaje a ninguna parte. Se guarda el
   perfil, las opciones, la semana generada (con sus bloqueos), el
   seguimiento del peso y el recetario, este solo si lo has editado.
   ============================================================ */
const Almacen = (() => {
  const CLAVE = 'menu-semanal-deficit';
  const VERSION = 4; // la 3 ya se usó: fue la prueba de dos personas

  const disponible = (() => {
    try {
      localStorage.setItem('__probe__', '1');
      localStorage.removeItem('__probe__');
      return true;
    } catch (e) {
      // Modo privado o cookies bloqueadas: la app sigue, sin memoria.
      return false;
    }
  })();

  let ultimo = null;
  let timer = null;

  function guardar(estado) {
    if (!disponible) return;
    try {
      const paquete = { v: VERSION, guardado: Date.now(), ...estado };
      localStorage.setItem(CLAVE, JSON.stringify(paquete));
      ultimo = paquete.guardado;
    } catch (e) {
      ultimo = null; // cuota llena
    }
  }

  /* Los campos numéricos disparan un evento por tecla: agrupamos escrituras. */
  function guardarPronto(obtenerEstado, alGuardar) {
    if (!disponible) return;
    clearTimeout(timer);
    timer = setTimeout(() => { guardar(obtenerEstado()); if (alGuardar) alGuardar(); }, 400);
  }

  /* La v3 fue la prueba de dos personas, ya retirada: guardaba listas de
     perfiles y semanas. Nos quedamos con la primera de cada una. */
  function deDosPersonas(p) {
    if (!p || p.v !== 3) return p;
    const { personas, semanas, modo, ...resto } = p;
    return { ...resto, v: 2, perfil: (personas || [])[0], semana: (semanas || [])[0] };
  }

  /* La v4 añade `seguimiento`. Lo demás no cambia de forma, y si falta,
     app.js arranca con un historial vacío. */
  function migrar(p) {
    const d = deDosPersonas(p);
    return d && d.v === 2 ? { ...d, v: VERSION } : d;
  }

  /* Lo que no sea ya de esta versión se aparta tal cual antes de que nadie
     escriba encima. Una copia por versión: la primera, que es la buena. */
  function apartar(crudo, v) {
    const clave = `${CLAVE}-copia-v${v}`;
    try {
      if (localStorage.getItem(clave) === null) localStorage.setItem(clave, crudo);
    } catch (e) { /* sin sitio para la copia: se migra igual */ }
  }

  function leer() {
    if (!disponible) return null;
    const crudo = localStorage.getItem(CLAVE);
    if (!crudo) return null;
    try {
      const original = JSON.parse(crudo);
      if (!original || original.v !== VERSION) apartar(crudo, (original && original.v) || 'x');
      const p = migrar(original);
      // Un formato viejo se descarta entero: mejor empezar limpio que a medias.
      return p && p.v === VERSION ? p : null;
    } catch (e) {
      apartar(crudo, 'x');
      return null;
    }
  }

  /* El guardado y también las copias apartadas. */
  function borrar() {
    clearTimeout(timer);
    try {
      Object.keys(localStorage).filter(c => c === CLAVE || c.startsWith(`${CLAVE}-copia-`))
        .forEach(c => localStorage.removeItem(c));
    } catch (e) { /* nada que borrar */ }
  }

  /* Con la página abierta en dos pestañas, la que no ha guardado se pone al
     día; si no, al tocar algo pisaría el historial con el suyo, más viejo. */
  function alCambiarFuera(accion) {
    window.addEventListener('storage', e => {
      if (e.key !== CLAVE || !e.newValue) return;
      clearTimeout(timer);
      accion();
    });
  }

  function descripcion() {
    if (!disponible) return 'Sin guardado automático: este navegador bloquea el almacenamiento local.';
    if (!ultimo) return 'Se guarda solo en este navegador.';
    const d = new Date(ultimo);
    const hora = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    const hoy = new Date().toDateString() === d.toDateString();
    const cuando = hoy ? hora : `${d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })} · ${hora}`;
    return `Guardado en este navegador · ${cuando}`;
  }

  return {
    disponible,
    guardar,
    guardarPronto,
    leer,
    borrar,
    alCambiarFuera,
    descripcion,
    marcarLeido(p) { ultimo = (p && p.guardado) || null; }
  };
})();
