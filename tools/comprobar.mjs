#!/usr/bin/env node
/* Comprobador del recetario, del seguimiento del peso y del guardado.
   Uso: node tools/comprobar.mjs

   Falla si algún ingrediente no lleva gramos exactos o usa un alimento
   que no está en la tabla, y avisa si un plato se sale del rango de
   calorías previsto. También falla si a sw.js le falta un fichero de la
   página, si las reglas de assets/seguimiento.js no dan lo que deben o si un
   guardado antiguo se perdiera. Pásalo siempre que toques algo de eso. */

import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = vm.createContext({});
const fuente = ['alimentos.js', 'recetas.js']
  .map(f => fs.readFileSync(path.join(raiz, 'assets', f), 'utf8')).join('\n');
vm.runInContext(`${fuente}\n;globalThis.__ = { ALIMENTOS, RECETAS };`, ctx);
const { ALIMENTOS, RECETAS } = ctx.__;

const RANGO_PLATO = [700, 850];   // kcal por plato principal, salsa incluida
const RANGO_DIA = [2300, 2600];   // kcal del día completo (3 platos + batido)
const TOPE_TUBERCULO = 400;       // g de patata o boniato: más no cabe en el plato
const TUBERCULOS = ['patata', 'boniato'];
const COCINADOS = ['plancha', 'olla', 'horno', 'cortar']; // los grupos del batch cooking
const errores = [];
const avisos = [];

for (const [clave, f] of Object.entries(ALIMENTOS)) {
  if (f.cocina && !COCINADOS.includes(f.cocina)) errores.push(`alimento "${clave}": "cocina: ${f.cocina}" no existe (${COCINADOS.join(', ')}).`);
}

function macros(ingredientes, donde) {
  const t = { kcal: 0, p: 0, hc: 0, g: 0, peso: 0 };
  if (!Array.isArray(ingredientes) || !ingredientes.length) {
    errores.push(`${donde}: sin ingredientes.`);
    return t;
  }
  for (const ing of ingredientes) {
    const etiqueta = ing && ing.a ? `"${ing.a}"` : 'un ingrediente';
    if (!ing || typeof ing.a !== 'string') { errores.push(`${donde}: ${etiqueta} no indica alimento ("a").`); continue; }
    if (!ALIMENTOS[ing.a]) { errores.push(`${donde}: ${etiqueta} no está en la tabla de alimentos.`); continue; }
    if (typeof ing.g !== 'number' || !(ing.g > 0)) { errores.push(`${donde}: ${etiqueta} sin gramos exactos.`); continue; }
    const f = ALIMENTOS[ing.a];
    t.kcal += f.kcal * ing.g / 100;
    t.p += f.p * ing.g / 100;
    t.hc += f.hc * ing.g / 100;
    t.g += f.g * ing.g / 100;
    t.peso += ing.g;
  }
  return t;
}

const fila = (m, nombre) => `${String(Math.round(m.kcal)).padStart(4)} kcal  ` +
  `P${String(Math.round(m.p)).padStart(3)}  HC${String(Math.round(m.hc)).padStart(4)}  ` +
  `G${String(Math.round(m.g)).padStart(3)}   ${nombre}`;

/* Media de una ración de salsa: es lo que se le suma a comidas y cenas. */
const racionSalsa = s => {
  const m = macros(s.ingredientes, `salsa "${s.nombre}"`);
  return m.peso ? m.kcal * (s.racion || 30) / m.peso : 0;
};
const salsaMedia = RECETAS.salsas.reduce((t, s) => t + racionSalsa(s), 0) / RECETAS.salsas.length;

