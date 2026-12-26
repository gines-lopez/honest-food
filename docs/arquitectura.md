# Arquitectura

## La restricción que manda

El proyecto se abre a doble clic sobre `index.html`. Eso prohíbe módulos ES y
`fetch` a ficheros locales, porque ambos se rompen en `file://`. Los scripts son
clásicos y se comunican por variables globales, cargados en este orden:

```
alimentos.js  →  recetas.js  →  almacenamiento.js  →  app.js  →  instalacion.js
```

`alimentos.js` define `ALIMENTOS` (tabla de composición por 100 g),
`recetas.js` define `RECETAS`, `almacenamiento.js` define `Almacen`.
`app.js` es el único que toca el DOM, salvo la nota de instalación, que la enseña
`instalacion.js`.

## Ficheros

```
index.html              Estructura. Solo marcado.
manifest.webmanifest    Nombre, colores e iconos de la app instalada.
sw.js                   Service worker: la copia para funcionar sin conexión.
assets/styles.css       Estilos, incluida la hoja de impresión.
assets/favicon.svg      Marca «HF» en blanco y negro; se invierte en tema oscuro.
assets/icono-*.png      La misma marca a sangre, sin transparencia: iOS redondea.
assets/alimentos.js     Tabla de composición. La fuente de la verdad.
assets/recetas.js       Platos y salsas: nombre + ingredientes con sus gramos.
assets/almacenamiento.js  localStorage, aislado del resto.
assets/app.js           Calculadora, generador, render, lista y editor.
assets/instalacion.js   Registro de sw.js y nota de instalación en iOS.
tools/comprobar.mjs     Valida el recetario y saca las calorías por plato.
tools/servidor.mjs      Servidor estático de desarrollo.
.nojekyll               Le dice a GitHub Pages que sirva los ficheros tal cual.
```

## De dónde salen las macros

Ningún plato guarda sus calorías. `macrosDe(ingredientes)` multiplica los gramos
de cada ingrediente por su ficha en `ALIMENTOS` y suma. Por eso la lista de la
compra es una suma directa por alimento —sin adivinar nombres— y por eso cambiar
un gramaje recalcula el plato, el día y la compra a la vez.

La salsa también cuenta: `porcionSalsa(salsa)` reduce el bote a la ración, en
medios gramos, y de esos gramos salen `macrosRacion(salsa)`, lo que se enseña en
la semana y lo que se compra. El bote entero solo se ve en la tabla de la sección
06. Las macros de la ración se suman **al plato y al día**. Ojo con el orden
en `calcularDia()`: el total del día se acumula después de meter la salsa
en `m`, nunca antes.

`llevaSalsa()` es la única regla de si un plato lleva salsa, por tres motivos:
el interruptor general, `salsaObligatoria` en el plato, o `salsaExtra[comida]`
en el día porque el usuario la pidió con el botón «+ Sugerir salsa». Solo se
puede quitar la tercera. Al generar semana nueva, `salsaExtra` se limpia salvo
en los platos fijados. Es un campo opcional con valor por defecto, así que un
guardado anterior se restaura sin problema y no hace falta subir `VERSION`.

## La cena y la comida cuadran el día

`calcularDia(dia)` devuelve cada comida con sus gramos definitivos y el total, y
es la única fuente de la semana y de la lista de la compra. Si el día se desvía
más de 100 kcal del objetivo, `ajustarA()` mueve los ingredientes de la cena con
`ajusta: true` (hidratos y grasas) entre ×0,5 y ×1,5, en múltiplos de 5 g y sin
pasar de 400 g de tubérculo. Si con la cena en su límite el desvío sigue pasando
de 100 kcal, hace lo mismo con la comida (`ORDEN_AJUSTE`). Proteína, verdura y condimentos no se tocan, y las
macros salen de los gramos ya redondeados.

El ajuste **no se guarda**: se recalcula desde la receta, así que cambiar el peso,
un plato o la salsa lo rehace solo. Si ni en el límite cuadra, el aviso lo dice.

## Batch cooking

`TANDAS` dice qué día se cocina y para cuáles: cambiar la rutina es cambiar esa
lista (y el texto de la sección 04). `calcularTanda()` suma comidas y cenas desde
`calcularDia()`, y el campo `cocina` de cada alimento lo coloca en su grupo; sin
él, el alimento se pone el mismo día. Lo tachado se guarda en `hechos`, un campo
opcional: la marca lleva los gramos, así que si cambia la cantidad se destacha, y
generar otra semana lo vacía.

`repintar()` pinta semana, compra y cocina juntas. Úsala siempre: si se repinta
solo una, dejan de contar lo mismo.

## Impresión

`imprimir('menu' | 'lista' | 'batch')` pone la clase del modo en `body` y cambia
`document.title`, que es de donde el navegador saca el nombre del PDF
(`nombrePdf()`). `afterprint` lo deshace todo. Los tamaños de letra de
`@media print` están medidos para que cada día, la lista y el plan quepan en una
hoja: si los subes, comprueba que no desborden.

## Instalación y uso sin conexión

`sw.js` sirve siempre la copia guardada, y la página, ya cargada, le pide que la
refresque. Lo publicado se ve por tanto **en la segunda apertura**. `addAll()`
guarda todos los ficheros o ninguno, así que no se mezclan versiones y no hay
número de versión que subir. Al añadir un fichero a la página hay que ponerlo en
`FICHEROS`; si falta, `tools/comprobar.mjs` falla.

`instalacion.js` va aparte de `app.js` a propósito: si `app.js` se rompiera, la
copia rota seguiría pidiendo la versión que la arregla.

En `file://` no hay service worker, y en `localhost` no se registra para no ver
ficheros viejos al desarrollar. Para probarlo está <http://127.0.0.1:4173>.

## Persistencia

Todo el guardado vive en `assets/almacenamiento.js`, detrás de `Almacen`.
`app.js` solo llama a `guardar()`, `guardarPronto()` y `restaurar()`.

Se guardan el perfil, las opciones, la semana generada con sus bloqueos y —solo
si difiere del original— el recetario editado. Esa condición es deliberada: quien
no ha tocado el recetario recibe las recetas nuevas al actualizar la página.

**Si cambias la forma de lo que se guarda, sube `VERSION` en
`almacenamiento.js`.** Un paquete con versión distinta se descarta entero, que es
mejor que restaurar un estado a medias. Hay una excepción: la 3, de la prueba de
dos personas ya retirada, se lee quedándose con la primera; por eso la próxima
versión será la 4. `semanaValida()` en `app.js` es la otra
red: descarta una semana guardada cuyos índices ya no existan en el recetario.
