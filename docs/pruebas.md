# Pruebas

No hay suite de tests. Hay dos comandos y una lista de comprobación.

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

## Al tocar el editor del recetario

Debe rechazar, con mensaje claro: un ingrediente sin `g`, con `g` a cero, con `g`
en texto, y uno cuyo alimento no esté en `ALIMENTOS`. Y aceptar un cambio válido
recalculando semana, macros y lista.