const medias = {};
for (const clave of ['desayunos', 'comidas', 'cenas']) {
  console.log(`\n== ${clave.toUpperCase()}`);
  const conSalsa = clave !== 'desayunos';
  let suma = 0;
  for (const r of RECETAS[clave]) {
    const m = macros(r.ingredientes, `${clave} · "${r.nombre}"`);
    const total = m.kcal + (conSalsa ? salsaMedia : 0);
    suma += total;

    for (const ing of r.ingredientes) {
      if (TUBERCULOS.includes(ing && ing.a) && ing.g > TOPE_TUBERCULO) {
        errores.push(`"${r.nombre}": ${ing.g} g de ${ing.a}, por encima del tope de ${TOPE_TUBERCULO} g.`);
      }
      if (TUBERCULOS.includes(ing && ing.a) && ing.g === TOPE_TUBERCULO && !r.salsaObligatoria) {
        avisos.push(`"${r.nombre}" va al tope de tubérculo: márcalo con salsaObligatoria.`);
      }
    }

    // La app cuadra el día moviendo los hidratos y grasas de cena y comida.
    if (clave !== 'desayunos' && !r.ingredientes.some(ing => ALIMENTOS[ing && ing.a]?.ajusta)) {
      errores.push(`"${r.nombre}": ningún ingrediente con "ajusta"; no podría ajustarse para cuadrar el día.`);
    }

    const fuera = total < RANGO_PLATO[0] || total > RANGO_PLATO[1];
    if (fuera) avisos.push(`"${r.nombre}" (${Math.round(total)} kcal) fuera de ${RANGO_PLATO.join('–')} kcal.`);
    console.log(fila(m, r.nombre + (conSalsa ? ` (+salsa ≈ ${Math.round(total)})` : '')) +
      (fuera ? '   ← fuera de rango' : ''));
  }
  medias[clave] = suma / RECETAS[clave].length;
}

const batido = macros(RECETAS.batido.ingredientes, '"batido"');
console.log(`\n== BATIDO\n${fila(batido, RECETAS.batido.nombre)}`);

console.log('\n== SALSAS');
for (const s of RECETAS.salsas) {
  const m = macros(s.ingredientes, `salsa "${s.nombre}"`);
  const racion = s.racion || 30;
  const raciones = Math.floor(m.peso / racion);
  if (raciones < 6) avisos.push(`salsa "${s.nombre}": solo ${raciones} raciones; sube las cantidades del bote.`);
  console.log(`${String(Math.round(racionSalsa(s))).padStart(4)} kcal/${String(racion).padStart(2)} g  ` +
    `${String(Math.round(m.peso)).padStart(4)} g  ${String(raciones).padStart(2)} raciones   ${s.nombre}`);
}

const dia = medias.desayunos + medias.comidas + medias.cenas + batido.kcal;
console.log(`\nDía medio: ${Math.round(dia)} kcal`);
if (dia < RANGO_DIA[0] || dia > RANGO_DIA[1]) {
  avisos.push(`el día medio (${Math.round(dia)} kcal) se sale de ${RANGO_DIA.join('–')} kcal.`);
}

/* Sin conexión solo existe lo que guarda sw.js: tiene que estar todo lo que
   piden la página y el manifiesto, y no puede sobrar nada que no exista, porque
   un solo 404 impide que se guarde el resto. */
const leer = f => fs.readFileSync(path.join(raiz, f), 'utf8');
const lista = leer('sw.js').match(/const FICHEROS = \[([^\]]*)\]/);
const guardados = lista ? [...lista[1].matchAll(/'([^']+)'/g)].map(m => m[1]) : [];
const pedidos = [
  ...[...leer('index.html').matchAll(/<(?:link|script)[^>]*(?:href|src)="(?!https?:)([^"]+)"/g)].map(m => m[1]),
  ...JSON.parse(leer('manifest.webmanifest')).icons.map(i => i.src)
];
for (const f of new Set(pedidos)) {
  if (!guardados.includes(f)) errores.push(`sw.js: falta "${f}" en FICHEROS; no funcionaría sin conexión.`);
}
for (const f of guardados) {
  if (!fs.existsSync(path.join(raiz, f))) errores.push(`sw.js: "${f}" no existe.`);
}

/* =================== SEGUIMIENTO =================== */
const cargar = (fichero, nombre, extra = {}) => {
  const c = vm.createContext({ setTimeout, clearTimeout, ...extra });
  vm.runInContext(`${fs.readFileSync(path.join(raiz, 'assets', fichero), 'utf8')}\n;globalThis.__ = ${nombre};`, c);
  return c.__;
};
let casos = 0;
const igual = (que, real, esperado) => {
  casos++;
  const [r, e] = [real, esperado].map(v => JSON.stringify(v));
  if (r !== e) errores.push(`seguimiento · ${que}: sale ${r} y debería ser ${e}.`);
};

