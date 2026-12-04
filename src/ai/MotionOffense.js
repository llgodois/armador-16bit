import { BASKET, OFFENSE } from '../config.js';
import { courtDist, distToBasket, rand, canon, closestOnSegment } from '../utils/math.js';
import { SLOTS, PERIMETER, BASE_SLOTS } from '../plays/spots.js';

// =====================================================================
//  MOVIMENTAÇÃO SEM BOLA ("motion offense")
//  Cada jogador sem bola escolhe uma ação a cada OFFENSE.motionMin..Max s:
//    spot      ocupar/segurar uma vaga de spacing
//    cut       corte para a cesta (vira "corte pelas costas" se o defensor
//              estiver negando por cima), depois sai para o lado oposto
//    relocate  trocar para uma vaga vizinha livre ("drift")
//    screen    bloqueio sem bola para um companheiro, que sai do bloqueio
//    ballscreen (pivôs) bloqueio na bola e depois rola para a cesta
//    post      (pivôs) brigar por posição no bloco do lado da bola
//  Reações: se o condutor infiltra, quem está perto abre para o canto.
// =====================================================================


// (16-bit) FORMAÇÕES do seu ataque livre (sem jogada chamada), como a preferência de ataque do 2K:
//   motion = todo mundo se mexe (o de sempre) · 5out = os 5 abertos, garrafão vazio
//   4out1in = o pivô no garrafão, os outros abertos · 3out2in = ala-pivô e pivô no garrafão,
//   os chutadores parados no perímetro esperando o passe
export const FORMATIONS = [
  { id: 'motion', name: 'MOTION', short: 'MOTION', desc: 'TODO MUNDO SE MEXE' },
  { id: '5out', name: '5 ABERTOS', short: '5 ABERTOS', desc: 'GARRAFAO VAZIO PARA INFILTRAR' },
  { id: '4out1in', name: '4 ABERTOS 1 DENTRO', short: '4 E 1', desc: 'PIVO NO GARRAFAO, CHUTADORES ABERTOS' },
  { id: '3out2in', name: '3 ABERTOS 2 DENTRO', short: '3 E 2', desc: 'DOIS NO GARRAFAO, CHUTADORES LIVRES' },
];
export const formationById = (id) => FORMATIONS.find((x) => x.id === id) || FORMATIONS[0];
// a escolha fica salva no navegador (vale para a próxima partida)
export const loadFormation = () => {
  try {
    return formationById(localStorage.getItem('armador_formacao')).id;
  } catch {
    return 'motion';
  }
};
export const saveFormation = (id) => {
  try {
    localStorage.setItem('armador_formacao', id);
  } catch {
    /* ignore */
  }
};
const POST_SPOTS = ['blockL', 'blockR', 'dunkerL', 'dunkerR'];

export default class MotionOffense {
  constructor(game) {
    this.game = game;
  }

  reset(team) {
    for (const p of team) {
      p.motion = { action: 'spot', slot: BASE_SLOTS[p.role], t: rand(0.8, 2.2) };
    }
  }

  // formação valendo para este time agora (só o SEU ataque no 16-bit; o adversário segue no motion)
  formation() {
    const g = this.game;
    if (g.v64 || g.offSide !== 'home' || !g.formation || g.formation === 'motion') return null;
    return g.formation;
  }
  // este jogador joga dentro (garrafão) na formação atual?
  insideOf(p, fm = this.formation()) {
    if (!fm) return false;
    if (fm === '4out1in') return p.role === 'C';
    if (fm === '3out2in') return p.role === 'C' || p.role === 'PF';
    return false;
  }
  // vagas "de casa" do jogador na formação (dentro ou perímetro)
  homeList(p) {
    const fm = this.formation();
    if (!fm) return null;
    return this.insideOf(p, fm) ? POST_SPOTS : PERIMETER;
  }
  // trocar de formação: todo mundo escolhe de novo já
  retarget(team) {
    for (const p of team) {
      if (!p.motion) continue;
      p.motion.t = 0;
      p.motion.slot = null;
    }
  }

