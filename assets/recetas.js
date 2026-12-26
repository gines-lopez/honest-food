/* ============================================================
   RECETARIO
   Cada ingrediente es {a: clave de ALIMENTOS, g: gramos}.
   No hay ni una cantidad "al gusto": si algo entra en el plato,
   entra pesado. Las macros no se escriben aquí — se calculan
   sumando la tabla de composición (assets/alimentos.js).

   Gramos en crudo, salvo las conservas (escurridas) y las
   legumbres de bote (ya cocidas).
   ============================================================ */
const RECETAS = {
  batido: {
    nombre: 'Batido de proteína',
    ingredientes: [ {a:'proteina', g:30}, {a:'agua', g:250} ]
  },

  desayunos: [
    { nombre:'El Profesor Madrugador', ingredientes:[
      {a:'queso_batido',g:350}, {a:'avena',g:120}, {a:'platano',g:140},
      {a:'frutos_rojos',g:80}, {a:'canela',g:2} ] },
    { nombre:'La Tortilla del CEO', ingredientes:[
      {a:'huevo',g:110}, {a:'clara',g:250}, {a:'pan_integral',g:140},
      {a:'tomate',g:100}, {a:'kiwi',g:180}, {a:'aove',g:5} ] },
    { nombre:'Overnight Power Bowl', ingredientes:[
      {a:'yogur_prote',g:300}, {a:'avena',g:105}, {a:'manzana',g:180},
      {a:'crema_cacahuete',g:18}, {a:'canela',g:2} ] },
    { nombre:'Brunch Mediterráneo', ingredientes:[
      {a:'huevo',g:165}, {a:'clara',g:150}, {a:'pan_masa_madre',g:105},
      {a:'aguacate',g:50}, {a:'naranja',g:200}, {a:'aove',g:5} ] },
    { nombre:'Bowl Antiderrumbes', ingredientes:[
      {a:'queso_batido',g:400}, {a:'granola',g:90}, {a:'fresa',g:200},
      {a:'miel',g:10}, {a:'nueces',g:15} ] }
  ],

  comidas: [
    { nombre:'Pollo Sin Excusas', ingredientes:[
      {a:'pollo',g:200}, {a:'arroz',g:95}, {a:'brocoli',g:120}, {a:'zanahoria',g:80},
      {a:'pepino',g:60}, {a:'cherry',g:80}, {a:'aove',g:10}, {a:'limon',g:15} ] },
    { nombre:'Mediterráneo Músculos', salsaObligatoria:true, ingredientes:[
      {a:'pavo',g:180}, {a:'boniato',g:400}, {a:'espinacas',g:80}, {a:'cebolla',g:60},
      {a:'tomate',g:80}, {a:'feta',g:30}, {a:'aove',g:10} ] },
    { nombre:'Ternera Ninja', ingredientes:[
      {a:'ternera',g:180}, {a:'arroz_integral',g:105}, {a:'champinon',g:100},
      {a:'pimiento',g:100}, {a:'rucula',g:40}, {a:'aove',g:10} ] },
    { nombre:'Pollo Thai sin Billete', ingredientes:[
      {a:'pollo',g:180}, {a:'arroz',g:105}, {a:'mango',g:80}, {a:'lombarda',g:80},
      {a:'zanahoria',g:60}, {a:'cilantro',g:5}, {a:'lima',g:15}, {a:'aove',g:8} ] },
    { nombre:'Salmón del Mediterráneo', ingredientes:[
      {a:'salmon',g:180}, {a:'quinoa',g:88}, {a:'esparragos',g:120},
      {a:'espinacas',g:60}, {a:'pepino',g:60}, {a:'limon',g:15} ] },
    { nombre:'El César se Puso Fuerte', salsaObligatoria:true, ingredientes:[
      {a:'pollo',g:200}, {a:'patata',g:400}, {a:'lechuga',g:80}, {a:'cherry',g:80},
      {a:'pepino',g:60}, {a:'parmesano',g:15}, {a:'yogur_griego',g:60}, {a:'aove',g:10} ] },
    { nombre:'Bowl de Hércules', salsaObligatoria:true, ingredientes:[
      {a:'ternera',g:180}, {a:'boniato',g:400}, {a:'brocoli',g:120},
      {a:'cebolla',g:60}, {a:'espinacas',g:60}, {a:'aove',g:10} ] },
    { nombre:'El Mexicano Educado', ingredientes:[
      {a:'pavo',g:180}, {a:'arroz',g:90}, {a:'maiz',g:60}, {a:'tomate',g:80},
      {a:'cebolla',g:40}, {a:'judias_negras',g:80}, {a:'aguacate',g:40},
      {a:'cilantro',g:5}, {a:'lima',g:15} ] },
    { nombre:'Pollo al Pesto (Sin Culpa)', ingredientes:[
      {a:'pollo',g:200}, {a:'pasta_integral',g:105}, {a:'cherry',g:100},
      {a:'rucula',g:40}, {a:'pesto',g:15}, {a:'parmesano',g:10}, {a:'aove',g:5} ] },
    { nombre:'Costa Mediterránea', salsaObligatoria:true, ingredientes:[
      {a:'atun',g:168}, {a:'patata',g:400}, {a:'esparragos',g:100},
      {a:'calabacin',g:100}, {a:'aceitunas',g:30}, {a:'aove',g:20} ] },
    { nombre:'El Sultán en Déficit', ingredientes:[
      {a:'pollo',g:200}, {a:'cuscus',g:95}, {a:'calabacin',g:120}, {a:'zanahoria',g:60},
      {a:'almendras',g:12}, {a:'aove',g:5}, {a:'limon',g:15}, {a:'comino',g:1} ] },
    { nombre:'Cerdo Zen', ingredientes:[
      {a:'lomo_cerdo',g:190}, {a:'arroz',g:90}, {a:'pimiento',g:100}, {a:'lombarda',g:80},
      {a:'sesamo',g:10}, {a:'soja',g:15}, {a:'aove',g:5} ] },
    { nombre:'Quinoa a la Fuga', ingredientes:[
      {a:'pollo',g:200}, {a:'quinoa',g:95}, {a:'brocoli',g:120}, {a:'cherry',g:80},
      {a:'feta',g:40}, {a:'aove',g:5} ] },
    { nombre:'Ternera Marrakech', ingredientes:[
      {a:'ternera',g:180}, {a:'cuscus',g:95}, {a:'pimiento_asado',g:80}, {a:'espinacas',g:60},
      {a:'almendras',g:10}, {a:'aove',g:5}, {a:'limon',g:15}, {a:'comino',g:1} ] },
    { nombre:'El Lomo de Wall Street', ingredientes:[
      {a:'lomo_cerdo',g:190}, {a:'pasta_integral',g:95}, {a:'champinon',g:120},
      {a:'rucula',g:40}, {a:'parmesano',g:15}, {a:'aove',g:6} ] }
  ],

  cenas: [
    { nombre:'Atún Interestelar', salsaObligatoria:true, ingredientes:[
      {a:'atun',g:168}, {a:'patata',g:400}, {a:'esparragos',g:120},
      {a:'lechuga',g:80}, {a:'aove',g:24} ] },
    { nombre:'Pavo Afterwork', ingredientes:[
      {a:'pavo',g:220}, {a:'arroz',g:116}, {a:'verduras_wok',g:200},
      {a:'soja',g:15}, {a:'aove',g:3} ] },
    { nombre:'Burrito Bowl sin Culpa', ingredientes:[
      {a:'pollo',g:200}, {a:'arroz',g:95}, {a:'maiz',g:60}, {a:'tomate',g:80},
      {a:'lechuga',g:60}, {a:'aguacate',g:50}, {a:'yogur_natural',g:60}, {a:'lima',g:10} ] },
    { nombre:'Atún Samurai', ingredientes:[
      {a:'atun',g:200}, {a:'arroz_sushi',g:97}, {a:'edamame',g:80},
      {a:'pepino',g:60}, {a:'zanahoria',g:60}, {a:'sesamo',g:10} ] },
    { nombre:'Huevos del Olimpo', ingredientes:[
      {a:'huevo',g:165}, {a:'clara',g:250}, {a:'patata',g:325},
      {a:'verduras_wok',g:150}, {a:'aove',g:10} ] },
    { nombre:'La Cena del Gladiador', salsaObligatoria:true, ingredientes:[
      {a:'pollo',g:240}, {a:'verduras_wok',g:200}, {a:'patata',g:400},
      {a:'yogur_griego',g:60}, {a:'aove',g:8} ] },
    { nombre:'Poke del Profesor', ingredientes:[
      {a:'salmon',g:180}, {a:'arroz_sushi',g:60}, {a:'pepino',g:60}, {a:'edamame',g:70},
      {a:'zanahoria',g:50}, {a:'mango',g:60}, {a:'soja',g:15} ] },
    { nombre:'Atún Mediterráneo', ingredientes:[
      {a:'atun',g:168}, {a:'quinoa',g:110}, {a:'tomate',g:100}, {a:'pepino',g:60},
      {a:'cebolla',g:40}, {a:'aceitunas',g:20}, {a:'limon',g:15}, {a:'aove',g:10} ] },
    { nombre:'Wok Antiestrés', ingredientes:[
      {a:'pavo',g:220}, {a:'arroz',g:110}, {a:'verduras_wok',g:200},
      {a:'soja',g:15}, {a:'sesamo',g:8} ] },
    { nombre:'Burger Fit Deluxe', ingredientes:[
      {a:'vacuno_5',g:200}, {a:'pan_brioche',g:90}, {a:'patata',g:265},
      {a:'lechuga',g:60}, {a:'tomate',g:50} ] },
    { nombre:'Lomo Sapiens', ingredientes:[
      {a:'lomo_cerdo',g:190}, {a:'quinoa',g:90}, {a:'esparragos',g:120}, {a:'espinacas',g:60},
      {a:'aguacate',g:50}, {a:'aove',g:4}, {a:'limon',g:15} ] },
    { nombre:'El Cerdo Viajero', ingredientes:[
      {a:'lomo_cerdo',g:190}, {a:'cuscus',g:90}, {a:'calabacin',g:120}, {a:'tomate',g:100},
      {a:'cebolla',g:40}, {a:'aceitunas',g:30}, {a:'aove',g:5}, {a:'pimenton',g:2} ] },
    { nombre:'Pollo con Flow', ingredientes:[
      {a:'pollo',g:200}, {a:'arroz',g:90}, {a:'judias_negras',g:80}, {a:'pimiento',g:80},
      {a:'mango',g:60}, {a:'aguacate',g:35}, {a:'lima',g:10} ] },
    { nombre:'Pavo Real', ingredientes:[
      {a:'pavo',g:220}, {a:'quinoa',g:90}, {a:'calabacin',g:120}, {a:'cherry',g:100},
      {a:'feta',g:30}, {a:'nueces',g:10}, {a:'aove',g:3} ] },
    { nombre:'Pollo Bollywood', ingredientes:[
      {a:'pollo',g:200}, {a:'arroz',g:90}, {a:'brocoli',g:120}, {a:'zanahoria',g:60},
      {a:'mango',g:60}, {a:'yogur_griego',g:60}, {a:'curry',g:3}, {a:'cilantro',g:5}, {a:'aove',g:6} ] }
  ],

  /* Las salsas se preparan en bote y se sirven por raciones de 30 g:
     la app calcula solas las kcal/30 g a partir del peso total. */
  salsas: [
    { nombre:'Yogur mediterránea', combina:'Pollo, pavo, patata, verduras',
      preparacion:'Mezclar todo en un bote. Aguanta 4–5 días en la nevera.',
      ingredientes:[{a:'yogur_griego',g:250},{a:'limon',g:30},{a:'ajo',g:5},
                    {a:'oregano',g:2},{a:'sal',g:2},{a:'pimienta',g:1},{a:'perejil',g:10}] },
    { nombre:'Honey Mustard Fit', combina:'Pollo, boniato, ensaladas',
      preparacion:'Batir hasta que quede homogénea.',
      ingredientes:[{a:'yogur_griego',g:200},{a:'mostaza',g:25},{a:'miel',g:15},
                    {a:'vinagre',g:15},{a:'pimienta',g:1}] },
    { nombre:'Curry Mango', combina:'Pollo, arroz, boniato',
      preparacion:'Triturar el mango y mezclar con el resto.',
      ingredientes:[{a:'yogur_griego',g:200},{a:'curry',g:3},{a:'mango',g:40},
                    {a:'lima',g:15},{a:'sal',g:2}] },
    { nombre:'Chipotle', combina:'Bowls mexicanos',
      preparacion:'Mezclar y ajustar el picante añadiendo el chipotle poco a poco.',
      ingredientes:[{a:'yogur_griego',g:200},{a:'chipotle',g:4},{a:'pimenton',g:3},
                    {a:'lima',g:15},{a:'ajo',g:4}] },
    { nombre:'Chimichurri ligero', racion:20, combina:'Ternera, pollo, patata',
      preparacion:'Picar muy fino y mezclar; el agua rebaja las calorías sin quitar sabor.',
      ingredientes:[{a:'perejil',g:50},{a:'oregano',g:5},{a:'ajo',g:12},
                    {a:'vinagre',g:50},{a:'aove',g:25},{a:'agua',g:70}] },
    { nombre:'César ligera', combina:'Pollo, ensaladas',
      preparacion:'Mezclar todo. Sabe sorprendentemente parecida a la original.',
      ingredientes:[{a:'yogur_griego',g:200},{a:'parmesano',g:10},{a:'mostaza',g:8},
                    {a:'limon',g:15},{a:'worcestershire',g:5},{a:'pimienta',g:1}] },
    { nombre:'Pico de gallo', combina:'Bowls mexicanos, verano',
      preparacion:'Picar todo en dados pequeños y dejar reposar 10 minutos.',
      ingredientes:[{a:'tomate',g:200},{a:'cebolla',g:50},{a:'cilantro',g:10},
                    {a:'jalapeno',g:10},{a:'lima',g:15},{a:'sal',g:2}] },
    { nombre:'Tahini Lemon', racion:20, combina:'Verduras, bowls mediterráneos',
      preparacion:'Emulsionar con el agua hasta la textura deseada. La más calórica: ración corta.',
      ingredientes:[{a:'tahini',g:65},{a:'limon',g:50},{a:'agua',g:100},
                    {a:'ajo',g:6},{a:'comino',g:3}] },
    { nombre:'Teriyaki Fit', combina:'Arroz, pavo, atún, salteados',
      preparacion:'Calentar a fuego medio hasta que la maicena espese.',
      ingredientes:[{a:'soja',g:80},{a:'agua',g:130},{a:'ajo',g:8},
                    {a:'jengibre',g:12},{a:'edulcorante',g:3},{a:'maicena',g:8}] },
    { nombre:'Green Goddess', combina:'Pollo o salmón',
      preparacion:'Triturar todo junto hasta que quede verde intenso.',
      ingredientes:[{a:'yogur_griego',g:200},{a:'perejil',g:10},{a:'cilantro',g:10},
                    {a:'cebollino',g:8},{a:'espinacas',g:20},{a:'limon',g:15},{a:'ajo',g:4}] },
    { nombre:'Romesco Fit', combina:'Pescado, verduras asadas',
      preparacion:'Triturar hasta obtener una crema espesa.',
      ingredientes:[{a:'pimiento_asado',g:170},{a:'almendras',g:28},{a:'ajo',g:7},
                    {a:'vinagre',g:20},{a:'pimenton',g:4}] },
    { nombre:'Harissa Yogur', combina:'Pollo, verduras',
      preparacion:'Mezclar; añade la harissa poco a poco según lo picante que la quieras.',
      ingredientes:[{a:'yogur_griego',g:200},{a:'harissa',g:20},{a:'limon',g:15},{a:'comino',g:2}] },
    { nombre:'Pesto Light', racion:20, combina:'Pasta, pollo, tomate',
      preparacion:'Triturar; el yogur sustituye a casi todo el aceite.',
      ingredientes:[{a:'albahaca',g:50},{a:'parmesano',g:24},{a:'pinones',g:24},
                    {a:'yogur_griego',g:100},{a:'ajo',g:6}] },
    { nombre:'Asiática', combina:'Wok, poke, arroz',
      preparacion:'Mezclar todo en frío.',
      ingredientes:[{a:'soja',g:120},{a:'lima',g:45},{a:'jengibre',g:18},
                    {a:'ajo',g:12},{a:'aceite_sesamo',g:9},{a:'sriracha',g:15}] },
    { nombre:'Vinagreta Mediterránea', racion:15, combina:'Ensaladas grandes',
      preparacion:'Emulsionar batiendo con un tenedor.',
      ingredientes:[{a:'aove',g:60},{a:'vinagre_balsamico',g:60},{a:'mostaza',g:15},
                    {a:'oregano',g:6},{a:'pimienta',g:3}] }
  ]
};