const S = cargar('seguimiento.js', 'Seguimiento');
const LUNES = '2026-03-02'; // el tramo cruza el cambio de hora del 29 de marzo
/* Una media por semana desde LUNES; `n` pesajes en cada una, 7 si no se dice. */
const pesosDe = (medias, n = []) => {
  const pesos = {};
  medias.forEach((kg, s) => {
    for (let d = 0; d < (n[s] ?? 7); d++) pesos[S.sumarDias(LUNES, s * 7 + d)] = kg;
  });
  return pesos;
};
const evaluar = (medias, { n, desde = LUNES, dias = medias.length * 7, kcal = 2400, bmr = 1800, pesoObj = 78 } = {}) =>
  S.evaluar({ pesos: pesosDe(medias, n), desde, hoy: S.sumarDias(LUNES, dias), kcal, bmr: () => bmr, pesoObj });
const aRitmo = (kg, semanas = 3) => Array.from({ length: semanas }, (_, i) => 95 - kg * i);
const conclusion = (medias, op) => { const { estado, delta } = evaluar(medias, op); return [estado, delta]; };

for (const [kg, estado, delta] of [
  [-0.2, 'lento', -200], [0, 'lento', -200], [0.09, 'lento', -200], [0.1, 'lento', -150], [0.29, 'lento', -150],
  [0.3, 'algo-lento', 0], [0.39, 'algo-lento', 0], [0.4, 'bien', 0], [0.6, 'bien', 0], [0.8, 'bien', 0],
  [0.81, 'algo-rapido', 0], [1, 'algo-rapido', 0], [1.01, 'rapido', 100], [1.25, 'rapido', 100], [1.3, 'rapido', 150]
]) igual(`a ${kg} kg/semana`, conclusion(aRitmo(kg)), [estado, delta]);

igual('0,35 durante 4 semanas', conclusion(aRitmo(0.35, 4)), ['algo-lento', 0]);
igual('0,35 durante 5 semanas', conclusion(aRitmo(0.35, 5)), ['algo-lento', -100]);
igual('0,9 durante 5 semanas', conclusion(aRitmo(0.9, 5)), ['algo-rapido', 100]);
igual('más de 1 solo una semana', conclusion([95, 94.5, 92.9]), ['rapido', 0]);
igual('ya en el peso objetivo', conclusion([77, 77, 77]), ['objetivo', 0]);
igual('por debajo del basal', conclusion(aRitmo(0), { kcal: 1900 }), ['suelo', 0]);
igual('sin pesajes', conclusion([]), ['vacio', 0]);

igual('dos semanas no bastan', conclusion([95, 95]), ['espera', 0]);
igual('fecha de decisión', evaluar([95, 95]).revision, '2026-03-23');
igual('el domingo ya pesado se decide', conclusion(aRitmo(0), { dias: 20 }), ['lento', -200]);
igual('el sábado todavía no', conclusion(aRitmo(0), { dias: 19, n: [7, 7, 6] }), ['espera', 0]);
igual('4 pesajes bastan', conclusion(aRitmo(0), { n: [4, 4, 4] }), ['lento', -200]);
igual('3 pesajes no', conclusion(aRitmo(0), { n: [7, 3, 7] }), ['faltan-datos', 0]);
igual('tras un hueco, tres semanas más', evaluar(aRitmo(0), { n: [7, 3, 7] }).revision, '2026-04-06');
igual('semana sin pesajes', conclusion(aRitmo(0), { n: [7, 0, 7] }), ['faltan-datos', 0]);
igual('las semanas anteriores al cambio no cuentan', conclusion(aRitmo(0), { desde: '2026-03-03' }), ['espera', 0]);

/* Peso del perfil. */
const pendiente = (media, peso, pesoDesde) => {
  const p = S.pesoPendiente({ pesos: pesosDe([media]), peso, pesoDesde, hoy: S.sumarDias(LUNES, 7) });
  return p && [p.media, p.motivo];
};
igual('2 kg menos', pendiente(94, 96, LUNES), [94, 'kilos']);
igual('1,9 kg menos y reciente', pendiente(94.1, 96, LUNES), null);
igual('1 kg menos y 3 semanas', pendiente(95, 96, '2026-02-16'), [95, 'tiempo']);
igual('0,4 kg menos y 3 semanas', pendiente(95.6, 96, '2026-02-16'), null);
igual('media anterior al último cambio de peso', pendiente(90, 96, '2026-03-09'), null);

