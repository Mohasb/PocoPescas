/*
 * Catálogo de especies (Mediterráneo español / Costa Blanca).
 * months: peso 0..1 por mes (ene..dic). hours: preferencia por franja de luz.
 * moon: dark | full | any. waves: calm | moved | any. water: ºC ideal.
 * minSize: talla mínima ORIENTATIVA (Reglamento UE 1967/2006, Mediterráneo).
 *          Consulta siempre la normativa autonómica vigente.
 * art: parámetros de la ilustración SVG (core/art.ts).
 */
import { PublicSpot, Species } from '../core/models';

export const SPECIES: Species[] = [
  {
    "id": "calamar",
    "name": "Calamar",
    "sci": "Loligo vulgaris",
    "group": "Cefalópodos",
    "minSize": null,
    "minSizeNote": "Sin talla UE. Respeta cupos autonómicos.",
    "months": [
      1,
      1,
      0.8,
      0.5,
      0.3,
      0.2,
      0.2,
      0.3,
      0.5,
      0.8,
      1,
      1
    ],
    "hours": {
      "alba": 0.7,
      "dia": 0.2,
      "ocaso": 1,
      "noche": 0.95
    },
    "moon": "dark",
    "waves": "calm",
    "water": [
      13,
      20
    ],
    "techniques": [
      "Eging",
      "Potera",
      "Curricán lento"
    ],
    "baits": [
      "Egi (jibionera) 2.5–3.5",
      "Potera con pescado",
      "Calamarera luminosa"
    ],
    "desc": "Cefalópodo de cuerpo alargado y aletas en forma de rombo. En otoño e invierno se acerca a la costa y a las zonas iluminadas de puertos y paseos, donde caza pequeños peces.",
    "tips": "Pesca al anochecer en aguas claras y tranquilas. Tirones secos y deja caer el egi: la mayoría de picadas llegan en la caída.",
    "art": {
      "shape": "squid",
      "body": "#f2b8a6",
      "belly": "#fde3d9",
      "fin": "#e88f7a",
      "dots": "#b5523d"
    }
  },
  {
    "id": "sepia",
    "name": "Sepia",
    "sci": "Sepia officinalis",
    "group": "Cefalópodos",
    "minSize": null,
    "minSizeNote": "Sin talla UE.",
    "months": [
      0.6,
      0.8,
      1,
      1,
      0.9,
      0.6,
      0.4,
      0.4,
      0.5,
      0.7,
      0.8,
      0.7
    ],
    "hours": {
      "alba": 0.9,
      "dia": 0.7,
      "ocaso": 0.9,
      "noche": 0.5
    },
    "moon": "any",
    "waves": "calm",
    "water": [
      14,
      22
    ],
    "techniques": [
      "Eging",
      "Potera a la deriva"
    ],
    "baits": [
      "Egi pequeño",
      "Sepiera",
      "Pescado muerto"
    ],
    "desc": "Cuerpo ovalado con una concha interna (el \"hueso\" de sepia). En primavera entra en fondos de arena y praderas cercanas a la orilla para reproducirse.",
    "tips": "Recoge muy despacio pegado al fondo. Le encantan los colores naturales y los fondos con posidonia.",
    "art": {
      "shape": "cuttle",
      "body": "#b9a17f",
      "belly": "#e9dcc5",
      "fin": "#8b7356",
      "dots": "#5d4a33"
    }
  },
  {
    "id": "pulpo",
    "name": "Pulpo",
    "sci": "Octopus vulgaris",
    "group": "Cefalópodos",
    "minSize": null,
    "minSizeNote": "Regulado por peso en muchas zonas. Consulta normativa.",
    "months": [
      0.6,
      0.6,
      0.6,
      0.7,
      0.8,
      0.9,
      1,
      1,
      0.9,
      0.8,
      0.7,
      0.6
    ],
    "hours": {
      "alba": 0.8,
      "dia": 0.8,
      "ocaso": 0.8,
      "noche": 0.6
    },
    "moon": "any",
    "waves": "calm",
    "water": [
      15,
      25
    ],
    "techniques": [
      "Pulpera",
      "Fondo"
    ],
    "baits": [
      "Pulpera con cangrejo",
      "Pulpera con pescado"
    ],
    "desc": "Inteligentísimo, con tres corazones y sangre azul. Vive en grietas y madrigueras rocosas.",
    "tips": "Arrastra la pulpera muy despacio y espera unos segundos cuando notes peso antes de clavar.",
    "art": {
      "shape": "octopus",
      "body": "#c9735a",
      "belly": "#f1b49d",
      "fin": "#a3523b",
      "dots": "#7c3523"
    }
  },
  {
    "id": "lubina",
    "name": "Lubina",
    "sci": "Dicentrarchus labrax",
    "group": "Costeros",
    "minSize": 25,
    "months": [
      1,
      1,
      0.9,
      0.7,
      0.5,
      0.4,
      0.3,
      0.3,
      0.5,
      0.7,
      0.9,
      1
    ],
    "hours": {
      "alba": 1,
      "dia": 0.4,
      "ocaso": 1,
      "noche": 0.8
    },
    "moon": "any",
    "waves": "moved",
    "water": [
      10,
      20
    ],
    "techniques": [
      "Spinning",
      "Surfcasting",
      "Corcheo"
    ],
    "baits": [
      "Minnow",
      "Vinilo",
      "Stickbait",
      "Gamba viva",
      "Tita"
    ],
    "desc": "Depredador estrella del spinning. Caza en la espuma de las rompientes, en bocanas y desembocaduras.",
    "tips": "Los días de temporal suave (espuma y agua tomada) son su momento. Lanza a la espuma al alba y al ocaso.",
    "art": {
      "shape": "fish",
      "body": "#8fa4b3",
      "belly": "#eef2f4",
      "fin": "#6d8494",
      "back": "#5b7384"
    }
  },
  {
    "id": "dorada",
    "name": "Dorada",
    "sci": "Sparus aurata",
    "group": "Espáridos",
    "minSize": 23,
    "months": [
      0.4,
      0.4,
      0.5,
      0.6,
      0.7,
      0.8,
      0.9,
      1,
      1,
      1,
      0.8,
      0.5
    ],
    "hours": {
      "alba": 0.9,
      "dia": 0.7,
      "ocaso": 0.9,
      "noche": 0.6
    },
    "moon": "full",
    "waves": "any",
    "water": [
      15,
      26
    ],
    "techniques": [
      "Surfcasting",
      "Fondo",
      "Corcheo"
    ],
    "baits": [
      "Cangrejo",
      "Navaja",
      "Mejillón",
      "Gusana",
      "Gamba"
    ],
    "desc": "Inconfundible por la banda dorada entre los ojos. Con potentes dientes trituradores, come moluscos y crustáceos.",
    "tips": "En otoño entran las grandes. Deja que se lleve el cebo antes de clavar: es desconfiada.",
    "art": {
      "shape": "tall",
      "body": "#b7c3cc",
      "belly": "#f1f4f6",
      "fin": "#7f8f9b",
      "back": "#6c7e8b",
      "mask": "#e3b23c"
    }
  },
  {
    "id": "sargo",
    "name": "Sargo",
    "sci": "Diplodus sargus",
    "group": "Espáridos",
    "minSize": 23,
    "months": [
      1,
      1,
      0.9,
      0.8,
      0.7,
      0.6,
      0.6,
      0.6,
      0.7,
      0.8,
      0.9,
      1
    ],
    "hours": {
      "alba": 1,
      "dia": 0.5,
      "ocaso": 1,
      "noche": 0.8
    },
    "moon": "any",
    "waves": "moved",
    "water": [
      12,
      22
    ],
    "techniques": [
      "Corcheo",
      "Fondo",
      "Rockfishing"
    ],
    "baits": [
      "Gamba",
      "Mejillón",
      "Cangrejo",
      "Masilla",
      "Gusana"
    ],
    "desc": "Pez de roca combativo, con bandas verticales oscuras y una mancha negra en el pedúnculo caudal.",
    "tips": "Con mar movida y agua blanca se confía. Usa líneas finas y bajos de fluorocarbono.",
    "art": {
      "shape": "tall",
      "body": "#c2c9cf",
      "belly": "#f3f5f6",
      "fin": "#8d969e",
      "back": "#7c868f",
      "bars": 6,
      "spot": true
    }
  },
  {
    "id": "herrera",
    "name": "Herrera (mabra)",
    "sci": "Lithognathus mormyrus",
    "group": "Espáridos",
    "minSize": 20,
    "months": [
      0.4,
      0.4,
      0.5,
      0.6,
      0.8,
      1,
      1,
      1,
      0.9,
      0.7,
      0.5,
      0.4
    ],
    "hours": {
      "alba": 0.9,
      "dia": 0.6,
      "ocaso": 1,
      "noche": 0.9
    },
    "moon": "any",
    "waves": "calm",
    "water": [
      17,
      27
    ],
    "techniques": [
      "Surfcasting",
      "Light surfcasting"
    ],
    "baits": [
      "Gusana",
      "Tita",
      "Arenícola",
      "Gamba"
    ],
    "desc": "Habitual de las playas de arena en verano, con finas bandas verticales grises.",
    "tips": "Pesca muy cerca de la orilla en el canal de la rompiente. Anzuelos pequeños y cebo fresco.",
    "art": {
      "shape": "fish",
      "body": "#d2cdbd",
      "belly": "#f6f3ea",
      "fin": "#a7a08b",
      "back": "#9d9682",
      "bars": 7
    }
  },
  {
    "id": "breca",
    "name": "Breca",
    "sci": "Pagellus erythrinus",
    "group": "Espáridos",
    "minSize": 15,
    "months": [
      0.6,
      0.6,
      0.7,
      0.8,
      0.9,
      0.9,
      0.9,
      0.9,
      0.8,
      0.7,
      0.6,
      0.6
    ],
    "hours": {
      "alba": 0.8,
      "dia": 0.9,
      "ocaso": 0.8,
      "noche": 0.4
    },
    "moon": "any",
    "waves": "calm",
    "water": [
      14,
      24
    ],
    "techniques": [
      "Fondo desde embarcación",
      "Surfcasting"
    ],
    "baits": [
      "Gamba",
      "Calamar troceado",
      "Gusana"
    ],
    "desc": "Espárido rosado con pequeños puntos azules. Vive en fondos mixtos de arena y roca.",
    "tips": "Busca cambios de fondo. Una sonda ayuda mucho a localizar los cardúmenes.",
    "art": {
      "shape": "tall",
      "body": "#e9a0a0",
      "belly": "#fbe1df",
      "fin": "#d77d80",
      "back": "#cc6c70",
      "dots": "#6fa8dc"
    }
  },
  {
    "id": "denton",
    "name": "Dentón",
    "sci": "Dentex dentex",
    "group": "Espáridos",
    "minSize": null,
    "minSizeNote": "Consulta normativa autonómica.",
    "months": [
      0.5,
      0.5,
      0.6,
      0.8,
      1,
      1,
      0.9,
      0.9,
      0.9,
      0.8,
      0.6,
      0.5
    ],
    "hours": {
      "alba": 1,
      "dia": 0.6,
      "ocaso": 0.9,
      "noche": 0.3
    },
    "moon": "any",
    "waves": "any",
    "water": [
      15,
      24
    ],
    "techniques": [
      "Jigging",
      "Curricán con vivo",
      "Spinning"
    ],
    "baits": [
      "Calamar vivo",
      "Jig metálico",
      "Pez vivo"
    ],
    "desc": "El \"rey\" de los espáridos: potente, depredador y de grandes caninos.",
    "tips": "Curricán lento con calamar vivo sobre cambios de fondo rocosos a primera hora.",
    "art": {
      "shape": "tall",
      "body": "#c7a9b6",
      "belly": "#f2e7ec",
      "fin": "#9b7d8b",
      "back": "#8e6f7f",
      "dots": "#4a78b0"
    }
  },
  {
    "id": "lecha",
    "name": "Lecha (palometón)",
    "sci": "Lichia amia",
    "group": "Pelágicos",
    "minSize": null,
    "minSizeNote": "Consulta normativa autonómica.",
    "months": [
      0.2,
      0.2,
      0.3,
      0.4,
      0.6,
      0.8,
      1,
      1,
      1,
      0.8,
      0.5,
      0.3
    ],
    "hours": {
      "alba": 1,
      "dia": 0.5,
      "ocaso": 0.9,
      "noche": 0.3
    },
    "moon": "any",
    "waves": "any",
    "water": [
      19,
      28
    ],
    "techniques": [
      "Spinning",
      "Vivo"
    ],
    "baits": [
      "Stickbait",
      "Popper",
      "Lisa viva"
    ],
    "desc": "Gran depredador de superficie que persigue lisas y bancos de alevines en playas y desembocaduras.",
    "tips": "Señuelos de superficie a primera luz. Ojo con la fuerza de la carrera inicial: freno bien regulado.",
    "art": {
      "shape": "fish",
      "body": "#b9c0aa",
      "belly": "#f4f5ee",
      "fin": "#5f6750",
      "back": "#6f7a5e",
      "wave": true
    }
  },
  {
    "id": "espeton",
    "name": "Espetón",
    "sci": "Sphyraena sphyraena",
    "group": "Pelágicos",
    "minSize": null,
    "minSizeNote": "Consulta normativa autonómica.",
    "months": [
      0.6,
      0.5,
      0.5,
      0.5,
      0.6,
      0.7,
      0.8,
      0.9,
      1,
      1,
      0.9,
      0.7
    ],
    "hours": {
      "alba": 0.9,
      "dia": 0.3,
      "ocaso": 1,
      "noche": 0.8
    },
    "moon": "dark",
    "waves": "calm",
    "water": [
      15,
      25
    ],
    "techniques": [
      "Spinning ligero",
      "Curricán"
    ],
    "baits": [
      "Minnow",
      "Jerkbait",
      "Vinilo"
    ],
    "desc": "La barracuda mediterránea: alargada, plateada y con una boca llena de dientes afilados.",
    "tips": "Al atardecer en puertos y escolleras. Recogida rápida y a tirones con minnows finos.",
    "art": {
      "shape": "long",
      "body": "#b8c5cd",
      "belly": "#eff3f5",
      "fin": "#8a9aa5",
      "back": "#6e8290",
      "bars": 10
    }
  },
  {
    "id": "llampuga",
    "name": "Llampuga (dorado)",
    "sci": "Coryphaena hippurus",
    "group": "Pelágicos",
    "minSize": null,
    "minSizeNote": "Consulta normativa autonómica.",
    "months": [
      0,
      0,
      0,
      0,
      0,
      0.2,
      0.5,
      0.9,
      1,
      1,
      0.6,
      0.1
    ],
    "hours": {
      "alba": 0.9,
      "dia": 1,
      "ocaso": 0.8,
      "noche": 0.1
    },
    "moon": "any",
    "waves": "any",
    "water": [
      22,
      29
    ],
    "techniques": [
      "Curricán",
      "Spinning desde embarcación"
    ],
    "baits": [
      "Pluma",
      "Popper",
      "Minnow de curricán"
    ],
    "desc": "Colores eléctricos verde-amarillo. Se concentra bajo objetos flotantes a finales de verano.",
    "tips": "Busca cualquier objeto flotante (cajas, maderas, \"plomadas\"). Donde hay una, hay más.",
    "art": {
      "shape": "fish",
      "body": "#7cc36b",
      "belly": "#f2e45a",
      "fin": "#2f8ab8",
      "back": "#2f9a6a",
      "dots": "#1f5e8a"
    }
  },
  {
    "id": "bonito",
    "name": "Bonito",
    "sci": "Sarda sarda",
    "group": "Pelágicos",
    "minSize": null,
    "minSizeNote": "Consulta normativa autonómica.",
    "months": [
      0.4,
      0.4,
      0.5,
      0.6,
      0.7,
      0.7,
      0.7,
      0.8,
      1,
      1,
      0.8,
      0.5
    ],
    "hours": {
      "alba": 1,
      "dia": 0.7,
      "ocaso": 0.8,
      "noche": 0.1
    },
    "moon": "any",
    "waves": "any",
    "water": [
      16,
      26
    ],
    "techniques": [
      "Curricán",
      "Spinning",
      "Jigging"
    ],
    "baits": [
      "Jig",
      "Pluma",
      "Casting jig"
    ],
    "desc": "Túnido costero con rayas oblicuas oscuras en el lomo. Muy combativo para su tamaño.",
    "tips": "Atento a las \"pajareras\": gaviotas cebando indican bancos de bonito persiguiendo pasto.",
    "art": {
      "shape": "long",
      "body": "#7d98b0",
      "belly": "#eef3f7",
      "fin": "#3e5870",
      "back": "#2d4a66",
      "stripes": 6
    }
  },
  {
    "id": "serviola",
    "name": "Serviola (pez limón)",
    "sci": "Seriola dumerili",
    "group": "Pelágicos",
    "minSize": null,
    "minSizeNote": "Consulta normativa autonómica.",
    "months": [
      0.3,
      0.3,
      0.3,
      0.4,
      0.6,
      0.8,
      1,
      1,
      1,
      0.8,
      0.5,
      0.3
    ],
    "hours": {
      "alba": 1,
      "dia": 0.7,
      "ocaso": 0.9,
      "noche": 0.2
    },
    "moon": "any",
    "waves": "any",
    "water": [
      18,
      28
    ],
    "techniques": [
      "Jigging",
      "Vivo",
      "Popping"
    ],
    "baits": [
      "Jig",
      "Calamar vivo",
      "Popper"
    ],
    "desc": "Gran pelágico con una banda amarilla lateral. Puede superar los 50 kg.",
    "tips": "Equipos potentes: su primera carrera busca las piedras para cortar la línea.",
    "art": {
      "shape": "fish",
      "body": "#b6c4c9",
      "belly": "#f2f5f5",
      "fin": "#d8b13a",
      "back": "#6a7f8a",
      "band": "#e6c13d"
    }
  },
  {
    "id": "caballa",
    "name": "Caballa",
    "sci": "Scomber colias",
    "group": "Pelágicos",
    "minSize": 18,
    "months": [
      0.6,
      0.6,
      0.7,
      0.8,
      0.9,
      1,
      1,
      1,
      0.9,
      0.8,
      0.7,
      0.6
    ],
    "hours": {
      "alba": 1,
      "dia": 0.8,
      "ocaso": 0.9,
      "noche": 0.3
    },
    "moon": "any",
    "waves": "any",
    "water": [
      15,
      25
    ],
    "techniques": [
      "Spinning ligero",
      "Sabiki",
      "Corcheo"
    ],
    "baits": [
      "Sabiki",
      "Cucharilla",
      "Tira de pescado"
    ],
    "desc": "Pescado azul de lomo verde azulado con líneas onduladas negras. Ideal para empezar.",
    "tips": "Con un sabiki desde puertos y escolleras. Perfecta además como cebo vivo.",
    "art": {
      "shape": "long",
      "body": "#8fb6b3",
      "belly": "#f3f6ee",
      "fin": "#4f7f86",
      "back": "#2e6a73",
      "wave": true
    }
  },
  {
    "id": "jurel",
    "name": "Jurel",
    "sci": "Trachurus trachurus",
    "group": "Pelágicos",
    "minSize": 15,
    "months": [
      0.6,
      0.6,
      0.7,
      0.8,
      0.8,
      0.9,
      0.9,
      0.9,
      0.9,
      0.8,
      0.7,
      0.6
    ],
    "hours": {
      "alba": 0.9,
      "dia": 0.6,
      "ocaso": 1,
      "noche": 0.8
    },
    "moon": "any",
    "waves": "any",
    "water": [
      13,
      24
    ],
    "techniques": [
      "Sabiki",
      "Spinning ligero"
    ],
    "baits": [
      "Sabiki",
      "Microjig"
    ],
    "desc": "Plateado, con una línea lateral de escudos óseos. Forma bancos numerosos.",
    "tips": "Bajo las luces del puerto por la noche suele haber jureles cebando.",
    "art": {
      "shape": "long",
      "body": "#a9bfc8",
      "belly": "#f0f4f5",
      "fin": "#7d929c",
      "back": "#557580"
    }
  },
  {
    "id": "salpa",
    "name": "Salpa",
    "sci": "Sarpa salpa",
    "group": "Espáridos",
    "minSize": null,
    "minSizeNote": "Consulta normativa autonómica.",
    "months": [
      0.5,
      0.5,
      0.6,
      0.7,
      0.8,
      1,
      1,
      1,
      0.9,
      0.7,
      0.6,
      0.5
    ],
    "hours": {
      "alba": 0.8,
      "dia": 1,
      "ocaso": 0.8,
      "noche": 0.2
    },
    "moon": "any",
    "waves": "any",
    "water": [
      16,
      27
    ],
    "techniques": [
      "Corcheo"
    ],
    "baits": [
      "Alga verde",
      "Masilla de pan"
    ],
    "desc": "Herbívora, con rayas longitudinales doradas. Ojo: en verano su carne puede ser alucinógena.",
    "tips": "Boya fina y cebo de alga en zonas de roca con algas. Muy buena pelea en equipos ligeros.",
    "art": {
      "shape": "tall",
      "body": "#b9bfc3",
      "belly": "#f1f3f4",
      "fin": "#8d9397",
      "back": "#7d868c",
      "stripes": 6,
      "stripeColor": "#e5c04b"
    }
  },
  {
    "id": "lisa",
    "name": "Lisa (mújol)",
    "sci": "Mugilidae",
    "group": "Costeros",
    "minSize": null,
    "minSizeNote": "Consulta normativa autonómica.",
    "months": [
      0.8,
      0.8,
      0.8,
      0.8,
      0.9,
      1,
      1,
      1,
      0.9,
      0.9,
      0.8,
      0.8
    ],
    "hours": {
      "alba": 0.9,
      "dia": 0.9,
      "ocaso": 0.9,
      "noche": 0.4
    },
    "moon": "any",
    "waves": "calm",
    "water": [
      10,
      28
    ],
    "techniques": [
      "Corcheo",
      "Feeder"
    ],
    "baits": [
      "Pan",
      "Masilla",
      "Engodo de pan y sardina"
    ],
    "desc": "Omnipresente en puertos y desembocaduras. Muy desconfiada pero con una pelea fantástica.",
    "tips": "Engoda con pan y pesca con anzuelos pequeños y líneas finas.",
    "art": {
      "shape": "fish",
      "body": "#9eacb6",
      "belly": "#eef1f3",
      "fin": "#7a8892",
      "back": "#5f6f7b",
      "stripes": 5
    }
  },
  {
    "id": "oblada",
    "name": "Oblada",
    "sci": "Oblada melanura",
    "group": "Espáridos",
    "minSize": null,
    "minSizeNote": "Consulta normativa autonómica.",
    "months": [
      0.5,
      0.5,
      0.6,
      0.7,
      0.8,
      1,
      1,
      1,
      0.9,
      0.8,
      0.6,
      0.5
    ],
    "hours": {
      "alba": 0.9,
      "dia": 0.7,
      "ocaso": 1,
      "noche": 0.6
    },
    "moon": "any",
    "waves": "any",
    "water": [
      16,
      26
    ],
    "techniques": [
      "Corcheo",
      "Spinning ultraligero"
    ],
    "baits": [
      "Pan",
      "Gamba",
      "Masilla"
    ],
    "desc": "Plateada con una mancha negra en la cola bordeada de blanco. Nada a media agua en bancos.",
    "tips": "Pesca a media agua con engodo. Muy desconfiada: líneas finas y poco plomo.",
    "art": {
      "shape": "fish",
      "body": "#c3cbd1",
      "belly": "#f4f6f7",
      "fin": "#8f99a1",
      "back": "#7c8994",
      "spot": true
    }
  },
  {
    "id": "corvina",
    "name": "Corvina",
    "sci": "Argyrosomus regius",
    "group": "Costeros",
    "minSize": null,
    "minSizeNote": "Consulta normativa autonómica.",
    "months": [
      0.4,
      0.4,
      0.6,
      0.8,
      1,
      1,
      0.9,
      0.8,
      0.7,
      0.6,
      0.5,
      0.4
    ],
    "hours": {
      "alba": 0.7,
      "dia": 0.3,
      "ocaso": 0.9,
      "noche": 1
    },
    "moon": "dark",
    "waves": "moved",
    "water": [
      15,
      25
    ],
    "techniques": [
      "Surfcasting",
      "Spinning nocturno"
    ],
    "baits": [
      "Calamar",
      "Lisa viva",
      "Vinilo grande"
    ],
    "desc": "Grandes ejemplares que entran en playas y desembocaduras sobre todo de noche y con agua tomada.",
    "tips": "Noches oscuras tras temporal, con agua turbia. Cebos grandes y paciencia.",
    "art": {
      "shape": "fish",
      "body": "#b8aa93",
      "belly": "#f2ece0",
      "fin": "#8f7f66",
      "back": "#8b7b63"
    }
  },
  {
    "id": "congrio",
    "name": "Congrio",
    "sci": "Conger conger",
    "group": "Fondo",
    "minSize": null,
    "minSizeNote": "Consulta normativa autonómica.",
    "months": [
      1,
      1,
      0.9,
      0.8,
      0.6,
      0.5,
      0.5,
      0.5,
      0.6,
      0.8,
      0.9,
      1
    ],
    "hours": {
      "alba": 0.4,
      "dia": 0.2,
      "ocaso": 0.8,
      "noche": 1
    },
    "moon": "dark",
    "waves": "any",
    "water": [
      11,
      22
    ],
    "techniques": [
      "Fondo",
      "Rockfishing nocturno"
    ],
    "baits": [
      "Sardina",
      "Caballa",
      "Calamar"
    ],
    "desc": "Pez anguiliforme de roca, muy potente. Sale de sus agujeros por la noche.",
    "tips": "Bajos de acero o fluoro grueso y frenar fuerte: si se mete en la piedra no sale.",
    "art": {
      "shape": "eel",
      "body": "#6f7579",
      "belly": "#c9cdcf",
      "fin": "#4f5458",
      "back": "#4b5155"
    }
  },
  {
    "id": "arana",
    "name": "Pez araña",
    "sci": "Trachinus draco",
    "group": "Fondo",
    "minSize": null,
    "minSizeNote": "¡Cuidado! Espinas venenosas.",
    "months": [
      0.5,
      0.5,
      0.6,
      0.7,
      0.8,
      0.9,
      1,
      1,
      0.9,
      0.7,
      0.6,
      0.5
    ],
    "hours": {
      "alba": 0.7,
      "dia": 0.7,
      "ocaso": 0.8,
      "noche": 0.8
    },
    "moon": "any",
    "waves": "any",
    "water": [
      14,
      26
    ],
    "techniques": [
      "Surfcasting",
      "Fondo"
    ],
    "baits": [
      "Gusana",
      "Gamba"
    ],
    "desc": "Se entierra en la arena. Sus espinas dorsales y operculares inyectan un veneno muy doloroso.",
    "tips": "Manipula siempre con alicates. Si te pica: agua lo más caliente que aguantes y al médico.",
    "art": {
      "shape": "long",
      "body": "#c9b98d",
      "belly": "#f3ecd8",
      "fin": "#2b2b2b",
      "back": "#9c8b5e",
      "stripes": 7,
      "stripeColor": "#4a6b9a"
    }
  }
];

