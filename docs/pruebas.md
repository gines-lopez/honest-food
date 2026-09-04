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
- Fijar un plato y volver a generar: el fijo no cambia, el resto sí.
- Cambiar un plato suelto con ⟳: cambia solo ese, y su salsa.
- Recargar la página: vuelve todo igual —semana, fijos, perfil y opciones—.
- «Borrar datos guardados»: recarga en limpio.
- Lista de la compra: cantidades en gramos, agrupadas por pasillo.
- Apagar «Sugerir salsa»: solo siguen con salsa los platos marcados
  `salsaObligatoria`, y sus kcal se mantienen en el total del día. El resto de
  comidas y cenas muestran «+ Sugerir salsa»; los desayunos, no.
- «+ Sugerir salsa»: sube las kcal del día, ofrece «cambiar» y «quitar», entra
  en la lista de la compra y sobrevive a recargar. «Quitar» lo deshace todo.
- Las dos impresiones: menú (un día por hoja) y lista sola con casillas.

## Al tocar el editor del recetario

Debe rechazar, con mensaje claro: un ingrediente sin `g`, con `g` a cero, con `g`
en texto, y uno cuyo alimento no esté en `ALIMENTOS`. Y aceptar un cambio válido
recalculando semana, macros y lista.
