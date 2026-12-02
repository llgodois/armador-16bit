// =====================================================================
//  MONTE SEU TIME (16-bit, só no Competitivo DREAM TEAM): em vez de escolher um time inteiro, você pega
//  1 jogador por posição (PG, SG, SF, PF, C) entre os jogadores dos times LIBERADOS neste modo
//  (atuais 2026-27 + históricos que você já liberou em qualquer submodo). O PG é você.
//  O banco é montado sozinho com o melhor jogador que sobrou em cada posição.
//  O uniforme é o do time de onde veio o seu PG. Os pontos da partida contam para a escadinha de
//  cada time de onde veio um jogador.
//  sc = a SelectScene (etapa 'draft').
// =====================================================================
import Phaser from 'phaser';
import { VIEW } from '../config.js';
import { FRANCHISES, HISTORIC, POS, teamHudColor } from '../data/teams.js';
import { isTeamUnlocked } from '../data/unlocks.js';
import { drawPanel } from '../ui/widgets.js';
import { generatePlayerTexture } from '../art/sprites.js';
import { sfx } from '../audio/sfx.js';

const KEYS = ['three', 'mid', 'fin', 'pass', 'spd', 'def', 'reb'];
const LBL = ['3PT', 'MEI', 'FIN', 'PAS', 'VEL', 'DEF', 'REB'];

export const ratingOf = (p) => (p.x && p.x.ovr) || p.ovr || Math.round(KEYS.map((k) => p.r[k]).sort((a, b) => b - a).slice(0, 5).reduce((a, b) => a + b, 0) / 5);
const yy = (t) => (t.era ? String(t.era).slice(2) : '');
export const teamLabel = (t) => (t.era && !/\d\d$/.test(t.name) ? `${t.name} ${yy(t)}` : t.name);

// todos os jogadores escolhíveis (titulares e reservas de verdade dos times liberados)
export function draftPool(profile) {
  const out = [];
  // atuais + todo histórico já liberado em QUALQUER submodo da Sobrevivência
  const MODES = ['classico', 'estilo', 'pontos', 'itens', 'dream', 'treinador', 'tempo'];
  const open = HISTORIC.filter((h) => MODES.some((m) => isTeamUnlocked(profile, h, m)));
  const teams = [...FRANCHISES, ...open];
  // + jogadores liberados um por um (contratação e desafios DREAM): "pl:<time>_<p|b><pos>"
  const one = new Set(((profile && profile.unlocked) || []).filter((u) => u.startsWith('pl:')).map((u) => u.slice(3)));
  for (const t of teams) {
    const add = (p, i, b) => {
      if (!p || p.nick === 'Reserva') return;
      out.push({ key: `${t.id}_${b ? 'b' : 'p'}${i}`, p, pos: i, team: t, ovr: ratingOf(p) });
    };
    t.players.forEach((p, i) => add(p, i, false));
    // (reservas gerados pelo jogo têm apelido "Reserva": ficam de fora)
    if (Array.isArray(t.bench)) t.bench.forEach((p, i) => i < 5 && add(p, i, true));
  }
  for (const t of HISTORIC) {
    if (open.includes(t)) continue;
    t.players.forEach((p, i) => one.has(`${t.id}_p${i}`) && out.push({ key: `${t.id}_p${i}`, p, pos: i, team: t, ovr: ratingOf(p) }));
    if (Array.isArray(t.bench)) t.bench.forEach((p, i) => one.has(`${t.id}_b${i}`) && out.push({ key: `${t.id}_b${i}`, p, pos: i, team: t, ovr: ratingOf(p) }));
  }
  return out;
}

// o time montado (o que o resto da tela e o jogo enxergam como "seu time")
export function draftTeam(sc) {
  const picks = sc.draft.picks.map((k) => (k ? sc.draftPool.find((e) => e.key === k) : null));
  const pg = picks[0] || null;
  const base = pg ? pg.team : FRANCHISES[0];
  const players = picks.map((e, i) => (e ? { ...e.p, r: { ...e.p.r }, x: e.p.x ? { ...e.p.x } : undefined, fr: `dd_${e.key}` } : { ...base.players[i] }));
  // banco: o melhor de cada posição que sobrou (nada de reserva aleatório)
  const names = new Set(players.map((p) => p.name));
  const bench = [0, 1, 2, 3, 4].map((i) => {
    const e = listOf(sc, i).find((x) => !names.has(x.p.name));
    if (!e) return null;
    names.add(e.p.name);
    return { ...e.p, r: { ...e.p.r }, x: e.p.x ? { ...e.p.x } : undefined, fr: `dd_${e.key}`, bench: true };
  }).filter(Boolean);
  return {
    ...base,
    bench,
    name: 'Meu Time',
    city: 'Dream Draft',
    style: 'Montado por voce contra o Dream Team',
    players,
    draft: true,
    sources: [...new Set(picks.filter(Boolean).map((e) => e.team.id))],
  };
}

// textura do jogador montado (mesma chave que o jogo usa: fr_<fr>_<time>)
export function draftTex(scene, team, i) {
  const info = team.players[i];
  if (!info.fr) return null;
  const key = `fr_${info.fr}_${team.id}`;
  if (!scene.textures.exists(key)) generatePlayerTexture(scene, key, team.colors, info.cm, i * 3 + 1, i + 2, info.name);
  return key;
}

export function draftEnter(sc) {
  sc.draftPool = draftPool(sc.registry.get('profile'));
  const saved = sc.registry.get('dreamDraft') || [];
  // (o que foi salvo e não está mais liberado volta vazio)
  sc.draft = sc.draft || { picks: [0, 1, 2, 3, 4].map((i) => (saved[i] && sc.draftPool.some((e) => e.key === saved[i]) ? saved[i] : null)) };
  const slot = Math.max(0, sc.draft.picks.indexOf(null));
  sc.cur = { slot: slot < 0 ? 0 : slot, idx: 0 };
  syncIdx(sc);
}

