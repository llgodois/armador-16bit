// =====================================================================
//  Sobrevivência TREINADOR (16-bit): a cada posse o técnico desenha uma jogada do livro (sempre outra),
//  escolhida pelo perfil dos seus jogadores, e diz QUEM finaliza e COMO (no garrafão, arremesso ou de 3).
//  Só vale o ponto se a cesta sair do jeito desenhado; se o finalizador é um colega, o passe tem que ser seu.
// =====================================================================
import { PLAY_LIBRARY, SLOTS, INSIDE } from '../plays/index.js';

const BASKET = { x: 240, y: 74 };
// onde a jogada deixa o finalizador: garrafão, perímetro (bola de 3) ou meia distância
function zoneOf(spot) {
  if (!spot) return 'jump';
  let p = null;
  if (typeof spot === 'function') p = spot.preview || null;
  else if (typeof spot === 'string') {
    if (spot === 'rim' || INSIDE.includes(spot)) return spot.startsWith('elbow') ? 'jump' : 'inside';
    p = SLOTS[spot];
  } else p = spot;
  if (!p) return 'jump';
  const d = Math.hypot(p.x - BASKET.x, p.y - BASKET.y);
  if (d < 64) return 'inside';
  const e = ((p.x - BASKET.x) / 150) ** 2 + ((p.y - BASKET.y) / 112) ** 2;
  return e > 1 ? 'perim' : 'jump';
}
// tipo de finalização pelo lugar e pelo jogador
function kindFor(zone, r) {
  if (zone === 'inside') return 'inside';
  if (zone === 'perim') return r.three >= 78 ? 'three' : 'jump';
  return 'jump';
}
const fitOf = (kind, info) => (kind === 'inside' ? info.r.fin + (info.cm >= 206 ? 4 : 0) : kind === 'three' ? info.r.three : info.r.mid);
export const KIND_LABEL = { inside: 'NO GARRAFAO', three: 'DE 3', jump: 'ARREMESSO' };

// candidatos de uma jogada: { role, kind } — as "leituras" (option) de cada fase, no lugar onde a fase deixa o jogador
function candidates(def, game) {
  const out = [];
  def.phases.forEach((ph) => {
    for (const role of ph.option || []) {
      const p = game.home.find((x) => x.role === role);
      if (!p) continue;
      out.push({ role, kind: kindFor(zoneOf(ph.spots && ph.spots[role]), p.info.r) });
    }
  });
  // sem leitura (isolação, espaçar): quem finaliza é você, do seu jeito
  if (!out.length) {
    const r = game.pg.info.r;
    out.push({ role: 'PG', kind: r.fin >= r.three + 5 ? 'inside' : r.three >= 80 ? 'three' : 'jump' });
  }
  return out;
}

// escolhe a jogada da posse (sorteio pesado pelo encaixe; nunca a mesma da posse anterior)
export function pickCoachPlay(game, lastIndex, lastPlayer = null) {
  // cada (jogada, finalizador) vira uma opção; o peso é o encaixe (linear: o melhor sai mais, mas todo
  // mundo aparece) e quem finalizou na posse anterior pesa menos (varia o finalizador)
  const pool = [];
  for (const i of game.playbook) {
    if (i === lastIndex) continue;
    const def = PLAY_LIBRARY[i];
    if (!def) continue;
    const seen = new Set();
    for (const c of candidates(def, game)) {
      if (seen.has(c.role)) continue;
      seen.add(c.role);
      const p = game.home.find((x) => x.role === c.role) || game.pg;
      const fit = fitOf(c.kind, p.info);
      if (fit < 62) continue; // não manda o pior arremessador chutar de 3
      pool.push({ index: i, def, ...c, fit, player: p, w: Math.max(1, fit - 58) * (p === lastPlayer ? 0.35 : 1) });
    }
  }
  const total = pool.reduce((a, e) => a + e.w, 0);
  let r = Math.random() * total;
  for (const e of pool) {
    r -= e.w;
    if (r <= 0) return e;
  }
  return pool[pool.length - 1] || null;
}

// a cesta saiu do jeito desenhado?
export function coachMatches(game, s, assisted) {
  const c = game.coach;
  if (!c || s.shooter !== c.player) return false;
  const kindOk =
    c.kind === 'inside' ? s.alley || s.kind === 'layup' || s.kind === 'dunk' || s.kind === 'floater' : c.kind === 'three' ? !!s.three : s.kind === 'jump';
  return kindOk && (c.player === game.pg || assisted);
}
