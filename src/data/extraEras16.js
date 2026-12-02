// =====================================================================
//  ÉPOCAS A MAIS DO 16-BIT: times reais de armadores e condutores que faltavam no jogo
//  (Maravich, Dave Bing, Lenny Wilkens, Mo Cheeks, Mookie Blaylock, Kemba Walker, Grant Hill,
//  Jamal Crawford). Entram como épocas a mais da franquia (com "season"), na escadinha dela.
//  Notas montadas pelos números de carreira de cada um; a correção de era (eraFix.js) leva tudo
//  para a mesma escala dos elencos atuais e estima os atributos extras.
//  Notas: [3 pontos, meia, finalização, passe, velocidade, defesa, rebote]
// =====================================================================
import { TEAMS, HISTORIC } from './teams.js';

const KEYS = ['three', 'mid', 'fin', 'pass', 'spd', 'def', 'reb'];
const P = (name, nick, cm, r) => ({ name, nick, cm, r: Object.fromEntries(KEYS.map((k, i) => [k, r[i]])) });

const ERAS = [
  {
    base: 'falcoes', era: 1971, season: '1970-71', style: 'Pistol Pete: drible e passe de showman',
    players: [
      P('Pete Maravich', 'Pistol Pete', 196, [62, 88, 84, 93, 82, 62, 56]),
      P('Walt Hazzard', 'Hazzard', 188, [45, 74, 72, 80, 78, 70, 48]),
      P('Lou Hudson', 'Sweet Lou', 196, [50, 88, 80, 70, 80, 72, 58]),
      P('Bill Bridges', 'Bridges', 198, [30, 62, 72, 66, 70, 80, 88]),
      P('Walt Bellamy', 'Bells', 211, [20, 70, 84, 64, 58, 74, 88]),
    ],
  },
  {
    base: 'falcoes', era: 1968, season: '1967-68', city: 'St. Louis', style: 'Lenny Wilkens comanda o jogo',
    players: [
      P('Lenny Wilkens', 'Lenny', 185, [50, 80, 78, 90, 82, 76, 58]),
      P('Lou Hudson', 'Sweet Lou', 196, [50, 86, 80, 68, 82, 72, 56]),
      P('Joe Caldwell', 'Pogo Joe', 196, [35, 72, 80, 62, 86, 84, 66]),
      P('Bill Bridges', 'Bridges', 198, [30, 60, 72, 64, 70, 80, 88]),
      P('Zelmo Beaty', 'Big Z', 206, [20, 74, 80, 60, 58, 74, 84]),
    ],
  },
  {
    base: 'pistoes', era: 1968, season: '1967-68', style: 'Dave Bing: arremesso e infiltração',
    players: [
      P('Dave Bing', 'Bing', 191, [55, 86, 84, 84, 86, 70, 60]),
      P('Eddie Miles', 'The Man with the Golden Arm', 193, [45, 80, 74, 62, 78, 72, 50]),
      P('Dave DeBusschere', 'DeBusschere', 198, [45, 78, 76, 68, 72, 86, 82]),
      P('Terry Dischinger', 'Dischinger', 201, [30, 74, 78, 60, 70, 72, 72]),
      P('Joe Strawder', 'Strawder', 208, [15, 50, 70, 50, 55, 74, 80]),
    ],
  },
  {
    base: 'pistoes', era: 1997, season: '1996-97', style: 'Grant Hill conduz o ataque',
    players: [
      P('Lindsey Hunter', 'Hunter', 188, [74, 70, 70, 74, 86, 84, 48]),
      P('Joe Dumars', 'Joe D', 191, [82, 84, 74, 76, 72, 82, 50]),
      P('Grant Hill', 'Grant', 203, [45, 84, 90, 90, 88, 80, 82]),
      P('Otis Thorpe', 'Thorpe', 208, [10, 66, 80, 60, 62, 72, 84]),
      P('Theo Ratliff', 'Ratliff', 208, [10, 40, 70, 44, 62, 90, 74]),
    ],
  },
  {
    base: 'fundadores', era: 1983, season: '1982-83', style: 'Fo, fo, fo: Mo Cheeks, Dr. J e Moses',
    players: [
      P('Maurice Cheeks', 'Mo', 185, [55, 76, 80, 88, 86, 90, 56]),
      P('Andrew Toney', 'Boston Strangler', 191, [60, 88, 82, 74, 82, 66, 50]),
      P('Julius Erving', 'Dr. J', 201, [50, 84, 94, 80, 88, 80, 74]),
      P('Marc Iavaroni', 'Iavaroni', 203, [30, 60, 68, 60, 62, 74, 72]),
      P('Moses Malone', 'Chairman of the Boards', 208, [20, 70, 90, 60, 64, 80, 99]),
    ],
  },
  {
    base: 'falcoes', era: 1997, season: '1996-97', style: 'Mookie rouba, Mutombo fecha o garrafão',
    players: [
      P('Mookie Blaylock', 'Mookie', 185, [80, 72, 76, 84, 86, 92, 60]),
      P('Steve Smith', 'Smitty', 203, [82, 82, 76, 72, 74, 72, 58]),
      P('Tyrone Corbin', 'Corbin', 198, [65, 70, 70, 60, 68, 76, 66]),
      P('Christian Laettner', 'Laettner', 211, [68, 80, 76, 74, 60, 70, 76]),
      P('Dikembe Mutombo', 'Mount Mutombo', 218, [10, 50, 74, 50, 50, 99, 96]),
    ],
  },
  {
    base: 'vespas', era: 2016, season: '2015-16', style: 'Kemba no comando, chuva de 3',
    players: [
      P('Kemba Walker', 'Cardiac Kemba', 185, [84, 84, 82, 82, 88, 68, 52]),
      P('Courtney Lee', 'Lee', 196, [80, 72, 70, 62, 72, 80, 50]),
      P('Nicolas Batum', 'Batum', 203, [78, 74, 72, 82, 74, 76, 72]),
      P('Marvin Williams', 'Marvin', 206, [78, 70, 66, 60, 62, 74, 72]),
      P('Al Jefferson', 'Big Al', 208, [20, 80, 82, 62, 50, 66, 84]),
    ],
  },
  {
    base: 'metro', era: 2008, season: '2007-08', style: 'Marbury e Crawford: drible e arremesso',
    players: [
      P('Stephon Marbury', 'Starbury', 188, [74, 78, 80, 82, 84, 62, 48]),
      P('Jamal Crawford', 'J-Crossover', 196, [80, 82, 80, 74, 84, 60, 48]),
      P('Quentin Richardson', 'Q', 198, [76, 66, 66, 58, 66, 70, 66]),
      P('Zach Randolph', 'Z-Bo', 206, [40, 80, 84, 60, 56, 56, 88]),
      P('Eddy Curry', 'Curry', 213, [5, 60, 84, 40, 50, 52, 70]),
    ],
  },
];

export function installExtraEras16() {
  if (installExtraEras16.done) return;
  installExtraEras16.done = true;
  for (const h of ERAS) {
    const m = TEAMS.find((t) => t.id === h.base && !t.era);
    const id = `${h.base}${String(h.era).slice(2)}`;
    if (!m || TEAMS.some((t) => t.id === id)) continue;
    const team = {
      id,
      base: h.base,
      era: h.era,
      season: h.season,
      style: h.style,
      conf: m.conf,
      name: `${m.name} ${String(h.era).slice(2)}`,
      city: h.city || m.city,
      colors: m.colors,
      players: h.players.map((p) => ({ ...p, r: { ...p.r } })),
    };
    HISTORIC.push(team);
    TEAMS.push(team);
  }
}
