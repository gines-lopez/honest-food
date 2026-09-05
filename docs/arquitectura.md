# Arquitectura

## La restricción que manda

El proyecto se abre a doble clic sobre `index.html`. Eso prohíbe módulos ES y
`fetch` a ficheros locales, porque ambos se rompen en `file://`. Los scripts son
clásicos y se comunican por variables globales, cargados en este orden:

```
alimentos.js  →  recetas.js  →  almacenamiento.js  →  app.js
```

`alimentos.js` define `ALIMENTOS` (tabla de composición por 100 g),
`recetas.js` define `RECETAS`, `almacenamiento.js` define `Almacen`.
`app.js` es el único que toca el DOM.

## Ficheros

```
index.html              Estructura. Solo marcado.
assets/styles.css       Estilos, incluida la hoja de impresión.
assets/favicon.svg      Marca «HF» en blanco y negro; se invierte en tema oscuro.
assets/alimentos.js     Tabla de composición. La fuente de la verdad.
assets/recetas.js       Platos y salsas: nombre + ingredientes con sus gramos.
assets/almacenamiento.js  localStorage, aislado del resto.
assets/app.js           Calculadora, generador, render, lista y editor.
tools/comprobar.mjs     Valida el recetario y saca las calorías por plato.
tools/servidor.mjs      Servidor estático de desarrollo.
.nojekyll               Le dice a GitHub Pages que sirva los ficheros tal cual.
```

## De dónde salen las macros

Ningún plato guarda sus calorías. `macrosDe(ingredientes)` multiplica los gramos
de cada ingrediente por su ficha en `ALIMENTOS` y suma. Por eso la lista de la
compra es una suma directa por alimento —sin adivinar nombres— y por eso cambiar
un gramaje recalcula el plato, el día y la compra a la vez.

La salsa también cuenta: `macrosRacion(salsa)` escala el bote entero a la ración
que acaba en el plato, y esas macros se suman **al plato y al día**. Ojo con el
orden en `pintarSemana()`: el total del día se acumula después de meter la salsa
en `m`, nunca antes.

`llevaSalsa()` es la única regla de si un plato lleva salsa, por tres motivos:
el interruptor general, `salsaObligatoria` en el plato, o `salsaExtra[comida]`
en el día porque el usuario la pidió con el botón «+ Sugerir salsa». Solo se
puede quitar la tercera. Al generar semana nueva, `salsaExtra` se limpia salvo
en los platos fijados. Es un campo opcional con valor por defecto, así que un
guardado anterior se restaura sin problema y no hace falta subir `VERSION`.

## Persistencia

Todo el guardado vive en `assets/almacenamiento.js`, detrás de `Almacen`.
`app.js` solo llama a `guardar()`, `guardarPronto()` y `restaurar()`.

Se guardan el perfil, las opciones, la semana generada con sus bloqueos y —solo
si difiere del original— el recetario editado. Esa condición es deliberada: quien
no ha tocado el recetario recibe las recetas nuevas al actualizar la página.

**Si cambias la forma de lo que se guarda, sube `VERSION` en
`almacenamiento.js`.** Un paquete con versión distinta se descarta entero, que es
mejor que restaurar un estado a medias. `semanaValida()` en `app.js` es la otra
red: descarta una semana guardada cuyos índices ya no existan en el recetario.