  handler() {
    const g = this.game;
    const b = g.ball;
    return b.state === 'held' && b.holder.team === g.offSide ? b.holder : null;
  }

  // Vagas ocupadas pelos outros (e a vizinhança do condutor).
  slotFree(name, p) {
    const g = this.game;
    const s = this.game.slot(name);
    const h = this.handler();
    if (h && Math.hypot(h.x - s.x, h.y - s.y) < 50) return false;
    for (const o of g.offTeam) {
      if (o === p || o === h) continue;
      if (o.motion && o.motion.slot === name) return false;
      if (Math.hypot(o.x - s.x, o.y - s.y) < 26) return false;
    }
    return true;
  }

  nearestFree(p, list = PERIMETER, exclude = null) {
    let best = null;
    let bd = Infinity;
    for (const n of list) {
      if (n === exclude || !this.slotFree(n, p)) continue;
      const s = this.game.slot(n);
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      if (d < bd) {
        bd = d;
        best = n;
      }
    }
    return best;
  }

  // Escolhe a próxima ação do jogador p.
  choose(p) {
    const g = this.game;
    const m = p.motion;
    const big = p.role === 'C' || p.role === 'PF';
    const h = this.handler();
    const d = g.defenderOf(p);
    // Defensor negando por cima (mais longe da cesta que o atacante) = corte pelas costas
    const overplayed = d && courtDist(d, g.basket) > courtDist(p, g.basket) + 4;
    // só um bloqueio na bola por vez
    const screenBusy = g.offTeam.some((o) => o !== p && o.motion && o.motion.action === 'ballscreen');

    const fm = this.formation();
    const inside = this.insideOf(p, fm);
    const bs = h && !screenBusy ? (h === g.user ? 0.35 : 0.8) : 0;
    const opts = !fm
      ? [
          ['spot', 2],
          ['relocate', 1.2],
          ['cut', big ? 0.5 : 1.2 + (overplayed ? 2.5 : 0)],
          ['screen', big ? 1.1 : 0.4],
          ['ballscreen', big ? bs : 0],
          ['post', big ? 1.2 : 0],
        ]
      : inside
      ? // dentro: briga por posição no bloco / fica no dunker, de vez em quando sobe para o bloqueio
        [
          ['post', 2.4],
          ['spot', 1],
          ['ballscreen', bs * 0.6],
        ]
      : fm === '5out'
      ? // 5 abertos: muito corte e troca de lado, ninguém para no garrafão
        [
          ['spot', 1.6],
          ['relocate', 1.4],
          ['cut', 1.5 + (overplayed ? 2.5 : 0)],
          ['screen', 0.5],
          ['ballscreen', big ? bs * 0.8 : 0],
        ]
      : fm === '4out1in'
      ? [
          ['spot', 2.4],
          ['relocate', 1],
          ['cut', 0.6 + (overplayed ? 1.5 : 0)],
          ['screen', 0.3],
          ['ballscreen', big ? bs * 0.5 : 0],
        ]
      : // 3 abertos 2 dentro: chutadores parados esperando o passe
        [
          ['spot', 3.2],
          ['relocate', 0.6],
          ['cut', 0.15 + (overplayed ? 0.8 : 0)],
        ];
    const total = opts.reduce((s, o) => s + o[1], 0);
    let r = Math.random() * total;
    let action = 'spot';
    for (const [a, w] of opts) {
      r -= w;
      if (r <= 0) {
        action = a;
        break;
      }
    }

    m.t = rand(OFFENSE.motionMin, OFFENSE.motionMax);
    m.action = action;
    m.phase = 0;
    m.mate = null;
    m.holdT = undefined;
    m.cutting = false;
    const home = this.homeList(p);
    if (action === 'spot') {
      if (home) {
        if (!m.slot || !home.includes(m.slot) || !this.slotFree(m.slot, p)) m.slot = this.nearestFree(p, home) || m.slot || home[0];
      } else if (!m.slot || !this.slotFree(m.slot, p)) m.slot = this.nearestFree(p) || m.slot;
    } else if (action === 'relocate') {
      const i = PERIMETER.indexOf(m.slot);
      const neigh = [PERIMETER[i - 1], PERIMETER[i + 1]].filter((n) => n && this.slotFree(n, p));
      m.slot = neigh.length ? neigh[Math.floor(Math.random() * neigh.length)] : this.nearestFree(p) || m.slot;
    } else if (action === 'cut') {
      m.backdoor = overplayed;
      m.t = 2.4;
      m.slot = null;
    } else if (action === 'screen') {
      // bloqueio para um companheiro de perímetro (não o condutor)
      const mates = g.offTeam.filter((o) => o !== p && o !== h && o.role !== 'C' && !this.insideOf(o, fm));
      if (!mates.length) return this.choose(p);
      m.mate = mates[Math.floor(Math.random() * mates.length)];
      m.t = 2.6;
    } else if (action === 'ballscreen') {
      m.t = 3.5;
    } else if (action === 'post') {
      const side = h && h.x < BASKET.x ? 'L' : 'R';
      m.slot = 'block' + side;
      if (!this.slotFree(m.slot, p)) m.slot = 'block' + (side === 'L' ? 'R' : 'L');
      // (3 abertos 2 dentro) o bloco já ocupado pelo outro grandalhão: fica no dunker
      if (fm && !this.slotFree(m.slot, p)) m.slot = this.nearestFree(p, POST_SPOTS) || m.slot;
    }
  }

