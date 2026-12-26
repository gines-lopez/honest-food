/* ============================================================
   TABLA DE COMPOSICIÓN — valores por 100 g de producto crudo
   (salvo las conservas, que van escurridas).

   De aquí salen TODAS las macros de la aplicación: ninguna receta
   lleva calorías escritas a mano. Si cambias un gramaje, el plato,
   el día y la lista de la compra se recalculan solos.

   ud  = gramos de una pieza, para poder mostrar "110 g (2 uds)".
   seccion = pasillo del súper, para agrupar la lista de la compra.
   cocina  = cómo se adelanta en el batch cooking: plancha, olla, horno o
             cortar. Sin este campo, se pone el mismo día al montar el plato.
   ajusta  = hidrato o grasa cuyos gramos puede mover la app en la cena
             y la comida para cuadrar el día. Proteína, verdura y condimentos, nunca.

   Valores redondeados de BEDCA/USDA. Son medias: úsalos como guía,
   no como analítica de laboratorio.
   ============================================================ */
const ALIMENTOS = {
  /* ---------- Carne y pescado ---------- */
  pollo:         { nombre:'Pechuga de pollo',        seccion:'Carne y pescado', cocina:'plancha', kcal:110, p:23,   hc:0,   g:1.9 },
  pavo:          { nombre:'Pechuga de pavo',         seccion:'Carne y pescado', cocina:'plancha', kcal:105, p:22.5, hc:0,   g:1.5 },
  ternera:       { nombre:'Ternera magra',           seccion:'Carne y pescado', cocina:'plancha', kcal:130, p:21.5, hc:0,   g:4.5 },
  lomo_cerdo:    { nombre:'Lomo de cerdo',           seccion:'Carne y pescado', cocina:'plancha', kcal:137, p:21.4, hc:0,   g:5.7 },
  vacuno_5:      { nombre:'Carne picada vacuno 5%',  seccion:'Carne y pescado', cocina:'plancha', kcal:130, p:21,   hc:0,   g:5   },
  merluza:       { nombre:'Merluza',                 seccion:'Carne y pescado', cocina:'plancha', kcal:72,  p:17,   hc:0,   g:0.8 },
  salmon:        { nombre:'Salmón',                  seccion:'Carne y pescado', cocina:'plancha', kcal:208, p:20,   hc:0,   g:13.5 },
  atun:          { nombre:'Atún al natural',         seccion:'Carne y pescado', kcal:108, p:24,   hc:0,   g:1   },

  /* ---------- Huevos y lácteos ---------- */
  huevo:         { nombre:'Huevo',                   seccion:'Huevos y lácteos', kcal:143, p:12.6, hc:0.7, g:9.9, ud:55 },
  clara:         { nombre:'Clara de huevo',          seccion:'Huevos y lácteos', kcal:48,  p:11,   hc:0.7, g:0.2 },
  queso_batido:  { nombre:'Queso fresco batido 0%',  seccion:'Huevos y lácteos', kcal:47,  p:8,    hc:4,   g:0.2 },
  yogur_prote:   { nombre:'Yogur alto en proteína',  seccion:'Huevos y lácteos', kcal:60,  p:10,   hc:4,   g:0.5 },
  yogur_griego:  { nombre:'Yogur griego 0%',         seccion:'Huevos y lácteos', kcal:57,  p:10,   hc:3.6, g:0.4 },
  yogur_natural: { nombre:'Yogur natural',           seccion:'Huevos y lácteos', kcal:61,  p:3.5,  hc:4.7, g:3.3 },
  feta:          { nombre:'Queso feta ligero',       seccion:'Huevos y lácteos', ajusta:true, kcal:180, p:15,   hc:3,   g:12  },
  parmesano:     { nombre:'Parmesano',               seccion:'Huevos y lácteos', ajusta:true, kcal:400, p:33,   hc:3.5, g:28  },

  /* ---------- Fruta y verdura ---------- */
  brocoli:       { nombre:'Brócoli',                 seccion:'Fruta y verdura', cocina:'horno', kcal:34, p:2.8, hc:3,   g:0.4 },
  zanahoria:     { nombre:'Zanahoria',               seccion:'Fruta y verdura', cocina:'cortar', kcal:41, p:0.9, hc:8,   g:0.2 },
  pepino:        { nombre:'Pepino',                  seccion:'Fruta y verdura', cocina:'cortar', kcal:15, p:0.7, hc:2.2, g:0.1 },
  tomate:        { nombre:'Tomate',                  seccion:'Fruta y verdura', cocina:'cortar', kcal:18, p:0.9, hc:3.5, g:0.2 },
  cherry:        { nombre:'Tomate cherry',           seccion:'Fruta y verdura', cocina:'cortar', kcal:20, p:0.9, hc:4,   g:0.2 },
  espinacas:     { nombre:'Espinacas',               seccion:'Fruta y verdura', cocina:'cortar', kcal:23, p:2.9, hc:1.4, g:0.4 },
  rucula:        { nombre:'Rúcula',                  seccion:'Fruta y verdura', cocina:'cortar', kcal:25, p:2.6, hc:2,   g:0.7 },
  lechuga:       { nombre:'Lechuga / mezcla ensalada', seccion:'Fruta y verdura', cocina:'cortar', kcal:15, p:1.4, hc:1.5, g:0.2 },
  esparragos:    { nombre:'Espárragos',              seccion:'Fruta y verdura', cocina:'horno', kcal:20, p:2.2, hc:2,   g:0.1 },
  calabacin:     { nombre:'Calabacín',               seccion:'Fruta y verdura', cocina:'horno', kcal:17, p:1.2, hc:2,   g:0.3 },
  cebolla:       { nombre:'Cebolla',                 seccion:'Fruta y verdura', cocina:'cortar', kcal:40, p:1.1, hc:9,   g:0.1 },
  pimiento:      { nombre:'Pimiento',                seccion:'Fruta y verdura', cocina:'horno', kcal:26, p:1,   hc:5,   g:0.3 },
  pimiento_asado:{ nombre:'Pimiento rojo asado',     seccion:'Fruta y verdura', kcal:30, p:1,   hc:6,   g:0.3 },
  champinon:     { nombre:'Champiñones',             seccion:'Fruta y verdura', cocina:'horno', kcal:22, p:3.1, hc:1,   g:0.3 },
  lombarda:      { nombre:'Col lombarda',            seccion:'Fruta y verdura', cocina:'cortar', kcal:31, p:1.4, hc:6,   g:0.2 },
  verduras_wok:  { nombre:'Verduras variadas (horno/wok)', seccion:'Fruta y verdura', cocina:'horno', kcal:35, p:2, hc:5, g:0.3 },
  edamame:       { nombre:'Edamame',                 seccion:'Fruta y verdura', cocina:'olla', kcal:122, p:11,  hc:8,  g:5   },
  maiz:          { nombre:'Maíz dulce',              seccion:'Fruta y verdura', ajusta:true, kcal:86,  p:3,   hc:17, g:1   },
  aguacate:      { nombre:'Aguacate',                seccion:'Fruta y verdura', ajusta:true, kcal:160, p:2,   hc:2,  g:15  },
  platano:       { nombre:'Plátano',                 seccion:'Fruta y verdura', ajusta:true, kcal:89,  p:1.1, hc:21, g:0.3, ud:120 },
  frutos_rojos:  { nombre:'Frutos rojos',            seccion:'Fruta y verdura', ajusta:true, kcal:45,  p:1,   hc:9,  g:0.4 },
  fresa:         { nombre:'Fresas',                  seccion:'Fruta y verdura', ajusta:true, kcal:32,  p:0.7, hc:6,  g:0.3 },
  manzana:       { nombre:'Manzana',                 seccion:'Fruta y verdura', ajusta:true, kcal:52,  p:0.3, hc:12, g:0.2, ud:180 },
  naranja:       { nombre:'Naranja',                 seccion:'Fruta y verdura', ajusta:true, kcal:47,  p:0.9, hc:10, g:0.1, ud:200 },
  kiwi:          { nombre:'Kiwi',                    seccion:'Fruta y verdura', ajusta:true, kcal:61,  p:1.1, hc:13, g:0.5, ud:90 },
  mango:         { nombre:'Mango',                   seccion:'Fruta y verdura', ajusta:true, cocina:'cortar', kcal:60,  p:0.8, hc:14, g:0.4 },
  limon:         { nombre:'Zumo de limón',           seccion:'Fruta y verdura', kcal:22,  p:0.4, hc:6.9, g:0.2 },
  lima:          { nombre:'Zumo de lima',            seccion:'Fruta y verdura', kcal:25,  p:0.4, hc:8,  g:0.1 },
  cilantro:      { nombre:'Cilantro',                seccion:'Fruta y verdura', kcal:23,  p:2,   hc:3,  g:0.5 },
  perejil:       { nombre:'Perejil',                 seccion:'Fruta y verdura', kcal:36,  p:3,   hc:6,  g:0.8 },
  albahaca:      { nombre:'Albahaca',                seccion:'Fruta y verdura', kcal:23,  p:3.2, hc:2.7, g:0.6 },
  cebollino:     { nombre:'Cebollino',               seccion:'Fruta y verdura', kcal:30,  p:3.3, hc:4.4, g:0.7 },
  ajo:           { nombre:'Ajo',                     seccion:'Fruta y verdura', kcal:149, p:6,   hc:33, g:0.5 },
  jengibre:      { nombre:'Jengibre',                seccion:'Fruta y verdura', kcal:80,  p:1.8, hc:18, g:0.8 },
  jalapeno:      { nombre:'Jalapeño',                seccion:'Fruta y verdura', kcal:29,  p:0.9, hc:6,  g:0.4 },

  /* ---------- Hidratos y despensa ---------- */
  arroz:         { nombre:'Arroz blanco / basmati',  seccion:'Hidratos y despensa', ajusta:true, cocina:'olla', kcal:355, p:7,   hc:78, g:0.9 },
  arroz_integral:{ nombre:'Arroz integral',          seccion:'Hidratos y despensa', ajusta:true, cocina:'olla', kcal:350, p:7.5, hc:73, g:2.8 },
  arroz_sushi:   { nombre:'Arroz para sushi',        seccion:'Hidratos y despensa', ajusta:true, cocina:'olla', kcal:355, p:7,   hc:78, g:0.9 },
  pasta_integral:{ nombre:'Pasta integral',          seccion:'Hidratos y despensa', ajusta:true, cocina:'olla', kcal:350, p:13,  hc:63, g:2.5 },
  quinoa:        { nombre:'Quinoa',                  seccion:'Hidratos y despensa', ajusta:true, cocina:'olla', kcal:368, p:14,  hc:58, g:6   },
  cuscus:        { nombre:'Cuscús',                  seccion:'Hidratos y despensa', ajusta:true, cocina:'olla', kcal:376, p:12.8, hc:72, g:0.6 },
  avena:         { nombre:'Avena',                   seccion:'Hidratos y despensa', ajusta:true, kcal:380, p:13,  hc:60, g:7   },
  patata:        { nombre:'Patata',                  seccion:'Hidratos y despensa', ajusta:true, cocina:'horno', kcal:77,  p:2,   hc:16, g:0.1 },
  boniato:       { nombre:'Boniato',                 seccion:'Hidratos y despensa', ajusta:true, cocina:'horno', kcal:86,  p:1.6, hc:20, g:0.1 },
  pan_integral:  { nombre:'Pan integral',            seccion:'Hidratos y despensa', ajusta:true, kcal:245, p:9,   hc:41, g:3   },
  pan_masa_madre:{ nombre:'Pan de masa madre',       seccion:'Hidratos y despensa', ajusta:true, kcal:260, p:9,   hc:50, g:1.5 },
  pan_brioche:   { nombre:'Pan brioche ligero',      seccion:'Hidratos y despensa', ajusta:true, kcal:300, p:8,   hc:48, g:8   },
  granola:       { nombre:'Granola',                 seccion:'Hidratos y despensa', ajusta:true, kcal:440, p:10,  hc:60, g:16  },
  judias_negras: { nombre:'Judías negras cocidas',   seccion:'Hidratos y despensa', ajusta:true, kcal:110, p:7,   hc:16, g:0.5 },
  aove:          { nombre:'Aceite de oliva virgen extra', seccion:'Hidratos y despensa', ajusta:true, kcal:900, p:0, hc:0, g:100 },
  aceite_sesamo: { nombre:'Aceite de sésamo',        seccion:'Hidratos y despensa', ajusta:true, kcal:884, p:0,   hc:0,  g:100 },
  aceitunas:     { nombre:'Aceitunas',               seccion:'Hidratos y despensa', ajusta:true, kcal:145, p:1,   hc:1,  g:15  },
  crema_cacahuete:{ nombre:'Crema de cacahuete',     seccion:'Hidratos y despensa', ajusta:true, kcal:600, p:25,  hc:12, g:50  },
  nueces:        { nombre:'Nueces',                  seccion:'Hidratos y despensa', ajusta:true, kcal:654, p:15,  hc:7,  g:65  },
  almendras:     { nombre:'Almendras',               seccion:'Hidratos y despensa', ajusta:true, kcal:580, p:21,  hc:8,  g:50  },
  pinones:       { nombre:'Piñones',                 seccion:'Hidratos y despensa', ajusta:true, kcal:673, p:14,  hc:13, g:68  },
  sesamo:        { nombre:'Sésamo',                  seccion:'Hidratos y despensa', ajusta:true, kcal:573, p:17,  hc:12, g:50  },
  tahini:        { nombre:'Tahini',                  seccion:'Hidratos y despensa', ajusta:true, kcal:595, p:17,  hc:21, g:54  },
  pesto:         { nombre:'Pesto ligero',            seccion:'Hidratos y despensa', ajusta:true, kcal:300, p:5,   hc:5,  g:30  },
  miel:          { nombre:'Miel',                    seccion:'Hidratos y despensa', ajusta:true, kcal:304, p:0,   hc:82, g:0   },
  soja:          { nombre:'Salsa de soja baja en sal', seccion:'Hidratos y despensa', kcal:53, p:8,  hc:5,  g:0.1 },
  mostaza:       { nombre:'Mostaza de Dijon',        seccion:'Hidratos y despensa', kcal:66,  p:4,   hc:6,  g:3.4 },
  vinagre:       { nombre:'Vinagre de manzana',      seccion:'Hidratos y despensa', kcal:20,  p:0,   hc:0.4, g:0  },
  vinagre_balsamico:{ nombre:'Vinagre balsámico',    seccion:'Hidratos y despensa', kcal:88,  p:0.5, hc:17, g:0   },
  worcestershire:{ nombre:'Salsa Worcestershire',    seccion:'Hidratos y despensa', kcal:78,  p:0,   hc:19, g:0   },
  sriracha:      { nombre:'Sriracha',                seccion:'Hidratos y despensa', kcal:93,  p:2,   hc:19, g:1   },
  harissa:       { nombre:'Harissa',                 seccion:'Hidratos y despensa', kcal:100, p:3,   hc:10, g:5   },
  maicena:       { nombre:'Maicena',                 seccion:'Hidratos y despensa', kcal:381, p:0.3, hc:91, g:0.1 },
  proteina:      { nombre:'Proteína en polvo',       seccion:'Hidratos y despensa', kcal:400, p:83,  hc:7,  g:5.5 },

  /* ---------- Especias y otros ---------- */
  canela:        { nombre:'Canela',                  seccion:'Otros', kcal:247, p:4,  hc:28, g:1.2 },
  curry:         { nombre:'Curry en polvo',          seccion:'Otros', kcal:325, p:14, hc:58, g:14  },
  pimenton:      { nombre:'Pimentón ahumado',        seccion:'Otros', kcal:282, p:14, hc:54, g:13  },
  chipotle:      { nombre:'Chipotle en polvo',       seccion:'Otros', kcal:282, p:14, hc:54, g:13  },
  comino:        { nombre:'Comino',                  seccion:'Otros', kcal:375, p:18, hc:44, g:22  },
  oregano:       { nombre:'Orégano seco',            seccion:'Otros', kcal:265, p:9,  hc:65, g:4   },
  pimienta:      { nombre:'Pimienta negra',          seccion:'Otros', kcal:251, p:10, hc:64, g:3   },
  sal:           { nombre:'Sal',                     seccion:'Otros', kcal:0,   p:0,  hc:0,  g:0   },
  edulcorante:   { nombre:'Edulcorante',             seccion:'Otros', kcal:0,   p:0,  hc:0,  g:0   },
  agua:          { nombre:'Agua',                    seccion:'Otros', kcal:0,   p:0,  hc:0,  g:0   }
};
