// =====================================================================
//  DREAM TEAM 1992 (Olimpíadas de Barcelona) — o adversário do submodo DREAM TEAM da Sobrevivência
//  (16-bit). "Cartas douradas": os melhores status do jogo (ratings 90-99 e atributos 2K no topo).
//  Também vira um time jogável nos outros submodos depois de liberar TODOS os times daquele modo.
//  Fica em EXTRA_TEAMS: não aparece no Arcade, no Campeonato nem na lista normal de franquias.
// =====================================================================
import { registerTeams } from './teams.js';

export const DREAM_ID = 'dream92';

const KEYS = ['three', 'mid', 'fin', 'pass', 'spd', 'def', 'reb'];
// atributos 2K "dourados": tudo alto; o que o jogador faz de melhor vai a 99
const gold = (best = {}) => ({
  hdl: 92, swb: 90, stl: 92, blk: 85, str: 90, vrt: 92, agi: 94, sta: 99, ft: 90, dnk: 92, lay: 97, cls: 99,
  per: 95, int: 92, pst: 92, hok: 88, fad: 92, drw: 95, hnd: 97, ppc: 95, orb: 88, drb: 92, ovr: 99, ...best,
});
const P = (name, nick, cm, r, x) => ({ name, nick, cm, r: Object.fromEntries(KEYS.map((k, i) => [k, r[i]])), x: gold(x) });

export const DREAM_TEAM = {
  id: DREAM_ID,
  conf: 'D',
  dream: true,
  name: 'Dream Team',
  city: 'EUA 1992',
  style: 'Barcelona 92: o maior time de todos',
  // branco de Barcelona; se o seu time também for claro, joga de azul-marinho
  colors: { jersey: '#f4f4f4', dark: '#cfd3dc', trim: '#1c2f6e', shorts: '#f4f4f4', shoes: '#1c2f6e' },
  altColors: { jersey: '#1c2f6e', dark: '#132150', trim: '#f4f4f4', shorts: '#1c2f6e', shoes: '#f4f4f4' },
  players: [
    P('Magic Johnson', 'Magic', 206, [84, 92, 96, 99, 92, 92, 92], { hdl: 99, ppc: 99, per: 99 }),
    P('Michael Jordan', 'Air Jordan', 198, [88, 99, 99, 92, 99, 99, 82], { stl: 99, dnk: 99, fad: 99, drw: 99 }),
    P('Larry Bird', 'Larry Legend', 206, [99, 99, 92, 96, 84, 90, 94], { cls: 99, ft: 99, int: 99 }),
    P('Karl Malone', 'The Mailman', 206, [62, 94, 97, 84, 90, 94, 97], { str: 99, pst: 99, dnk: 97 }),
    P('Patrick Ewing', 'Hoya Destroya', 213, [52, 92, 97, 78, 78, 99, 99], { blk: 99, orb: 97, drb: 99 }),
  ],
  bench: [
    P('John Stockton', 'Stock', 185, [92, 90, 90, 99, 92, 94, 70], { hdl: 99, ppc: 99, stl: 99 }),
    P('Clyde Drexler', 'The Glide', 201, [86, 92, 97, 88, 96, 92, 84], { vrt: 99, dnk: 99 }),
    P('Scottie Pippen', 'Pip', 203, [84, 90, 94, 94, 94, 99, 88], { stl: 99, agi: 97 }),
    P('Charles Barkley', 'Sir Charles', 198, [72, 92, 98, 88, 90, 90, 99], { str: 99, orb: 99 }),
    P('David Robinson', 'The Admiral', 216, [50, 90, 97, 80, 90, 99, 99], { blk: 99, vrt: 97 }),
  ].map((p) => ({ ...p, bench: true })),
};

registerTeams([DREAM_TEAM]);
