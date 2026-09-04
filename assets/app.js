/* ============================================================
   APLICACIÓN
   Calculadora de objetivos, generador de la semana, lista de la
   compra y editor del recetario. Sin dependencias ni build: se
   abre el index.html y funciona.
   ============================================================ */

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const TIPOS = [['desayunos', 'Desayuno'], ['comidas', 'Comida'], ['cenas', 'Cena']];
const SECCIONES = ['Carne y pescado', 'Huevos y lácteos', 'Fruta y verdura', 'Hidratos y despensa', 'Otros'];
const CAMPOS_PERFIL = ['sexo', 'peso', 'altura', 'edad', 'actividad', 'deficit', 'pesoObj'];
const CAMPOS_OPCIONES = ['chkNoRepeat', 'chkBatido', 'chkSalsa'];
const RACION_SALSA = 30; // gramos por defecto; una salsa puede fijar la suya

/* Ayudas cortas */
const $ = id => document.getElementById(id);
const clonar = o => JSON.parse(JSON.stringify(o));
const azar = n => Math.floor(Math.random() * n);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* Estado vivo */
let recetas = clonar(RECETAS);
let semana = null;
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
  return `${g} g ${f.nombre.toLowerCase()}${uds ? ` (${uds} ud${uds > 1 ? 's' : ''})` : ''}`;
}

/* Macros de UNA ración de salsa. La salsa se prepara en bote, así que hay
   que escalar el total del bote a lo que acaba en el plato. */
function macrosRacion(salsa) {
  const racion = salsa.racion || RACION_SALSA;
  const m = macrosDe(salsa.ingredientes);
  if (!m.peso) return { kcal: 0, p: 0, hc: 0, g: 0, racion };
  const factor = racion / m.peso;
  return {
    kcal: Math.round(m.kcal * factor), p: Math.round(m.p * factor),
    hc: Math.round(m.hc * factor), g: Math.round(m.g * factor), racion
  };
}

/* =================== CALCULADORA =================== */
function calcularObjetivos() {
  const sexo = $('sexo').value;
  const peso = +$('peso').value || 0;
  const altura = +$('altura').value || 0;
  const edad = +$('edad').value || 0;
  const factor = +$('actividad').value;
  const deficit = (+$('deficit').value || 0) / 100;
  const pesoObj = +$('pesoObj').value || peso;

  const bmr = 10 * peso + 6.25 * altura - 5 * edad + (sexo === 'h' ? 5 : -161);
  const tdee = bmr * factor;
  const kcal = Math.round(tdee * (1 - deficit) / 10) * 10;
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
  if (semana) pintarSemana();
  guardarPronto();
}

/* =================== GENERADOR =================== */
function elegirIndices(lista, n, sinRepetir) {
  const idx = lista.map((_, i) => i);
  const salida = [];
  let bolsa = [];
  for (let i = 0; i < n; i++) {
    if (sinRepetir) {
      if (!bolsa.length) bolsa = idx.slice().sort(() => Math.random() - 0.5);
      salida.push(bolsa.pop());
    } else {
      let elegido;
      do { elegido = idx[Math.floor(Math.random() * idx.length)]; }
      while (idx.length > 1 && salida.length && elegido === salida[salida.length - 1]);
      salida.push(elegido);
    }
  }
  return salida;
}

function generarSemana() {
  const sinRepetir = $('chkNoRepeat').checked;
  const anterior = semana;
  const elegidos = {};
  TIPOS.forEach(([clave]) => {
    elegidos[clave] = elegirIndices(recetas[clave], DIAS.length, sinRepetir && recetas[clave].length >= DIAS.length);
  });

  semana = DIAS.map((_, d) => {
    const dia = { platos: {}, salsas: {}, salsaExtra: {}, fijos: (anterior && anterior[d]) ? anterior[d].fijos : {} };
    TIPOS.forEach(([clave]) => {
      const conservable = dia.fijos[clave] && anterior && anterior[d] &&
        anterior[d].platos[clave] < recetas[clave].length;
      if (conservable) {
        dia.platos[clave] = anterior[d].platos[clave];
        dia.salsas[clave] = anterior[d].salsas[clave];
        if (salsaPedida(anterior[d], clave)) dia.salsaExtra[clave] = true;
      } else {
        dia.platos[clave] = elegidos[clave][d];
        if (clave !== 'desayunos') dia.salsas[clave] = azar(recetas.salsas.length);
      }
    });
    return dia;
  });
  pintarSemana();
  pintarCompra();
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
  pintarSemana();
  pintarCompra();
  guardar();
}

