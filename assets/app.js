/* ============================================================
   APLICACIÓN
   Calculadora de objetivos, seguimiento del peso, generador de la semana, lista de la
   compra y editor del recetario. Sin dependencias ni build: se
   abre el index.html y funciona.
   ============================================================ */

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const TIPOS = [['desayunos', 'Desayuno'], ['comidas', 'Comida'], ['cenas', 'Cena']];
const SECCIONES = ['Carne y pescado', 'Huevos y lácteos', 'Fruta y verdura', 'Hidratos y despensa', 'Otros'];
const CAMPOS_PERFIL = ['sexo', 'peso', 'altura', 'edad', 'actividad', 'deficit', 'pesoObj'];
const CAMPOS_OPCIONES = ['chkNoRepeat', 'chkBatido', 'chkSalsa'];
const RACION_SALSA = 30; // gramos por defecto; una salsa puede fijar la suya
const MARGEN_DIA = 100;  // kcal de desvío que se dan por buenas
const LIMITES_AJUSTE = [0.5, 1.5]; // más allá, deja de ser el mismo plato
const PASO_G = 5;
const TOPE_TUBERCULO = 400; // el mismo tope que vigila comprobar.mjs
const TUBERCULOS = ['patata', 'boniato'];

/* Ayudas cortas */
const $ = id => document.getElementById(id);
const clonar = o => JSON.parse(JSON.stringify(o));
const coma = n => String(n).replace('.', ',');
const azar = n => Math.floor(Math.random() * n);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* Estado vivo */
let recetas = clonar(RECETAS);
let semana = null;
let hechos = new Set(); // lo ya tachado en el batch cooking
let seguimiento = Seguimiento.vacio(); // pesos, ajuste aceptado y etapa
let objetivos = { kcal: 2450, p: 160, g: 70, hc: 295 };

/* =================== MACROS ===================
   Ningún plato guarda sus calorías: se suman siempre desde los
   gramos. Así los ingredientes y las macros no pueden mentirse. */
function macrosDe(ingredientes) {
  const t = { kcal: 0, p: 0, hc: 0, g: 0, peso: 0 };
  (ingredientes || []).forEach(({ a, g }) => {
    const f = ALIMENTOS[a];
    if (!f) return;
    t.kcal += f.kcal * g / 100;
    t.p += f.p * g / 100;
    t.hc += f.hc * g / 100;
    t.g += f.g * g / 100;
    t.peso += g;
  });
  return {
    kcal: Math.round(t.kcal), p: Math.round(t.p),
    hc: Math.round(t.hc), g: Math.round(t.g), peso: Math.round(t.peso)
  };
}

/* "200 g pechuga de pollo" — y "(2 uds)" cuando la pieza ayuda a comprar. */
function textoIngrediente({ a, g }) {
  const f = ALIMENTOS[a];
  if (!f) return `${g} g — ingrediente desconocido (${a})`;
  const uds = f.ud ? Math.round(g / f.ud) : 0;
  return `${coma(g)} g ${f.nombre.toLowerCase()}${uds ? ` (${uds} ud${uds > 1 ? 's' : ''})` : ''}`;
}

/* La receta de la salsa es un bote entero; en el plato va UNA ración, que se
   pesa en medios gramos: con múltiplos de 5 desaparecerían el ajo y la sal. */
function porcionSalsa(salsa) {
  const total = salsa.ingredientes.reduce((t, { g }) => t + g, 0);
  const factor = (salsa.racion || RACION_SALSA) / total;
  return salsa.ingredientes.map(({ a, g }) => ({ a, g: Math.max(0.5, Math.round(g * factor * 2) / 2) }));
}

/* Macros de una ración, sumadas desde los gramos que se pesan de verdad. */
const macrosRacion = salsa => ({ ...macrosDe(porcionSalsa(salsa)), racion: salsa.racion || RACION_SALSA });

/* =================== CALCULADORA =================== */
/* Gasto y kcal de la fórmula con un peso dado y el resto del perfil. */
function energia(peso) {
  const sexo = $('sexo').value;
  const altura = +$('altura').value || 0;
  const edad = +$('edad').value || 0;
  const factor = +$('actividad').value;
  const deficit = (+$('deficit').value || 0) / 100;
  const bmr = 10 * peso + 6.25 * altura - 5 * edad + (sexo === 'h' ? 5 : -161);
  const tdee = bmr * factor;
  return { bmr, tdee, kcal: Math.round(tdee * (1 - deficit) / 10) * 10 };
}

/* Los objetivos son la fórmula más el ajuste que hayas aceptado. */
function refrescarObjetivos() {
  const peso = +$('peso').value || 0;
  const pesoObj = +$('pesoObj').value || peso;
  const { bmr, tdee, kcal: formula } = energia(peso);
  const kcal = formula + seguimiento.ajuste;
  const p = Math.round(pesoObj * 2);
  const g = Math.round(pesoObj * 0.9);
  const hc = Math.max(0, Math.round((kcal - p * 4 - g * 9) / 4));

  objetivos = { kcal, p, g, hc };
  $('tKcal').textContent = kcal;
  $('tP').textContent = p;
  $('tG').textContent = g;
  $('tHC').textContent = hc;
  $('calcDetail').textContent =
    `BMR ≈ ${Math.round(bmr)} kcal · Gasto total ≈ ${Math.round(tdee)} kcal · Déficit ≈ ${Math.round(tdee - kcal)} kcal/día`;
  $('ajusteNota').hidden = !seguimiento.ajuste;
  $('ajusteNota').innerHTML = seguimiento.ajuste
    ? `Incluye un ajuste por seguimiento de <strong>${conSigno(seguimiento.ajuste)} kcal</strong>. <button type="button" class="linklike" data-accion="quitar-ajuste">Quitar ajuste</button>` : '';
  if (semana) repintar();
  pintarSeguimiento();
}

function calcularObjetivos() {
  refrescarObjetivos();
  guardarPronto();
}

/* =================== SEGUIMIENTO ===================
   Las reglas están en seguimiento.js. Aquí se pintan y, solo si pulsas
   el botón, se aplican. */