const listOf = (sc, slot) => sc.draftPool.filter((e) => e.pos === slot).sort((a, b) => b.ovr - a.ovr || a.p.name.localeCompare(b.p.name));
function syncIdx(sc) {
  const l = listOf(sc, sc.cur.slot);
  const k = sc.draft.picks[sc.cur.slot];
  sc.cur.idx = Math.max(0, k ? l.findIndex((e) => e.key === k) : 0);
}

export function draftNav(sc, dx, dy) {
  const c = sc.cur;
  if (dx) {
    c.slot = (c.slot + dx + 5) % 5;
    syncIdx(sc);
    return;
  }
  const n = listOf(sc, c.slot).length;
  if (dy && n) c.idx = (c.idx + dy + n) % n;
}

export function draftNext(sc) {
  const c = sc.cur;
  const e = listOf(sc, c.slot)[c.idx];
  if (!e) return sc.refresh();
  const dup = sc.draft.picks.some((k, i) => k && i !== c.slot && sc.draftPool.find((x) => x.key === k).p.name === e.p.name);
  if (dup) {
    sfx.play('buzzer');
    sc.flash = `${e.p.name.toUpperCase()} JA ESTA NO SEU TIME`;
    return sc.refresh();
  }
  sc.draft.picks[c.slot] = e.key;
  sc.registry.set('dreamDraft', [...sc.draft.picks]);
  sc.flash = null;
  const next = sc.draft.picks.indexOf(null);
  if (next < 0) {
    // time completo: segue para as regras
    sc.step++;
    sc.enterStep();
    return sc.refresh();
  }
  c.slot = next;
  syncIdx(sc);
  sc.refresh();
}

export function drawDraft(sc) {
  const g = sc.g;
  const c = sc.cur;
  const W = VIEW.W;
  // esquerda: as 5 posições
  drawPanel(g, 8, 34, 176, 214, 0xffd23a);
  sc.T(16, 40, 'MONTE SEU TIME', { color: 0xffd23a });
  sc.T(16, 50, 'O PG E VOCE', { color: 0x7a7290 });
  for (let i = 0; i < 5; i++) {
    const y = 66 + i * 30;
    const on = i === c.slot;
    if (on) g.fillStyle(0xffd23a, 0.2).fillRect(12, y - 3, 168, 28);
    const k = sc.draft.picks[i];
    const e = k ? sc.draftPool.find((x) => x.key === k) : null;
    sc.T(16, y, POS[i], { color: on ? 0xffd23a : 0x7a7290 });
    if (e) {
      sc.T(38, y, e.p.name.slice(0, 22), { color: on ? 0xffffff : 0xd8d0ee });
      sc.T(38, y + 10, `${teamLabel(e.team).slice(0, 16)}  ${e.ovr}`, { color: teamHudColor(e.team) });
    } else sc.T(38, y, '- ESCOLHA -', { color: 0x5a5270 });
  }
  const filled = sc.draft.picks.filter(Boolean).length;
  sc.T(96, 210, 'BANCO: OS MELHORES QUE SOBRAM', { origin: [0.5, 0], color: 0x5a5270 });
  sc.T(96, 222, filled === 5 ? 'TIME COMPLETO!' : `${filled}/5 ESCOLHIDOS`, { origin: [0.5, 0], color: filled === 5 ? 0x6dff6d : 0x7a7290 });
  // direita: jogadores da posição
  drawPanel(g, 190, 34, W - 198, 214, 0x6fa0ff);
  const list = listOf(sc, c.slot);
  sc.T(198, 40, `${POS[c.slot]}: ${list.length} JOGADORES LIBERADOS`, { color: 0x6fa0ff });
  sc.T(W - 16, 40, 'NOTA', { origin: [1, 0], color: 0x7a7290 });
  const ROWS = 12;
  const start = Math.max(0, Math.min(list.length - ROWS, c.idx - 5));
  for (let k = 0; k < ROWS && start + k < list.length; k++) {
    const e = list[start + k];
    const on = start + k === c.idx;
    const y = 54 + k * 12;
    if (on) g.fillStyle(0xffe14d, 0.2).fillRect(194, y - 2, W - 206, 11);
    const used = sc.draft.picks.includes(e.key);
    g.fillStyle(Phaser.Display.Color.HexStringToColor(e.team.colors.jersey).color, 1).fillRect(198, y, 3, 8);
    sc.T(205, y, `${used ? '* ' : ''}${e.p.name}`.slice(0, 22), { color: on ? 0xffe14d : used ? 0x6dff6d : 0xd8d0ee });
    sc.T(342, y, teamLabel(e.team).slice(0, 13), { color: teamHudColor(e.team) });
    sc.T(W - 16, y, String(e.ovr), { origin: [1, 0], color: e.ovr >= 90 ? 0x6dff6d : e.ovr >= 80 ? 0xffe14d : 0xb8b0d0 });
  }
  // detalhe do jogador em que o cursor está
  const e = list[c.idx];
  if (e) {
    g.fillStyle(0x3a3352, 1).fillRect(196, 202, W - 210, 1);
    sc.T(198, 208, `${e.p.name.toUpperCase().slice(0, 26)}  ${(e.p.cm / 100).toFixed(2).replace('.', ',')}M`, { color: 0xffffff });
    sc.T(198, 220, KEYS.map((k, i) => `${LBL[i]} ${e.p.r[k]}`).join(' ').slice(0, 46), { color: 0xb8b0d0 });
  }
}
