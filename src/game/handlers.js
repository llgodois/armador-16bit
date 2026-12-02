// =====================================================================
//  CONDUTORES (16-bit): titulares que não são armadores de origem mas conduzem a bola (Jordan,
//  LeBron, Jokić...). Liberado, ele vira o SEU armador (vai para a posição 1 e o armador do time
//  troca de lugar com ele). Não se compra: cada um tem um desafio, numa partida só, jogando a
//  Sobrevivência com o time dele, e libera só no submodo em que você cumpriu.
//  Meta = cresce com a nota do jogador (nota maior, desafio maior) e um pouco com a posição.
//  stat: cestas (fgm), assistências (ast), cestas no garrafão (inside: bandeja/enterrada) ou bolas de 3 (tpm)
//  Liberado: profile.unlocked ganha "bh:<modo>:<nome>".
// =====================================================================
import { TEAMS } from '../data/teams.js';
import { isAdmin } from '../data/unlocks.js';

export const HANDLERS = [
  // ala-armadores
  ['Michael Jordan', 'Bulls 96', 'fgm', 54],
  ['Kobe Bryant', 'Lakers 01', 'fgm', 54],
  ['Dwyane Wade', 'Heat 06', 'inside', 50],
  ['Vince Carter', 'Raptors 00', 'fgm', 49],
  ['Tracy McGrady', 'Rockets 08', 'tpm', 24],
  ['Paul George', 'Pacers 14', 'tpm', 24],
  ['James Harden', 'Thunder 12', 'ast', 44],
  ['Clyde Drexler', 'Trail Blazers 91', 'fgm', 44],
  ['Brandon Roy', 'Trail Blazers 10', 'fgm', 43],
  ['Joe Johnson', 'Suns 05', 'fgm', 42],
  ['Manu Ginobili', 'Spurs 05', 'ast', 40],
  ['Jamal Crawford', 'Knicks 08', 'fgm', 37],
  // alas
  ['LeBron James', 'Cavaliers 16', 'ast', 57],
  ['Larry Bird', 'Celtics 86', 'tpm', 28],
  ['Julius Erving', '76ers 77', 'inside', 51],
  ['Grant Hill', 'Pistons 97', 'ast', 50],
  ['Scottie Pippen', 'Bulls 93', 'ast', 49],
  ['Paul Pierce', 'Celtics 08', 'fgm', 49],
  ['Carmelo Anthony', 'Knicks 12', 'fgm', 48],
  ['Franz Wagner', 'Magic', 'fgm', 44],
  ['Jimmy Butler', 'Warriors', 'inside', 40],
  ['Andre Iguodala', 'Warriors 16', 'ast', 37],
  // alas-pivôs
  ['Giannis Antetokounmpo', 'Bucks 21', 'inside', 59],
  ['Chris Webber', 'Kings 02', 'ast', 53],
  ['Scottie Barnes', 'Raptors', 'fgm', 46],
  ['Draymond Green', 'Warriors 17', 'ast', 44],
  ['Jalen Johnson', 'Hawks', 'fgm', 44],
  ['Toni Kukoc', 'Bulls 98', 'tpm', 20],
  // pivôs
  ['Bill Walton', 'Trail Blazers 77', 'ast', 60],
  ['Victor Wembanyama', 'Spurs', 'fgm', 59],
  ['Nikola Jokic', 'Nuggets 23', 'ast', 56],
  ['Alperen Sengun', 'Rockets', 'inside', 50],
  ['Marc Gasol', 'Grizzlies 13', 'fgm', 49],
  ['Arvydas Sabonis', 'Trail Blazers 00', 'fgm', 46],
  ['Domantas Sabonis', 'Kings', 'ast', 44],
  ['Vlade Divac', 'Lakers 91', 'ast', 36],
].map(([name, label, stat, req]) => ({ name, label, stat, req }));

export const STAT_LABEL = { fgm: 'CESTAS', ast: 'ASSISTENCIAS', inside: 'CESTAS NO GARRAFAO', tpm: 'BOLAS DE 3' };
const labelOf = (t) => (t.era && !/\d\d$/.test(t.name) ? `${t.name} ${String(t.era).slice(2)}` : t.name);
// time do desafio (resolvido pelo nome que aparece no jogo)
export const challengeTeam = (h) => TEAMS.find((t) => labelOf(t) === h.label) || null;
export const handlerByName = (name) => HANDLERS.find((h) => h.name === name) || null;
export const handlerBest = (profile, name, mode) => ((profile && profile.team_best) || {})[`@bh:${mode}:${name}`] || 0;
export const handlerUnlocked = (profile, name, mode) => isAdmin(profile) || !!(profile && (profile.unlocked || []).includes(`bh:${mode}:${name}`));

// fim da partida: desafios cumpridos agora (numa partida só, com o time do desafio, no modo jogado)
export function checkHandlers(profile, r, mode) {
  if (!profile || !r || !r.team) return [];
  const got = [];
  for (const h of HANDLERS) {
    const t = challengeTeam(h);
    if (!t || t.id !== r.team || handlerUnlocked(profile, h.name, mode)) continue;
    const v = h.stat === 'fgm' ? r.fgm : h.stat === 'ast' ? r.ast : h.stat === 'tpm' ? r.tpm : r.inside || 0;
    const bk = `@bh:${mode}:${h.name}`;
    profile.team_best = { ...(profile.team_best || {}), [bk]: Math.max((profile.team_best || {})[bk] || 0, v || 0) };
    if (v >= h.req) {
      profile.unlocked = [...(profile.unlocked || []), `bh:${mode}:${h.name}`];
      got.push(h);
    }
  }
  return got;
}
