# Fases de desarrollo

Cada fase tiene que dejar el proyecto **funcionando y pequeño**. Las reglas de
[CLAUDE.md](../CLAUDE.md) no se negocian por avanzar: sin build, sin
dependencias y ningún ingrediente sin gramos.

De la fase 3 en adelante esto es un boceto, no un compromiso.

## Fase 1 — Una persona ✅

Calculadora de objetivos, generador de semana con platos fijables y salsas,
lista de la compra por pasillo, impresión en PDF y editor del recetario. Las
macros se calculan desde los gramos. El estado vive en localStorage.

## Fase 2 — Dos personas (aparcada)

Se llegó a montar y se retiró: la app se queda en una persona. Lo que sigue es
el diseño, por si se retoma.

**Objetivo.** Que dos personas con objetivos distintos coman del mismo menú.
Por defecto **conjunto**: se cocina una vez y lo que cambia son los gramos del
plato. El modo **separado**, cada uno con su semana, queda a un clic.

### Decisiones

**Se escala por grupos, no todo por igual.** Multiplicar el plato entero por un
factor obligaría a pesar 1,4 g de canela y a comer menos brócoli, que es justo
lo contrario de lo que interesa en déficit. Cada alimento declara un `grupo` en
`alimentos.js`:

| Grupo | ¿Escala? | Ejemplos |
| --- | --- | --- |
| `proteina`, `hidrato`, `grasa` | sí | pollo, arroz, plátano, AOVE, nueces |
| `verdura`, `condimento` | no | brócoli, espinacas, ajo, canela, sal |

En calorías la parte fija es pequeña (del 1 % al 14 % del plato), así que el
resultado se parece a una regla de tres. La diferencia está en lo que importa:
el volumen del plato y la saciedad se conservan, y no acabas pesando especias
con dos decimales.

**El factor sale de una ecuación.** Con la parte fija `F` y la escalable `E`
del plato, y el objetivo calórico de esa persona para esa comida:

```
k = (objetivo − F) / E
```

Acotado a **k ∈ [0,5 , 1,5]**. Fuera de ese rango el plato deja de ser el mismo
plato: la app avisa y propone el modo separado en lugar de deformarlo.

**Gramos redondeados a 5 g**, con mínimo de 5 g. Y las macros que se muestran
salen de los gramos **ya redondeados**: nada de enseñar un ideal teórico que la
báscula no puede dar. Es la regla de la casa aplicada al escalado.

**Migración, no borrón.** `VERSION` sube a 3 porque cambia la forma del guardado
(`perfil` → `personas[]`, `semana` → `semanas[]`), pero con migración desde v2:
el perfil pasa a `personas[0]` y la semana a `semanas[0]`. Nadie pierde su
semana por actualizar.

### Alcance

- Sección 01 con dos perfiles y un botón para añadir o quitar el segundo.
- Selector conjunto/separado, visible solo con dos personas. Arranca en conjunto.
- Conjunto: una tarjeta por día, gramos de los dos (`200 / 130 g pechuga de
  pollo`) y totales y aviso propios de cada persona.
- Separado: una semana por persona, con pestañas.
- Lista de la compra sumando a las dos. **Contar raciones de salsa, no botes:**
  con dos personas una salsa puede necesitar tanda y media.
- Impresión con los gramos de ambos.

**No entra:** tres o más personas, nombres libres de perfil, historial de semanas.

### Hecho cuando

- Con una sola persona todo se comporta exactamente igual que en la fase 1.
- Añadir la segunda arranca en conjunto, sin preguntar nada.
- Los gramos escalados son múltiplos de 5 y las macros salen de esos gramos.
- Cada persona tiene su propio aviso de día cuadrado.
- La compra cubre a las dos, con las tandas de salsa necesarias.
- Un guardado de la fase 1 se restaura con su semana intacta.
- `node tools/comprobar.mjs` sigue pasando.

### Riesgo conocido

Con una pareja tipo —96 kg y 60 kg, que dan 2.410 y 1.650 kcal— la `k` queda
entre 0,63 y 0,68 en los 25 platos: cómodo. El suelo de 0,5 se toca cuando el
objetivo de la segunda persona baja de ~1.370 kcal, y ahí el plato se queda sin
volumen por mucho que cuadren las macros. Ese es el caso que justifica el modo
separado, y hay que avisarlo claro, no esconderlo.

## Fase 3 — Preferencias y exclusiones ← siguiente

Marcar por persona lo que no se come —alergia, manía, «pescado no»— y que el
generador lo respete. Con dos personas comiendo del mismo plato deja de ser un
lujo: si uno no come pescado, el modo conjunto necesita saberlo.

## Fase 4 — Seguimiento y ajuste

Registrar el peso diario, calcular la media semanal y aplicar las reglas de
ajuste que la sección 06 ya predica. Hoy la app calcula un objetivo y nunca se
entera de si está funcionando.

## Fase 5 — Llevarse el plan

Exportar e importar recetario y perfiles a fichero, que hoy solo hay
portapapeles. La página ya está publicada en GitHub Pages y se puede instalar en
el móvil.

## Pendientes sueltos

No son fase; caben en cualquier momento:

- Toppings dulces para desayunos, para que puedan tener su botón de salsa.
- Repasar la tabla de composición contra BEDCA cuando crezca el recetario.
