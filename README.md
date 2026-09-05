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
- **Genera una semana** de desayuno, comida y cena. Puedes fijar los platos que
  te gusten y volver a tirar los dados solo con el resto.
- **Sugiere una salsa** por comida, con su receta y sus kcal por ración de 30 g.
- **Monta la lista de la compra** sumando gramos por alimento y agrupando por
  pasillo del súper, salsas incluidas.
- **Imprime en PDF** el menú (un día por hoja) o solo la lista de la compra,
  con casillas para ir tachando.
- **Recuerda dónde lo dejaste**: perfil, opciones, la semana generada con sus
  bloqueos y las recetas que hayas editado.

## Cómo se usa

Abre `index.html` en el navegador. Nada más.

Para que el guardado automático funcione con seguridad en todos los navegadores,
sírvelo por HTTP en lugar de abrir el fichero directamente:

```bash
node tools/servidor.mjs
```

Y entra en <http://localhost:4173>. También funciona publicado en GitHub Pages.

## Dónde se guardan tus datos

En el `localStorage` de tu navegador, y en ningún otro sitio: no hay servidor,
ni cuenta, ni nada que salga de tu equipo. El botón **«Borrar datos guardados»**,
bajo los controles de la semana, lo limpia todo. Si abres la página en otro
navegador u otro dispositivo empiezas de cero — para llevarte tu recetario usa
«Copiar recetario» en la sección 04 y pégalo allí.

## Estructura

```
index.html              Estructura de la página. Solo marcado.
assets/
  styles.css            Estilos, incluida la hoja de impresión.
  alimentos.js          Tabla de composición por 100 g. La fuente de la verdad.
  recetas.js            Platos y salsas: nombre + ingredientes con sus gramos.
  almacenamiento.js     Guardado en localStorage, aislado del resto.
  app.js                Calculadora, generador, render, lista y editor.
tools/
  comprobar.mjs         Valida el recetario y saca las calorías por plato.
  servidor.mjs          Servidor estático para desarrollo. Opcional.
docs/                   Notas de desarrollo: recetario, arquitectura, pruebas y fases.
```

Los scripts se cargan como scripts clásicos en ese orden, sin módulos ni
`fetch`, que es justo lo que permite abrir el fichero a doble clic.

## Editar recetas

Hay dos caminos:

- **En la propia página**, sección 04: editas el JSON y pulsas «Aplicar cambios».
  El editor rechaza cualquier ingrediente sin gramos o con un alimento que no
  esté en la tabla, así que las macros no pueden desviarse de lo que hay en el plato.
- **En el código**, en `assets/recetas.js`. Después pasa el comprobador:

```bash
node tools/comprobar.mjs
```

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
