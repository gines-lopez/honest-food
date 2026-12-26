# Pruebas

No hay suite de tests. Hay dos comandos y una lista de comprobación. Las reglas del
seguimiento y la migración del guardado sí se prueban solas, en `comprobar.mjs`.

## Siempre

```bash
node tools/comprobar.mjs     # el recetario cuadra; falla si falta un gramo
node tools/servidor.mjs      # y luego mirar http://localhost:4173
```

Hay que servirlo por HTTP para probar el guardado: en `file://` algunos
navegadores bloquean `localStorage` y la app se degrada a funcionar sin memoria.
Ese es el comportamiento correcto, pero entonces no estás probando nada.

## Al tocar el generador o el render

- Generar semana: siete días, y con el perfil por defecto los siete avisan
  «Día cuadrado con tu objetivo».
- Cambiar el peso hasta que el día se desvíe: la cena dice qué gramos ha movido,
  el día queda cuadrado y la lista de la compra cambia con ella. Si
  la cena no basta, se ajusta también la comida; y con un objetivo muy lejano, el
  aviso explica que ninguna de las dos da más de sí.
- Fijar un plato y volver a generar: el fijo no cambia, el resto sí.
- Con «Sin repetir platos» y algo fijado: el plato fijo no vuelve a salir otro
  día, y ningún desayuno sale más de dos veces.
- Cambiar un plato suelto con ⟳: cambia solo ese, y su salsa.
- Recargar la página: vuelve todo igual —semana, fijos, perfil y opciones—.
- «Borrar datos guardados»: recarga en limpio.
- Lista de la compra: cantidades en gramos, agrupadas por pasillo.
- Apagar «Sugerir salsa»: solo siguen con salsa los platos marcados
  `salsaObligatoria`, y sus kcal se mantienen en el total del día. El resto de
  comidas y cenas muestran «+ Sugerir salsa»; los desayunos, no.
- «Cómo se prepara tu ración» enseña los gramos de una ración (unos 30 g en
  total), no los del bote, y la compra suma solo esas raciones.
- «+ Sugerir salsa»: sube las kcal del día, ofrece «cambiar» y «quitar», entra
  en la lista de la compra y sobrevive a recargar. «Quitar» lo deshace todo.
- Las impresiones salen en A4 horizontal: el menú, un día por hoja con desayuno,
  comida y cena en tres columnas; la lista, sola, con casillas y tres columnas por
  pasillo.
- El PDF se propone como `menu_`, `lista_` o `batch_` más el lunes de la semana en
  `ddmmaa` (en sábado y domingo, el lunes siguiente), y al cerrar el diálogo la
  pestaña recupera su título.
- «Exportar JSON» descarga `menu_ddmmaa.json`: las `calorias` de cada día suman el
  total que enseña su tarjeta, con el batido y la salsa encendidos y apagados.

## Al tocar el batch cooking

- Domingo lleva los platos de lunes a miércoles y la otra tanda, jueves y viernes.
- El total de cada alimento es la suma de su reparto, con los gramos ya ajustados.
- Tachar algo sobrevive a recargar; cambiar un plato con ⟳ recalcula la tanda y
  generar otra semana vacía lo tachado.
- Cambiar el peso actualiza a la vez semana, compra y cocina.
- «Imprimir plan»: solo el plan, en una hoja A4 horizontal con una columna por tanda.

## Al tocar la instalación o `sw.js`

En <http://127.0.0.1:4173>, que en `localhost` no se activa:

- Abrir, parar el servidor y recargar: la página sale entera, con su semana.
- Cambiar un fichero y recargar dos veces: la primera sale lo viejo; la segunda, lo nuevo.
- En un iPhone, con la página publicada: la nota de instalación se ve en Safari y
  no en la app instalada, que abre sin barras del navegador y en modo avión.
- Imprimir desde la app instalada: el menú, la lista y el plan.

## Al tocar el seguimiento

Usa <http://prueba.localhost:4173>: es otro origen, con su propio guardado, y no pisa
tus datos de `localhost`. Si pruebas en el tuyo, recarga al terminar.

- Escribir el peso y pulsar Intro lo apunta en hoy, con coma o con punto. Una fecha
  futura o un peso absurdo se rechazan, y uno a más de 3 kg del cercano pregunta.
- «corregir» y «borrar» cambian la media y la propuesta al momento.
- Con 5 pesajes por semana durante tres semanas (93,4, 93,2 y 93), el perfil en 96 kg
  y «Con estas calorías desde» en la primera: propone −150, de 2410 a 2260.
- Aceptar deja el ajuste en −110, cambia a la vez semana, compra y cocina, y
  «Deshacer» lo devuelve todo a como estaba, también tras recargar.
- Quitar pesajes de una semana: dice cuál se ha quedado corta y no propone calorías.
- Con dos pestañas: lo apuntado en una aparece en la otra sin recargar.
- «Borrar datos guardados» avisa de que se pierde el historial de peso.

## Al tocar el editor del recetario

Debe rechazar, con mensaje claro: un ingrediente sin `g`, con `g` a cero, con `g`
en texto, y uno cuyo alimento no esté en `ALIMENTOS`. Y aceptar un cambio válido
recalculando semana, macros y lista.