  // Destino do jogador sem bola neste frame. Retorna { x, y, fast, hold }.
  target(p, dt) {
    const g = this.game;
    const m = p.motion;
    m.t -= dt;
    const h = this.handler();

    // (16-bit) você ataca a cesta: quem está no garrafão não fica parado no seu caminho
    const dr = this.userDrive(p, h, dt);
    if (dr) return dr;

    // Reação à infiltração: perto do condutor que ataca a cesta -> abre para o canto
    if (h && h !== p && distToBasket(h, g.dir) < 100 && Math.hypot(h.x - p.x, h.y - p.y) < 55 && m.action !== 'cut' && this.insideOf(p)) {
      const dk = h.x < BASKET.x ? 'dunkerR' : 'dunkerL';
      if (m.slot !== dk && this.slotFree(dk, p)) m.slot = dk;
      m.action = 'spot';
    } else if (h && h !== p && distToBasket(h, g.dir) < 100 && Math.hypot(h.x - p.x, h.y - p.y) < 55 && m.action !== 'cut') {
      const corner = h.x < BASKET.x ? 'cornerL' : 'cornerR';
      const alt = h.x < BASKET.x ? 'wingL' : 'wingR';
      m.slot = this.slotFree(corner, p) ? corner : this.slotFree(alt, p) ? alt : this.nearestFree(p) || m.slot;
      m.action = 'spot';
    }
    if (m.t <= 0) this.choose(p);

    switch (m.action) {
      case 'cut': {
        if (m.phase === 0) {
          const RIM = g.slot('rim');
          if (Math.hypot(p.x - RIM.x, p.y - RIM.y) < 12 || m.t < 1.0) {
            m.phase = 1;
            m.slot = this.nearestFree(p, p.x < BASKET.x ? ['cornerR', 'wingR', 'slotR'] : ['cornerL', 'wingL', 'slotL']) || this.nearestFree(p);
            m.cutting = false;
          } else {
            m.cutting = true;
            return { ...RIM, fast: true, label: m.backdoor ? 'backdoor' : 'cut' };
          }
        }
        return { ...g.slot(m.slot || 'top'), fast: true };
      }
      case 'screen': {
        const mate = m.mate;
        const md = mate && g.defenderOf(mate);
        if (!md || m.phase > 1) return { ...g.slot(m.slot || this.nearestFree(p, ['elbowL', 'elbowR', 'blockL', 'blockR']) || 'blockR') };
        // fica entre o defensor do companheiro e a cesta (bloqueio "pin-down")
        const spot = { x: md.x + (BASKET.x - md.x) * 0.15, y: md.y + 6 * g.dir };
        const close = Math.hypot(p.x - spot.x, p.y - spot.y) < 7;
        if (close && m.phase === 0) {
          m.phase = 1;
          m.holdT = 1.1;
          p.body.pushable = false;
          // o companheiro sai do bloqueio para outra vaga
          if (mate.motion) {
            mate.motion.action = 'spot';
            mate.motion.slot = this.nearestFree(mate, PERIMETER, mate.motion.slot) || mate.motion.slot;
            mate.motion.t = 2;
            mate.motion.fastT = 1.2;
          }
        }
        if (m.phase === 1) {
          m.holdT -= dt;
          if (m.holdT <= 0) {
            m.phase = 2;
            p.body.pushable = true;
            m.slot = this.nearestFree(p, this.homeList(p) || ['blockL', 'blockR', 'elbowL', 'elbowR', 'dunkerL', 'dunkerR']);
          }
          return { x: p.x, y: p.y, hold: true };
        }
        return spot;
      }
      case 'ballscreen': {
        const hd = h && g.defenderOf(h);
        if (!h || !hd || m.phase > 0) {
          // rola para a cesta depois do bloqueio
          if (m.phase === 1 && m.t > 0.8) return { ...g.toWorld({ x: BASKET.x + (p.x < BASKET.x ? -10 : 10), y: BASKET.y + 22 }), fast: true };
          return { ...g.slot(m.slot || 'blockR') };
        }
        const mid = h.x < BASKET.x ? 1 : -1;
        const spot = { x: hd.x + mid * 10, y: hd.y + 3 * g.dir };
        if (Math.hypot(p.x - spot.x, p.y - spot.y) < 7) {
          p.body.pushable = false;
          m.holdT = (m.holdT ?? 1.4) - dt;
          const used = Math.hypot(h.x - p.x, h.y - p.y) < 20 && (h.x - p.x) * mid > 3;
          if (used || m.holdT <= 0) {
            p.body.pushable = true;
            m.phase = 1;
            m.t = 2.2;
            m.slot = this.nearestFree(p, this.homeList(p) || ['blockL', 'blockR', 'dunkerL', 'dunkerR']);
          }
          return { x: p.x, y: p.y, hold: true };
        }
        return spot;
      }
      default: {
        const fast = m.fastT > 0;
        if (m.fastT > 0) m.fastT -= dt;
        const hl = this.homeList(p);
        if (hl && (!m.slot || !hl.includes(m.slot))) m.slot = this.nearestFree(p, hl) || hl[0];
        return { ...g.slot(m.slot || BASE_SLOTS[p.role]), fast };
      }
    }
  }

