/* ============================================================
   SEGUIMIENTO DEL PESO
   Las reglas, sin tocar la pantalla ni el guardado: recibe datos y
   devuelve una conclusión. Nunca cambia nada; eso lo hace app.js
   cuando se acepta la propuesta. Lo prueba tools/comprobar.mjs.

   Las fechas son textos 'AAAA-MM-DD', que se ordenan solos, y los
   pesos un objeto { fecha: kg }: así solo cabe un registro por día.
   ============================================================ */
const Seguimiento = (() => {
  const MIN_PESAJES = 4;      // con menos, la media de la semana no es fiable
  const SEMANAS = 3;          // las que hay que mantener antes de decidir
  const SEMANAS_DUDA = 5;     // las que se esperan en las zonas intermedias
  const CAMBIO_KCAL = 50;     // a partir de aquí se considera otra etapa
  const DIAS_PESO = 21;       // cada cuánto conviene revisar el peso del perfil
  const DIF_PESO = 2;         // kg que obligan a revisarlo antes
  const DIF_MINIMA = 0.5;     // por debajo, no merece la pena tocarlo
  const LIMITES_KG = [40, 250];

  /* ---------- Fechas ---------- */
  const dos = n => String(n).padStart(2, '0');
  const hoy = (d = new Date()) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
  // A mediodía UTC, para que el cambio de hora no se coma un día.
  const aDate = f => new Date(`${f}T12:00:00Z`);
  const sumarDias = (f, n) => {
    const d = aDate(f);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  };
  const diasEntre = (a, b) => Math.round((aDate(b) - aDate(a)) / 86400000);
  const lunesDe = f => sumarDias(f, -((aDate(f).getUTCDay() + 6) % 7));
  const fechaValida = f => typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f) &&
    !isNaN(aDate(f)) && aDate(f).toISOString().slice(0, 10) === f;

  const redondear = (n, decimales) => Number(n.toFixed(decimales));
  const kgValido = kg => typeof kg === 'number' && kg >= LIMITES_KG[0] && kg <= LIMITES_KG[1];

  /* "93,4" o "93.4" → 93.4; cualquier otra cosa, null. */
  function leerKg(texto) {
    const t = String(texto).trim();
    if (!/^\d{2,3}([.,]\d{1,2})?$/.test(t)) return null;
    const kg = Number(t.replace(',', '.'));
    return kgValido(kg) ? kg : null;
  }

  /* ---------- Semanas ---------- */
  function semana(pesos, lunes) {
    const dias = [0, 1, 2, 3, 4, 5, 6].map(n => sumarDias(lunes, n))
      .filter(f => pesos[f] !== undefined).map(f => ({ fecha: f, kg: pesos[f] }));
    const n = dias.length;
    return {
      lunes, dias, n,
      media: n ? dias.reduce((t, d) => t + d.kg, 0) / n : null,
      valida: n >= MIN_PESAJES
    };
  }

  /* El lunes de la última semana cerrada. El domingo, si ya te has pesado,
     la semana está completa: así se puede decidir antes de cocinar. */
  function ultimaCerrada(pesos, dia) {
    const lunes = lunesDe(dia);
    return dia === sumarDias(lunes, 6) && pesos[dia] !== undefined ? lunes : sumarDias(lunes, -7);
  }

  /* De la más reciente a la más antigua. El cambio solo se da entre dos
     semanas seguidas con pesajes suficientes. */
  function semanas(pesos, dia) {
    const fechas = Object.keys(pesos).sort();
    if (!fechas.length) return [];
    const cerrada = ultimaCerrada(pesos, dia);
    const primera = lunesDe(fechas[0]);
    const salida = [];
    for (let l = lunesDe(dia); l >= primera; l = sumarDias(l, -7)) {
      const s = semana(pesos, l);
      const previa = semana(pesos, sumarDias(l, -7));
      s.enCurso = l > cerrada;
      s.cambio = s.valida && previa.valida ? redondear(s.media - previa.media, 2) : null;
      salida.push(s);
    }
    return salida;
  }

  /* ---------- Decisión ----------
     `desde`: día desde el que las calorías no cambian. `kcal`: objetivo actual.
     `bmr(kg)`: metabolismo basal con ese peso. Devuelve `estado`, `ritmo` (kg que
     bajas por semana; negativo si subes) y `delta`, las kcal que propone mover. */
  function evaluar({ pesos, desde, hoy: dia, kcal, bmr, pesoObj }) {
    if (!Object.keys(pesos).length) return { estado: 'vacio', delta: 0 };

    const lunesDesde = lunesDe(desde);
    const primera = lunesDesde === desde ? desde : sumarDias(lunesDesde, 7);
    const cerrada = ultimaCerrada(pesos, dia);

    const racha = []; // semanas válidas y seguidas, de la última hacia atrás
    for (let l = cerrada; l >= primera; l = sumarDias(l, -7)) {
      const s = semana(pesos, l);
      if (!s.valida) break;
      racha.push(s);
    }

    if (racha.length < SEMANAS) {
      const huecos = [];
      for (let n = SEMANAS - 1; n >= 0; n--) {
        const l = sumarDias(cerrada, -7 * n);
        const s = semana(pesos, l);
        if (l >= primera && !s.valida) huecos.push(s);
      }
      // Cuándo se podrá decidir, contando con pesarse lo que queda.
      const siguiente = sumarDias(cerrada, 7);
      let inicio = racha.length ? racha[racha.length - 1].lunes : siguiente;
      if (inicio < primera) inicio = primera;
      if (siguiente >= primera && siguiente <= dia) {
        const quedan = 7 - diasEntre(siguiente, dia) - (pesos[dia] !== undefined ? 1 : 0);
        if (semana(pesos, siguiente).n + quedan < MIN_PESAJES) inicio = sumarDias(siguiente, 7);
      }
      return {
        estado: huecos.length ? 'faltan-datos' : 'espera', delta: 0,
        llevas: racha.length, huecos, revision: sumarDias(inicio, 7 * SEMANAS)
      };
    }

    const media = racha[0].media;
    const ritmoDe = n => redondear((racha[n - 1].media - media) / (n - 1), 2);
    const ritmo = ritmoDe(SEMANAS);
    const largo = racha.length >= SEMANAS_DUDA ? ritmoDe(SEMANAS_DUDA) : null;
    const cambios = [0, 1].map(n => redondear(racha[n + 1].media - racha[n].media, 2));

    let estado, delta = 0;
    if (ritmo < 0.3) {
      estado = 'lento';
      delta = ritmo < 0.1 ? -200 : -150;
    } else if (ritmo < 0.4) {
      estado = 'algo-lento';
      if (largo !== null && largo < 0.4) delta = -100;
    } else if (ritmo <= 0.8) {
      estado = 'bien';
    } else if (ritmo <= 1) {
      estado = 'algo-rapido';
      if (largo !== null && largo > 0.8) delta = 100;
    } else {
      estado = 'rapido';
      if (cambios.every(c => c > 1)) delta = ritmo > 1.25 ? 150 : 100;
    }

    // Frenos: ni recortar ya en la meta, ni bajar del metabolismo basal.
    if (delta <= 0 && pesoObj && media <= pesoObj) { estado = 'objetivo'; delta = 0; }
    else if (delta < 0 && kcal + delta < bmr(media)) { estado = 'suelo'; delta = 0; }

    return { estado, ritmo, largo, delta, media: redondear(media, 1), semanas: racha.length };
  }

  /* ¿Toca actualizar el peso del perfil? Con la última media válida, si es
     reciente y posterior a la última vez que se tocó. */
  function pesoPendiente({ pesos, peso, pesoDesde, hoy: dia }) {
    const cerrada = ultimaCerrada(pesos, dia);
    const s = [0, 1].map(n => semana(pesos, sumarDias(cerrada, -7 * n))).find(x => x.valida);
    if (!s || sumarDias(s.lunes, 6) < pesoDesde) return null;
    const media = redondear(s.media, 1);
    const dif = redondear(Math.abs(media - peso), 1);
    const dias = diasEntre(pesoDesde, dia);
    if (dif >= DIF_PESO) return { media, dif, motivo: 'kilos' };
    if (dias >= DIAS_PESO && dif >= DIF_MINIMA) return { media, dif, motivo: 'tiempo' };
    return null;
  }

  /* El ajuste que hay que guardar para que el cambio total sea justo `delta`:
     el peso nuevo ya mueve la fórmula, y eso no se cuenta dos veces. */
  const ajustePara = (kcalActual, delta, formulaNueva) => kcalActual + delta - formulaNueva;

  /* Una etapa son los días seguidos con las mismas calorías. Los cambios pequeños
     no la cortan, y deshacer un cambio el mismo día recupera la anterior. */
  function etapaTras(etapa, kcal, dia) {
    if (!etapa) return { desde: dia, kcal };
    if (Math.abs(kcal - etapa.kcal) < CAMBIO_KCAL) return etapa;
    const anterior = etapa.desde === dia && etapa.anterior ? etapa.anterior
      : { desde: etapa.desde, kcal: etapa.kcal };
    if (Math.abs(kcal - anterior.kcal) < CAMBIO_KCAL) return anterior;
    return { desde: dia, kcal, anterior };
  }

  /* ---------- Guardado ---------- */
  const vacio = () => ({ pesos: {}, ajuste: 0, etapa: null, pesoDesde: null, deshacer: null });

  /* Lo que venga del disco, sin fiarse: se queda lo que tenga sentido. */
  function sanear(s) {
    const limpio = vacio();
    if (!s || typeof s !== 'object') return limpio;
    const etapaBuena = e => !!e && fechaValida(e.desde) && Number.isFinite(e.kcal);
    Object.entries(s.pesos || {}).forEach(([f, kg]) => {
      if (fechaValida(f) && kgValido(kg)) limpio.pesos[f] = kg;
    });
    if (Number.isFinite(s.ajuste)) limpio.ajuste = s.ajuste;
    if (etapaBuena(s.etapa)) {
      limpio.etapa = { desde: s.etapa.desde, kcal: s.etapa.kcal };
      if (etapaBuena(s.etapa.anterior)) limpio.etapa.anterior = s.etapa.anterior;
    }
    if (fechaValida(s.pesoDesde)) limpio.pesoDesde = s.pesoDesde;
    const d = s.deshacer;
    if (d && kgValido(d.peso) && Number.isFinite(d.ajuste) && fechaValida(d.fecha) &&
        fechaValida(d.pesoDesde) && etapaBuena(d.etapa)) limpio.deshacer = d;
    return limpio;
  }

  return {
    MIN_PESAJES, SEMANAS, SEMANAS_DUDA,
    hoy, aDate, sumarDias, diasEntre, lunesDe, fechaValida, leerKg, kgValido,
    semanas, evaluar, pesoPendiente, ajustePara, etapaTras, vacio, sanear
  };
})();