export const MODALITIES: string[] = [
  "Spinning",
  "Eging",
  "Surfcasting",
  "Light surfcasting",
  "Rockfishing",
  "Corcheo",
  "Fondo",
  "Jigging",
  "Curricán",
  "Pesca embarcada",
  "Kayak",
  "Mosca",
  "Agua dulce",
  "Otra"
];

export const SPOT_TYPES: string[] = [
  "Playa",
  "Escollera",
  "Puerto",
  "Roca",
  "Embarcación",
  "Desembocadura",
  "Río",
  "Embalse"
];

/** Spots populares (coordenadas aproximadas). Verifica la normativa de cada zona. */
export const PUBLIC_SPOTS: PublicSpot[] = [
  {
    "name": "Puerto de Benidorm (escollera)",
    "lat": 38.5352,
    "lng": -0.1318,
    "type": "Escollera",
    "note": "Calamar al anochecer en temporada. Respeta zonas prohibidas del puerto."
  },
  {
    "name": "Playa de Poniente (Benidorm)",
    "lat": 38.533,
    "lng": -0.156,
    "type": "Playa",
    "note": "Surfcasting nocturno fuera de temporada de baño."
  },
  {
    "name": "Racó de l'Oix (Benidorm)",
    "lat": 38.5395,
    "lng": -0.119,
    "type": "Roca",
    "note": "Rocas bajo el paseo. Spinning y eging."
  },
  {
    "name": "Cala de Finestrat",
    "lat": 38.5498,
    "lng": -0.102,
    "type": "Playa",
    "note": "Fondos mixtos. Sepia en primavera."
  },
  {
    "name": "Puerto de Altea",
    "lat": 38.5975,
    "lng": -0.048,
    "type": "Puerto",
    "note": "Escollera exterior: calamar, espetón y lubina."
  },
  {
    "name": "Puerto de La Vila Joiosa",
    "lat": 38.504,
    "lng": -0.225,
    "type": "Puerto",
    "note": "Escolleras con buena profundidad."
  },
  {
    "name": "Peñón de Ifach (Calp)",
    "lat": 38.634,
    "lng": 0.072,
    "type": "Roca",
    "note": "Parque natural: consulta normativa antes de pescar."
  },
  {
    "name": "Playa del Postiguet (Alicante)",
    "lat": 38.346,
    "lng": -0.476,
    "type": "Playa",
    "note": "Surfcasting nocturno en invierno."
  },
  {
    "name": "Cabo de Santa Pola",
    "lat": 38.208,
    "lng": -0.51,
    "type": "Roca",
    "note": "Rockfishing y spinning."
  },
  {
    "name": "Puerto de Dénia",
    "lat": 38.843,
    "lng": 0.115,
    "type": "Puerto",
    "note": "Bocana y escolleras: calamar y lubina."
  }
];
