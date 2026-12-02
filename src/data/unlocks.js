// =====================================================================
//  LENDAS BLOQUEADAS (fora do Arcade). Cada uma libera de dois jeitos:
//   - DESAFIO numa partida do modo Sobrevivência (r = resultado da partida:
//     score = cestas + assistências do seu armador, fgm, tpm, ast, pts, poss)
//   - MOEDAS: cada partida da Sobrevivência rende 10 moedas por ponto de ranking.
//  No ARCADE tudo é liberado.
// =====================================================================
export const FREE_LEGENDS = ['magico', 'chef', 'professor', 'canadense', 'resposta', 'capitao'];

const U = (id, price, desc, check) => ({ id, price, desc, check });
export const UNLOCKS = [
  U('badboy', 250, 'Faca 8 cestas numa partida', (r) => r.fgm >= 8),
  U('grande_o', 300, 'Faca 6 assistencias numa partida', (r) => r.ast >= 6),
  U('furacao', 300, 'Faca 25 pontos numa partida', (r) => r.pts >= 25),
  U('luva', 250, 'Sobreviva a 12 posses', (r) => r.poss >= 12),
  U('carteiro', 400, 'Faca 10 assistencias numa partida', (r) => r.ast >= 10),
  U('tio_drew', 400, 'Faca 12 cestas numa partida', (r) => r.fgm >= 12),
  U('dame', 400, 'Acerte 6 bolas de 3 numa partida', (r) => r.tpm >= 6),
  U('penny', 300, 'Marque 15 no ranking', (r) => r.score >= 15),
  U('timbug', 250, 'Acerte 4 bolas de 3 numa partida', (r) => r.tpm >= 4),
  U('houdini', 200, 'Faca 4 assistencias numa partida', (r) => r.ast >= 4),
  U('clyde', 300, 'Faca 20 pontos numa partida', (r) => r.pts >= 20),
  U('drose', 350, 'Faca 10 cestas numa partida', (r) => r.fgm >= 10),
  U('frances', 250, 'Faca 6 cestas numa partida', (r) => r.fgm >= 6),
  U('logo', 500, 'Marque 25 no ranking', (r) => r.score >= 25),
  U('tiny', 300, 'Faca 5 cestas e 5 assistencias', (r) => r.fgm >= 5 && r.ast >= 5),
  U('kj', 300, 'Sobreviva a 15 posses', (r) => r.poss >= 15),
  U('mira', 250, 'Acerte 5 bolas de 3 numa partida', (r) => r.tpm >= 5),
  U('bigshot', 350, 'Marque 18 no ranking', (r) => r.score >= 18),
  U('dwill', 250, 'Marque 12 no ranking', (r) => r.score >= 12),
  U('genio', 350, 'Faca 8 assistencias numa partida', (r) => r.ast >= 8),
  U('agente', 350, 'Faca 30 pontos numa partida', (r) => r.pts >= 30),
  U('stevie', 250, 'Sobreviva a 10 posses', (r) => r.poss >= 10),
  U('sga', 600, 'Marque 30 no ranking', (r) => r.score >= 30),
  U('luka', 600, 'Faca 8 cestas e 8 assistencias', (r) => r.fgm >= 8 && r.ast >= 8),
];

// conta de administrador (apelido ADM, PIN 1234): tudo liberado, fora do ranking
export const isAdmin = (profile) => !!(profile && String(profile.name || '').toUpperCase() === 'ADM');

export const unlockOf = (id) => UNLOCKS.find((u) => u.id === id) || null;

// Lenda liberada para este perfil? (perfil null = convidado: só as gratuitas)
export const isUnlocked = (profile, id) => FREE_LEGENDS.includes(id) || isAdmin(profile) || !!(profile && (profile.unlocked || []).includes(id));

// Confere os desafios no fim de uma partida; devolve os ids recém-liberados.
export function checkChallenges(profile, result) {
  if (!profile) return [];
  const got = [];
  for (const u of UNLOCKS) {
    if (isUnlocked(profile, u.id)) continue;
    if (u.check(result)) got.push(u.id);
  }
  profile.unlocked = [...(profile.unlocked || []), ...got];
  return got;
}

