# Honest Food

Generador de menú semanal en déficit calórico. Una página, sin dependencias,
sin build y sin servidor: abres `index.html` y funciona.

La idea es sencilla: **todos los ingredientes van pesados**. Ningún plato tiene
las calorías escritas a mano — se calculan sumando los gramos contra una tabla
de composición. Si cambias 200 g de pollo por 250, el plato, el total del día y
la lista de la compra se recalculan solos.

## Qué hace

- **Calcula tus objetivos** con Mifflin-St Jeor: kcal, proteína, grasa e hidratos
  a partir de tu peso, altura, edad, actividad y el déficit que elijas.
- **Genera una semana** de desayuno, comida y cena, con un batido de proteína
  opcional. Puedes fijar los platos que te gusten y volver a tirar los dados solo
  con el resto, o cambiar un plato suelto.
- **Cuadra el día sola**: si te pasas o te quedas a más de 100 kcal del objetivo,
  ajusta los gramos de hidrato y grasa de la cena —y de la comida, si no basta—
  y te dice qué ha cambiado.
- **Sugiere una salsa** por comida, con los gramos de tu ración —30 g, o menos
  si es densa— y sus kcal ya sumadas al plato y al día.
- **Monta la lista de la compra** sumando gramos por alimento y agrupando por
  pasillo del súper, con los gramos ya ajustados y las salsas incluidas.
- **Te dice qué cocinar y cuándo**: una tanda el domingo para lunes, martes y
  miércoles y otra el miércoles para jueves y viernes, con el total en crudo, el
  reparto por plato y casillas para tachar.
- **Imprime en PDF**, en A4 horizontal, el menú (un día por hoja), la lista de la
  compra o el plan de cocina, con el lunes de la semana en el nombre del archivo.
- **Exporta el menú en JSON**: una fila por comida con `dia`, `comida` y `calorias`,
  salsa y batido incluidos.
- **Se instala en el móvil** como una app más y funciona sin conexión.
- **Sigue tu peso**: apuntas el del día, ves la media de cada semana y su cambio, y
  tras tres semanas con las mismas calorías te dice si conviene moverlas. Solo
  propone: nada cambia hasta que pulsas el botón, y se puede deshacer.
- **Recuerda dónde lo dejaste**: perfil, historial de peso, opciones, la semana generada con sus
  bloqueos y las recetas que hayas editado.

## Cómo se usa

Abre `index.html` en el navegador. Nada más.

Para que el guardado automático funcione con seguridad en todos los navegadores,
sírvelo por HTTP en lugar de abrir el fichero directamente:

```bash
node tools/servidor.mjs
```

Y entra en <http://localhost:4173>. También funciona publicado en GitHub Pages.

## Instalarla en el iPhone o el iPad

1. Abre <https://gines-lopez.github.io/honest-food/> en Safari.
2. Pulsa **Compartir** y elige **«Añadir a pantalla de inicio»**.
3. Ábrela una vez con conexión desde el icono. A partir de ahí funciona sin ella.

La app instalada guarda sus datos **aparte de Safari**: empieza de cero, así que
instálala antes de rellenar nada. Si ya habías editado el recetario, llévatelo con
«Copiar recetario». Las versiones nuevas se bajan solas al abrirla con conexión y
se ven la siguiente vez que la abres.

## Dónde se guardan tus datos

En el `localStorage` de tu navegador, y en ningún otro sitio: no hay servidor,
ni cuenta, y tus datos no salen de tu equipo. Lo único que la página pide fuera
son las tipografías de Google Fonts; sin conexión funciona igual, con las del
sistema. El botón **«Borrar datos guardados»**,
bajo los controles de la semana, lo limpia todo. Si abres la página en otro
navegador u otro dispositivo empiezas de cero — para llevarte tu recetario usa
«Copiar recetario» en la sección 06 y pégalo allí.

## Estructura

```
index.html              Estructura de la página. Solo marcado.
manifest.webmanifest    Nombre, colores e iconos de la app instalada.
sw.js                   Copia de la página para funcionar sin conexión.
assets/
  favicon.svg           Icono de la pestaña.
  icono-*.png           Iconos de la app instalada.
  styles.css            Estilos, incluida la hoja de impresión.
  alimentos.js          Tabla de composición por 100 g. La fuente de la verdad.
  recetas.js            Platos y salsas: nombre + ingredientes con sus gramos.
  almacenamiento.js     Guardado en localStorage, aislado del resto.
  seguimiento.js        Reglas del seguimiento del peso, sin tocar la pantalla.
  app.js                Calculadora, generador, ajuste del día, compra, cocina y editor.
  instalacion.js        Registra sw.js y explica cómo instalarla en iOS.
tools/
  comprobar.mjs         Valida el recetario y saca las calorías por plato.
  servidor.mjs          Servidor estático para desarrollo. Opcional.
docs/                   Notas de desarrollo: recetario, arquitectura, pruebas y fases.
```

Los scripts se cargan como scripts clásicos en ese orden, sin módulos ni
`fetch`, que es justo lo que permite abrir el fichero a doble clic.

## Editar recetas

Hay dos caminos:

- **En la propia página**, sección 06: editas el JSON y pulsas «Aplicar cambios».
  El editor rechaza cualquier ingrediente sin gramos o con un alimento que no
  esté en la tabla, así que las macros no pueden desviarse de lo que hay en el plato.
- **En el código**, en `assets/recetas.js`. Después pasa el comprobador:

```bash
node tools/comprobar.mjs
```

El comprobador falla si a `sw.js` le falta un fichero de la página, si falta un gramo, si un alimento no existe, si un plato pasa
de 400 g de patata o boniato o si una comida o cena no tiene nada que ajustar.

Las convenciones del recetario —estilo de los platos, rangos de calorías, cómo
añadir un alimento nuevo— están en [docs/recetario.md](docs/recetario.md).

## Sobre los números

Los gramos son **en crudo**, que es como se compra y como se pesa antes de
cocinar; las conservas van escurridas y las legumbres de bote, ya cocidas.

La tabla de composición usa medias de BEDCA/USDA redondeadas. Sirve para
planificar, no para una analítica: un ±5 % en las cifras no cambia el resultado,
la adherencia durante doce semanas sí.

Esto es una herramienta de planificación, no consejo médico. Si tienes una
condición que afecte a tu alimentación, consúltalo con un profesional.

## Licencia

MIT — ver [LICENSE](LICENSE).
