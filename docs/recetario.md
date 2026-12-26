# Recetario

## Estilo: Honest Greens

Los platos siguen el patrón de Honest Greens. Un plato es un **bowl**, no un guiso:

1. **Base de hidrato** — arroz, quinoa, patata, boniato, pasta integral, pan.
2. **Proteína a la plancha o al horno** — 180–250 g, entera y reconocible.
3. **Dos o tres verduras**, mejor si una va asada y otra cruda.
4. **Un topping graso** que dé gracia — aguacate, feta, parmesano, frutos secos,
   aceitunas, semillas, AOVE.
5. **Una salsa ligera** aparte, que es lo que cambia el plato de país.

Ingredientes reconocibles y poco procesados, nada de rebozados ni cremas pesadas.
Los nombres tienen guasa y van en español: *Pollo Sin Excusas*, *El César se Puso
Fuerte*, *Atún Interestelar*. Uno por plato, con mayúsculas de titular.

## Rangos y topes

- Plato principal (desayuno, comida o cena): **700–850 kcal**, salsa incluida.
- Día completo (tres platos + batido): **2.300–2.600 kcal**.
- Proteína: **45 g o más por plato**. En déficit es lo que protege el músculo.
- **Nunca más de 400 g de patata o boniato.** Por encima de ahí el plato no se
  come, se sufre. Si al bajar el tubérculo el plato se queda corto, súbelo con
  proteína o con grasa, no con más hidrato.
- Un plato que llegue al tope de 400 g va seco: márcalo con
  `salsaObligatoria: true` y llevará salsa aunque el usuario apague las
  sugerencias.
- Salsa: el bote debe dar **6 raciones o más**.

`tools/comprobar.mjs` falla si un tubérculo pasa de 400 g y avisa del resto.

## Las salsas cuentan

La ración de salsa **entra en las macros del plato y del día**. No es un adorno:
una vinagreta son 65 kcal. Si una salsa es densa, dale su propia `racion` en
gramos (`racion: 15` en la vinagreta, `20` en tahini, pesto y chimichurri); si no
la declara, se asume 30 g.

## Añadir una receta

1. Si un ingrediente no está en `ALIMENTOS`, añádelo a `assets/alimentos.js` con
   sus valores **por 100 g de producto crudo** (`kcal`, `p`, `hc`, `g`), su
   `nombre` para mostrar y su `seccion`. Añade `ud` (gramos de una pieza) solo si
   comprar por unidades tiene sentido: huevo, plátano, manzana, naranja, kiwi.
   Si es un hidrato o una grasa, márcalo con `ajusta: true`: son los gramos que
   la app puede mover en la cena y la comida para cuadrar el día.
   Si se adelanta en el batch cooking, dile cómo con `cocina`: `plancha`, `olla`,
   `horno` o `cortar`.
2. Añade el plato al array que toque de `assets/recetas.js`, con los gramos de
   cada ingrediente.
3. Ejecuta `node tools/comprobar.mjs` y ajusta las raciones hasta que el plato
   caiga dentro del rango.

Las secciones válidas son las cinco de `SECCIONES` en `app.js`: `Carne y pescado`,
`Huevos y lácteos`, `Fruta y verdura`, `Hidratos y despensa` y `Otros`. Un
alimento con una sección distinta acaba en `Otros`.

Los gramos son **en crudo**: así se compra y así se pesa antes de cocinar. Las
conservas van escurridas y las legumbres de bote, ya cocidas.
