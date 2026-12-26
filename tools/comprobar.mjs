#!/usr/bin/env node
/* Comprobador del recetario.
   Uso: node tools/comprobar.mjs

   Falla si algún ingrediente no lleva gramos exactos o usa un alimento
   que no está en la tabla, y avisa si un plato se sale del rango de
   calorías previsto. También falla si a sw.js le falta un fichero de la
   página. Pásalo siempre que toques assets/recetas.js o añadas ficheros. */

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

if (avisos.length) console.log('\nAvisos:\n' + avisos.map(a => `  · ${a}`).join('\n'));
if (errores.length) {
  console.error('\nErrores:\n' + errores.map(e => `  ✗ ${e}`).join('\n'));
  process.exit(1);
}
console.log('\n✓ Todos los ingredientes llevan gramos exactos y alimento conocido.');
