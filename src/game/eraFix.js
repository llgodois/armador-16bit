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

export function applyEraFix() {
  if (applyEraFix.done) return;
  applyEraFix.done = true;
  const cur = FRANCHISES.flatMap((t) => t.players);
  const groups = [HISTORIC.filter((h) => !h.season), HISTORIC.filter((h) => h.season)];
  // escala da nota de tela dos atuais (nota do 2K) a partir da média das notas básicas
  const curOvr = stats(cur.filter((p) => p.x && p.x.ovr).map((p) => p.x.ovr));
  const curTop = stats(cur.map(top5));
  for (const teams of groups) {
    const ps = teams.flatMap((t) => [...t.players, ...(Array.isArray(t.bench) ? t.bench.filter((b) => b.nick !== 'Reserva') : [])]);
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
      // nota de tela para quem não tem a do 2K (mesma escala dos atuais)
      if (!(p.x && p.x.ovr)) p.ovr = clamp(curOvr.m + ((top5(p) - curTop.m) * curOvr.sd) / curTop.sd);
    }
  }
}
