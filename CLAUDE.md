# CLAUDE.md

Página estática que genera menús semanales en déficit calórico. **Es un proyecto
pequeño y quiere seguir siéndolo:** sin framework, sin bundler, sin dependencias
y sin `package.json`. Si una mejora obliga a meter una herramienta de build, casi
siempre la respuesta correcta es no meterla.

## La regla que no se rompe

**Ningún ingrediente sin gramos exactos. Ninguna caloría escrita a mano.**

Cada ingrediente es `{a: 'clave_de_ALIMENTOS', g: numero}` y las macros se
calculan siempre con `macrosDe()`, multiplicando gramos por la tabla de
composición. Las recetas no llevan campos `kcal`, `p`, `hc` ni `g`, y no se deben
añadir: serían una segunda versión de la verdad.

Nada de «al gusto», «un chorrito» ni «verduras variadas» sin cantidad. Si entra
en el plato, entra pesado; también la sal y las especias. Lo defienden
`validar()` en `assets/app.js` y `tools/comprobar.mjs`, y los dos tienen que
seguir funcionando.

## Un solo cálculo para todo

- `calcularDia()` da los gramos definitivos de cada día, ya ajustados al objetivo.
  Semana, compra y batch cooking salen de ahí: no sumes desde la receta en otro
  sitio.
- El ajuste del día no se guarda; se recalcula siempre desde la receta.
- Para refrescar la pantalla, `repintar()`, que pinta las tres vistas a la vez.
- Si cambia la forma de lo que se guarda, sube `VERSION` en
  `assets/almacenamiento.js` y migra desde la anterior. La próxima es la **5**.
- El seguimiento del peso solo propone. Peso y calorías cambian con un botón, en
  `aplicarCambio()`, y el peso nuevo ya mueve kcal: no las cuentes dos veces.

## Antes de tocar nada

| Vas a… | Lee primero |
| --- | --- |
| Añadir o cambiar recetas | [docs/recetario.md](docs/recetario.md) |
| Tocar el código | [docs/arquitectura.md](docs/arquitectura.md) |
| Dar algo por terminado | [docs/pruebas.md](docs/pruebas.md) |
| Retomar el proyecto o planificar | [docs/fases.md](docs/fases.md) |

La app es para **una persona**. La fase de dos personas se probó y se retiró: no
la retomes sin que se pida.

Y una restricción que conviene saber ya: el proyecto se abre a doble clic sobre
`index.html`, así que nada de módulos ES ni de `fetch` a ficheros locales. La excepción es `sw.js`, que
solo actúa servido por HTTP. Si añades un fichero a la página, ponlo también en su
lista `FICHEROS`.

## Comandos

```bash
node tools/comprobar.mjs     # el recetario cuadra; falla si falta un gramo
node tools/servidor.mjs      # http://localhost:4173, necesario para probar el guardado
```

## Al terminar

Si cambia lo que hace la app, actualiza en el mismo cambio el `README.md` y el
documento de `docs/` que toque. Las secciones de la página van numeradas y la
documentación las cita: si mueves una, busca su número.

`.claude/` y `previo/` (versiones antiguas) están en `.gitignore`: son solo
locales y no se suben.

## Idioma

Todo en español: interfaz, comentarios del código, nombres de funciones y
variables, mensajes de commit y documentación. Las claves de `ALIMENTOS` van en
minúscula y sin acentos (`pollo`, `queso_batido`, `pan_masa_madre`).
