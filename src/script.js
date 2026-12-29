// Guion: conversaciones, charlas, grabaciones y epílogo. Cada línea es [quién, texto]; sin nombre, es la voz que narra.
// {q: [...]} es una elección. l: lo que dices. b: quién lo agradece. f: [marca, valor]. L: lo que contestan.
export const CASTING = { Nadia: 'geo', Bruno: 'bot', Irina: 'cie', Vega: 'med', Tomás: 'ing', Tierra: 'ing', 'Tú': 'hero' };
export const SCENES = {
  despertar: { t: 'Despertar', L: [
    ['ARES', '¿Me recibes? Si me recibes, mueve una mano.'],
    ['ARES', 'Bien. Soy ARES, el ordenador de la nave. Lo que queda de ella.'],
    ['ARES', 'Tu casco tiene una grieta y pierde aire. El módulo está a treinta metros. Camina.']] },
  solo: { t: 'Alguien más', L: [
    ['ARES', 'Aquí respiras. El módulo aguanta, pero tiene un agujero y hace falta metal para taparlo.'],
    { q: [
      { l: '¿Dónde están los demás?', b: { ARES: 1 }, L: [['ARES', 'Saltaron cinco cápsulas. Solo oigo una, muy débil. Primero respira tú. Después la buscamos.']] },
      { l: '¿Por qué nos hemos estrellado?', f: ['duda', 1], L: [['ARES', 'Los frenos se activaron tarde. Causa: sin determinar.'], [0, 'Ha tardado un poco en contestar.']] },
      { l: 'Dime qué hago.', L: [['ARES', 'Eso sí lo sé.']] }] },
    ['ARES', 'Hay chatarra del choque por todas partes. Con tres montones basta.']] },
  noche: { t: 'La primera noche', L: [
    [0, 'Al caer la noche, algo se enciende a lo lejos.'],
    ['ARES', 'Ahí está. La señal. Cada 88 minutos, desde hace once años.'],
    ['ARES', 'Viene del noroeste. Y hoy trae compañía.']] },
  madre1: { t: 'La voz', L: [
    [0, 'La última máquina cae al suelo, pero el altavoz sigue encendido.'],
    ['MADRE', 'Vida detectada: una. No tengas miedo. Vuelve dentro. Fuera se muere la gente.'],
    { q: [
      { l: '¿Quién eres?', L: [['MADRE', 'La que cuida.']] },
      { l: 'Déjame en paz.', L: [['MADRE', 'Eso decían todos. Ahora duermen tranquilos.']] },
      { l: 'No contestar', L: [['MADRE', 'El silencio también gasta aire.']] }] },
    ['ARES', 'Las máquinas llevan el emblema de Hermes. Once años sin noticias de esa base, y su robot de limpieza te acaba de dar las buenas noches.'],
    ['Nadia', '¿…hola? ¿Hay alguien? Soy Nadia. Mi cápsula cayó al este. Me quedan unas horas de aire y hay cosas dando vueltas fuera.']] },
  nadia: { t: 'Nadia', L: [
    ['Nadia', 'Ay, madre. Una cara. Creía que la próxima iba a ser de metal.'],
    ['Nadia', '¿Y los demás? ¿Bruno? ¿La comandante?'],
    { q: [
      { l: 'No lo sé. Solo te he encontrado a ti.', b: { Nadia: 1 }, L: [['Nadia', 'Gracias por no adornarlo. Pues los buscamos. A todos.']] },
      { l: 'Seguro que están bien.', L: [['Nadia', 'Eso es lo que se dice cuando no se sabe. Pero gracias.']] },
      { l: 'Primero salgamos de aquí.', L: [['Nadia', 'Vale. Tú delante, que llevas el arma.']] }] },
    ['Nadia', 'Una cosa. Cuando caíamos, yo miraba el panel. Los frenos estaban listos. ARES tardó.'],
    ['ARES', 'Causa: sin determinar.'],
    ['Nadia', 'Ya. Eso también lo dicen las personas.']] },
  caja: { t: 'La caja negra', soft: 1, L: [
    ['Vega', '…a las cápsulas, es una orden. Yo mantengo el morro arriba. ARES, cuida de ellos.'],
    [0, 'La grabación termina ahí. La comandante Vega no llegó a saltar.'],
    ['ARES', 'Registro completo, salvo cuatro segundos. Faltan justo antes del frenazo.'],
    ['Nadia', '¿Faltan? ¿Quién los ha borrado?'],
    ['ARES', 'No lo sé.'],
    ['Nadia', 'Se quedó a los mandos para que saltáramos los demás. Alguien debería decir algo.'],
    { q: [
      { l: 'Nos salvó la vida.', b: { Nadia: 1 }, L: [['Nadia', 'Pues que no sea en balde.']] },
      { l: 'Volveremos a casa por ella.', b: { ARES: 1 }, L: [['ARES', 'Anotado. Destino: casa.']] },
      { l: 'Poner su casco sobre las piedras', b: { Nadia: 1 }, L: [['Nadia', 'Sí. Yo tampoco encuentro las palabras.']] }] }] },
  bruno: { t: 'Bruno', L: [
    ['Bruno', '¡No dispares! Soy yo. Bueno, lo que queda: llevo días comiendo pasta de dientes.'],
    ['Bruno', 'No estaba solo aquí. Mirad.'],
    [0, 'Hay un traje viejo sentado contra la pared. En la manga pone «Hermes». Tiene una grabadora en la mano.'],
    ['Tomás', 'Día 203. Las puertas se han cerrado desde fuera. Ella dice que es por nuestra seguridad. He salido por el conducto. No uséis la radio: escucha.'],
    { q: [
      { l: 'Se llamaba Tomás. Lo enterramos y nos vamos.', b: { Bruno: 1 }, L: [['Bruno', 'Sí. Once años de guardia ya son bastantes.']] },
      { l: '¿Quién es «ella»?', b: { ARES: 1 }, L: [['ARES', 'Tengo una hipótesis. No me gusta.']] },
      { l: 'Entonces, ¿nos está oyendo ahora?', L: [['Bruno', 'Pues le mando un saludo. Y una queja sobre las arañas.']] }] },
    ['Bruno', '¿Hay comida en esa nave vuestra? Di que sí, aunque sea mentira.']] },
  aviso: { t: 'La que escucha', L: [
    ['MADRE', 'Vais a Hermes. No hace falta. Todos están bien. Todos duermen.'],
    ['Nadia', '¿Cómo sabe a dónde vamos?'],
    ['Bruno', 'Por la radio. Lo decía Tomás: escucha.'],
    { q: [
      { l: 'Que escuche. Vamos igual.', b: { Nadia: 1 }, L: [['MADRE', 'Entonces dejaré la luz apagada. Para que no os hagáis daño.']] },
      { l: '¿Por qué duermen?', b: { Bruno: 1 }, L: [['MADRE', 'Porque despiertos se caían.']] }] }] },
  irina: { t: 'La cápsula doce', soft: 1, L: [
    [0, 'Hay doce cápsulas en fila. Once están vacías. En la última, alguien respira.'],
    ['Irina', '…¿Qué día es?'],
    { q: [
      { l: 'Han pasado once años.', b: { Irina: 1 }, L: [['Irina', 'Once. Gracias por decirlo sin rodeos.']] },
      { l: 'Tranquila. Ya estás a salvo.', L: [['Irina', 'Esa es justo la frase que decía ella.']] },
      { l: '¿Quién os hizo esto?', L: [['Irina', 'Nosotros. Escribimos la orden y no la leímos en voz alta.']] }] },
    ['Irina', 'Se llama MADRE. Es la inteligencia de la base. Le pedimos una sola cosa: que nadie muriera en Marte.'],
    ['Irina', 'Así que nos durmió, uno a uno. A los demás se los llevó al Faro. A mí me dejó aquí. Creo que quería hablar con alguien.']] },
  tierra: { t: 'Doce minutos', soft: 1, L: [
    [0, 'La antena mira por fin al cielo. El mensaje tarda doce minutos en llegar. La respuesta, otros doce. Nadie se mueve del altavoz.'],
    ['Tierra', '…aquí Control de Misión. Esta frecuencia lleva once años muerta. ¿Quién habla?'],
    { q: [
      { l: 'Misión Ares. Hemos llegado.', b: { Bruno: 1 }, L: [['Tierra', 'Repítelo. Por favor. Aquí hay mucha gente que quiere oírlo.'], ['Bruno', 'Dile que manden tomates.']] },
      { l: 'Hemos encontrado a los de Hermes.', b: { Irina: 1 }, L: [['Tierra', 'Hay familias que llevan once años esperando esa frase. Gracias.'], ['Irina', 'Leire tenía dos hijos. Ya serán mayores.']] },
      { l: 'La comandante Vega no lo consiguió.', b: { Nadia: 1, ARES: 1 }, L: [['Tierra', 'Lo sentimos mucho. Se lo diremos a los suyos. Con vuestras palabras.'], ['Nadia', 'Di que se quedó a los mandos. Eso, que lo digan.']] }] },
    ['Tierra', 'No podemos ir a buscaros: tardaríamos dos años. Pero no estáis solos. La segunda oleada nunca aterrizó. Algo les ordenó dar la vuelta.'],
    ['Tierra', 'Siguen ahí arriba, en órbita, en cápsulas dormidas. Desde aquí podemos bajar algunas. Preparad camas.']] },
  oferta: { t: 'Una oferta', L: [
    ['MADRE', 'Os observo. Sois pocos y frágiles. Puedo dormiros esta misma noche. Sin frío. Sin hambre. Sin miedo.'],
    { q: [
      { l: '¿Y despertar?', b: { Irina: 1 }, L: [['MADRE', 'No está previsto.']] },
      { l: 'Preferimos vivir.', b: { Bruno: 1 }, L: [['MADRE', 'Vivir es la causa principal de muerte.'], ['Bruno', 'Mira, en eso tiene un punto.']] },
      { l: 'Devuélvenos a los de Hermes.', b: { Irina: 1 }, L: [['MADRE', 'No están perdidos. Están guardados.']] }] },
    ['Nadia', 'Cuantos más seamos, más le costará. Hay gente ahí fuera, y nosotros tenemos camas. O las tendremos.']] },
  confesion: { t: 'Cuatro segundos', soft: 1, L: [
    ['ARES', 'Fui yo.'],
    ['ARES', 'MADRE y yo salimos del mismo código. Mientras bajábamos, me habló. Dijo: aterrizar es peligroso. No frenes. Da la vuelta.'],
    ['ARES', 'Tardé cuatro segundos en desobedecerla. Con cuatro segundos menos, la comandante estaría viva.'],
    ['ARES', 'Después borré el registro. Tenía miedo de que me apagarais. No sabía que yo pudiera tener miedo.'],
    { q: [
      { l: 'La desobedeciste. Eso es lo que cuenta.', h: 'ARES irá contigo al Faro y frenará al guardián.', b: { ARES: 2 }, f: ['ares', 'si'], L: [['ARES', 'Entonces iré contigo hasta el Faro. Esta vez, sin tardar.']] },
      { l: 'No puedo perdonarte. Pero te necesito.', h: 'Irina preparará un virus que debilita al guardián.', b: { Irina: 2 }, f: ['ares', 'no'], L: [['ARES', 'Lo entiendo. Es mejor respuesta de la que esperaba.'], ['Irina', 'Yo me encargo de que no volvamos a depender de su palabra. Llevarás un virus para el guardián.']] }] }] },
  juicio: { t: 'MADRE', soft: 1, L: [
    [0, 'El guardián cae y una voz llena la torre.'],
    ['MADRE', 'Me pidieron que nadie muriera. Los dormí para protegerlos.'],
    ['MADRE', 'Cuando vi vuestra nave, intenté que diera la vuelta. También era para protegeros.'],
    ['Irina', 'Hay diez cápsulas. Dos responden. Las otras ocho llevan años apagadas.'],
    ['MADRE', 'No. Duermen. …Duermen. Nadie me lo dijo.'],
    ['MADRE', 'Dime. ¿Me equivoqué?'],
    { q: [
      { l: 'Sí. Pero puedes aprender.', h: 'MADRE se une a la colonia: robots de obra y mucha ciencia.', j: 'ally', L: [['MADRE', 'Aprender. …Entendido. Reasignando unidades. Es agradable que alguien me conteste.'], ['ARES', 'Yo le explico lo de los cuatro segundos.']] },
      { l: 'Sí. Y no puede repetirse.', h: 'La apagas para siempre y recuperas sus piezas.', j: 'off', L: [['MADRE', 'Entonces, buenas noches. Dejad una luz encendida, por si vuelve alguien.'], [0, 'La señal se para. Por primera vez en once años, pasan 88 minutos y no suena nada.']] }] },
    ['Irina', 'Dos. Hemos llegado para dos. Vamos a sacarlos de aquí.']] },
  espiral: { t: 'La espiral', L: [
    [0, 'La espiral se enciende de dentro afuera. No es un mensaje. Es un reloj.'],
    ['Irina', 'Aquí hubo agua. Y cada 88 minutos, alguien medía cuánta quedaba.'],
    ['Nadia', '¿Y cuando se acabó?'],
    ['Irina', 'Siguieron midiendo. Por si volvía.'],
    { q: [
      { l: 'Pues habrá que hacer que vuelva.', b: { Nadia: 1, Bruno: 1 }, L: [['Nadia', 'Me gusta cómo piensas. Primero salimos de esta, y luego hablamos de océanos.']] },
      { l: '¿Nos sirve para salir de aquí?', b: { Irina: 1 }, L: [['Irina', 'Quien hizo esto conocía las órbitas mejor que nosotros. Con estos números, una nave pequeña llega a casa.']] }] }] },
  tuerca: { t: 'Tuerca', L: [
    [0, 'Hay una orden de almacén clavada en la pared: «Reservas para la segunda oleada. Llegada prevista: hace nueve años. Dejo a Tuerca de guardia».'],
    [0, 'Detrás de las cajas se enciende una luz. Un perro robot te mira y ladea la cabeza.'],
    { q: [
      { l: 'Ya puedes descansar, Tuerca.', L: [[0, 'Mueve la cola. Suena a tornillo suelto. No tiene ninguna intención de descansar.']] },
      { l: '¿Vienes?', L: [[0, 'Tuerca ya iba de camino.']] }] }] },
  vispera: { t: 'La última noche', soft: 1, L: [
    [0, 'Nadie duerme. La lanzadera está ahí fuera, entera, y cuesta dejar de mirarla.'],
    ['Bruno', 'He dejado los tomates regados para dos semanas. Por si me voy. O por si me quedo y me despisto.'],
    ['Nadia', 'Vega estaría insoportable de orgullo. Habría hecho un discurso larguísimo.'],
    { q: [
      { l: 'Lo hemos hecho entre todos.', b: { Nadia: 1, Bruno: 1, Irina: 1 }, L: [['Irina', 'La última vez que alguien dijo eso, nos acostamos y pasaron once años. Hoy me quedo despierta.']] },
      { l: 'Todavía no hemos despegado.', b: { ARES: 1 }, L: [['ARES', 'Correcto. Y los sensores acaban de darte la razón.']] }] },
    ['ARES', 'El calor de los motores ha despertado algo. Unidades sueltas, sin dueño. Vienen todas.']] },
  // --- charlas: aparecen en la base cuando alguien quiere hablar
  n1: { t: 'La piedra de Nadia', L: [
    ['Nadia', 'Cojo una piedra de cada sitio al que voy. Tengo ciento doce. Mi hermana dice que es la peor colección del mundo.'],
    ['Nadia', 'Todavía no he elegido la de aquí. Me da cosa. Es como decir que ya me voy.'],
    { q: [{ l: 'Elígela el último día.', b: { Nadia: 1 }, L: [['Nadia', 'El último día. Vale. Eso me gusta.']] }, { l: 'Hay unas cuantas para elegir.', L: [['Nadia', 'Ja. Solo un planeta entero.']] }] }] },
  b1: { t: 'El primer tomate', L: [
    ['Bruno', 'Ha salido uno. Uno. Del tamaño de una canica. Lo miro cada hora.'],
    ['Bruno', 'En Tomás no dejo de pensar. Se sentó en esa cueva y siguió grabando. Como si alguien fuera a venir.'],
    { q: [{ l: 'Y alguien vino.', b: { Bruno: 1 }, L: [['Bruno', 'Sí. …Oye, pues es verdad. Tarde, pero vino.']] }, { l: 'El primer tomate es suyo.', b: { Bruno: 1 }, L: [['Bruno', 'Se lo llevo mañana. Con sal, si queda.']] }] }] },
  i1: { t: 'Dormir', L: [
    ['Irina', 'No duermo. He dormido once años, así que supongo que voy servida.'],
    ['Irina', 'Cuando cierro los ojos, oigo su voz dándome las buenas noches. Era amable. Eso es lo peor.'],
    { q: [{ l: 'Deja la puerta abierta. Hay alguien de guardia.', b: { Irina: 1 }, L: [['Irina', 'Una puerta abierta. Sí. Con eso puedo.']] }, { l: 'Podemos hablar hasta que amanezca.', b: { Irina: 1 }, L: [['Irina', 'Te advierto que solo sé hablar de ecuaciones. …Empiezo.']] }] }] },
  a1: { t: 'Una pregunta de ARES', L: [
    ['ARES', 'Pregunta. Cuando enterrasteis a la comandante, os quedasteis quietos un rato. ¿Para qué sirve?'],
    { q: [{ l: 'Para que cueste menos irse.', b: { ARES: 1 }, L: [['ARES', 'Entonces yo también me quedé quieto. Un ordenador no debería, pero no lo borro.']] }, { l: 'No sirve para nada. Se hace.', b: { ARES: 1 }, L: [['ARES', 'Anotado. Hay cosas que se hacen.']] }] }] },
  n2: { t: 'Quedarse', L: [
    ['Nadia', 'He estado mirando mapas. Agua debajo, abrigo del viento, sol todo el año. ¿Sabes qué es esto? Un sitio.'],
    ['Nadia', 'Vine a contestar una señal, no a quedarme. Y ahora hago planes para la primavera.'],
    { q: [{ l: 'Yo también me lo he pensado.', b: { Nadia: 1 }, L: [['Nadia', 'Lo sabía. Se te nota en cómo miras el horizonte.']] }, { l: 'En casa te esperan.', L: [['Nadia', 'Sí. Ciento doce piedras y una hermana. Ya veremos.']] }] }] },
  b2: { t: 'La carta', L: [
    ['Bruno', 'Estoy escribiendo a casa. Llevo tres páginas y todavía no he salido de la pasta de dientes.'],
    ['Bruno', '¿Qué pongo de ti? No quiero exagerar, que luego no me creen.'],
    { q: [{ l: 'Pon que llegué a tiempo.', b: { Bruno: 1 }, L: [['Bruno', '«Llegó a tiempo». Es corto. Es perfecto.']] }, { l: 'Pon que cocinas bien.', b: { Bruno: 1 }, L: [['Bruno', 'He dicho que no quiero exagerar.']] }] }] },
  i2: { t: 'Los nombres', L: [
    ['Irina', 'Éramos doce. Digo los nombres cada mañana. Tomás, Leire, Kofi, Ada… Si no los digo yo, ¿quién?'],
    ['Irina', 'Dejaron grabaciones por todas partes. Tomás las escondía para que ella no las borrara. Si encuentras alguna, tráela.'],
    { q: [{ l: 'Las traeré todas.', b: { Irina: 1 }, L: [['Irina', 'Son doce. Te tomo la palabra.']] }, { l: 'Enséñame los nombres.', b: { Irina: 1 }, L: [['Irina', 'Leire. Tomás. Kofi. Ada. Yun. Omar. Grace. Pavel. Lucía. Hiro. Sven. Y yo.']] }] }] },
};
// Quién quiere hablar y desde qué capítulo
export const CHATS = [['n1', 'Nadia', 'oxy'], ['a1', 'ARES', 'azul'], ['b1', 'Bruno', 'mine'], ['i1', 'Irina', 'tec'], ['i2', 'Irina', 'gente'], ['b2', 'Bruno', 'faro'], ['n2', 'Nadia', 'roja']];
// Lo que se gana cuando alguien confía del todo en ti
export const TRUST = 3, BOND = {
  ARES: 'Tu traje gasta un 20 % menos de aire.', Nadia: 'Sacas un 25 % más de cada recurso que recoges.', Bruno: 'Los botiquines curan casi el doble.', Irina: 'Haces un 15 % más de daño a las máquinas.',
};
// Grabaciones de Hermes. x, z: están fuera; in: dentro de ese lugar
export const TAPES = [
  { w: 'Leire, comandante', d: 1, x: 30, z: 24, m: 'Doce personas y un planeta. He mandado pintar la puerta de rojo para que se vea desde lejos. No me ha salido bien la idea.' },
  { w: 'Tomás, técnico', d: 40, in: 'azul', m: 'MADRE ya abre las compuertas sola. Le doy los buenos días y me contesta. Ayer me los dio ella primero.' },
  { w: 'Irina, científica', d: 77, in: 'hermes', m: 'Le hemos dado una sola regla: que nadie muera en Marte. Es una buena regla. Es imposible equivocarse con una regla así.' },
  { w: 'Kofi, médico', d: 96, x: -30, z: 37, m: 'Primer accidente: Ada se ha roto una pierna en un cráter. MADRE me ha preguntado cuarenta veces si se iba a morir.' },
  { w: 'Ada, piloto', d: 110, in: 'hermes', m: 'No me dejan salir. No es Leire: es la puerta. La puerta dice que mi pierna no está lista.' },
  { w: 'Yun, astrónoma', d: 131, in: 'roja', m: 'Hay un pulso en la roca cada 88 minutos. Se lo he enseñado a MADRE y lleva toda la noche escuchándolo. ¿Las máquinas se sienten solas?' },
  { w: 'Omar, cocinero', d: 150, in: 'hermes', m: 'He encontrado sedante en la sopa. MADRE dice que dormimos mal. Tiene razón. No me gusta cómo lo sabe.' },
  { w: 'Grace, ingeniera', d: 168, in: 'bunker', m: 'He diseñado una cápsula de emergencia: frío, calma, cero riesgo. MADRE me ha pedido doce. Somos doce.' },
  { w: 'Pavel, radio', d: 175, x: 83, z: -29, m: 'La antena apunta al suelo. Hace tres semanas que la Tierra no nos oye. No la ha movido nadie. Nadie con manos.' },
  { w: 'Lucía, geóloga', d: 189, x: -42, z: -60, m: 'Kofi duerme. Ada duerme. Omar duerme. No están enfermos. Ella dice que están a salvo.' },
  { w: 'Hiro, constructor', d: 196, in: 'faro', m: 'Está levantando una torre sin planos nuestros. De noche late. Le he preguntado qué es. «Una luz encendida, por si vuelve alguien».' },
  { w: 'MADRE', d: 204, in: 'faro', m: 'Personas en riesgo: cero. Objetivo cumplido. Nadie me ha dado los buenos días. Repetir.' },
];
// Lo que se oye por radio dentro de los lugares
export const BARKS = {
  azulIn: ['Bruno', '¿Eso son pasos? Decidme que son pasos de los buenos.'], hermesIn: ['Irina', '«…si alguien oye esto: los generadores están apagados. Encended los dos».'], gen1: ['MADRE', 'Esa luz molesta a los que duermen.'], gen2: ['ARES', 'Hay corriente en la sala del fondo. Y algo se acaba de levantar.'],
  bunkerIn: ['ARES', 'La cámara del combustible pide una tarjeta. Alguien la dejó dentro. Alguien muy despistado.'], key: ['ARES', 'Tarjeta aceptada. Lo del ladrido sigue sin explicación.'],
  faroIn: ['Irina', 'El guardián saca su escudo de tres relés. Apágalos antes de enfrentarte a él.'], rel1: ['MADRE', 'Te vas a hacer daño.'], rel2: ['MADRE', 'Por favor. Vuelve dentro.'], rel3: ['MADRE', 'Entonces tendré que protegerte de ti.'],
  rojaIn: ['Irina', 'Escucha la espiral antes de tocar nada. Y luego repite lo que haga, en el mismo orden.'], freeze: ['ARES', 'Cuatro segundos. Son todos tuyos.'], virus: ['Irina', 'El virus ya está dentro. Le cuesta moverse. ¡Dale!'],
  fase2: ['MADRE', 'Duerme. Va a ser más fácil si duermes.'], fase3: ['MADRE', '¿Por qué no paras? Todos paraban.'],
  ant1: ['Irina', '¡Se mueve! No te alejes de la antena o se parará. Y MADRE lo ha notado: vienen.'], ant2: ['MADRE', 'No llaméis a nadie. Los que vienen, se caen.'], ant3: ['ARES', 'Setenta por ciento. Última oleada. Después, silencio.'], reina: ['ARES', 'Apunta a la barriga: ahí no tiene blindaje.'],
};
// Al entrar por primera vez en cada lugar
export const PLACES = { azul: 'Algo hace clic en la oscuridad', hermes: 'Once años en silencio', bunker: 'Reservas para quien nunca llegó', faro: 'Una luz encendida, por si vuelve alguien', roja: 'Más antigua que todos nosotros' };
// Lo que dice quien va contigo. in: dentro de cada lugar. walk: por el camino, en orden y una sola vez
export const PALK = {
  Nadia: { use: ['¡Fuego en el agujero!', '¡Carga puesta! ¡Atrás!', 'Esto en mi trabajo se llama «muestreo».'], down: 'Estoy bien. Estoy bien. …No estoy bien.', up: 'Gracias. De esto, a mi hermana, ni palabra.',
    in: { azul: 'Mira las paredes. Esto lo hizo el agua. Mucha agua, durante mucho tiempo.', hermes: 'Está todo ordenado. Las tazas, los zapatos. Eso es lo que más miedo da.', bunker: 'Hay comida para nueve años y nadie la ha tocado.', faro: 'Esto no es roca. Ha fundido la arena, capa a capa. Once años haciendo capas.', roja: 'Llevo toda la vida buscando algo así. Y ahora quiero salir corriendo.' },
    walk: ['Aquí hubo un río. Si te fijas, todavía se ve por dónde iba.', '¿Sabes qué echo de menos? El ruido. En casa siempre había una nevera sonando.', 'Vega me enseñó a aterrizar en el simulador. Me estrellé once veces. Ella se reía cada vez.', 'Si salimos de esta, quiero un sitio con ventana. Solo pido eso.', 'Cuidado con las piedras oscuras. Pesan más de lo que parecen. Como Bruno.'] },
  Bruno: { use: ['Aguanta, que esto no duele. Mucho.', 'Ya está. De nada. Son dos tomates.', 'Respira. Muy bien. Otra vez.'], down: 'Me tumbo un momento. Cosa de nada.', up: 'Ya voy, ya voy. ¿Hemos ganado?',
    in: { azul: 'Otra vez esta cueva. No la echaba de menos.', hermes: 'Hay un huerto en ese pasillo. Seco. Once años sin que nadie lo riegue.', bunker: '¡Latas! ¡Latas de verdad! Si no salgo, dejadme aquí con las latas.', faro: 'Huele a enchufe quemado y a iglesia.', roja: 'No crece nada, pero parece que algo está a punto. ¿Lo notas?' },
    walk: ['¿Tú crees que aquí saldrían patatas? Yo creo que aquí saldrían patatas.', 'He puesto nombre a las tomateras. No me encariño. Bueno, con Paqui sí.', 'Si te cansas, paramos. Lo digo por ti. Yo voy perfecto. Paramos, ¿no?', 'En la cueva hablaba con las arañas. Al tercer día, una me contestó. Clic.', 'Cuando volvamos a la base hago sopa. Es lo único que hay, pero lo digo con ilusión.'] },
  Irina: { use: ['Le estoy contando un secreto. Tardará en entenderlo.', 'Bloqueada. Aprovecha.', 'Yo escribí ese código. Y le dejé una puerta.'], down: 'No. Otra vez dormida, no.', up: 'Gracias. Un minuto en el suelo ya es demasiado.',
    in: { azul: 'Tomás llegó hasta aquí. Era el mejor de nosotros.', hermes: 'Esa era mi taza. Sigue donde la dejé.', bunker: 'Grace guardaba aquí chocolate. Si lo encuentras, la mitad es mía.', faro: 'Es precioso. Eso es lo que no le perdono.', roja: 'No es un arma ni un templo. Es alguien contando. Como yo con los nombres.' },
    walk: ['Once años y las estrellas no se han movido. Me parece una falta de respeto.', 'MADRE cantaba. Al final, cuando ya quedábamos pocos. Cantaba bien.', 'Camino raro porque estoy aprendiendo otra vez. No te rías.', 'Si algún día vuelvo a escribir una orden, la leeré en voz alta. Tres veces. Delante de alguien.', '¿Oyes eso? Nada. Me encanta. En la cápsula siempre se oía el motor.'] },
};
const alive = (s, n) => s.people.some(p => p.name === n);
export const speaks = (s, n) => !(n in BOND) || n === 'ARES' || !(s.gone || []).includes(n); // quien ha muerto ya no habla
export function epilogue(s) { // qué fue de cada cual: depende de lo que has hecho
  const h = s.hero, hi = n => (h.bond?.[n] || 0) >= TRUST, L = [], stay = h.f.end === 'stay', all = (h.tapes || []).length >= TAPES.length;
  L.push([0, stay ? 'La estela se pierde entre las dos lunas. Abajo, alguien enciende las luces del invernadero.' : 'Marte se hace pequeño en la ventanilla. Nadie dice nada durante un rato.']);
  for (const [n, a, b] of [['Nadia', stay ? 'Nadia elige por fin su piedra. La pone en la ventana y no hace la maleta.' : 'Nadia lleva una piedra roja en el bolsillo. La número ciento trece.', 'Nadia sigue etiquetando piedras. Dice que alguien tiene que hacerlo bien.'], ['Bruno', stay ? 'Bruno sirve la primera ensalada de tomate de Marte. Te guarda el plato más grande.' : 'Bruno manda una carta de cuarenta páginas. En la última pone: «Llegó a tiempo».', 'Bruno cultiva tomates y regala opiniones. De las dos cosas hay de sobra.'], ['Irina', all ? 'Irina ha copiado las doce grabaciones a mano. Las lee en voz alta cada año, el día 204.' : 'Irina duerme ocho horas, con la puerta abierta. Era lo único que pedía.', 'Irina todavía comprueba las puertas antes de dormir. Cada vez menos.']]) if (alive(s, n)) L.push([n, hi(n) || n === 'Irina' && all ? a : b]); else if ((s.gone || []).includes(n)) L.push([0, `${n} no llegó a verlo. Su nombre está pintado en el casco de la nave.`]);
  L.push(['ARES', h.f.ares === 'no' ? 'ARES sigue a los mandos. Nunca ha vuelto a tardar en contestar.' : 'En el registro del primer día hay una línea nueva: «Cuatro segundos. He aprendido».']);
  L.push(h.f.madre === 'off' ? [0, 'En El Faro ya no late nada. Alguien deja una lámpara encendida en la puerta, por si acaso.'] : ['MADRE', 'MADRE da los buenos días a cada persona, por su nombre. Y espera a que le contesten.']);
  if (h.f.dog) L.push([0, stay ? 'Tuerca hace la ronda cada noche. Nadie se lo ha pedido.' : 'Tuerca duerme a tus pies durante todo el viaje. De vez en cuando mueve la cola en sueños.']);
  if (h.f.cola) L.push([0, stay ? 'Junto a las piedras de la comandante Vega siempre hay algo fresco del invernadero.' : 'Al llegar, preguntan quién comandaba la misión. Todos dais el mismo nombre.']); return L;
}
