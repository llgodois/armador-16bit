// =====================================================================
//  DREAM TEAM (16-bit): como liberar JOGADORES históricos (um por um) para o "Monte seu Time"
//   A) CONTRATAÇÃO: depois de cada partida com 8+ pontos, escolha 1 de 3 jogadores bloqueados.
//      8-14 pts: comuns (nota < 85) · 15-24: bons (85-91) · 25+: 1 dourado (92+) e 2 bons
//   C) DESAFIOS DREAM: metas bem difíceis que liberam um craque específico.
//  Jogador liberado: profile.unlocked ganha "pl:<time>_<p|b><posição>" (a mesma chave do Monte seu Time).
// =====================================================================
import { VIEW } from '../config.js';
import { HISTORIC, POS, teamById, teamHudColor } from '../data/teams.js';
import { isTeamUnlocked } from '../data/unlocks.js';
import { saveProfile } from '../net/backend.js';
import { sfx } from '../audio/sfx.js';
import { drawPanel } from '../ui/widgets.js';
import { ratingOf, teamLabel } from './dreamDraft.js';

const MODES = ['classico', 'estilo', 'pontos', 'itens', 'dream', 'treinador', 'tempo'];
export const HIRE_MIN = 8;
export const playerUnlocked = (p, key) => !!(p && (p.unlocked || []).includes(`pl:${key}`));
const unlock = (p, key) => {
  if (!playerUnlocked(p, key)) p.unlocked = [...(p.unlocked || []), `pl:${key}`];
};
const baseOf = (id) => {
  const t = teamById(id);
  return (t && (t.base || t.id)) || id;
};

// todos os jogadores históricos (titulares e reservas de verdade)
export function historicPlayers() {
  const out = [];
  for (const t of HISTORIC) {
    t.players.forEach((p, i) => out.push({ key: `${t.id}_p${i}`, p, pos: i, team: t, ovr: ratingOf(p) }));
    if (Array.isArray(t.bench)) t.bench.forEach((p, i) => i < 5 && p.nick !== 'Reserva' && out.push({ key: `${t.id}_b${i}`, p, pos: i, team: t, ovr: ratingOf(p) }));
  }
  return out;
}
// ainda bloqueados para este perfil (time não liberado em nenhum modo e jogador não contratado)
export function lockedPlayers(profile) {
  const open = new Set(HISTORIC.filter((h) => MODES.some((m) => isTeamUnlocked(profile, h, m))).map((h) => h.id));
  return historicPlayers().filter((e) => !open.has(e.team.id) && !playerUnlocked(profile, e.key));
}

// ---------------------------------------------------------------- A) contratação
const tierOf = (ovr) => (ovr >= 92 ? 2 : ovr >= 85 ? 1 : 0);
export const TIER = [
  { name: 'BRONZE', color: 0xc98a4c },
  { name: 'PRATA', color: 0xc8ccd4 },
  { name: 'DOURADA', color: 0xffd23a },
];
export function rollOffers(profile, score) {
  if (score < HIRE_MIN) return null;
  const locked = lockedPlayers(profile);
  if (!locked.length) return null;
  const want = score >= 25 ? [2, 1, 1] : score >= 15 ? [1, 1, 1] : [0, 0, 0];
  const out = [];
  for (const t of want) {
    let pool = locked.filter((e) => tierOf(e.ovr) === t && !out.includes(e));
    // (acabou essa faixa: pega o melhor que sobrar abaixo dela, ou qualquer um)
    if (!pool.length) pool = locked.filter((e) => tierOf(e.ovr) <= t && !out.includes(e));
    if (!pool.length) pool = locked.filter((e) => !out.includes(e));
    if (!pool.length) break;
    out.push(pool[Math.floor(Math.random() * pool.length)]);
  }
  return out.map((e) => e.key);
}

