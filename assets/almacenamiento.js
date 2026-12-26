/* ============================================================
   PERSISTENCIA
   Todo vive en el localStorage del navegador: no hay servidor,
   ni cuenta, ni nada que viaje a ninguna parte. Se guarda el
   perfil, las opciones, la semana generada (con sus bloqueos) y
   el recetario, este último solo si lo has editado.
   ============================================================ */
const Almacen = (() => {
  const CLAVE = 'menu-semanal-deficit';
  const VERSION = 2;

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
    return { ...resto, v: VERSION, perfil: (personas || [])[0], semana: (semanas || [])[0] };
  }

  function leer() {
    if (!disponible) return null;
    try {
      const crudo = localStorage.getItem(CLAVE);
      if (!crudo) return null;
      const p = deDosPersonas(JSON.parse(crudo));
      // Un formato viejo se descarta entero: mejor empezar limpio que a medias.
      return p && p.v === VERSION ? p : null;
    } catch (e) {
      return null;
    }
  }

  function borrar() {
    try { localStorage.removeItem(CLAVE); } catch (e) { /* nada que borrar */ }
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
    descripcion,
    marcarLeido(p) { ultimo = (p && p.guardado) || null; }
  };
})();
