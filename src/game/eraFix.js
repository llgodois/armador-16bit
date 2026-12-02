// =====================================================================
//  CORREÇÃO DE ERA (16-bit): os times históricos estavam numa escala de notas mais baixa que a dos
//  elencos 2026-27 (as épocas vindas do 2K perdiam ~8 de finalização e ~15 de bola de 3 na conversão;
//  os históricos originais não tinham a nota do 2K e apareciam com nota menor na tela).
//  Aqui cada GRUPO de históricos sobe, nota por nota, a diferença de média até os atuais (ninguém perde
//  nota, e quem é melhor em quê continua igual). A bola de 3 sobe só a metade: o sabor de época fica
//  (o Shaq continua sem arremesso). Os históricos sem nota do 2K ganham uma nota de tela na escala dos atuais.
//  Roda uma vez, no início do 16-bit (o 64 não usa).
// =====================================================================
import { FRANCHISES, HISTORIC } from '../data/teams.js';

const KEYS = ['three', 'mid', 'fin', 'pass', 'spd', 'def', 'reb'];
const PARTIAL = { three: 0.5 }; // quanto do ajuste vale para cada nota (o resto: 1 = inteiro)
const top5 = (p) => KEYS.map((k) => p.r[k]).sort((a, b) => b - a).slice(0, 5).reduce((a, b) => a + b, 0) / 5;
const stats = (vals) => {
  const m = vals.reduce((a, b) => a + b, 0) / vals.length;
  const sd = Math.sqrt(vals.reduce((a, v) => a + (v - m) ** 2, 0) / vals.length) || 1;
  return { m, sd };
};
const clamp = (v) => Math.max(40, Math.min(99, Math.round(v)));
// as 3 melhores notas: a estrela especialista (Shaq: finalização, rebote, defesa) não é castigada pelo
// que não faz — a média das 5 melhores derrubava os pivôs dominantes e os chutadores puros
const top3 = (p) => KEYS.map((k) => p.r[k]).sort((a, b) => b - a).slice(0, 3).reduce((a, b) => a + b, 0) / 3;
const lim = (v, lo = 25, hi = 99) => Math.max(lo, Math.min(hi, Math.round(v)));
// nota de tela POR POSIÇÃO: pesa o que importa em cada posição (pivô: finalização, rebote, defesa;
// armador: passe, arremesso, velocidade), calibrada contra os atuais da mesma posição
const POSN = ['PG', 'SG', 'SF', 'PF', 'C'];
const WEIGHTS = {
  PG: { three: 0.2, mid: 0.15, fin: 0.15, pass: 0.3, spd: 0.15, def: 0.05, reb: 0 },
  SG: { three: 0.3, mid: 0.2, fin: 0.2, pass: 0.1, spd: 0.1, def: 0.1, reb: 0 },
  SF: { three: 0.2, mid: 0.2, fin: 0.2, pass: 0.1, spd: 0.1, def: 0.15, reb: 0.05 },
  PF: { three: 0.1, mid: 0.15, fin: 0.25, pass: 0.05, spd: 0.05, def: 0.2, reb: 0.2 },
  C: { three: 0, mid: 0.1, fin: 0.3, pass: 0.05, spd: 0.05, def: 0.25, reb: 0.25 },
};
const weighted = (p, pos) => Object.entries(WEIGHTS[pos]).reduce((a, [k, w]) => a + p.r[k] * w, 0);
// atributos extras do 2K (drible, roubo, toco, impulsão, força, fôlego, lance livre, enterrada) estimados
// pelas notas e pela altura, para quem não tem os do 2K (antes ficavam no padrão: um Shaq bloqueava como
// um pivô qualquer)
function synth2K(p, ovr) {
  const r = p.r;
  const tall = p.cm - 195;
  return {
    hdl: lim(r.pass * 0.45 + r.spd * 0.45 - tall * 0.6 + 8),
    swb: lim(r.spd * 0.8),
    stl: lim(r.def * 0.6 + r.spd * 0.35 - tall * 0.3),
    blk: lim(r.def * 0.55 + tall * 1.8 + 30),
    str: lim(55 + tall * 1.3 + r.reb * 0.2),
    vrt: lim(r.spd * 0.5 + r.fin * 0.4 + 8),
    agi: lim(r.spd * 0.9 - tall * 0.4 + 10),
    sta: 88,
    ft: lim(r.mid * 0.85 + 5),
    dnk: lim(p.cm >= 198 ? r.fin : r.fin - 40 + r.spd * 0.3),
    lay: lim(r.fin),
    ovr,
  };
}

let ovrFn = null;
// overall de um jogador na posição (0 = armador), na escala da nota de tela (2K) dos elencos atuais
export const posOverall = (p, i = 0) => (ovrFn ? ovrFn(p, i) : Math.round(top3(p)));

export function applyEraFix() {
  if (applyEraFix.done) return;
  applyEraFix.done = true;
  const cur = FRANCHISES.flatMap((t) => t.players);
  const groups = [HISTORIC.filter((h) => !h.season), HISTORIC.filter((h) => h.season)];
  // escala da nota de tela dos atuais (nota do 2K) a partir da média das notas básicas
  const curOvr = stats(cur.filter((p) => p.x && p.x.ovr).map((p) => p.x.ovr));
  const curTop = stats(cur.map(top3));
  const cal = Object.fromEntries(POSN.map((P, i) => {
    const ps = FRANCHISES.map((t) => t.players[i]).filter((p) => p && p.x && p.x.ovr);
    return [P, { w: stats(ps.map((p) => weighted(p, P))), o: stats(ps.map((p) => p.x.ovr)) }];
  }));
  const ovrOf = (p, i) => {
    const P = POSN[Math.min(4, Math.max(0, i))];
    const c = cal[P];
    const byPos = c.o.m + ((weighted(p, P) - c.w.m) * c.o.sd) / c.w.sd;
    // especialista de elite (Rodman: rebote e defesa) não fica abaixo das 3 melhores (-4)
    const spec = curOvr.m + ((top3(p) - curTop.m) * curOvr.sd) / curTop.sd - 4;
    return clamp(Math.max(byPos, spec));
  };
  ovrFn = ovrOf;
  for (const teams of groups) {
    const ps = teams.flatMap((t) => [...t.players.map((p, i) => ((p.posIdx = i), p)), ...(Array.isArray(t.bench) ? t.bench.filter((b) => b.nick !== 'Reserva').map((p, i) => ((p.posIdx = i), p)) : [])]);
    if (!ps.length) continue;
    // (compara titular com titular: os reservas puxariam a média para baixo e o ajuste passaria do ponto)
    const starters = teams.flatMap((t) => t.players);
    const st = Object.fromEntries(KEYS.map((k) => [k, { cur: stats(cur.map((p) => p.r[k])), his: stats(starters.map((p) => p.r[k])) }]));
    for (const p of ps) {
      if (p.eraFixed) continue;
      p.eraFixed = true;
      const r = { ...p.r };
      // só SOBE pela diferença de média do grupo (nunca tira nota: as estrelas da época continuam no topo)
      for (const k of KEYS) {
        const { cur: c, his: h } = st[k];
        const w = PARTIAL[k] ?? 1;
        r[k] = clamp(p.r[k] + Math.max(0, c.m - h.m) * w);
      }
      p.r = r;
      // quem não tem os dados do 2K: nota de tela na escala dos atuais (pelas 3 melhores) e atributos extras
      if (!(p.x && p.x.ovr)) {
        const ovr = ovrOf(p, p.posIdx ?? 2);
        p.ovr = ovr;
        p.x = synth2K(p, ovr);
      }
    }
  }
}