/* El peso nuevo ya resta 40: el ajuste solo pone lo que falta. */
igual('sin doble ajuste al restar', S.ajustePara(2410, -150, 2370), -110);
igual('sin doble ajuste al sumar', S.ajustePara(2300, 100, 2370), 30);

/* Etapas. */
const etapa = { desde: LUNES, kcal: 2400 };
igual('un cambio pequeño no reinicia', S.etapaTras(etapa, 2360, '2026-03-20'), etapa);
const nueva = S.etapaTras(etapa, 2250, '2026-03-20');
igual('uno de 50 o más, sí', nueva.desde, '2026-03-20');
igual('volver atrás el mismo día recupera la etapa', S.etapaTras(nueva, 2400, '2026-03-20'), etapa);

igual('peso con coma', S.leerKg(' 93,4 '), 93.4);
for (const malo of ['', '9', '934', '93,', '93 kg', '30', '-93']) igual(`peso "${malo}"`, S.leerKg(malo), null);
igual('un guardado roto no entra', S.sanear({ pesos: { '2026-02-30': 90, '2026-03-01': '90', '2026-03-02': 90 }, ajuste: 'x' }),
  { pesos: { '2026-03-02': 90 }, ajuste: 0, etapa: null, pesoDesde: null, deshacer: null });

/* =================== GUARDADO =================== */
const CLAVE = 'menu-semanal-deficit';
const almacenCon = crudo => {
  const disco = {};
  // Object.keys(localStorage) da las claves guardadas: los métodos van ocultos.
  const metodos = {
    getItem: k => Object.hasOwn(disco, k) && Object.getOwnPropertyDescriptor(disco, k).enumerable ? disco[k] : null,
    setItem: (k, v) => { disco[k] = String(v); }, removeItem: k => { delete disco[k]; }
  };
  for (const [k, value] of Object.entries(metodos)) Object.defineProperty(disco, k, { value, enumerable: false });
  if (crudo !== undefined) disco[CLAVE] = crudo;
  return { disco, almacen: cargar('almacenamiento.js', 'Almacen', { localStorage: disco }) };
};
const v2 = { v: 2, guardado: 1, perfil: { peso: '91' }, opciones: {}, semana: [1, 2], hechos: ['x'], recetas: { a: 1 } };
{
  const { disco, almacen } = almacenCon(JSON.stringify(v2));
  igual('migrar desde la v2', almacen.leer(), { ...v2, v: 4 });
  igual('copia intacta de la v2', disco[`${CLAVE}-copia-v2`], JSON.stringify(v2));
  almacen.guardar({ perfil: { peso: '90' }, seguimiento: { ajuste: -110 } });
  igual('la v4 se vuelve a leer', almacen.leer().seguimiento, { ajuste: -110 });
  igual('la copia sigue igual', disco[`${CLAVE}-copia-v2`], JSON.stringify(v2));
  almacen.borrar();
  igual('borrar se lleva todo', Object.keys(disco), []);
}
{
  const { almacen } = almacenCon(JSON.stringify({ v: 3, personas: [{ peso: '91' }, {}], semanas: [[1], [2]], modo: 'conjunto', hechos: [] }));
  const p = almacen.leer();
  igual('migrar desde la v3', [p.v, p.perfil, p.semana, p.personas], [4, { peso: '91' }, [1], undefined]);
}
{
  const { disco, almacen } = almacenCon('{roto');
  igual('un guardado ilegible se aparta', [almacen.leer(), disco[`${CLAVE}-copia-vx`]], [null, '{roto']);
}
console.log(`\nSeguimiento y guardado: ${casos} casos.`);

if (avisos.length) console.log('\nAvisos:\n' + avisos.map(a => `  · ${a}`).join('\n'));
if (errores.length) {
  console.error('\nErrores:\n' + errores.map(e => `  ✗ ${e}`).join('\n'));
  process.exit(1);
}
console.log('\n✓ Todos los ingredientes llevan gramos exactos y alimento conocido; el seguimiento y el guardado cumplen sus reglas.');
