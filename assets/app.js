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
  if (semana) repintar();
  guardarPronto();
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
  const estado = { perfil, opciones, semana, hechos: [...hechos] };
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
CAMPOS_PERFIL.forEach(id => $(id).addEventListener('input', calcularObjetivos));

$('btnGen').addEventListener('click', generarSemana);
$('chkBatido').addEventListener('change', () => { if (semana) repintar(); guardar(); });
$('chkSalsa').addEventListener('change', () => { if (semana) repintar(); guardar(); });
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

/* El navegador propone como nombre del PDF el título de la página: menu_281226.
   La fecha es la del lunes de esta semana; en sábado y domingo, la del
   siguiente, que es la semana que se está preparando. */
function nombrePdf(documento, hoy = new Date()) {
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
  document.title = nombrePdf(documento);
  window.print();
}

window.addEventListener('beforeprint', () => {
  abrirDetalles();
  // Con Ctrl/Cmd+P no se pasa por imprimir(): sale el menú.
  if (document.title === TITULO) document.title = nombrePdf('menu');
});
window.addEventListener('afterprint', () => {
  restaurarDetalles();
  document.body.classList.remove('print-list', 'print-cocina');
  document.title = TITULO;
});

$('btnPrint').addEventListener('click', () => imprimir('menu'));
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
calcularObjetivos();
pintarTablas();
cargarEditor();
if (semana) repintar(); else generarSemana();
pintarEstadoGuardado();
