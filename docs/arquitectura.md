# Arquitectura

## La restricción que manda

El proyecto se abre a doble clic sobre `index.html`. Eso prohíbe módulos ES y
`fetch` a ficheros locales, porque ambos se rompen en `file://`. Los scripts son
clásicos y se comunican por variables globales, cargados en este orden:

```
alimentos.js  →  recetas.js  →  almacenamiento.js  →  seguimiento.js  →  app.js  →  instalacion.js
```

`alimentos.js` define `ALIMENTOS` (tabla de composición por 100 g),
`recetas.js` define `RECETAS`, `almacenamiento.js` define `Almacen`
y `seguimiento.js`, `Seguimiento`.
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
                        Los de 32 y 192 son también el favicon donde no se lee el SVG.
assets/alimentos.js     Tabla de composición. La fuente de la verdad.
assets/recetas.js       Platos y salsas: nombre + ingredientes con sus gramos.
assets/almacenamiento.js  localStorage, aislado del resto.
assets/seguimiento.js   Reglas del peso: semanas, ritmo y propuesta. Sin DOM.
assets/app.js           Calculadora, seguimiento, generador, render, lista y editor.
assets/instalacion.js   Registro de sw.js y nota de instalación en iOS.
tools/comprobar.mjs     Valida el recetario y prueba el seguimiento y el guardado.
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
07. Las macros de la ración se suman **al plato y al día**. Ojo con el orden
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
lista (y el texto de la sección 05). `calcularTanda()` suma comidas y cenas desde
`calcularDia()`, y el campo `cocina` de cada alimento lo coloca en su grupo; sin
él, el alimento se pone el mismo día. Lo tachado se guarda en `hechos`, un campo
opcional: la marca lleva los gramos, así que si cambia la cantidad se destacha, y
generar otra semana lo vacía.

`repintar()` pinta semana, compra y cocina juntas. Úsala siempre: si se repinta
solo una, dejan de contar lo mismo.

## Impresión

`imprimir('menu' | 'lista' | 'batch')` pone la clase del modo en `body` y cambia
`document.title`, que es de donde el navegador saca el nombre del PDF
(`nombreArchivo()`). `afterprint` lo deshace todo. Los tamaños de letra de
`@media print` están medidos para que cada día, la lista y el plan quepan en una
hoja: si los subes, comprueba que no desborden.

## Exportar el menú

`exportarMenu()` descarga `menu_ddmmaa.json`, con el mismo nombre que el PDF. Es una
lista plana de `{dia, comida, calorias}` que `menuParaExportar()` saca de
`calcularDia()`. Si hay salsa, va en el nombre (`plato + salsa`) porque sus kcal ya
están en el plato; el batido es una fila más. Las filas de un día suman su total.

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

## Seguimiento del peso

`seguimiento.js` recibe datos y devuelve conclusiones; no cambia nada. Los pesos
son `{ 'AAAA-MM-DD': kg }`, así que solo cabe uno por día.

- **Semana válida:** de lunes a domingo, con 4 pesajes o más. Cuenta cuando ha
  terminado, o el mismo domingo si ya hay pesaje, para decidir antes de cocinar.
- **Etapa:** los días con las mismas calorías. Empieza otra si el objetivo se
  aleja 50 kcal o más del inicial; volver atrás el mismo día la recupera.
- **Decisión (`evaluar()`):** hacen falta 3 semanas válidas y seguidas dentro de la
  etapa. El ritmo es la media de sus dos cambios. Si falta algo, dice qué.

| Baja por semana | Propuesta |
| --- | --- |
| < 0,1 kg, o sube | −200 kcal |
| 0,1–0,3 | −150 |
| 0,3–0,4 | esperar; −100 si a las 5 semanas sigue por debajo de 0,4 |
| 0,4–0,8 | nada |
| 0,8–1 | esperar; +100 si a las 5 semanas sigue por encima de 0,8 |
| > 1 | +100, o +150 por encima de 1,25; solo si los dos cambios pasan de 1 |

No resta si la media ya está en el peso objetivo ni si el resultado baja del
metabolismo basal.

**El ajuste no se aplica dos veces.** El objetivo es la fórmula más
`seguimiento.ajuste`. Actualizar el peso ya mueve la fórmula, así que al aceptar se
hacen las dos cosas a la vez y `ajustePara()` guarda solo lo que falta: con 96 → 93 kg
la fórmula resta 40 y, si tocaban −150, el ajuste es −110.

`pesoPendiente()` avisa de actualizar el perfil si la media se aleja 2 kg, o 0,5 kg
pasadas 3 semanas. `aplicarCambio()` es la única puerta que cambia peso o calorías
desde el seguimiento, y guarda lo anterior en `deshacer` hasta el siguiente cambio.

`refrescarObjetivos()` recalcula y repinta sin guardar; `calcularObjetivos()`, además,
guarda. La primera es la que se usa al leer lo que ha guardado otra pestaña: si
guardara, las dos se contestarían sin parar.

## Persistencia

Todo el guardado vive en `assets/almacenamiento.js`, detrás de `Almacen`.
`app.js` solo llama a `guardar()`, `guardarPronto()` y `restaurar()`.

Se guardan el perfil, las opciones, el seguimiento del peso, la semana generada con sus bloqueos y —solo
si difiere del original— el recetario editado. Esa condición es deliberada: quien
no ha tocado el recetario recibe las recetas nuevas al actualizar la página.

**Si cambias la forma de lo que se guarda, sube `VERSION` en
`almacenamiento.js` y añade el paso a `migrar()`.** La actual es la 4, que añadió
`seguimiento`; se migra desde la 2 y desde la 3, la prueba de dos personas ya
retirada, de la que queda la primera. Antes de escribir encima, lo que no sea de la
versión actual se copia tal cual en `menu-semanal-deficit-copia-v2` (o `v3`, o `vx` si
no se entiende). `borrar()` se lleva también las copias.

Con dos pestañas abiertas, `alCambiarFuera()` hace que la otra lea lo recién guardado;
sin eso, su siguiente guardado pisaría el historial de peso con uno más viejo.

`semanaValida()` en `app.js` es la otra
red: descarta una semana guardada cuyos índices ya no existan en el recetario.