function pedirSalsa(d, clave) {
  const dia = semana[d];
  if (!dia.salsaExtra) dia.salsaExtra = {};
  dia.salsaExtra[clave] = true;
  dia.salsas[clave] = azar(recetas.salsas.length);
  pintarSemana();
  pintarCompra();
  guardar();
}

function quitarSalsa(d, clave) {
  if (semana[d].salsaExtra) delete semana[d].salsaExtra[clave];
  pintarSemana();
  pintarCompra();
  guardar();
}

function cambiarSalsa(d, clave) {
  const n = recetas.salsas.length;
  if (n < 2) return;
  let i;
  do { i = azar(n); } while (i === semana[d].salsas[clave] % n);
  semana[d].salsas[clave] = i;
  pintarSemana();
  pintarCompra();
  guardar();
}

function fijarPlato(d, clave) {
  semana[d].fijos[clave] = !semana[d].fijos[clave];
  pintarSemana();
  guardar();
}

/* =================== RENDER DE LA SEMANA =================== */
function barra(etiqueta, valor, objetivo) {
  const pct = Math.min(120, objetivo > 0 ? (valor / objetivo) * 100 : 0);
  const pasado = objetivo > 0 && valor > objetivo * 1.1;
  return `<div class="bar-row">
    <span class="lab">${etiqueta}</span>
    <span class="bar"><i class="${pasado ? 'over' : ''}" style="width:${pct}%"></i></span>
    <span class="val">${valor} / ${objetivo}</span>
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

function pintarSemana() {
  if (!semana) return;
  const conBatido = $('chkBatido').checked;
  const conSalsa = $('chkSalsa').checked;
  const batido = macrosDe(recetas.batido.ingredientes);

  $('week').innerHTML = semana.map((dia, d) => {
    const total = { kcal: 0, p: 0, hc: 0, g: 0 };

    let comidas = TIPOS.map(([clave, etiqueta]) => {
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
      total.kcal += m.kcal; total.p += m.p; total.hc += m.hc; total.g += m.g;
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
        <details><summary>Ingredientes</summary>${listaIngredientes(plato.ingredientes)}</details>
        ${salsa ? `<div class="salsa">Salsa: <strong>${esc(salsa.nombre)}</strong>
          ${plato.salsaObligatoria ? '<span class="etiqueta">imprescindible</span>' : ''}
          <span class="mono" style="font-size:11px;color:var(--gris)">${macrosRacion(salsa).racion} g · +${macrosRacion(salsa).kcal} kcal, ya contadas</span>
          <span class="salsa-btns">
            <button class="mini" aria-label="Cambiar la salsa de la ${donde}" onclick="cambiarSalsa(${d},'${clave}')">cambiar</button>
            ${quitable ? `<button class="mini" aria-label="Quitar la salsa de la ${donde}" onclick="quitarSalsa(${d},'${clave}')">quitar</button>` : ''}
          </span>
          <details><summary>Cómo se prepara</summary>
            ${listaIngredientes(salsa.ingredientes)}
            ${salsa.preparacion ? `<div style="font-size:12px;color:var(--gris);margin-top:4px">${esc(salsa.preparacion)}</div>` : ''}
          </details></div>`
        : admiteSalsa(clave) ? `<button class="salsa-add" aria-label="Sugerir una salsa para la ${donde}" onclick="pedirSalsa(${d},'${clave}')">+ Sugerir salsa</button>` : ''}
      </div>`;
    }).join('');

    if (conBatido) {
      total.kcal += batido.kcal; total.p += batido.p; total.hc += batido.hc; total.g += batido.g;
      comidas += `<div class="meal"><div class="meal-type">Extra</div>
        <div class="meal-name">${esc(recetas.batido.nombre)}</div>
        <div class="macros-line">${batido.kcal} kcal · P ${batido.p} · HC ${batido.hc} · G ${batido.g}</div>
        <details><summary>Ingredientes</summary>${listaIngredientes(recetas.batido.ingredientes)}</details></div>`;
    }

    const diff = total.kcal - objetivos.kcal;
    const aviso = diff < -100
      ? `<div class="aviso">Faltan ~${-diff} kcal: añade 1–2 piezas de fruta, 20–30 g de frutos secos o 10–15 g de AOVE.</div>`
      : diff > 100
        ? `<div class="aviso">Sobran ~${diff} kcal: recorta ~50 g de hidrato en crudo o la grasa añadida.</div>`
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
  const conSalsa = $('chkSalsa').checked;
  const salsasVistas = new Set();

  semana.forEach(dia => {
    TIPOS.forEach(([clave]) => {
      const plato = recetas[clave][dia.platos[clave]];
      suma(plato.ingredientes);
      // Una salsa se prepara una vez para todo el bote, no una por comida.
      if (llevaSalsa(plato, clave, conSalsa, dia)) salsasVistas.add(dia.salsas[clave] % recetas.salsas.length);
    });
    if (conBatido) suma(recetas.batido.ingredientes);
  });
  salsasVistas.forEach(i => suma(recetas.salsas[i].ingredientes));

  const porSeccion = new Map(SECCIONES.map(s => [s, []]));
  acumulado.forEach((item, a) => {
    const f = ALIMENTOS[a];
    const seccion = porSeccion.has(f.seccion) ? f.seccion : 'Otros';
    porSeccion.get(seccion).push({ nombre: f.nombre, ud: f.ud, ...item });
  });

  let html = `<p style="margin-bottom:10px;font-size:13px;color:var(--gris)">Cantidades totales de la semana, en crudo. Incluye las salsas de la semana (una tanda por salsa). ×n = veces que aparece en el menú.</p>`;
  porSeccion.forEach((items, seccion) => {
    if (!items.length) return;
    items.sort((a, b) => b.g - a.g || a.nombre.localeCompare(b.nombre, 'es'));
    html += `<h3>${esc(seccion)}</h3><ul>` + items.map(it => {
      const cantidad = it.g >= 1000
        ? `${(it.g / 1000).toFixed(1).replace('.', ',')} kg`
        : `${it.g} g`;
      const uds = it.ud ? ` <span class="num" style="color:var(--gris);font-size:11px">≈ ${Math.round(it.g / it.ud)} uds</span>` : '';
      return `<li>${esc(it.nombre)} <strong class="num">${cantidad}</strong>${uds}
        <span class="num" style="color:var(--gris);font-size:11px">×${it.veces}</span></li>`;
    }).join('') + `</ul>`;
  });
  cont.innerHTML = html;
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
      <td><details><summary>Ver receta</summary>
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
  const estado = { perfil, opciones, semana };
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
  if (p.recetas && !validar(p.recetas)) recetas = p.recetas;
  if (p.perfil) CAMPOS_PERFIL.forEach(id => {
    if (p.perfil[id] != null && p.perfil[id] !== '') $(id).value = p.perfil[id];
  });
  if (p.opciones) CAMPOS_OPCIONES.forEach(id => {
    if (typeof p.opciones[id] === 'boolean') $(id).checked = p.opciones[id];
  });
  if (semanaValida(p.semana)) {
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
CAMPOS_PERFIL.forEach(id => $(id).addEventListener('input', calcularObjetivos));

$('btnGen').addEventListener('click', generarSemana);
$('chkBatido').addEventListener('change', () => { if (semana) { pintarSemana(); pintarCompra(); } guardar(); });
$('chkSalsa').addEventListener('change', () => { if (semana) { pintarSemana(); pintarCompra(); } guardar(); });
$('chkNoRepeat').addEventListener('change', guardar);

$('btnForget').addEventListener('click', () => {
  if (!confirm('¿Borrar los datos guardados en este navegador?\n\nSe pierden tu perfil, la semana generada y las recetas que hayas editado.')) return;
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
    if (semana) { pintarSemana(); pintarCompra(); }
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
  if (semana) { pintarSemana(); pintarCompra(); }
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

window.addEventListener('beforeprint', abrirDetalles);
window.addEventListener('afterprint', () => {
  restaurarDetalles();
  document.body.classList.remove('print-list');
});

$('btnPrint').addEventListener('click', () => {
  if (!semana) generarSemana();
  document.body.classList.remove('print-list');
  abrirDetalles();
  window.print();
});

$('btnPrintList').addEventListener('click', () => {
  if (!semana) generarSemana();
  $('shoppingPanel').open = true;
  document.body.classList.add('print-list');
  window.print();
});

/* =================== ARRANQUE =================== */
restaurar();
calcularObjetivos();
pintarTablas();
cargarEditor();
if (semana) { pintarSemana(); pintarCompra(); } else { generarSemana(); }
pintarEstadoGuardado();