  // (16-bit) SUA infiltração com um colega no garrafão (ou no seu caminho):
  //   você ainda longe e ele perto do seu marcador -> bloqueio rápido no marcador e rola para a cesta
  //   senão -> sai do caminho: grandalhão para o dunker do outro lado, os outros para o canto (puxa a marcação)
  userDrive(p, h, dt) {
    const g = this.game;
    const m = p.motion;
    if (g.v64 || !h || h !== g.user || p === h || g.offSide !== 'home' || g.ball.holder !== h) {
      m.drv = null;
      return null;
    }
    const B = g.basket;
    const dh = Math.hypot(h.x - B.x, h.y - B.y);
    if (!m.drv) {
      const v = h.body.velocity;
      const toward = ((B.x - h.x) * v.x + (B.y - h.y) * v.y) / (dh || 1); // velocidade em direção à cesta
      if (!(toward > 50 && dh < 200 && dh > 30)) return null;
      const lane = closestOnSegment(p, h, B);
      const inPaint = Math.hypot(p.x - B.x, p.y - B.y) < 72 || (lane.t > 0.05 && lane.t < 1 && lane.d < 26);
      if (!inPaint) return null;
      const hd = g.defenderOf(h);
      const screen = hd && dh > 105 && hd.distTo(h) < 32 && Math.hypot(p.x - hd.x, p.y - hd.y) < 140;
      m.drv = { kind: screen ? 'screen' : 'clear', t: 1.8, hd, spot: null, side: 0 };
      if (!screen) m.drv.spot = this.clearSpot(p, h);
    }
    const d = m.drv;
    d.t -= dt;
    if (d.t <= 0) {
      m.drv = null;
      m.t = 0.6;
      return null;
    }
    if (d.kind === 'screen') {
      const hd = d.hd;
      // o marcador já ficou para trás (ou você passou do bloqueio): rola para a cesta
      const past = Math.hypot(h.x - B.x, h.y - B.y) < Math.hypot(p.x - B.x, p.y - B.y) - 6;
      if (d.set && (past || d.t < 0.2)) {
        d.kind = 'roll';
        d.t = 1.2;
        d.spot = this.clearSpot(p, h, true);
        return { ...d.spot, fast: true };
      }
      // ao lado do marcador (como no pick and roll), do lado para onde você vai
      const dx = B.x - h.x;
      const dy = B.y - h.y;
      const l = Math.hypot(dx, dy) || 1;
      const px = -dy / l;
      const py = dx / l;
      if (!d.side) {
        const lat = h.body.velocity.x * px + h.body.velocity.y * py;
        // do lado para onde você corta (parado: do lado de onde o colega vem)
        d.side = Math.abs(lat) > 20 ? Math.sign(lat) : (p.x - hd.x) * px + (p.y - hd.y) * py >= 0 ? 1 : -1;
      }
      const spot = { x: hd.x + px * d.side * 10, y: hd.y + py * d.side * 10 + 3 * g.dir };
      if (d.set || Math.hypot(p.x - spot.x, p.y - spot.y) < 9) {
        if (!d.set) {
          g.floatText(p.x, p.y - p.headY - 8, 'BLOQUEIO', 0x6fa0ff);
          d.t = Math.max(d.t, 1.2);
        }
        d.set = true;
        return { x: p.x, y: p.y, hold: true };
      }
      return { ...spot, fast: true };
    }
    return { ...d.spot, fast: true };
  }
  // para onde sair: grandalhão (ou quem rola) -> dunker longe de você; os outros -> canto longe do seu caminho
  clearSpot(p, h, big = false) {
    const g = this.game;
    const B = g.basket;
    const inside = big || p.role === 'C' || p.role === 'PF' || this.insideOf(p);
    const names = inside ? ['dunkerL', 'dunkerR'] : ['cornerL', 'cornerR', 'wingL', 'wingR'];
    let best = null;
    let bs = -Infinity;
    for (const n of names) {
      const sp = g.slot(n);
      const lane = closestOnSegment(sp, h, B).d;
      const sc = Math.min(lane, 60) * 2 - Math.hypot(sp.x - p.x, sp.y - p.y) * 0.5;
      if (sc > bs) {
        bs = sc;
        best = n;
      }
    }
    p.motion.slot = best;
    p.motion.action = 'spot';
    return g.slot(best);
  }

  // Libera bloqueios (usado ao mudar de posse/jogada).
  release(team) {
    for (const p of team) {
      p.body.pushable = true;
      if (p.motion) {
        p.motion.holdT = undefined;
        if (p.motion.action === 'screen' || p.motion.action === 'ballscreen') p.motion.t = 0;
      }
    }
  }
}
