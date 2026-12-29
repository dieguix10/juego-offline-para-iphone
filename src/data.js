// Datos del juego: todas las cantidades de prod/uses son por sol a pleno rendimiento.
export const GRID = 28;
export const JOBS = {
  ing: 'Ingeniería', geo: 'Geología', bot: 'Botánica', med: 'Medicina', cie: 'Ciencia', exp: 'Exploración',
};
export const NAMES = ['Vega', 'Noa', 'Iker', 'Lía', 'Bruno', 'Aitana', 'Teo', 'Kenji', 'Amara', 'Olek', 'Ines', 'Dario', 'Saki', 'Malik', 'Greta', 'Hugo', 'Zoe', 'Ravi', 'Marta', 'Leo', 'Yara', 'Nico', 'Freya', 'Tomás', 'Uma', 'Elio', 'Carla', 'Joao', 'Mina', 'Pau', 'Irina', 'Sam', 'Alma', 'Omar', 'Jun', 'Vera', 'Axel', 'Nadia', 'Cleo', 'Rai'];
export const RES = {
  oxygen: 'Oxígeno', water: 'Agua', food: 'Comida', metal: 'Metal', parts: 'Piezas', sci: 'Ciencia',
};
export const TYPES = {
  lander: { name: 'Módulo Ares', cat: '-', size: 2, cost: {}, work: 1, workers: 0, power: 1, gen: 4, prod: { oxygen: 12, metal: 9 }, uses: {}, house: 6, store: 70, batt: 50, prio: 0, desc: 'Vuestra nave. Da refugio a 6 personas, algo de energía, un poco de oxígeno y sus drones recogen metal suelto.' },
  solar: { name: 'Panel solar', cat: 'Energía', size: 1, cost: { metal: 12 }, work: 5, workers: 0, solar: 9, desc: 'Produce energía de día. En las tormentas de polvo casi nada.' },
  battery: { name: 'Batería', cat: 'Energía', size: 1, cost: { metal: 14, parts: 2 }, work: 5, workers: 0, batt: 80, desc: 'Guarda 80 kWh para pasar la noche.' },
  reactor: { name: 'Reactor', cat: 'Energía', size: 2, cost: { metal: 70, parts: 30 }, work: 30, workers: 1, gen: 34, tech: 'reactor', job: 'ing', desc: 'Energía constante de día, de noche y en plena tormenta.' },
  habitat: { name: 'Hábitat', cat: 'Vida', size: 2, cost: { metal: 30 }, work: 12, workers: 0, power: 1.5, house: 4, prio: 0, desc: 'Camas para 4 personas. Sin energía se congela.' },
  oxy: { name: 'Generador de oxígeno', cat: 'Vida', size: 1, cost: { metal: 18 }, work: 8, workers: 0, power: 2.5, uses: { water: 6 }, prod: { oxygen: 34 }, prio: 0, desc: 'Convierte agua en oxígeno. No necesita personal.' },
  green: { name: 'Invernadero', cat: 'Vida', size: 2, cost: { metal: 26 }, work: 12, workers: 2, power: 3, uses: { water: 7 }, prod: { food: 25, oxygen: 5 }, job: 'bot', prio: 1, desc: 'Cultiva comida y suelta un poco de oxígeno.' },
  med: { name: 'Enfermería', cat: 'Vida', size: 1, cost: { metal: 22, parts: 4 }, work: 10, workers: 1, power: 2, job: 'med', prio: 1, desc: 'Cura mucho más rápido a los heridos.' },
  dome: { name: 'Cúpula jardín', cat: 'Vida', size: 2, cost: { metal: 45, parts: 10 }, work: 20, workers: 0, power: 2.5, uses: { water: 3 }, tech: 'bio', desc: 'Árboles bajo cristal. Sube mucho la moral.' },
  ice: { name: 'Extractor de hielo', cat: 'Industria', size: 1, cost: { metal: 16 }, work: 7, workers: 1, power: 2, prod: { water: 38 }, on: 'ice', job: 'geo', prio: 1, desc: 'Saca agua. Solo se coloca sobre hielo.' },
  mine: { name: 'Mina', cat: 'Industria', size: 1, cost: { metal: 16 }, work: 8, workers: 2, power: 3, prod: { metal: 44 }, on: 'ore', job: 'geo', desc: 'Saca metal. Solo se coloca sobre mineral.' },
  factory: { name: 'Fábrica', cat: 'Industria', size: 2, cost: { metal: 36 }, work: 16, workers: 2, power: 4, uses: { metal: 14 }, prod: { parts: 11 }, job: 'ing', desc: 'Convierte metal en piezas.' },
  store: { name: 'Almacén', cat: 'Industria', size: 1, cost: { metal: 18 }, work: 6, workers: 0, store: 80, desc: 'Sube 80 el límite de todos los recursos.' },
  lab: { name: 'Laboratorio', cat: 'Colonia', size: 1, cost: { metal: 24, parts: 4 }, work: 12, workers: 2, power: 3, prod: { sci: 18 }, job: 'cie', desc: 'Genera ciencia para investigar mejoras.' },
  rover: { name: 'Garaje de rover', cat: 'Colonia', size: 1, cost: { metal: 28, parts: 5 }, work: 12, workers: 0, power: 0.5, desc: 'Permite enviar una expedición a la vez por cada garaje.' },
  antenna: { name: 'Antena', cat: 'Colonia', size: 1, cost: { metal: 22, parts: 5 }, work: 10, workers: 0, power: 1.5, desc: 'Avisa antes de los desastres y atrae a más supervivientes.' },
  turret: { name: 'Torre antimeteoros', cat: 'Colonia', size: 1, cost: { metal: 25, parts: 8 }, work: 10, workers: 0, power: 1.5, tech: 'defensa', prio: 0, desc: 'Derriba meteoros cercanos y dispara a las máquinas que atacan.' },
  heater: { name: 'Fábrica de calor', cat: 'Verde', size: 2, cost: { metal: 60, parts: 16 }, work: 18, workers: 1, power: 7, uses: { metal: 6 }, terra: { heat: 2.6, air: .6 }, job: 'ing', green: true, desc: 'Suelta gases que abrigan el planeta. Sube el calor y un poco el aire.' },
  melter: { name: 'Fundidor de hielo', cat: 'Verde', size: 1, cost: { metal: 38, parts: 12 }, work: 12, workers: 0, power: 6, terra: { water: 2.3 }, green: true, desc: 'Derrite el hielo profundo. El agua llena los cráteres.' },
  algae: { name: 'Estanque de algas', cat: 'Verde', size: 2, cost: { metal: 42, parts: 10 }, work: 14, workers: 0, power: 3, uses: { water: 8 }, terra: { air: 2.4, life: .4 }, green: true, desc: 'Convierte agua y luz en aire respirable. No necesita personal.' },
  nursery: { name: 'Vivero', cat: 'Verde', size: 1, cost: { metal: 36, parts: 14 }, work: 12, workers: 1, power: 3, uses: { water: 6 }, terra: { life: 2.8 }, job: 'bot', green: true, desc: 'Lanza semillas con drones y te da brotes para plantar.' },
  ship: { name: 'Lanzadera', cat: 'Colonia', size: 2, cost: { metal: 220, parts: 90 }, work: 90, workers: 0, tech: 'lanzadera', unique: true, desc: 'El billete de vuelta. Terminarla es ganar la partida.' },
};
export const TECHS = {
  solar2: { name: 'Células de doble cara', cost: 25, desc: 'Los paneles dan un 35 % más.' },
  hidro: { name: 'Hidroponía', cost: 30, desc: 'Invernaderos +35 % de comida.' },
  perfora: { name: 'Brocas de diamante', cost: 35, desc: 'Minas y extractores +35 %.' },
  defensa: { name: 'Defensa antimeteoros', cost: 35, desc: 'Desbloquea la torre antimeteoros.' },
  robots: { name: 'Robots de obra', cost: 45, desc: 'Construir y reparar va un 70 % más rápido.' },
  recicla: { name: 'Reciclaje de agua', cost: 45, desc: 'Cada persona gasta un 40 % menos de agua.' },
  bio: { name: 'Biosfera', cost: 50, desc: 'Desbloquea la cúpula jardín.' },
  rover2: { name: 'Rover blindado', cost: 50, desc: 'Expediciones un 30 % más rápidas y con la mitad de riesgo.' },
  medic: { name: 'Telemedicina', cost: 55, desc: 'La gente se cura el doble de rápido.' },
  escudo: { name: 'Blindaje de polvo', cost: 60, desc: 'Tormentas, radiación y meteoros hacen un 60 % menos de daño.' },
  reactor: { name: 'Fisión compacta', cost: 90, desc: 'Desbloquea el reactor.' },
  lanzadera: { name: 'Lanzadera orbital', cost: 170, need: 'reactor', desc: 'Desbloquea la nave para volver a casa.' },
};
export const SITES = [
  { n: 'Sonda perdida', t: 'Un aterrizador antiguo medio enterrado en la arena.', h: 10, risk: .12, loot: { parts: 14 } },
  { n: 'Cueva de lava', t: 'Un túnel profundo. Puede haber hielo.', h: 14, risk: .25, loot: { water: 45, sci: 12 } },
  { n: 'Cápsula estrellada', t: 'Emite una baliza muy débil. ¿Queda alguien vivo?', h: 16, risk: .2, loot: { food: 15 }, person: .85 },
  { n: 'Veta brillante', t: 'El satélite ve un reflejo metálico en el cráter.', h: 12, risk: .18, loot: { metal: 55 } },
  { n: 'Base abandonada', t: 'La misión Hermes desapareció hace once años.', h: 22, risk: .3, loot: { parts: 18, metal: 30, sci: 15 }, person: .2 },
  { n: 'Cañón Mariner', t: 'Paredes de 7 km. Un tesoro para la ciencia.', h: 24, risk: .35, loot: { sci: 40 } },
  { n: 'Depósito de suministros', t: 'Un paracaídas ondea junto a una caja intacta.', h: 9, risk: .08, loot: { food: 28, oxygen: 20 } },
  { n: 'Señal desconocida', t: 'Se repite cada 88 minutos. No es de las nuestras.', h: 28, risk: .4, loot: { sci: 35, parts: 15 }, person: .3 },
  { n: 'Satélite caído', t: 'Los paneles aún brillan entre la arena.', h: 11, risk: .15, loot: { parts: 10, sci: 10 } },
  { n: 'Lago seco', t: 'Sal, barro antiguo y una costra de hielo limpio.', h: 13, risk: .16, loot: { water: 35, food: 10 } },
  { n: 'Colonia Tianwen', t: 'Vuestros vecinos. Siempre tienen algo que ofrecer.', h: 18, risk: .1, loot: { food: 20, metal: 25, parts: 6 } },
  { n: 'Monte Olimpo', t: 'El volcán más alto del sistema solar.', h: 30, risk: .38, loot: { sci: 55, metal: 20 } },
];
export const MISSIONS = [
  { t: 'Construye 3 paneles solares', d: 'Toca Construir, elige el panel y colócalo.', g: s => cnt(s, 'solar'), n: 3, r: { metal: 20 } },
  { t: 'Coloca un extractor de hielo', d: 'Va sobre las vetas azules de hielo.', g: s => cnt(s, 'ice'), n: 1, r: { metal: 15 } },
  { t: 'Construye un generador de oxígeno', d: 'El módulo no da oxígeno para todos.', g: s => cnt(s, 'oxy'), n: 1, r: { metal: 20 } },
  { t: 'Construye un invernadero', d: 'Las raciones se acaban pronto.', g: s => cnt(s, 'green'), n: 1, r: { metal: 25, food: 10 } },
  { t: 'Abre una mina', d: 'Va sobre las rocas oscuras de mineral.', g: s => cnt(s, 'mine'), n: 1, r: { parts: 10 } },
  { t: 'Instala una batería', d: 'La noche dura 12 horas y los paneles no producen.', g: s => cnt(s, 'battery'), n: 1, r: { parts: 6 } },
  { t: 'Construye un garaje de rover', d: 'Así podrás explorar los alrededores.', g: s => cnt(s, 'rover'), n: 1, r: { parts: 6, food: 10 } },
  { t: 'Completa una expedición', d: 'Abre Explorar, elige un lugar y quién va.', g: s => s.stats.exp, n: 1, r: { sci: 15 } },
  { t: 'Llega a 8 supervivientes', d: 'Construye hábitats, una antena y rescata gente.', g: s => s.people.length, n: 8, r: { metal: 40 } },
  { t: 'Investiga 3 tecnologías', d: 'Necesitas un laboratorio con personal.', g: s => s.techs.length, n: 3, r: { parts: 15 } },
  { t: 'Pon en marcha una fábrica', d: 'Las piezas hacen falta para lo avanzado.', g: s => cnt(s, 'factory'), n: 1, r: { metal: 40 } },
  { t: 'Enciende un reactor', d: 'Investiga primero la fisión compacta.', g: s => cnt(s, 'reactor'), n: 1, r: { parts: 25 } },
  { t: 'Llega a 14 supervivientes', d: 'Una colonia de verdad.', g: s => s.people.length, n: 14, r: { metal: 60, parts: 15 } },
  { t: 'Construye la lanzadera', d: 'Investiga la lanzadera orbital y reúne recursos.', g: s => cnt(s, 'ship'), n: 1, r: {} },
];
const cnt = (s, t) => s.buildings.filter(b => b.type === t && b.prog >= 1).length;