export function pageHire(sc) {
  const W = VIEW.W;
  const p = sc.profile;
  sc.header('CONTRATACAO', 0xffd23a);
  const keys = sc.hireOffers || [];
  const all = historicPlayers();
  const offers = keys.map((k) => all.find((e) => e.key === k)).filter(Boolean);
  const after = () => sc.scene.start('Select', { survival: true, survDream: true });
  if (!p || !offers.length) {
    sc.T(W / 2, 110, 'NENHUMA CONTRATACAO DISPONIVEL', { origin: [0.5, 0], color: 0xb8b0d0 });
    sc.onEnter = after;
    return;
  }
  sc.T(W / 2, 35, 'ESCOLHA 1 JOGADOR PARA O SEU ELENCO (FICA LIBERADO PARA SEMPRE)', { origin: [0.5, 0], color: 0xd8d0ee });
  let at = 0;
  let done = false;
  const g = sc.add.graphics();
  const objs = [];
  const msg = sc.T(W / 2, VIEW.H - 44, '', { origin: [0.5, 0] });
  sc.T(W / 2, VIEW.H - 30, 'ESQ/DIR ESCOLHE   ENTER CONTRATA   ESC PULA', { origin: [0.5, 0], color: 0x7a7290 });
  const KEYS = ['three', 'mid', 'fin', 'pass', 'spd', 'def', 'reb'];
  const LBL = ['3PT', 'MEIA', 'FINAL', 'PASSE', 'VELOC', 'DEFESA', 'REBOTE'];
  const draw = () => {
    g.clear();
    objs.forEach((o) => o.destroy());
    objs.length = 0;
    const cw = 146;
    offers.forEach((e, i) => {
      const x = 16 + i * (cw + 6);
      const tier = TIER[tierOf(e.ovr)];
      const on = i === at;
      drawPanel(g, x, 46, cw, 168, on ? 0xffe14d : tier.color);
      if (on) g.lineStyle(1, 0xffe14d, 1).strokeRect(x - 1.5, 44.5, cw + 3, 171);
      const T = (tx, ty, s, o) => objs.push(sc.T(tx, ty, s, o));
      T(x + cw / 2, 52, `CARTA ${tier.name}`, { origin: [0.5, 0], color: tier.color });
      T(x + cw / 2, 64, String(e.ovr), { scale: 3, origin: [0.5, 0], color: tier.color });
      T(x + cw / 2, 92, e.p.name.toUpperCase().slice(0, 23), { origin: [0.5, 0], color: 0xffffff });
      T(x + cw / 2, 102, `${POS[e.pos]}  -  ${teamLabel(e.team).toUpperCase()}`.slice(0, 23), { origin: [0.5, 0], color: teamHudColor(e.team) });
      KEYS.forEach((k, j) => {
        const v = e.p.r[k];
        T(x + 10, 118 + j * 12, LBL[j], { color: 0xb8b0d0 });
        g.fillStyle(0x3a3352).fillRect(x + 52, 120 + j * 12, 60, 5);
        g.fillStyle(v >= 90 ? 0x6dff6d : v >= 75 ? 0xffe14d : 0xff7b6b).fillRect(x + 52, 120 + j * 12, Math.round((60 * (Math.max(40, v) - 40)) / 59), 5);
        T(x + cw - 10, 118 + j * 12, String(v), { origin: [1, 0], color: 0xd8d0ee });
      });
    });
  };
  sc.onNav = (dy, dx) => {
    if (done || !dx) return;
    at = (at + dx + offers.length) % offers.length;
    sfx.play('select');
    draw();
  };
  sc.onEnter = async () => {
    if (done) return after();
    done = true;
    const e = offers[at];
    unlock(p, e.key);
    sc.hireOffers = null; // (não dá para escolher de novo)
    sfx.play('play');
    msg.setText(`${e.p.name.toUpperCase()} CONTRATADO!  ENTER: JOGAR DE NOVO`).setColor(0x6dff6d);
    await saveProfile(p);
  };
  draw();
}

