/* Artículos y curiosidades. body es HTML de confianza (contenido propio). */
import { Article } from '../core/models';

export const ARTICLES: Article[] = [
  {
    "id": "calamar-benidorm",
    "title": "La pesca del calamar en Benidorm",
    "subtitle": "Guía de eging para las noches de otoño e invierno en la Marina Baixa",
    "date": "2026-11-20",
    "readMin": 7,
    "tags": [
      "Calamar",
      "Eging",
      "Benidorm",
      "Guía"
    ],
    "cover": "img/articulos/calamar-benidorm.svg",
    "featured": true,
    "body": "\n<p class=\"lead\">Cuando los días se acortan y el agua empieza a enfriarse, las escolleras y paseos de Benidorm se llenan de luces de frontal. Es la temporada del calamar, una de las pescas más populares, técnicas y divertidas de la Costa Blanca.</p>\n\n<h2>¿Por qué Benidorm?</h2>\n<p>La bahía de Benidorm reúne varias condiciones que el calamar (<em>Loligo vulgaris</em>) adora: <strong>aguas limpias y transparentes</strong>, fondos mixtos de arena, roca y pradera de posidonia, y sobre todo <strong>mucha luz artificial</strong> junto al mar. Las farolas del paseo y del puerto atraen por la noche al pescado pequeño (boquerón, jurel, chucleto…) y detrás de él llegan los calamares a cazar.</p>\n\n<h2>La temporada</h2>\n<p>En la Marina Baixa el calamar empieza a dejarse ver en serio a partir de <strong>octubre</strong>, con el pico entre <strong>noviembre y febrero</strong>, y puede alargarse hasta marzo si el agua sigue fría. En esas fechas los calamares se acercan a la costa para reproducirse y es cuando aparecen los ejemplares más grandes.</p>\n<div class=\"callout\">💡 <strong>Truco POCOPESCAS:</strong> mira la previsión con la especie <em>Calamar</em> seleccionada. El índice tiene en cuenta la temporada, la franja horaria y la fase lunar específicas del calamar.</div>\n\n<h2>Zonas habituales</h2>\n<ul>\n  <li><strong>Escollera del puerto:</strong> la zona clásica. Profundidad cerca, luz y corriente. Infórmate de las zonas donde está permitido pescar dentro del recinto portuario.</li>\n  <li><strong>Racó de l'Oix y rocas del Castillo:</strong> rocas bajo el paseo con buena profundidad. Ojo con la marejada.</li>\n  <li><strong>Calas hacia Finestrat y Villajoyosa:</strong> menos presión de pesca y fondos de posidonia.</li>\n</ul>\n<p>Recuerda que la Serra Gelada y la isla de Benidorm forman parte de un <strong>Parque Natural</strong> con espacio marino protegido: antes de pescar allí consulta qué está permitido.</p>\n\n<h2>El equipo de eging</h2>\n<table>\n  <tr><th>Elemento</th><th>Recomendación</th></tr>\n  <tr><td>Caña</td><td>Específica de eging, 7'6\" a 8'6\" (2,30–2,60 m), acción rápida</td></tr>\n  <tr><td>Carrete</td><td>Tamaño 2500–3000, recogida suave y freno fino</td></tr>\n  <tr><td>Línea madre</td><td>Trenzado PE 0.6–0.8 (sensibilidad y lances largos)</td></tr>\n  <tr><td>Bajo</td><td>1,5–2 m de fluorocarbono de 0,20–0,26 mm</td></tr>\n  <tr><td>Señuelo</td><td>Egi (jibionera) de 2.5 a 3.5</td></tr>\n</table>\n\n<h2>Colores de egi: la eterna pregunta</h2>\n<p>No hay una regla universal, pero sí una guía que funciona:</p>\n<ul>\n  <li><strong>Agua clara y zona iluminada:</strong> colores naturales (gamba, sardina) o tonos suaves.</li>\n  <li><strong>Atardecer:</strong> naranjas y rosas, los clásicos que nunca fallan.</li>\n  <li><strong>Noche cerrada o agua tomada:</strong> egis con base <strong>luminiscente</strong>, UV o colores oscuros que crean una silueta marcada.</li>\n</ul>\n\n<h2>La técnica</h2>\n<ol>\n  <li>Lanza y deja que el egi baje hasta cerca del fondo. Cuenta los segundos (un egi estándar cae a unos 3 s/m).</li>\n  <li>Da <strong>2 o 3 tirones secos</strong> con la puntera hacia arriba para que el egi salte.</li>\n  <li>Recoge el sobrante y <strong>deja caer</strong> con la línea tensa. La mayoría de picadas llegan en la caída: notarás un peso o que la línea se detiene.</li>\n  <li>Clava con un tirón firme y recoge a ritmo constante, sin dar línea floja. Usa sacadera o gancho para los grandes: los tentáculos se rompen fácilmente.</li>\n</ol>\n\n<h2>Las mejores condiciones</h2>\n<ul>\n  <li>🌅 <strong>Hora:</strong> el anochecer y las primeras horas de la noche.</li>\n  <li>🌊 <strong>Mar:</strong> en calma o con poca mar. Con agua sucia tras un temporal la pesca baja mucho.</li>\n  <li>🌑 <strong>Luna:</strong> en zonas iluminadas muchos pescadores prefieren las noches oscuras, porque la luz artificial concentra más al pasto.</li>\n  <li>🌬️ <strong>Viento:</strong> poco viento, para controlar la línea y notar las picadas.</li>\n</ul>\n\n<h2>Normativa y buenas prácticas</h2>\n<p>Para pescar desde tierra en la Comunitat Valenciana necesitas la <strong>licencia de pesca marítima recreativa</strong>. Consulta los cupos y limitaciones vigentes en la web de la Generalitat, respeta las zonas portuarias restringidas y llévate tus residuos (¡y los hilos!). Y si sacas un calamar pequeño, devuélvelo: la temporada que viene será un calamar grande.</p>\n"
  },
  {
    "id": "periodos-solunares",
    "title": "Pesca y luna: qué son los periodos solunares",
    "subtitle": "La teoría de John Alden Knight y cómo la usa POCOPESCAS",
    "date": "2026-11-12",
    "readMin": 4,
    "tags": [
      "Luna",
      "Solunar",
      "Previsión"
    ],
    "cover": "img/articulos/solunar.svg",
    "body": "\n<p class=\"lead\">En 1926 el escritor estadounidense John Alden Knight publicó una teoría que todavía hoy usan millones de pescadores: los animales son más activos en ciertos momentos del día marcados por la posición de la luna y del sol.</p>\n<h2>Periodos mayores y menores</h2>\n<ul>\n  <li><strong>Periodos mayores (≈2 horas):</strong> cuando la luna está en lo más alto del cielo (tránsito) y cuando está justo en el lado opuesto de la Tierra (tránsito inferior).</li>\n  <li><strong>Periodos menores (≈1 hora):</strong> en la salida y la puesta de la luna.</li>\n</ul>\n<p>Si un periodo solunar coincide con el amanecer o el atardecer, la actividad suele dispararse.</p>\n<h2>Las fases lunares</h2>\n<p>La luna nueva y la luna llena coinciden con las <strong>mareas vivas</strong>: más movimiento de agua, más corriente y, en general, más actividad. En el Mediterráneo las mareas son pequeñas, pero la influencia lunar sobre corrientes y comportamiento se sigue notando.</p>\n<h2>¿Cómo lo calcula POCOPESCAS?</h2>\n<p>Calculamos la posición exacta de la luna para tu ubicación y combinamos los periodos solunares con la meteorología (viento, presión, oleaje, lluvia), la luz, la temporada de cada especie y, cuantas más sesiones registres, <strong>tus propios patrones de pesca</strong>.</p>\n<div class=\"callout\">🎯 La previsión es una guía, no una garantía. ¡El mejor día para pescar es el que puedes ir!</div>\n"
  },
  {
    "id": "presion-atmosferica",
    "title": "La presión atmosférica y los peces",
    "subtitle": "Por qué el barómetro es tu mejor aliado antes de salir",
    "date": "2026-10-28",
    "readMin": 4,
    "tags": [
      "Meteorología",
      "Presión",
      "Consejos"
    ],
    "cover": "img/articulos/presion.svg",
    "body": "\n<p class=\"lead\">Muchos pescadores veteranos miran el barómetro antes que el parte del tiempo. No es casualidad.</p>\n<h2>Lo que dice la experiencia</h2>\n<ul>\n  <li>📉 <strong>Presión bajando despacio</strong> (antes de un frente): suele ser uno de los mejores momentos. Los peces \"presienten\" el cambio y comen.</li>\n  <li>➖ <strong>Presión estable:</strong> actividad normal y predecible.</li>\n  <li>📈 <strong>Presión subiendo rápido</strong> (tras el paso de un frente, cielos muy limpios): días difíciles, los peces suelen estar apáticos.</li>\n  <li>⚡ <strong>Cambios bruscos</strong>: en general, malas noticias.</li>\n</ul>\n<h2>¿Por qué?</h2>\n<p>Se cree que los peces con vejiga natatoria perciben los cambios de presión. Además, los cambios de presión vienen acompañados de cambios en el viento, la luz y el estado del mar, que alteran el comportamiento del pasto y de los depredadores.</p>\n<p>En POCOPESCAS la tendencia de la presión en las últimas 3 horas es uno de los factores del índice de actividad. Y cuando registras sesiones con la meteo automática, la app aprende si <em>a ti</em> te funcionan mejor los días de presión bajando o subiendo.</p>\n"
  },
  {
    "id": "lubina-temporal",
    "title": "Lubina a spinning: el temporal es tu amigo",
    "subtitle": "Cómo leer la espuma y elegir señuelo en invierno",
    "date": "2026-10-15",
    "readMin": 5,
    "tags": [
      "Lubina",
      "Spinning",
      "Invierno"
    ],
    "cover": "img/articulos/lubina.svg",
    "body": "\n<p class=\"lead\">La lubina es un depredador oportunista que aprovecha la confusión de la rompiente para cazar. Por eso los días de mar movida son su gran momento.</p>\n<h2>Lee el mar</h2>\n<ul>\n  <li><strong>Espuma blanca:</strong> oculta a la lubina y desorienta a sus presas. Lanza al borde de la espuma.</li>\n  <li><strong>Canales y corrientes de retorno:</strong> por ahí sale la comida arrastrada de la orilla.</li>\n  <li><strong>Agua \"tomada\" pero no sucia:</strong> el punto ideal. Con agua marrón y algas, mejor espera un día.</li>\n</ul>\n<h2>Señuelos</h2>\n<ul>\n  <li><strong>Minnow flotante 12–14 cm:</strong> el comodín para la espuma.</li>\n  <li><strong>Stickbait / señuelos de superficie:</strong> al alba con mar en calma o poca mar.</li>\n  <li><strong>Vinilo con cabeza plomada:</strong> para buscarlas más profundas en corrientes.</li>\n</ul>\n<h2>Seguridad ante todo</h2>\n<p>Pescar con temporal en roca es peligroso. Nunca pesques solo en zonas expuestas, usa calzado adecuado y vigila las series de olas. <strong>Ningún pez merece un susto.</strong></p>\n"
  },
  {
    "id": "nudos-imprescindibles",
    "title": "5 nudos imprescindibles",
    "subtitle": "Los nudos que todo pescador debería saber hacer con los ojos cerrados",
    "date": "2026-09-30",
    "readMin": 5,
    "tags": [
      "Nudos",
      "Básicos",
      "Material"
    ],
    "cover": "img/articulos/nudos.svg",
    "body": "\n<p class=\"lead\">Un buen nudo es la diferencia entre la foto del año y la historia de \"el que se escapó\".</p>\n<h2>1. Palomar</h2>\n<p>Para atar anzuelos, emerillones y señuelos. Muy resistente y fácil: dobla la línea, pásala por el ojal, haz un nudo simple, pasa el anzuelo por el bucle y tensa.</p>\n<h2>2. Clinch mejorado</h2>\n<p>El clásico para monofilamento. Pasa la línea por el ojal, da 5–7 vueltas sobre sí misma, pasa el extremo por el primer bucle y luego por el bucle grande. Humedece y tensa.</p>\n<h2>3. FG Knot</h2>\n<p>El rey para unir trenzado y fluorocarbono (eging y spinning). Fino, muy resistente y pasa sin problema por las anillas. Requiere práctica, pero merece la pena.</p>\n<h2>4. Uni-Uni (doble Uni)</h2>\n<p>Alternativa sencilla para unir dos líneas. Menos fino que el FG pero se hace en segundos, incluso de noche.</p>\n<h2>5. Rapala Loop</h2>\n<p>Lazo que deja libertad de movimiento al señuelo: los minnows nadan mucho mejor.</p>\n<div class=\"callout\">🧪 <strong>Truco:</strong> humedece siempre el nudo antes de tensarlo. La fricción en seco quema la línea y puede perder hasta un 30% de resistencia.</div>\n"
  },
  {
    "id": "curiosidades-mediterraneo",
    "title": "Curiosidades del Mediterráneo",
    "subtitle": "Peces que cambian de sexo, sangre azul y otros secretos bajo el agua",
    "date": "2026-09-10",
    "readMin": 3,
    "tags": [
      "Curiosidades",
      "Especies"
    ],
    "cover": "img/articulos/curiosidades.svg",
    "body": "\n<ul class=\"facts\">\n  <li>🐙 <strong>El pulpo tiene tres corazones y sangre azul.</strong> Su sangre usa hemocianina (con cobre) en lugar de hemoglobina para transportar oxígeno.</li>\n  <li>🐟 <strong>La dorada cambia de sexo.</strong> Es hermafrodita protándrica: nace macho y con la edad se convierte en hembra.</li>\n  <li>🦑 <strong>Calamares y sepias cambian de color en milisegundos</strong> gracias a los cromatóforos, células de pigmento controladas por músculos.</li>\n  <li>🦴 <strong>El \"hueso\" de sepia</strong> que se da a los pájaros es en realidad su concha interna, que usa para controlar la flotabilidad.</li>\n  <li>☠️ <strong>El pez araña</strong> se entierra en la arena de las playas. Si te pica, el calor desnaturaliza su veneno: agua muy caliente y al médico.</li>\n  <li>🌿 <strong>La salpa puede ser alucinógena</strong> en algunas épocas por las algas que come. Los romanos ya lo sabían.</li>\n  <li>🌞 <strong>El pez luna</strong>, que a veces se ve en la superficie del Mediterráneo, es uno de los peces óseos más pesados del mundo.</li>\n  <li>🌊 <strong>La posidonia oceánica</strong> no es un alga sino una planta con flores, endémica del Mediterráneo. Es la guardería de muchísimas especies.</li>\n</ul>\n"
  },
  {
    "id": "captura-y-suelta",
    "title": "Captura y suelta: cómo devolver un pez correctamente",
    "subtitle": "Pequeños gestos que aumentan mucho la supervivencia",
    "date": "2026-08-25",
    "readMin": 3,
    "tags": [
      "Captura y suelta",
      "Conservación"
    ],
    "cover": "img/articulos/captura-suelta.svg",
    "body": "\n<p class=\"lead\">Soltar un pez es fácil. Soltarlo para que sobreviva requiere un poco de técnica.</p>\n<ol>\n  <li><strong>Pelea corta:</strong> usa un equipo adecuado al tamaño de la presa para no agotarla.</li>\n  <li><strong>Manos mojadas:</strong> tocar un pez con las manos secas le quita la mucosa protectora.</li>\n  <li><strong>Fuera del agua, lo mínimo:</strong> ten la cámara y el alicate preparados antes de sacarlo.</li>\n  <li><strong>Anzuelos sin muerte</strong> (o con la muerte aplastada): se desclavan en segundos.</li>\n  <li><strong>Sujétalo horizontal</strong>, apoyando el vientre. Nunca por las agallas.</li>\n  <li><strong>Devuélvelo con calma:</strong> sujétalo en el agua mirando a la corriente hasta que se marche por sí mismo.</li>\n</ol>\n<p>En POCOPESCAS puedes marcar cada captura como <strong>\"suelta\"</strong>: en tus estadísticas verás cuántos peces has devuelto al mar. 💙</p>\n"
  }
];