// ---------------------------------------------------------------------
//  TIMES HISTÓRICOS (fora do Arcade) — cada submodo da Sobrevivência tem a SUA lista de times
//  liberados (o progresso é guardado separado: "estilo:id", "pontos:id"; o clássico, sem prefixo).
//   - LENDÁRIOS (os originais de cada franquia): faça a pontuação BASE do modo no Competitivo com
//     o time ATUAL da franquia (se houver mais de um lendário, cada um pede mais);
//   - épocas A MAIS (do NBA 2K27, com "season"): ESCADINHA — cada uma pede pontos no Competitivo
//     com o degrau anterior (o lendário, depois a época a mais anterior), e nos modos mais fáceis
//     a exigência cresce a cada degrau.
// ---------------------------------------------------------------------
import { HISTORIC } from './teams.js';
export const HISTORIC_POINTS = 20;
export const LADDER_POINTS = 20;
// base = lendário e 1º degrau · step = quanto cada degrau seguinte pede a mais
export const MODE_REQ = {
  classico: { base: 20, step: 0, extraOriginal: 10, label: '' },
  estilo: { base: 30, step: 5, extraOriginal: 10, label: ' (ESTILO)' },
  pontos: { base: 50, step: 10, extraOriginal: 20, label: ' (PONTOS)' },
  itens: { base: 30, step: 5, extraOriginal: 10, label: ' (ITENS)' },
  // contra o Dream Team é bem mais difícil: pede menos
  dream: { base: 10, step: 2, extraOriginal: 5, label: ' (DREAM)' },
  // treinador: cada ponto é uma jogada executada (bem mais difícil)
  treinador: { base: 10, step: 2, extraOriginal: 5, label: ' (TREINADOR)' },
  // tempo: pontos de verdade em 2 minutos
  tempo: { base: 30, step: 5, extraOriginal: 10, label: ' (TEMPO)' },
};
const req = (mode) => MODE_REQ[mode] || MODE_REQ.classico;
const keyOf = (id, mode) => (!mode || mode === 'classico' ? id : `${mode}:${id}`);
const originalsOf = (base) => HISTORIC.filter((h) => h.base === base && !h.season).sort((a, b) => b.era - a.era);
const extrasOf = (base) => HISTORIC.filter((h) => h.base === base && h.season).sort((a, b) => b.era - a.era);
// o degrau anterior de uma época a mais (o lendário, ou a época a mais anterior)
export function ladderPrev(team) {
  if (!team || !team.season) return null;
  const ex = extrasOf(team.base);
  const i = ex.indexOf(team);
  if (i > 0) return ex[i - 1];
  const og = originalsOf(team.base);
  return og[og.length - 1] || null;
}
export function historicRequirement(team, mode = 'classico') {
  if (!team || !team.era) return 0;
  const r = req(mode);
  if (team.season) return r.base + r.step * (extrasOf(team.base).indexOf(team) + 1);
  return r.base + r.extraOriginal * Math.max(0, originalsOf(team.base).indexOf(team));
}
export const teamBest = (profile, id, mode = 'classico') => ((profile && profile.team_best) || {})[keyOf(id, mode)] || 0;
// Dream Team jogável (nos outros submodos): só com TODOS os times históricos daquele modo liberados (77)
export function dreamProgress(profile, mode = 'classico') {
  const total = HISTORIC.length;
  const have = HISTORIC.filter((h) => isTeamUnlocked(profile, h, mode)).length;
  return { have, total };
}
export function isTeamUnlocked(profile, team, mode = 'classico') {
  if (team && team.dream) {
    if (isAdmin(profile)) return true;
    const d = dreamProgress(profile, mode);
    return d.have >= d.total;
  }
  if (!team || !team.era || isAdmin(profile)) return true;
  if (!team.season) return teamBest(profile, team.base, mode) >= historicRequirement(team, mode);
  const prev = ladderPrev(team);
  if (!prev) return teamBest(profile, team.base, mode) >= req(mode).base;
  return isTeamUnlocked(profile, prev, mode) && teamBest(profile, prev.id, mode) >= historicRequirement(team, mode);
}
// o que falta para liberar (texto curto para a tela de escolha)
export function lockText(team, mode = 'classico') {
  if (team && team.dream) return `LIBERE OS ${HISTORIC.length} TIMES HISTORICOS${req(mode).label}`;
  if (!team || !team.era) return '';
  const n = historicRequirement(team, mode);
  if (!team.season) return `${n} PTS COM O ATUAL${req(mode).label}`;
  const prev = ladderPrev(team);
  return prev ? `${n} PTS COM ${prev.name.toUpperCase()}${req(mode).label}` : `${n} PTS COM O ATUAL${req(mode).label}`;
}

// Fim de uma partida do Competitivo (time atual OU histórico): guarda o recorde daquele time no
// modo jogado e diz quais históricos liberou nesse modo.
export function recordTeamScore(profile, teamId, score, mode = 'classico') {
  if (!profile || !teamId) return [];
  const before = { ...(profile.team_best || {}) };
  const k = keyOf(teamId, mode);
  profile.team_best = { ...before, [k]: Math.max(before[k] || 0, score) };
  return HISTORIC.filter((h) => !isTeamUnlocked({ team_best: before }, h, mode) && isTeamUnlocked(profile, h, mode));
}