// ---------------------------------------------------------------- C) desafios DREAM (bem difíceis)
// r = resultado da partida do DREAM TEAM: score (ranking), fgm, ast, tpm, pts, poss, lineup [{ src, base, ovr, era }]
const all = (r, f) => r.lineup && r.lineup.length === 5 && r.lineup.every(f);
const count = (r, f) => (r.lineup || []).filter(f).length;
export const DREAM_GOALS = [
  { key: 'touros93_p1', who: 'JORDAN (BULLS 93)', desc: '35+ NO RANKING COM UM PG DO BULLS', check: (r) => r.score >= 35 && r.lineup && r.lineup[0].base === 'touros' },
  { key: 'astros01_p1', who: 'KOBE BRYANT (LAKERS 01)', desc: '15 CESTAS NUMA PARTIDA', check: (r) => r.fgm >= 15 },
  { key: 'esporas05_p3', who: 'TIM DUNCAN (SPURS 05)', desc: 'SOBREVIVA 30 POSSES', check: (r) => r.poss >= 30 },
  { key: 'trevos86_p2', who: 'LARRY BIRD (CELTICS 86)', desc: '8 BOLAS DE 3 NUMA PARTIDA', check: (r) => r.tpm >= 8 },
  { key: 'astros01_p4', who: 'SHAQ (LAKERS 01)', desc: '30+ NO RANKING SO COM JOGADORES DO LAKERS', check: (r) => r.score >= 30 && all(r, (l) => l.base === 'astros') },
  { key: 'cervos71_p4', who: 'KAREEM (BUCKS 71)', desc: '40 PONTOS DE JOGO NUMA PARTIDA', check: (r) => r.pts >= 40 },
  { key: 'foguetes94_p4', who: 'HAKEEM (ROCKETS 94)', desc: '25+ NO RANKING, TODOS COM NOTA ATE 85', check: (r) => r.score >= 25 && all(r, (l) => l.ovr <= 85) },
  { key: 'ondas16_p0', who: 'CURRY (WARRIORS 16)', desc: '10 BOLAS DE 3 NUMA PARTIDA', check: (r) => r.tpm >= 10 },
  { key: 'astros91_p0', who: 'MAGIC (LAKERS 91)', desc: '15 ASSISTENCIAS NUMA PARTIDA', check: (r) => r.ast >= 15 },
  { key: 'paladinos07_p2', who: 'LEBRON (CAVALIERS 07)', desc: '12 CESTAS E 12 ASSIST. NUMA PARTIDA', check: (r) => r.fgm >= 12 && r.ast >= 12 },
  { key: 'calor06_p1', who: 'D. WADE (HEAT 06)', desc: '30+ NO RANKING COM UM PG DO HEAT', check: (r) => r.score >= 30 && r.lineup && r.lineup[0].base === 'calor' },
  { key: 'astros71_p4', who: 'WILT (LAKERS 71)', desc: '50 PONTOS DE JOGO NUMA PARTIDA', check: (r) => r.pts >= 50 },
  { key: 'astros71_p0', who: 'JERRY WEST (LAKERS 71)', desc: '40+ NO RANKING', check: (r) => r.score >= 40 },
  { key: 'cavaleiros03_p3', who: 'DIRK (MAVERICKS 03)', desc: '30+ NO RANKING COM 3 JOGADORES DO MAVERICKS', check: (r) => r.score >= 30 && count(r, (l) => l.base === 'cavaleiros') >= 3 },
  { key: 'cervos21_p3', who: 'GIANNIS (BUCKS 21)', desc: '30+ NO RANKING SO COM JOGADORES 2026-27', check: (r) => r.score >= 30 && all(r, (l) => !l.era) },
  { key: 'touros96_p1', who: 'JORDAN (BULLS 96)', desc: '45+ NO RANKING', check: (r) => r.score >= 45 },
];
// confere no fim da partida do DREAM TEAM; devolve os desafios cumpridos agora
export function checkDreamGoals(profile, r) {
  if (!profile || !r.dream) return [];
  const got = DREAM_GOALS.filter((d) => !playerUnlocked(profile, d.key) && d.check(r));
  got.forEach((d) => unlock(profile, d.key));
  return got;
}
// sobrenome de cada um (para o ranking e o resultado): "DONCIC BOOKER EDWARDS ..."
const SUF = /^(JR.?|SR.?|II|III|IV)$/i;
export const lastName = (n) => {
  const w = String(n).split(' ').filter((x) => !SUF.test(x));
  return (w[w.length - 1] || n).toUpperCase();
};
export const lineupShort = (lineup, k = 5) => lineup.map((l) => lastName(l.name).slice(0, k)).join(' ');
// a escalação do resultado (time de origem de cada jogador montado)
export function lineupOf(team) {
  return team.players.map((p) => {
    const src = p.fr ? p.fr.slice(3).replace(/_[pb]\d+$/, '') : team.id;
    const t = teamById(src);
    return { name: p.name, src, base: baseOf(src), era: (t && t.era) || null, ovr: ratingOf(p) };
  });
}

export function pageDreamGoals(sc) {
  const W = VIEW.W;
  const p = sc.profile;
  sc.header('DESAFIOS DREAM', 0xffd23a);
  sc.T(W / 2, 34, 'CADA META (NO MODO DREAM TEAM) LIBERA UM CRAQUE', { origin: [0.5, 0], color: 0x7a7290 });
  DREAM_GOALS.forEach((d, i) => {
    const y = 47 + i * 12;
    const ok = playerUnlocked(p, d.key);
    sc.T(16, y, d.who.slice(0, 24), { color: ok ? 0x6dff6d : 0xffd23a });
    sc.T(166, y, d.desc.slice(0, 46), { color: ok ? 0x6dff6d : 0xd8d0ee });
    sc.T(W - 14, y, ok ? 'OK' : '-', { origin: [1, 0], color: ok ? 0x6dff6d : 0x5a5270 });
  });
  const n = DREAM_GOALS.filter((d) => playerUnlocked(p, d.key)).length;
  sc.T(W / 2, VIEW.H - 26, `${n}/${DREAM_GOALS.length} CUMPRIDOS   -   ENTER/ESC VOLTA`, { origin: [0.5, 0], color: 0xb8b0d0 });
  sc.onEnter = () => sc.scene.restart({ page: 'menu' });
}
