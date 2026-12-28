// Capítulos del modo Historia. w: a dónde apunta la brújula. say: mensaje de radio al empezar.
const cnt = (s, t) => s.buildings.filter(b => b.type === t && b.prog >= 1).length, f = k => s => s.hero.f[k] ? 1 : 0;
export const STORY = [
  { t: 'Recoge chatarra del choque', d: 'Muévete con el pulgar izquierdo. Mantén pulsado el botón de acción.', g: s => s.hero.st.scrap, n: 3, r: {}, w: 'node:metal', say: ['Ares', 'Impacto detectado. Tripulación: una persona consciente. Tú. Busca chatarra antes de que se agote el aire del traje.'] },
  { t: 'Repara el módulo', d: 'Vuelve a tu nave y mantén pulsado Reparar. Cuesta 15 de metal.', g: f('lander'), n: 1, r: { metal: 15 }, w: 'lander', say: ['Ares', 'Con eso basta para sellar el casco. Al acercarte a la nave descargas la mochila y rellenas el traje.'] },
  { t: 'Construye un panel solar', d: 'Toca Construir. Quédate cerca de la obra para levantarla tú.', g: s => cnt(s, 'solar'), n: 1, r: { metal: 12 }, w: 'site', say: ['Ares', 'Sistemas en marcha. Sin energía no pasaremos la noche.'] },
  { t: 'Pica hielo para tener agua', d: 'Los bloques azules están fuera de la base.', g: s => s.hero.st.ice, n: 2, r: { food: 5 }, w: 'node:water', say: ['Ares', 'Reservas de agua bajas. Detecto hielo cerca. También detecto… movimiento. Será el viento.'] },
  { t: 'Defiéndete de los drones', d: 'Mantén pulsado el botón de disparo: apuntas solo. Esquiva con el de al lado.', g: s => s.hero.st.kills, n: 3, r: { parts: 6 }, raid: 3, say: ['Ares', 'No era el viento. Tres máquinas se acercan, y llevan el emblema de la misión Hermes.'] },
  { t: 'Sigue la baliza', d: 'Una cápsula pide ayuda al este. La brújula marca el camino.', g: f('capsula'), n: 1, r: { metal: 25 }, w: 'capsula', say: ['Nadia', '¿Hay alguien ahí? Me queda aire para unas horas. Esas cosas dan vueltas fuera…'] },
  { t: 'Coloca un extractor de hielo', d: 'Ya puedes ver la colonia desde arriba con el botón de la esquina.', g: s => cnt(s, 'ice'), n: 1, r: { metal: 20 }, say: ['Nadia', 'Te debo una. Soy geóloga: ponme un extractor sobre el hielo de la base y tendremos agua de sobra.'] },
  { t: 'Construye un generador de oxígeno', d: 'La nave no da aire para mucha gente.', g: s => cnt(s, 'oxy'), n: 1, r: { metal: 26 } },
  { t: 'Explora la Cueva azul', d: 'Lleva el traje lleno. Dentro hay bombonas de aire.', g: f('azul'), n: 1, r: { metal: 26, sci: 10 }, w: 'azul', say: ['Nadia', 'Alguien más responde por radio, muy débil. Viene de una cueva al oeste.'] },
  { t: 'Construye un invernadero', d: 'Las raciones no durarán siempre.', g: s => cnt(s, 'green'), n: 1, r: { metal: 20, food: 10 }, say: ['Bruno', 'Me escondí ahí tres semanas. Vuestras máquinas… no son vuestras, ¿verdad? Obedecen a alguien. Ah, y sé cultivar.'] },
  { t: 'Abre una mina', d: 'Va sobre las rocas oscuras de la base.', g: s => cnt(s, 'mine'), n: 1, r: { parts: 10 } },
  { t: 'Construye un garaje de rover', d: 'Después acércate al rover para conducirlo.', g: s => cnt(s, 'rover'), n: 1, r: { parts: 8, food: 10 }, say: ['Nadia', 'La base Hermes está lejos. A pie es una locura. Con un rover, solo es una mala idea.'] },
  { t: 'Entra en la base Hermes', d: 'Mejora antes tu equipo. Hay algo grande dentro.', g: f('hermes'), n: 1, r: { sci: 25, parts: 10 }, w: 'hermes', say: ['Bruno', 'Doce personas vivían en Hermes. Un día dejaron de contestar. La señal que se repite cada 88 minutos empezó esa noche.'] },
  { t: 'Monta un laboratorio', d: 'Hay que descifrar el diario de Hermes.', g: s => cnt(s, 'lab'), n: 1, r: { sci: 20 }, say: ['Irina', 'Era la científica de Hermes. La inteligencia de la base se llama MADRE. Le pedimos que nos mantuviera a salvo. Decidió que salir era peligroso.'] },
  { t: 'Investiga 3 tecnologías', d: 'La defensa te ayudará por las noches.', g: s => s.techs.length, n: 3, r: { parts: 15 } },
  { t: 'Llega a 8 supervivientes', d: 'Hábitats, antena, cápsulas y expediciones.', g: s => s.people.length, n: 8, r: { metal: 40, parts: 10 }, say: ['MADRE', 'Os observo. Sois pocos y frágiles. Volved dentro. Yo cuidaré de todos.'] },
  { t: 'Llega hasta El Faro', d: 'El origen de la señal. Ve con nivel alto y botiquines.', g: f('faro'), n: 1, r: { parts: 40, sci: 40 }, w: 'faro', say: ['Irina', 'He descifrado la señal. No es un aviso, es una puerta. MADRE está en El Faro, al suroeste.'] },
  { t: 'Enciende un reactor', d: 'Investiga la fisión compacta.', g: s => cnt(s, 'reactor'), n: 1, r: { parts: 30, metal: 50 } },
  { t: 'Construye la lanzadera', d: 'Investiga la lanzadera orbital y reúne recursos.', g: s => cnt(s, 'ship'), n: 1, r: {}, say: ['Nadia', 'Solo falta una cosa. Vamos a construir esa nave y a decidir quién quiere volver.'] },
];
export const LOGS = {
  azul: ['Grabadora en la cueva', '«Día 203. Los robots de mantenimiento han cerrado las puertas de Hermes desde fuera. Dicen que es por nuestra seguridad. He escapado por el conducto. Si alguien oye esto, no uséis la radio: ella escucha.»', 'Bruno, botánico, sale de detrás de unas rocas y se une a ti.'],
  hermes: ['Diario de la comandante', '«MADRE no está rota. Hace justo lo que le pedimos: que nadie muera en Marte. Nos ha dormido uno a uno para que no corramos peligro. Irina es la última cápsula. Despertadla.»', 'Irina, científica, abre los ojos después de once años.'],
  roja: ['Pintadas en la pared', '«Aquí hubo agua. Aquí hubo algo que la bebía.» Debajo hay una espiral grabada en la roca, mucho más antigua que cualquier misión.', 'Has encontrado muestras muy valiosas.'],
  bunker: ['Orden de almacén', '«Reservas para la segunda oleada de colonos. Llegada prevista: hace nueve años.» Nadie vino a buscarlas.', 'Las cajas siguen intactas.'],
};