const conSigno = n => `${n < 0 ? '−' : '+'}${coma(Math.abs(n))}`;
const kg2 = n => n.toFixed(2).replace('.', ',');
const fechaCorta = f => Seguimiento.aDate(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const fechaDia = f => Seguimiento.aDate(f).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const fechaLarga = f => Seguimiento.aDate(f).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(',', '');
const SEMANAS_VISTA = 8;

let propuesta = null;   // lo que ofrece el botón ahora mismo
let editando = null;    // fecha del registro que se está corrigiendo
let hoyVisto = Seguimiento.hoy();

/* Con un campo a medio escribir no hay calorías de las que fiarse. */
const perfilValido = () => ['peso', 'altura', 'edad', 'deficit', 'pesoObj'].every(id => {
  const { value, min, max } = $(id);
  return value !== '' && +value >= +min && +value <= +max;
});

function anotarEtapa() {
  if (perfilValido()) seguimiento.etapa = Seguimiento.etapaTras(seguimiento.etapa, objetivos.kcal, Seguimiento.hoy());
}

/* La primera vez, la cuenta empieza hoy: no se sabe desde cuándo comes esto. */
function prepararSeguimiento() {
  if (!seguimiento.pesoDesde) seguimiento.pesoDesde = Seguimiento.hoy();
  refrescarObjetivos();
  anotarEtapa();
}

/* Un cambio a mano en la sección 01. Lo que se pudiera deshacer ya no encaja. */
function cambioAMano(id) {
  if (!perfilValido()) return;
  seguimiento.deshacer = null;
  if (id === 'peso') seguimiento.pesoDesde = Seguimiento.hoy();
  anotarEtapa();
  pintarSeguimiento();
  guardar();
}

function calcularPropuesta() {
  const hoy = Seguimiento.hoy();
  const { pesos, ajuste, etapa, pesoDesde } = seguimiento;
  const peso = +$('peso').value;
  const kcal = objetivos.kcal;
  const ev = Seguimiento.evaluar({
    pesos, hoy, kcal, desde: etapa.desde, pesoObj: +$('pesoObj').value, bmr: p => energia(p).bmr
  });
  const pendiente = Seguimiento.pesoPendiente({ pesos, peso, pesoDesde, hoy });
  let cambio = null;
  if (ev.delta) {
    // El peso se pone al día en el mismo paso: el total es el de la regla.
    cambio = { peso: ev.media, ajuste: Seguimiento.ajustePara(kcal, ev.delta, energia(ev.media).kcal), kcal: kcal + ev.delta };
  } else if (pendiente) {
    cambio = { peso: pendiente.media, ajuste, kcal: energia(pendiente.media).kcal + ajuste };
  }
  return { ev, pendiente, cambio };
}

function textoConsejo(ev) {
  const ritmo = ev.ritmo === undefined ? '' : ev.ritmo > 0 ? `Bajas ${kg2(ev.ritmo)} kg por semana`
    : ev.ritmo < 0 ? `Subes ${kg2(-ev.ritmo)} kg por semana` : 'Tu peso no se mueve';
  const semanas = ev.semanas >= Seguimiento.SEMANAS_DUDA ? 'cinco semanas' : 'tres semanas';
  switch (ev.estado) {
    case 'vacio': return ['Apunta tu primer peso', `Al levantarte, todos los días que puedas. Con ${Seguimiento.MIN_PESAJES} pesajes por semana durante 3 semanas se podrá decidir.`];
    case 'espera': return ['Mantén las calorías', `Llevas ${ev.llevas} de ${Seguimiento.SEMANAS} semanas completas con las mismas calorías. Si sigues pesándote, se podrá decidir el ${fechaLarga(ev.revision)}.`];
    case 'faltan-datos': return ['Faltan datos para decidir', `${ev.huecos.map(s => `La semana del ${fechaCorta(s.lunes)} tiene ${s.n} pesaje${s.n === 1 ? '' : 's'}`).join('. ')}, y hacen falta ${Seguimiento.MIN_PESAJES}. Mantén las calorías; si sigues pesándote, se podrá decidir el ${fechaLarga(ev.revision)}. Si te pesaste y no lo apuntaste, añádelo con su fecha.`];
    case 'lento': return [`Resta ${-ev.delta} kcal`, `${ritmo}, por debajo de 0,3.`];
    case 'algo-lento': return ev.delta
      ? [`Resta ${-ev.delta} kcal`, `${ritmo} y llevas ${semanas} por debajo de 0,4.`]
      : ['Espera, todavía sin cambios', `${ritmo}: algo lento, pero tan cerca de 0,4 que puede ser ruido de la báscula. Si a las ${Seguimiento.SEMANAS_DUDA} semanas sigue igual, tocará restar 100 kcal.`];
    case 'bien': return ['No cambies nada', `${ritmo}, dentro de 0,4–0,8. Funciona.`];
    case 'algo-rapido': return ev.delta
      ? [`Suma ${ev.delta} kcal`, `${ritmo} y llevas ${semanas} por encima de 0,8.`]
      : ['Espera, todavía sin cambios', `${ritmo}: algo rápido. Vigila el hambre y la fuerza. Si a las ${Seguimiento.SEMANAS_DUDA} semanas sigue igual, tocará sumar 100 kcal.`];
    case 'rapido': return ev.delta
      ? [`Suma ${ev.delta} kcal`, `${ritmo}, más de 1 dos semanas seguidas. Más despacio conservas mejor el músculo.`]
      : ['Espera una semana más', `${ritmo} de media, pero solo una de las dos últimas semanas pasa de 1 kg. Puede ser agua.`];
    case 'objetivo': return ['Has llegado a tu peso objetivo', `Tu media es ${coma(ev.media)} kg. No toca restar más: decide si quieres mantenerte, bajando el déficit en la sección 01, o poner otro objetivo.`];
    case 'suelo': return ['No conviene restar más', `${ritmo}, pero recortar te dejaría por debajo de tu metabolismo basal. Revisa antes si pesas todo lo que comes, o muévete más.`];
  }
  return ['', ''];
}

function pintarConsejo() {
  if (!perfilValido() || !seguimiento.etapa) {
    propuesta = null;
    $('consejo').innerHTML = '<h3>Revisa tus números</h3><p>Hay un dato vacío o fuera de rango en la sección 01.</p>';
    return;
  }
  const { ev, pendiente, cambio } = calcularPropuesta();
  propuesta = cambio;
  const kcal = objetivos.kcal;
  const [titulo, texto] = textoConsejo(ev);
  let html = `<h3>${titulo}</h3><p>${texto}</p>`;
  if (cambio) {
    const pesoAntes = +$('peso').value;
    const mueve = cambio.kcal !== kcal;
    if (ev.delta) {
      const porPeso = energia(cambio.peso).kcal - energia(pesoAntes).kcal;
      if (cambio.peso !== pesoAntes) html += `<p>El peso del perfil pasa de ${coma(pesoAntes)} a ${coma(cambio.peso)} kg, tu última media.${porPeso
        ? ` Eso ya mueve ${conSigno(porPeso)} kcal, y el ajuste pone el resto (${conSigno(ev.delta - porPeso)}): en total, ${conSigno(ev.delta)}.` : ''}</p>`;
    } else {
      html += `<p><strong>Conviene actualizar el peso del perfil:</strong> tu media es ${coma(pendiente.media)} kg y el perfil dice ${coma(pesoAntes)}${pendiente.motivo === 'tiempo' ? ', sin tocar desde hace 3 semanas o más' : ''}. ${mueve ? 'Las calorías se mueven solo lo que da la fórmula.' : 'Las calorías no cambian.'}</p>`;
    }
    html += `<button type="button" class="btn btn-solid" data-accion="aceptar">${ev.delta ? 'Aceptar' : `Actualizar a ${coma(cambio.peso)} kg`}${mueve ? `: ${kcal} → ${cambio.kcal} kcal` : ''}</button>`;
    if (mueve) html += `<p class="nota">Recalcula los gramos de la semana, la compra y el plan de cocina.${hechos.size ? ' Ya tienes cosas tachadas en el batch cooking: lo que cambie de cantidad se destachará.' : ''} Mejor antes de comprar y de la tanda del domingo; la propuesta te espera aquí.</p>`;
  }
  const d = seguimiento.deshacer;
  if (d) html += `<p class="nota">Último cambio, el ${fechaCorta(d.fecha)}: ${d.kcalAntes} → ${d.kcalDespues} kcal${d.peso === +$('peso').value ? '' : `, con ${coma(d.peso)} → ${coma(+$('peso').value)} kg`}. <button type="button" class="linklike" data-accion="deshacer">Deshacer</button></p>`;
  $('consejo').innerHTML = html;
}

function filaSemana(s, abiertas) {
  const fin = Seguimiento.sumarDias(s.lunes, 6);
  return `<details class="sem ${s.valida ? '' : 'floja'}" data-lunes="${s.lunes}"${abiertas.has(s.lunes) ? ' open' : ''}>
    <summary><span>${fechaCorta(s.lunes)} – ${fechaCorta(fin)}${s.enCurso ? ' · en curso' : ''}</span>
      <span class="num">${s.n ? `${kg2(s.media)} kg` : '–'}</span>
      <span class="num">${s.cambio === null ? '–' : s.cambio === 0 ? '0,00' : `${s.cambio < 0 ? '−' : '+'}${kg2(Math.abs(s.cambio))}`}</span>
      <span class="num">${s.n}/7${s.valida || s.enCurso ? '' : ' · pocos'}</span></summary>
    ${s.n ? `<ul>${s.dias.map(({ fecha, kg }) => `<li><span class="dia">${fechaDia(fecha)}</span><span class="num">${coma(kg)} kg</span>
      <button type="button" class="mini" data-accion="corregir" data-fecha="${fecha}" aria-label="Corregir el peso del ${fechaDia(fecha)}">corregir</button>
      <button type="button" class="mini" data-accion="borrar" data-fecha="${fecha}" aria-label="Borrar el peso del ${fechaDia(fecha)}">borrar</button></li>`).join('')}</ul>`
      : '<ul><li>Sin pesajes.</li></ul>'}
  </details>`;
}

function pintarHistorial() {
  const cont = $('historial');
  const abiertas = new Set([...cont.querySelectorAll('.sem[open]')].map(d => d.dataset.lunes));
  const verAntiguas = !!cont.querySelector('.antiguas[open]');
  const semanas = Seguimiento.semanas(seguimiento.pesos, Seguimiento.hoy());
  if (!semanas.length) { cont.innerHTML = ''; return; }
  const antiguas = semanas.slice(SEMANAS_VISTA).filter(s => s.n);
  const pintar = l => l.map(s => filaSemana(s, abiertas)).join('');
  cont.innerHTML = `<div class="sem-cab"><span>Semana</span><span>Media</span><span>Cambio</span><span>Pesajes</span></div>
    ${pintar(semanas.slice(0, SEMANAS_VISTA))}
    ${antiguas.length ? `<details class="antiguas"${verAntiguas ? ' open' : ''}><summary>Semanas anteriores (${antiguas.length})</summary>${pintar(antiguas)}</details>` : ''}`;
}

function pintarSeguimiento() {
  pintarConsejo();
  pintarHistorial();
  $('etapaDesde').value = seguimiento.etapa ? seguimiento.etapa.desde : '';
}

/* La única puerta por la que el seguimiento cambia peso o calorías, y solo
   se llega a ella pulsando un botón. */
function aplicarCambio({ peso, ajuste }) {
  const { etapa, pesoDesde, ajuste: ajusteAntes } = seguimiento;
  const pesoAntes = +$('peso').value;
  const kcalAntes = objetivos.kcal;
  $('peso').value = peso;
  seguimiento.ajuste = ajuste;
  if (peso !== pesoAntes) seguimiento.pesoDesde = Seguimiento.hoy();
  refrescarObjetivos();
  anotarEtapa();
  seguimiento.deshacer = {
    fecha: Seguimiento.hoy(), peso: pesoAntes, ajuste: ajusteAntes, etapa, pesoDesde,
    kcalAntes, kcalDespues: objetivos.kcal
  };
  pintarSeguimiento();
  guardar();
}

function deshacerCambio() {
  const d = seguimiento.deshacer;
  if (!d) return;
  $('peso').value = d.peso;
  seguimiento.ajuste = d.ajuste;
  seguimiento.pesoDesde = d.pesoDesde;
  seguimiento.deshacer = null;
  refrescarObjetivos();
  // Si ya has comido días con las otras calorías, la cuenta empieza de nuevo.
  if (d.fecha === Seguimiento.hoy()) seguimiento.etapa = d.etapa; else anotarEtapa();
  pintarSeguimiento();
  guardar();
}

function quitarAjuste() {
  const kcal = objetivos.kcal;
  if (!confirm(`¿Quitar el ajuste de ${conSigno(seguimiento.ajuste)} kcal?\n\nEl objetivo pasa de ${kcal} a ${kcal - seguimiento.ajuste} kcal y se recalculan la semana, la compra y el plan de cocina.`)) return;
  aplicarCambio({ peso: +$('peso').value, ajuste: 0 });
}

function mensajePeso(texto, mal) {
  $('pesoMsg').className = `msg ${mal ? 'err' : 'ok'}`;
  $('pesoMsg').textContent = texto;
}

function dejarDeEditar() {
  editando = null;
  $('btnPeso').textContent = 'Apuntar';
  $('btnPesoCancelar').hidden = true;
  $('pesoFecha').value = Seguimiento.hoy();
  $('pesoDia').value = '';
}

function apuntarPeso() {
  const { pesos } = seguimiento;
  const fecha = $('pesoFecha').value;
  const kg = Seguimiento.leerKg($('pesoDia').value);
  if (!Seguimiento.fechaValida(fecha)) return mensajePeso('✗ Falta la fecha.', true);
  if (fecha > Seguimiento.hoy()) return mensajePeso('✗ Ese día todavía no ha llegado.', true);
  if (kg === null) return mensajePeso('✗ Escribe un peso entre 40 y 250 kg, por ejemplo 93,4.', true);

  // Un dedo que se va de tecla estropea la media de toda la semana.
  const cercano = Object.keys(pesos).filter(f => f !== fecha && f !== editando)
    .map(f => ({ f, dias: Math.abs(Seguimiento.diasEntre(f, fecha)) }))
    .sort((a, b) => a.dias - b.dias)[0];
  if (cercano && cercano.dias <= 14 && Math.abs(pesos[cercano.f] - kg) > 3 &&
      !confirm(`${coma(kg)} kg está a más de 3 kg de lo que apuntaste el ${fechaDia(cercano.f)} (${coma(pesos[cercano.f])} kg). ¿Es correcto?`)) return;

  const previo = pesos[fecha];
  if (editando && editando !== fecha) {
    if (previo !== undefined && !confirm(`El ${fechaDia(fecha)} ya tiene ${coma(previo)} kg. ¿Sustituirlo?`)) return;
    delete pesos[editando];
  }
  pesos[fecha] = kg;
  dejarDeEditar();
  pintarSeguimiento();
  guardar();
  mensajePeso(`✓ ${fechaDia(fecha)}: ${coma(kg)} kg${previo !== undefined && previo !== kg ? ` (antes, ${coma(previo)})` : ''}.`);
}

function corregirPeso(fecha) {
  editando = fecha;
  $('pesoFecha').value = fecha;
  $('pesoDia').value = coma(seguimiento.pesos[fecha]);
  $('btnPeso').textContent = 'Guardar corrección';
  $('btnPesoCancelar').hidden = false;
  mensajePeso(`Corrigiendo el ${fechaDia(fecha)}.`);
  $('pesoDia').focus();
  $('pesoDia').select();
}

function borrarPeso(fecha) {
  if (!confirm(`¿Borrar el peso del ${fechaDia(fecha)} (${coma(seguimiento.pesos[fecha])} kg)?`)) return;
  delete seguimiento.pesos[fecha];
  if (editando === fecha) dejarDeEditar();
  pintarSeguimiento();
  guardar();
  mensajePeso(`✓ Borrado el ${fechaDia(fecha)}.`);
}

function cambiarInicioEtapa() {
  const fecha = $('etapaDesde').value;
  if (Seguimiento.fechaValida(fecha) && fecha <= Seguimiento.hoy() && seguimiento.etapa) {
    seguimiento.etapa = { desde: fecha, kcal: seguimiento.etapa.kcal };
    if (fecha < seguimiento.pesoDesde) seguimiento.pesoDesde = fecha;
    guardar();
  }
  pintarSeguimiento(); // si no valía, vuelve a la que había
}

/* =================== GENERADOR =================== */
/* Reparte los platos de una comida por los siete días. `fijados` trae el
   índice de los días que se conservan y null en los que hay que sortear.
   Sin repetir, cada día elige entre los platos que menos han salido, contando
   los fijados: si hay de sobra no repite ninguno y, si no llegan (5 desayunos
   para 7 días), las repeticiones se reparten. En los dos casos se evita, si se
   puede, el mismo plato dos días seguidos. */
function sortearPlatos(cuantos, fijados, sinRepetir) {
  const salida = fijados.slice();
  const veces = Array(cuantos).fill(0);
  fijados.forEach(i => { if (i !== null) veces[i]++; });
  salida.forEach((fijado, d) => {
    if (fijado !== null) return;
    const minimo = Math.min(...veces);
    const candidatos = veces.map((_, i) => i).filter(i => !sinRepetir || veces[i] === minimo);
    const separados = candidatos.filter(i => i !== salida[d - 1] && i !== salida[d + 1]);
    const donde = separados.length ? separados : candidatos;
    salida[d] = donde[azar(donde.length)];
    veces[salida[d]]++;
  });
  return salida;
}

/* Semana, compra y cocina salen de los mismos gramos: se repintan juntas. */
function repintar() {
  pintarSemana();
  pintarCompra();
  pintarCocina();
}

function generarSemana() {
  hechos.clear();
  const sinRepetir = $('chkNoRepeat').checked;
  const anterior = semana;
  const conservable = (d, clave) => !!(anterior && anterior[d] && anterior[d].fijos[clave] &&
    anterior[d].platos[clave] < recetas[clave].length);
  const elegidos = {};
  TIPOS.forEach(([clave]) => {
    const fijados = DIAS.map((_, d) => conservable(d, clave) ? anterior[d].platos[clave] : null);
    elegidos[clave] = sortearPlatos(recetas[clave].length, fijados, sinRepetir);
  });

  semana = DIAS.map((_, d) => {
    const dia = { platos: {}, salsas: {}, salsaExtra: {}, fijos: (anterior && anterior[d]) ? anterior[d].fijos : {} };
    TIPOS.forEach(([clave]) => {
      dia.platos[clave] = elegidos[clave][d];
      if (conservable(d, clave)) {
        dia.salsas[clave] = anterior[d].salsas[clave];
        if (salsaPedida(anterior[d], clave)) dia.salsaExtra[clave] = true;
      } else if (clave !== 'desayunos') {
        dia.salsas[clave] = azar(recetas.salsas.length);
      }
    });
    return dia;
  });
  repintar();
  guardar();
}

function cambiarPlato(d, clave) {
  const lista = recetas[clave];
  if (lista.length < 2) { pintarSemana(); return; }
  const usados = $('chkNoRepeat').checked
    ? new Set(semana.map((dia, i) => i !== d ? dia.platos[clave] : -1))
    : new Set([semana[d].platos[clave]]);
  const libres = lista.map((_, i) => i).filter(i => !usados.has(i) && i !== semana[d].platos[clave]);
  const donde = libres.length ? libres : lista.map((_, i) => i).filter(i => i !== semana[d].platos[clave]);
  semana[d].platos[clave] = donde[azar(donde.length)];
  if (clave !== 'desayunos') semana[d].salsas[clave] = azar(recetas.salsas.length);
  repintar();
  guardar();
}

function pedirSalsa(d, clave) {
  const dia = semana[d];
  if (!dia.salsaExtra) dia.salsaExtra = {};
  dia.salsaExtra[clave] = true;
  dia.salsas[clave] = azar(recetas.salsas.length);
  repintar();
  guardar();
}

function quitarSalsa(d, clave) {
  if (semana[d].salsaExtra) delete semana[d].salsaExtra[clave];
  repintar();
  guardar();
}

function cambiarSalsa(d, clave) {
  const n = recetas.salsas.length;
  if (n < 2) return;
  let i;
  do { i = azar(n); } while (i === semana[d].salsas[clave] % n);
  semana[d].salsas[clave] = i;
  repintar();
  guardar();
}

function fijarPlato(d, clave) {
  semana[d].fijos[clave] = !semana[d].fijos[clave];
  pintarSemana();
  guardar();
}

/* =================== RENDER DE LA SEMANA =================== */
/* La pista mide lo que sea mayor, el objetivo o lo servido, así que el relleno
   nunca se sale. Si se pasa más de un 10 %, el exceso va en un tramo aparte. */
function barra(etiqueta, valor, objetivo) {
  const pasado = objetivo > 0 && valor > objetivo * 1.1;
  const hasta = pasado ? objetivo / valor * 100
    : objetivo > 0 ? Math.min(100, valor / objetivo * 100) : 0;
  return `<div class="bar-row">
    <span class="lab">${etiqueta}</span>
    <span class="bar"><i style="width:${hasta}%"></i>${pasado ? '<i class="over"></i>' : ''}</span>
    <span class="val"><b>${valor}</b> / ${objetivo} g</span>
  </div>`;
}

function listaIngredientes(ingredientes) {
  return `<ul>${ingredientes.map(i => `<li>${esc(textoIngrediente(i))}</li>`).join('')}</ul>`;
}

/* Un plato lleva salsa por tres motivos: el interruptor general, porque el
   plato la exige, o porque la has pedido para esa comida concreta. */
const admiteSalsa = clave => clave !== 'desayunos' && recetas.salsas.length > 0;
const salsaPedida = (dia, clave) => !!(dia.salsaExtra && dia.salsaExtra[clave]);
const llevaSalsa = (plato, clave, conSalsa, dia) =>
  admiteSalsa(clave) && (conSalsa || !!plato.salsaObligatoria || salsaPedida(dia, clave));

/* =================== AJUSTE DEL DÍA ===================
   Si el día se desvía del objetivo, la cena lo compensa moviendo sus
   hidratos y grasas; si no le alcanza, sigue la comida. No se guarda: se
   recalcula siempre desde la receta. */
const ORDEN_AJUSTE = ['cenas', 'comidas'];

/* Múltiplos de 5 g. Al recortar nunca sube un ingrediente ni al revés:
   3 g de AOVE no pasan a 5 por culpa del redondeo. */
function escalar(ingredientes, k) {
  return ingredientes.map(({ a, g }) => {
    if (k === 1 || !ALIMENTOS[a] || !ALIMENTOS[a].ajusta) return { a, g };
    const nuevo = Math.max(PASO_G, Math.round(g * k / PASO_G) * PASO_G);
    if (k < 1) return { a, g: Math.min(g, nuevo) };
    const tope = TUBERCULOS.includes(a) ? Math.max(g, TOPE_TUBERCULO) : Infinity;
    return { a, g: Math.min(tope, Math.max(g, nuevo)) };
  });
}

/* Los ingredientes que más acercan el plato a `kcal`. Se prueba con los
   gramos ya redondeados, que son los que se van a pesar. */
function ajustarA(ingredientes, kcal) {
  let mejor = ingredientes;
  let error = Math.abs(macrosDe(ingredientes).kcal - kcal);
  for (let c = LIMITES_AJUSTE[0] * 100; c <= LIMITES_AJUSTE[1] * 100; c++) {
    const prueba = escalar(ingredientes, c / 100);
    const e = Math.abs(macrosDe(prueba).kcal - kcal);
    if (e < error) { mejor = prueba; error = e; }
  }
  return mejor;
}

/* Lo que se come un día: cada comida con sus gramos definitivos, su salsa y
   sus macros, y el total. De aquí beben la semana y la lista de la compra,
   para que se compre exactamente lo que se sirve. */
function calcularDia(dia) {
  const conSalsa = $('chkSalsa').checked;
  const comidas = {};
  const total = { kcal: 0, p: 0, hc: 0, g: 0 };
  const sumar = (m, signo = 1) => ['kcal', 'p', 'hc', 'g'].forEach(c => { total[c] += signo * m[c]; });

  TIPOS.forEach(([clave]) => {
    const i = Math.min(dia.platos[clave], recetas[clave].length - 1);
    dia.platos[clave] = i;
    const plato = recetas[clave][i];
    const m = macrosDe(plato.ingredientes);
    // Hay platos que sin salsa se quedan secos: esos la llevan aunque
    // el interruptor de sugerencias esté apagado.
    const salsa = llevaSalsa(plato, clave, conSalsa, dia)
      ? recetas.salsas[dia.salsas[clave] % recetas.salsas.length] : null;
    if (salsa) {
      const ms = macrosRacion(salsa);
      m.kcal += ms.kcal; m.p += ms.p; m.hc += ms.hc; m.g += ms.g;
    }
    // La salsa ya está dentro de "m": el día se suma después, no antes.
    sumar(m);
    comidas[clave] = { plato, salsa, m, ingredientes: plato.ingredientes, ajuste: 0 };
  });
  if ($('chkBatido').checked) sumar(macrosDe(recetas.batido.ingredientes));

  ORDEN_AJUSTE.forEach(clave => {
    const desvio = total.kcal - objetivos.kcal;
    if (Math.abs(desvio) <= MARGEN_DIA) return;
    const comida = comidas[clave];
    const antes = macrosDe(comida.plato.ingredientes);
    comida.ingredientes = ajustarA(comida.plato.ingredientes, antes.kcal - desvio);
    const despues = macrosDe(comida.ingredientes);
    sumar(comida.m, -1);
    ['kcal', 'p', 'hc', 'g'].forEach(c => { comida.m[c] += despues[c] - antes[c]; });
    sumar(comida.m);
    comida.ajuste = despues.kcal - antes.kcal;
  });
  return { comidas, total };
}

/* "arroz 115 → 85 g": qué ha cambiado respecto a la receta. */
function textoAjuste({ plato, ingredientes, ajuste }) {
  const cambios = plato.ingredientes
    .map(({ a, g }, n) => g === ingredientes[n].g ? '' :
      `${ALIMENTOS[a].nombre.toLowerCase()} ${g} → ${ingredientes[n].g} g`)
    .filter(Boolean).join(', ');
  return `Ajustada para cuadrar el día (${ajuste > 0 ? '+' : '−'}${Math.abs(ajuste)} kcal): ${cambios}.`;
}

function pintarSemana() {
  if (!semana) return;
  const conBatido = $('chkBatido').checked;
  const conSalsa = $('chkSalsa').checked;
  const batido = macrosDe(recetas.batido.ingredientes);

  $('week').innerHTML = semana.map((dia, d) => {
    const { comidas: calculadas, total } = calcularDia(dia);

    let comidas = TIPOS.map(([clave, etiqueta]) => {
      const { plato, salsa, m, ingredientes, ajuste } = calculadas[clave];
      const fijo = !!dia.fijos[clave];
      // Solo se puede retirar la salsa que has pedido tú.
      const quitable = salsa && salsaPedida(dia, clave) && !conSalsa && !plato.salsaObligatoria;
      const donde = `${etiqueta.toLowerCase()} del ${DIAS[d].toLowerCase()}`;

      return `<div class="meal">
        <div class="meal-top">
          <div>
            <div class="meal-type">${etiqueta}</div>
            <div class="meal-name">${esc(plato.nombre)}</div>
          </div>
          <div class="meal-btns">
            <button class="mini" title="Cambiar plato" aria-label="Cambiar ${etiqueta.toLowerCase()} del ${DIAS[d].toLowerCase()}" onclick="cambiarPlato(${d},'${clave}')" ${fijo ? 'disabled' : ''}>⟳</button>
            <button class="mini ${fijo ? 'locked' : ''}" title="${fijo ? 'Desbloquear' : 'Bloquear'}" aria-label="Fijar ${etiqueta.toLowerCase()} del ${DIAS[d].toLowerCase()}" onclick="fijarPlato(${d},'${clave}')">${fijo ? 'fijo' : 'fijar'}</button>
          </div>
        </div>
        <div class="macros-line">${m.kcal} kcal · P ${m.p} · HC ${m.hc} · G ${m.g}</div>
        ${ajuste ? `<div class="ajuste">${esc(textoAjuste(calculadas[clave]))}</div>` : ''}
        <details><summary>Ingredientes</summary>${listaIngredientes(ingredientes)}</details>
        ${salsa ? `<div class="salsa">Salsa: <strong>${esc(salsa.nombre)}</strong>
          ${plato.salsaObligatoria ? '<span class="etiqueta">imprescindible</span>' : ''}
          <span class="mono" style="font-size:11px;color:var(--gris)">${macrosRacion(salsa).peso} g · +${macrosRacion(salsa).kcal} kcal, ya contadas</span>
          <span class="salsa-btns">
            <button class="mini" aria-label="Cambiar la salsa de la ${donde}" onclick="cambiarSalsa(${d},'${clave}')">cambiar</button>
            ${quitable ? `<button class="mini" aria-label="Quitar la salsa de la ${donde}" onclick="quitarSalsa(${d},'${clave}')">quitar</button>` : ''}
          </span>
          <details><summary>Cómo se prepara tu ración</summary>
            ${listaIngredientes(porcionSalsa(salsa))}
            ${salsa.preparacion ? `<div style="font-size:12px;color:var(--gris);margin-top:4px">${esc(salsa.preparacion)}</div>` : ''}
          </details></div>`
        : admiteSalsa(clave) ? `<button class="salsa-add" aria-label="Sugerir una salsa para la ${donde}" onclick="pedirSalsa(${d},'${clave}')">+ Sugerir salsa</button>` : ''}
      </div>`;
    }).join('');

    if (conBatido) {
      // Sus macros ya están en el total: aquí solo se pinta.
      comidas += `<div class="meal meal-extra"><div class="meal-type">Extra</div>
        <div class="meal-name">${esc(recetas.batido.nombre)}</div>
        <div class="macros-line">${batido.kcal} kcal · P ${batido.p} · HC ${batido.hc} · G ${batido.g}</div>
        <details><summary>Ingredientes</summary>${listaIngredientes(recetas.batido.ingredientes)}</details></div>`;
    }

    const diff = total.kcal - objetivos.kcal;
    const aviso = diff < -MARGEN_DIA
      ? `<div class="aviso">Faltan ~${-diff} kcal aun con la comida y la cena ajustadas al máximo: añade 1–2 piezas de fruta, 20–30 g de frutos secos o 10–15 g de AOVE.</div>`
      : diff > MARGEN_DIA
        ? `<div class="aviso">Sobran ~${diff} kcal aun con la comida y la cena ajustadas al mínimo: recorta también el desayuno o quita el batido.</div>`
        : `<div class="aviso ok">Día cuadrado con tu objetivo (±100 kcal).</div>`;

    return `<article class="ticket">
      <div class="ticket-head"><span class="day">${DIAS[d]}</span><span class="kcal">${total.kcal} kcal</span></div>
      ${comidas}
      <div class="ticket-foot">
        ${barra('P', total.p, objetivos.p)}
        ${barra('HC', total.hc, objetivos.hc)}
        ${barra('G', total.g, objetivos.g)}
        <div class="print-totals">Total día: ${total.kcal} kcal · Proteína ${total.p} g · Hidratos ${total.hc} g · Grasa ${total.g} g &nbsp;|&nbsp; Objetivo: ${objetivos.kcal} kcal · P ${objetivos.p} · HC ${objetivos.hc} · G ${objetivos.g}</div>
        ${aviso}
      </div>
    </article>`;
  }).join('');
}

/* =================== LISTA DE LA COMPRA ===================
   Como cada ingrediente es una clave de ALIMENTOS con sus gramos,
   la lista es una suma directa: ni sinónimos ni adivinanzas. */
function pintarCompra() {
  const cont = $('shopping');
  if (!semana) {
    cont.innerHTML = '<p class="empty">Genera una semana para ver la lista.</p>';
    return;
  }

  const acumulado = new Map();
  const suma = ingredientes => (ingredientes || []).forEach(({ a, g }) => {
    if (!ALIMENTOS[a]) return;
    const item = acumulado.get(a) || { g: 0, veces: 0 };
    item.g += g;
    item.veces += 1;
    acumulado.set(a, item);
  });

  const conBatido = $('chkBatido').checked;

  semana.forEach(dia => {
    const { comidas } = calcularDia(dia);
    TIPOS.forEach(([clave]) => {
      const { ingredientes, salsa } = comidas[clave];
      suma(ingredientes);
      // De la salsa se compra lo que va al plato, no el bote entero.
      if (salsa) suma(porcionSalsa(salsa));
    });
    if (conBatido) suma(recetas.batido.ingredientes);
  });

  const porSeccion = new Map(SECCIONES.map(s => [s, []]));
  acumulado.forEach((item, a) => {
    const f = ALIMENTOS[a];
    const seccion = porSeccion.has(f.seccion) ? f.seccion : 'Otros';
    porSeccion.get(seccion).push({ nombre: f.nombre, ud: f.ud, ...item });
  });

  let html = `<p style="margin-bottom:10px;font-size:13px;color:var(--gris)">Cantidades totales de la semana, en crudo. Incluye las salsas, por raciones. ×n = veces que aparece en el menú.</p>`;
  porSeccion.forEach((items, seccion) => {
    if (!items.length) return;
    items.sort((a, b) => b.g - a.g || a.nombre.localeCompare(b.nombre, 'es'));
    html += `<h3>${esc(seccion)}</h3><ul>` + items.map(it => {
      const cantidad = it.g >= 1000
        ? `${(it.g / 1000).toFixed(1).replace('.', ',')} kg`
        : `${Math.ceil(it.g)} g`; // las salsas dejan medios gramos
      const uds = it.ud ? ` <span class="num" style="color:var(--gris);font-size:11px">≈ ${Math.round(it.g / it.ud)} uds</span>` : '';
      return `<li>${esc(it.nombre)} <strong class="num">${cantidad}</strong>${uds}
        <span class="num" style="color:var(--gris);font-size:11px">×${it.veces}</span></li>`;
    }).join('') + `</ul>`;
  });
  cont.innerHTML = html;
}

/* =================== BATCH COOKING ===================
   Qué hay que cocinar en cada tanda y para qué días. `dias` son posiciones
   de DIAS. El fin de semana se cocina al día y los desayunos también. */
const TANDAS = [
  { cuando: 'Domingo', dias: [0, 1, 2] },
  { cuando: 'Miércoles', dias: [3, 4],
    nota: 'Compra la carne y el pescado de esta tanda el martes o el miércoles; si los compras antes, congélalos y pásalos a la nevera el martes.' }
];
const COCINADOS = [
  ['plancha', 'Proteínas · plancha u horno'],
  ['olla', 'Olla'],
  ['horno', 'Horno'],
  ['cortar', 'Lavar y cortar, sin cocinar']
];
const enumerar = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} y ${l[l.length - 1]}`;

function calcularTanda({ dias }) {
  const alimentos = new Map(); // clave -> { g, partes }
  const salsas = new Map();    // salsa -> comidas que la llevan
  const alDia = new Set();
  const menu = dias.map(d => {
    const { comidas } = calcularDia(semana[d]);
    ['comidas', 'cenas'].forEach(clave => {
      const { ingredientes, salsa } = comidas[clave];
      const cuando = `${clave === 'comidas' ? 'comida' : 'cena'} ${DIAS[d].toLowerCase()}`;
      ingredientes.forEach(({ a, g }) => {
        if (!ALIMENTOS[a]) return;
        if (!ALIMENTOS[a].cocina) { alDia.add(ALIMENTOS[a].nombre.toLowerCase()); return; }
        const item = alimentos.get(a) || { g: 0, partes: [] };
        item.g += g;
        item.partes.push(`${cuando} ${coma(g)} g`);
        alimentos.set(a, item);
      });
      if (salsa) salsas.set(salsa, [...(salsas.get(salsa) || []), cuando]);
    });
    return { dia: DIAS[d], comida: comidas.comidas.plato.nombre, cena: comidas.cenas.plato.nombre };
  });
  return { menu, alimentos, salsas, alDia: [...alDia] };
}

/* La marca lleva los gramos: si cambia la cantidad, deja de estar hecho. */
function lineaCocina(t, id, nombre, g, detalle) {
  const marca = `${t}:${id}:${g}`;
  return `<li><label><input type="checkbox" data-hecho="${esc(marca)}"${hechos.has(marca) ? ' checked' : ''}>
    <span><span class="que">${esc(nombre)} <strong class="num">${coma(g)} g</strong></span>
    <span class="reparto">${esc(detalle)}</span></span></label></li>`;
}

function pintarCocina() {
  $('cocina').innerHTML = TANDAS.map((tanda, t) => {
    const { menu, alimentos, salsas, alDia } = calcularTanda(tanda);
    const grupos = COCINADOS.map(([clave, titulo]) => {
      const items = [...alimentos].filter(([a]) => ALIMENTOS[a].cocina === clave).sort((x, y) => y[1].g - x[1].g);
      return items.length ? `<h4>${titulo}</h4><ul>${items.map(([a, { g, partes }]) =>
        lineaCocina(t, a, ALIMENTOS[a].nombre, g, partes.join(' · '))).join('')}</ul>` : '';
    }).join('');
    const botes = [...salsas].map(([salsa, cuando]) => {
      const total = porcionSalsa(salsa).map(({ a, g }) => ({ a, g: g * cuando.length }));
      const peso = total.reduce((s, { g }) => s + g, 0);
      return lineaCocina(t, salsa.nombre, salsa.nombre, peso,
        `${cuando.join(' · ')} — ${total.map(textoIngrediente).join(', ')}. ${salsa.preparacion || ''}`);
    }).join('');
    return `<article class="tanda">
      <h3>${tanda.cuando} <span>para ${enumerar(tanda.dias.map(d => DIAS[d].toLowerCase()))}</span></h3>
      <ul class="menu-tanda">${menu.map(m => `<li><strong>${m.dia}:</strong> ${esc(m.comida)} · ${esc(m.cena)}</li>`).join('')}</ul>
      ${grupos}
      ${botes ? `<h4>Salsas</h4><ul>${botes}</ul>` : ''}
      ${alDia.length ? `<p class="al-dia"><strong>El mismo día, al montar el plato:</strong> ${esc(enumerar(alDia))}.</p>` : ''}
      ${tanda.nota ? `<p class="al-dia">${esc(tanda.nota)}</p>` : ''}
    </article>`;
  }).join('');
}

/* =================== TABLAS DE REFERENCIA =================== */
function pintarTablas() {
  // Proteína por 100 g: sale de la propia tabla de composición.
  const ordenadas = Object.values(ALIMENTOS)
    .filter(f => f.p >= 10 && f.seccion !== 'Otros')
    .sort((a, b) => b.p - a.p);
  $('protTable').querySelector('tbody').innerHTML = ordenadas.map(f => `<tr>
    <td>${esc(f.nombre)}</td>
    <td class="num">${f.p} g</td>
    <td class="num">${f.kcal} kcal</td>
    <td class="num">${(f.p / f.kcal * 100).toFixed(1)}</td>
  </tr>`).join('');

  $('salsaTable').querySelector('tbody').innerHTML = recetas.salsas.map(s => {
    const m = macrosDe(s.ingredientes);
    const r = macrosRacion(s);
    return `<tr>
      <td><strong>${esc(s.nombre)}</strong></td>
      <td class="num">${r.racion} g · ${r.kcal} kcal</td>
      <td class="num">${Math.floor(m.peso / r.racion)}</td>
      <td>${esc(s.combina || '')}</td>
      <td><details><summary>Receta del bote</summary>
        ${listaIngredientes(s.ingredientes)}
        ${s.preparacion ? `<div style="font-size:12px;color:var(--gris);margin-top:4px">${esc(s.preparacion)}</div>` : ''}
      </details></td>
    </tr>`;
  }).join('');
}

/* =================== EDITOR DEL RECETARIO =================== */
const area = () => $('jsonArea');
const aviso = () => $('jsonMsg');

function cargarEditor() { area().value = JSON.stringify(recetas, null, 2); }

/* La validación es la que garantiza la regla de la casa:
   ningún ingrediente sin gramos, ningún alimento fuera de la tabla. */
function validar(d) {
  if (typeof d !== 'object' || !d) return 'El JSON debe ser un objeto.';

  const revisarIngredientes = (ings, donde) => {
    if (!Array.isArray(ings) || !ings.length) return `${donde} no tiene ingredientes.`;
    for (const [i, ing] of ings.entries()) {
      if (!ing || typeof ing.a !== 'string') return `${donde}: el ingrediente ${i + 1} no indica el alimento ("a").`;
      if (!ALIMENTOS[ing.a]) return `${donde}: "${ing.a}" no está en la tabla de alimentos.`;
      if (typeof ing.g !== 'number' || !(ing.g > 0)) return `${donde}: "${ing.a}" necesita los gramos exactos ("g").`;
    }
    return null;
  };

  for (const clave of ['desayunos', 'comidas', 'cenas']) {
    if (!Array.isArray(d[clave]) || !d[clave].length) return `Falta la lista "${clave}" o está vacía.`;
    for (const [i, plato] of d[clave].entries()) {
      if (!plato.nombre) return `"${clave}[${i}]" no tiene "nombre".`;
      const err = revisarIngredientes(plato.ingredientes, `"${plato.nombre}"`);
      if (err) return err;
    }
  }
  if (!d.batido || !d.batido.nombre) return 'Falta "batido" con su nombre.';
  const errBatido = revisarIngredientes(d.batido.ingredientes, '"batido"');
  if (errBatido) return errBatido;

  if (!Array.isArray(d.salsas)) return 'Falta la lista "salsas".';
  for (const [i, salsa] of d.salsas.entries()) {
    if (!salsa.nombre) return `"salsas[${i}]" no tiene "nombre".`;
    if (salsa.racion !== undefined && !(typeof salsa.racion === 'number' && salsa.racion > 0))
      return `salsa "${salsa.nombre}": "racion" debe ser un número de gramos.`;
    const err = revisarIngredientes(salsa.ingredientes, `salsa "${salsa.nombre}"`);
    if (err) return err;
  }
  return null;
}

/* =================== PERSISTENCIA (adaptador) =================== */
function estadoActual() {
  const perfil = {};
  CAMPOS_PERFIL.forEach(id => { perfil[id] = $(id).value; });
  const opciones = {};
  CAMPOS_OPCIONES.forEach(id => { opciones[id] = $(id).checked; });
  const estado = { perfil, opciones, semana, hechos: [...hechos], seguimiento };
  // El recetario solo va al disco si lo has tocado: así las mejoras del
  // recetario de fábrica llegan a quien no lo ha editado.
  if (JSON.stringify(recetas) !== JSON.stringify(RECETAS)) estado.recetas = recetas;
  return estado;
}

function guardar() { Almacen.guardar(estadoActual()); pintarEstadoGuardado(); }
function guardarPronto() { Almacen.guardarPronto(estadoActual, pintarEstadoGuardado); }
function pintarEstadoGuardado() { $('saveStatus').textContent = Almacen.descripcion(); }

/* Una semana guardada con un recetario más corto tendría índices fuera de rango. */
function semanaValida(s) {
  return Array.isArray(s) && s.length === DIAS.length && s.every(dia =>
    dia && dia.platos && TIPOS.every(([clave]) =>
      Number.isInteger(dia.platos[clave]) && dia.platos[clave] >= 0 && dia.platos[clave] < recetas[clave].length));
}

function restaurar() {
  const p = Almacen.leer();
  if (!p) return;
  recetas = p.recetas && !validar(p.recetas) ? p.recetas : clonar(RECETAS);
  seguimiento = Seguimiento.sanear(p.seguimiento);
  if (p.perfil) CAMPOS_PERFIL.forEach(id => {
    if (p.perfil[id] != null && p.perfil[id] !== '') $(id).value = p.perfil[id];
  });
  if (p.opciones) CAMPOS_OPCIONES.forEach(id => {
    if (typeof p.opciones[id] === 'boolean') $(id).checked = p.opciones[id];
  });
  if (semanaValida(p.semana)) {
    if (Array.isArray(p.hechos)) hechos = new Set(p.hechos);
    semana = p.semana.map(dia => ({
      platos: { ...dia.platos },
      salsas: { ...(dia.salsas || {}) },
      salsaExtra: { ...(dia.salsaExtra || {}) },
      fijos: { ...(dia.fijos || {}) }
    }));
  }
  Almacen.marcarLeido(p);
}

/* =================== IMPRESIÓN =================== */
let estadoDetalles = null;

function abrirDetalles() {
  if (estadoDetalles) return;
  const dets = document.querySelectorAll('#week details');
  estadoDetalles = [...dets].map(d => d.open);
  dets.forEach(d => { d.open = true; });
}

function restaurarDetalles() {
  if (!estadoDetalles) return;
  document.querySelectorAll('#week details')
    .forEach((d, i) => { if (i < estadoDetalles.length) d.open = estadoDetalles[i]; });
  estadoDetalles = null;
}

/* =================== EVENTOS =================== */
CAMPOS_PERFIL.forEach(id => {
  $(id).addEventListener('input', calcularObjetivos);
  // Al terminar de escribir, no en cada tecla: aquí empieza a contar una etapa.
  $(id).addEventListener('change', () => cambioAMano(id));
});

$('formPeso').addEventListener('submit', e => { e.preventDefault(); apuntarPeso(); });
$('btnPesoCancelar').addEventListener('click', () => { dejarDeEditar(); mensajePeso(''); });
$('etapaDesde').addEventListener('change', cambiarInicioEtapa);
const ACCIONES = {
  aceptar: () => propuesta && aplicarCambio(propuesta),
  deshacer: deshacerCambio,
  'quitar-ajuste': quitarAjuste,
  corregir: b => corregirPeso(b.dataset.fecha),
  borrar: b => borrarPeso(b.dataset.fecha)
};
['calc', 'seguimiento'].forEach(id => $(id).addEventListener('click', e => {
  const boton = e.target.closest('[data-accion]');
  if (boton) ACCIONES[boton.dataset.accion](boton);
}));

/* Una pestaña que se queda abierta de un día para otro: la fecha es la de hoy. */
document.addEventListener('visibilitychange', () => {
  const hoy = Seguimiento.hoy();
  if (document.hidden || hoy === hoyVisto) return;
  if (!editando && $('pesoFecha').value === hoyVisto) $('pesoFecha').value = hoy;
  hoyVisto = hoy;
  pintarSeguimiento();
});

/* Otra pestaña ha guardado: se lee lo suyo, sin volver a guardar. */
Almacen.alCambiarFuera(() => {
  const antes = JSON.stringify(recetas);
  restaurar();
  if (editando && seguimiento.pesos[editando] === undefined) dejarDeEditar();
  refrescarObjetivos();
  if (JSON.stringify(recetas) !== antes) { cargarEditor(); pintarTablas(); }
  pintarEstadoGuardado();
});

$('btnGen').addEventListener('click', generarSemana);
$('chkBatido').addEventListener('change', () => { if (semana) repintar(); guardar(); });
$('chkSalsa').addEventListener('change', () => { if (semana) repintar(); guardar(); });
$('chkNoRepeat').addEventListener('change', guardar);

$('btnForget').addEventListener('click', () => {
  if (!confirm('¿Borrar los datos guardados en este navegador?\n\nSe pierden tu perfil, la semana generada, las recetas que hayas editado y TODO tu historial de peso, con los ajustes de calorías aceptados. No se puede deshacer.')) return;
  Almacen.borrar();
  location.reload();
});

$('btnApply').addEventListener('click', () => {
  try {
    const d = JSON.parse(area().value);
    const err = validar(d);
    if (err) { aviso().className = 'msg err'; aviso().textContent = '✗ ' + err; return; }
    recetas = d;
    aviso().className = 'msg ok';
    aviso().textContent = '✓ Cambios aplicados. Semana, macros y lista recalculadas.';
    pintarTablas();
    if (semana) repintar();
    guardar();
  } catch (e) {
    aviso().className = 'msg err';
    aviso().textContent = '✗ JSON no válido: ' + e.message;
  }
});

$('btnReset').addEventListener('click', () => {
  recetas = clonar(RECETAS);
  cargarEditor();
  pintarTablas();
  if (semana) repintar();
  guardar();
  aviso().className = 'msg ok';
  aviso().textContent = '✓ Restaurado el recetario original.';
});

$('btnCopy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(area().value);
    aviso().className = 'msg ok';
    aviso().textContent = '✓ Recetario copiado al portapapeles.';
  } catch (e) {
    area().select();
    aviso().className = 'msg err';
    aviso().textContent = 'Selecciona el texto y copia con Ctrl/Cmd+C.';
  }
});

/* =================== EXPORTAR EL MENÚ ===================
   Una fila por comida: día, qué se come y sus calorías. Salen de
   calcularDia(), así que coinciden con la pantalla; la salsa va en el nombre
   porque sus kcal ya están sumadas al plato. */
function menuParaExportar() {
  const { batido } = recetas;
  return semana.flatMap((dia, d) => {
    const { comidas } = calcularDia(dia);
    const filas = TIPOS.map(([clave]) => {
      const { plato, salsa, m } = comidas[clave];
      return {
        dia: DIAS[d],
        comida: salsa ? `${plato.nombre} + ${salsa.nombre}` : plato.nombre,
        calorias: m.kcal
      };
    });
    if ($('chkBatido').checked) {
      filas.push({ dia: DIAS[d], comida: batido.nombre, calorias: macrosDe(batido.ingredientes).kcal });
    }
    return filas;
  });
}

function exportarMenu() {
  if (!semana) generarSemana();
  const texto = JSON.stringify(menuParaExportar(), null, 2);
  const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = `${nombreArchivo('menu')}.json`;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  // Con margen: algún navegador lee el fichero después del clic.
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/* Nombre del JSON y del PDF. El navegador propone como nombre del PDF el título de la página: menu_281226.
   La fecha es la del lunes de esta semana; en sábado y domingo, la del
   siguiente, que es la semana que se está preparando. */
function nombreArchivo(documento, hoy = new Date()) {
  const desdeLunes = (hoy.getDay() + 6) % 7;
  const lunes = new Date(hoy.getFullYear(), hoy.getMonth(),
    hoy.getDate() - desdeLunes + (desdeLunes >= 5 ? 7 : 0));
  const dos = n => String(n % 100).padStart(2, '0');
  return `${documento}_${dos(lunes.getDate())}${dos(lunes.getMonth() + 1)}${dos(lunes.getFullYear())}`;
}

const TITULO = document.title;
const MODOS = { menu: '', lista: 'print-list', batch: 'print-cocina' };

function imprimir(documento) {
  if (!semana) generarSemana();
  document.body.classList.remove('print-list', 'print-cocina');
  if (MODOS[documento]) document.body.classList.add(MODOS[documento]);
  if (documento === 'lista') $('shoppingPanel').open = true;
  document.title = nombreArchivo(documento);
  window.print();
}

window.addEventListener('beforeprint', () => {
  abrirDetalles();
  // Con Ctrl/Cmd+P no se pasa por imprimir(): sale el menú.
  if (document.title === TITULO) document.title = nombreArchivo('menu');
});
window.addEventListener('afterprint', () => {
  restaurarDetalles();
  document.body.classList.remove('print-list', 'print-cocina');
  document.title = TITULO;
});

$('btnPrint').addEventListener('click', () => imprimir('menu'));
$('btnJson').addEventListener('click', exportarMenu);
$('btnPrintList').addEventListener('click', () => imprimir('lista'));
$('btnPrintCocina').addEventListener('click', () => imprimir('batch'));

$('cocina').addEventListener('change', e => {
  const marca = e.target.dataset.hecho;
  if (!marca) return;
  if (e.target.checked) hechos.add(marca); else hechos.delete(marca);
  guardar();
});

/* =================== ARRANQUE =================== */
restaurar();
prepararSeguimiento();
calcularObjetivos();
dejarDeEditar();
pintarTablas();
cargarEditor();
if (semana) repintar(); else generarSemana();
pintarEstadoGuardado();
