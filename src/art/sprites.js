// =====================================================================
//  SPRITES — toda a arte do jogo é gerada aqui, em código (canvas).
//
//  Para trocar por spritesheets reais depois:
//   1. Carregue os PNGs no BootScene com as MESMAS chaves de textura
//      (ex.: 'p_ondas_0', 'ball', 'court', 'board_top'...).
//   2. Jogadores: 12 frames de 16x30 em linha (FRAME_LAYOUT). O pé fica na
//      última linha; jogadores mais altos simplesmente ocupam mais pixels.
//   3. Remova a chamada correspondente em generateAll().
// =====================================================================
import { WORLD, COURT, MID_Y, BASKET, BASKET_BOTTOM, THREE, PAINT, FT_CIRCLE, RESTRICTED, HEIGHT } from '../config.js';
import { TEAMS, EXTRA_TEAMS } from '../data/teams.js';
import { lookOf } from '../v3d/looks.js';

export const FRAME_W = 16;
export const FRAME_H = 30;

// 0..5 de frente (parado, corrida 1-4, arremesso) · 6..11 de costas (mesma ordem)
export const FRAME_LAYOUT = { idle: 0, run: [1, 2, 3, 4], shoot: 5, perView: 6 };

export const playerTexKey = (teamId, i) => `p_${teamId}_${i}`;
// Pixels extras de altura do sprite a partir da altura em cm.
export const heightPixels = (cm) => Math.max(0, Math.min(HEIGHT.maxPixels, Math.round((cm - HEIGHT.baseCm) / HEIGHT.cmPerPixel)));

const SKINS = ['#f1c27d', '#8d5524', '#c68642', '#e0ac69', '#5c3a1e', '#a86b3c'];
const HAIRS = ['#3b2414', '#111111', '#1a1a1a', '#6b3e1f', '#0d0d0d', '#c9a26b'];
const OUTLINE = '#1a1222';

// Canto superior esquerdo das texturas de cada cesta (o aro fica em x=30, y=44 da textura).
export const HOOPS = {
  top: { x: BASKET.x - 30, y: BASKET.y - 74 },
  bottom: { x: BASKET_BOTTOM.x - 30, y: BASKET_BOTTOM.y - 74 },
};

// ------------------------------------------------------------- helpers
function canvasTexture(scene, key, w, h) {
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const tex = scene.textures.createCanvas(key, w, h);
  const ctx = tex.getContext();
  ctx.imageSmoothingEnabled = false;
  return { tex, ctx };
}

function rectFn(ctx, ox = 0, oy = 0) {
  return (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(ox + x, oy + y, w, h);
  };
}

function ellipsePoints(cx, cy, rx, ry, filter = () => true) {
  const pts = new Map();
  const steps = Math.ceil(Math.max(rx, ry) * 8);
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const s = Math.sin(a);
    if (!filter(s, Math.cos(a))) continue;
    const x = Math.round(cx + Math.cos(a) * rx);
    const y = Math.round(cy + s * ry);
    pts.set(x + ',' + y, [x, y]);
  }
  return [...pts.values()];
}

function fillEllipse(r, cx, cy, rx, ry, c) {
  for (let y = -ry; y <= ry; y++) {
    const w = Math.round(rx * Math.sqrt(1 - (y * y) / (ry * ry)));
    r(cx - w, cy + y, w * 2 + 1, 1, c);
  }
}

function outlineRegion(ctx, x0, y0, w, h, color) {
  const img = ctx.getImageData(x0, y0, w, h);
  const d = img.data;
  const [cr, cg, cb] = hexToRgb(color);
  const opaque = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  const mark = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (opaque(x, y)) continue;
      if (opaque(x - 1, y) || opaque(x + 1, y) || opaque(x, y - 1) || opaque(x, y + 1)) mark.push(x, y);
    }
  }
  for (let i = 0; i < mark.length; i += 2) {
    const k = (mark[i + 1] * w + mark[i]) * 4;
    d[k] = cr; d[k + 1] = cg; d[k + 2] = cb; d[k + 3] = 255;
  }
  ctx.putImageData(img, x0, y0);
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ------------------------------------------------------------- capacetes (loja)
// h = { kind, a: cor principal, b: detalhe, v: viseira/grade } · a/b = 'time' usa as cores do uniforme
function drawHelmet(r, pal, b, back, skin) {
  const h = pal.helmet;
  const A = h.a === 'time' ? pal.jersey : h.a;
  const B = h.b === 'time' ? pal.trim : h.b;
  const V = h.v;
  const y = (n) => n + b;
  switch (h.kind) {
    case 'obra': // capacete de obra / bombeiro: casco + aba larga
    case 'bombeiro':
      r(6, y(1), 4, 1, A);
      r(5, y(2), 6, 2, A);
      r(h.kind === 'bombeiro' ? 3 : 4, y(4), h.kind === 'bombeiro' ? 10 : 8, 1, A);
      r(7, y(1), 2, 3, B);
      if (h.kind === 'bombeiro' && !back) r(7, y(2), 2, 2, V);
      break;
    case 'americano': // casco com listra e grade na frente
      r(6, y(1), 4, 1, A);
      r(4, y(2), 8, 3, A);
      if (back) r(4, y(5), 8, 3, A);
      else {
        r(4, y(5), 1, 3, A);
        r(11, y(5), 1, 3, A);
        r(5, y(7), 6, 1, V);
        r(5, y(5), 1, 3, V);
        r(10, y(5), 1, 3, V);
        r(7, y(8), 2, 1, V);
      }
      r(7, y(1), 2, 4, B);
      break;
    case 'f1': // fechado, viseira escura
      r(6, y(1), 4, 1, A);
      r(4, y(2), 8, 7, A);
      r(4, y(3), 8, 1, B);
      if (!back) r(5, y(5), 6, 2, V);
      break;
    case 'cavaleiro': // fechado prateado, fenda dos olhos e penacho
      r(7, y(0), 2, 2, B);
      r(5, y(1), 6, 1, A);
      r(4, y(2), 8, 7, A);
      if (!back) {
        r(5, y(6), 6, 1, V);
        r(7, y(7), 2, 2, V);
      }
      break;
    case 'viking': // casco de metal com chifres
      r(6, y(1), 4, 1, A);
      r(5, y(2), 6, 2, A);
      r(5, y(4), 6, 1, B);
      r(3, y(0), 1, 2, V);
      r(4, y(2), 1, 2, V);
      r(12, y(0), 1, 2, V);
      r(11, y(2), 1, 2, V);
      break;
    case 'astronauta': // bolha branca com viseira dourada
      r(5, y(0), 6, 1, A);
      r(4, y(1), 8, 1, A);
      r(3, y(2), 10, 7, A);
      r(4, y(9), 8, 1, A);
      if (!back) r(5, y(3), 6, 4, V);
      r(5, y(8), 6, 1, B);
      break;
    // ---- capacetes das fantasias
    case 'pirata': // chapéu de três pontas com caveira
      r(5, y(0), 6, 2, A);
      r(3, y(2), 10, 1, A);
      r(4, y(3), 8, 1, A);
      if (!back) r(7, y(1), 2, 1, B);
      break;
    case 'romano': // elmo de gladiador com crista
      r(6, y(1), 4, 1, A);
      r(5, y(2), 6, 3, A);
      r(5, y(5), 1, 3, A);
      r(10, y(5), 1, 3, A);
      if (back) r(5, y(5), 6, 3, A);
      r(6, y(-1), 4, 2, B);
      break;
    case 'kabuto': // samurai: abas e chifre dourado
      r(5, y(1), 6, 1, A);
      r(4, y(2), 8, 3, A);
      r(3, y(4), 1, 3, A);
      r(12, y(4), 1, 3, A);
      r(6, y(0), 1, 1, B);
      r(9, y(0), 1, 1, B);
      r(5, y(-1), 1, 1, B);
      r(10, y(-1), 1, 1, B);
      if (!back) r(7, y(1), 2, 1, B);
      break;
    case 'ninja': // capuz que só mostra os olhos
      r(6, y(2), 4, 1, A);
      r(5, y(3), 6, 6, A);
      r(7, y(9), 2, 1, A);
      if (!back) {
        r(5, y(6), 6, 1, skin);
        r(6, y(6), 1, 1, '#1a1222');
        r(9, y(6), 1, 1, '#1a1222');
      } else r(11, y(4), 1, 2, B || A);
      break;
    case 'hoquei': // casco com grade
      r(6, y(1), 4, 1, A);
      r(4, y(2), 8, 3, A);
      if (back) r(4, y(5), 8, 3, A);
      else {
        r(5, y(5), 6, 1, V);
        r(5, y(8), 6, 1, V);
        r(5, y(5), 1, 4, V);
        r(10, y(5), 1, 4, V);
        r(7, y(5), 2, 4, V);
      }
      break;
    case 'bone': // boné de beisebol
      r(6, y(1), 4, 1, A);
      r(5, y(2), 6, 2, A);
      if (!back) r(5, y(4), 7, 1, B);
      else r(7, y(3), 2, 1, B);
      break;
    case 'moto': // fechado, viseira grande
      r(6, y(1), 4, 1, A);
      r(4, y(2), 8, 7, A);
      r(4, y(2), 8, 1, B);
      if (!back) r(5, y(4), 6, 3, V);
      break;
    // ---- máscaras dos heróis (v = olhos)
    case 'mascara': // cabeça toda coberta
      r(6, y(2), 4, 1, A);
      r(5, y(3), 6, 6, A);
      r(7, y(9), 2, 1, A);
      if (h.ears) {
        r(5, y(1), 1, 2, A);
        r(10, y(1), 1, 2, A);
      }
      if (h.antennas) {
        r(5, y(0), 1, 2, B);
        r(10, y(0), 1, 2, B);
      }
      if (!back) {
        if (h.patch) {
          r(5, y(5), 2, 2, B);
          r(9, y(5), 2, 2, B);
          r(6, y(5), 1, 1, V);
          r(9, y(5), 1, 1, V);
        } else if (h.big) {
          r(5, y(5), 2, 2, V);
          r(9, y(5), 2, 2, V);
        } else {
          r(6, y(6), 1, 1, V);
          r(9, y(6), 1, 1, V);
        }
        if (h.plate) {
          r(6, y(4), 4, 4, B);
          r(6, y(5), 1, 1, V);
          r(9, y(5), 1, 1, V);
        }
      }
      break;
    case 'capuz': // máscara até o nariz (boca e queixo de fora)
      r(6, y(1), 4, 1, A);
      if (back) r(5, y(2), 6, 7, A);
      else {
        r(5, y(2), 6, 5, A);
        r(6, y(6), 1, 1, V);
        r(9, y(6), 1, 1, V);
        if (h.letter) r(7, y(3), 2, 1, B);
      }
      if (h.ears) {
        r(5, y(0), 1, 2, A);
        r(10, y(0), 1, 2, A);
      }
      if (h.wings) {
        r(4, y(3), 1, 2, B);
        r(11, y(3), 1, 2, B);
      }
      if (h.points) {
        r(4, y(1), 1, 3, B);
        r(11, y(1), 1, 3, B);
      }
      break;
    case 'domino': // máscara só nos olhos
      r(5, y(6), 6, 1, A);
      if (!back) {
        r(6, y(6), 1, 1, V);
        r(9, y(6), 1, 1, V);
      }
      break;
    case 'tiara':
      r(5, y(3), 6, 1, A);
      if (!back) r(7, y(3), 2, 1, B);
      break;
    case 'thor': // capacete alado
      r(6, y(1), 4, 1, A);
      r(5, y(2), 6, 2, A);
      r(4, y(1), 1, 2, B);
      r(11, y(1), 1, 2, B);
      r(3, y(0), 1, 1, B);
      r(12, y(0), 1, 1, B);
      break;
    case 'visor': // ciclope: tiara de cabelo de fora e viseira nos olhos
      r(6, y(1), 4, 1, A);
      r(5, y(2), 6, 2, A);
      r(5, y(6), 6, 1, back ? A : V);
      break;
    default:
      break;
  }
}

// ------------------------------------------------------------- jogadores
const POSES = [
  { bob: 0, lLift: 0, rLift: 0, lArm: 0, rArm: 0 },  // parado
  { bob: 0, lLift: 2, rLift: 0, lArm: 1, rArm: -1 }, // corrida 1
  { bob: -1, lLift: 0, rLift: 0, lArm: 0, rArm: 0 }, // corrida 2
  { bob: 0, lLift: 0, rLift: 2, lArm: -1, rArm: 1 }, // corrida 3
  { bob: -1, lLift: 0, rLift: 0, lArm: 0, rArm: 0 }, // corrida 4
  { bob: -2, lLift: 1, rLift: 1, armsUp: true },     // arremesso
];

// símbolos do peito das fantasias (4x3 pixels; x = cor, y = cor 2)
const CHEST = {
  spider: ['x..x', '.xx.', 'x..x'],
  bat: ['x..x', 'xxxx', '.xx.'],
  reactor: ['.xx.', '.xx.', '....'],
  S: ['yxxx', 'yxxy', 'xxxy'],
  star: ['.xx.', 'xxxx', 'x..x'],
  cross: ['.xx.', 'xxxx', '.xx.'],
  eagle: ['x..x', '.xx.', '....'],
  bolt: ['yyxy', 'yxyy', 'xyyy'],
  lantern: ['.xx.', 'x..x', '.xx.'],
  necklace: ['x..x', '.xx.', '....'],
  dot: ['....', '.xx.', '.xx.'],
  discs: ['x..x', '....', 'x..x'],
  amulet: ['....', '.xx.', '....'],
  panel: ['....', 'xy..', '....'],
  zip: ['.x..', '.x..', '.x..'],
  X: ['x..x', '.xx.', 'x..x'],
};

// hp = pixels extras de altura (0..5): metade vai para o tronco, metade para as pernas.
// pal.fant (loja: FANTASIA) = { skin, hair, longHair, mouth, arms, gloves, legs, noSocks, pads, cape, belt,
//   stripes, stripeRows, pin, vest, chest, chestC, chestC2, skirt, skirtB, armStripe, claws, backpack, swords, noNeck, number }
function drawPlayerFrame(ctx, ox, pal, skin0, hair0, view, pose, hp) {
  const r = rectFn(ctx, ox, 0);
  const f = pal.fant || null;
  const F = f || {};
  const skin = F.skin || skin0;
  const hair = F.hair || hair0;
  const ht = Math.floor(hp / 2);
  const S = FRAME_H - 24 - hp; // deslocamento do topo
  const b = pose.bob + S;
  const back = view === 'up';

  // Cabeça
  r(6, 2 + b, 4, 1, hair);
  r(5, 3 + b, 6, 1, hair);
  if (back) {
    r(5, 4 + b, 6, 4, hair);
    r(6, 8 + b, 4, 1, skin);
  } else {
    r(5, 4 + b, 6, 4, skin);
    r(6, 8 + b, 4, 1, skin);
    r(5, 4 + b, 1, 1, hair);
    r(10, 4 + b, 1, 1, hair);
    r(6, 6 + b, 1, 1, OUTLINE);
    r(9, 6 + b, 1, 1, OUTLINE);
    if (F.longHair) {
      r(4, 4 + b, 1, 5, hair);
      r(11, 4 + b, 1, 5, hair);
    }
    if (F.mouth) r(6, 7 + b, 4, 1, F.mouth);
  }
  r(7, 9 + b, 2, 1, skin);
  // (loja) faixa na cabeça / capacete / máscara
  if (pal.band && !pal.helmet && !F.gloves) for (let k = 0; k < 6; k++) r(5 + k, 4 + b, 1, 1, pal.band2 && k % 2 ? pal.band2 : pal.band);
  if (pal.helmet) drawHelmet(r, pal, b, back, skin);

  // Camisa (mais comprida nos altos)
  const wide = hp >= 4 ? 1 : 0; // grandalhões têm ombros mais largos
  r(5 - wide, 10 + b, 6 + wide * 2, 6 + ht, pal.jersey);
  r(4 - wide, 11 + b, 8 + wide * 2, 5 + ht, pal.jersey);
  r(10, 11 + b, 2 + wide, 5 + ht, pal.dark);
  const number = !f || F.number;
  if (back) {
    if (F.vest) r(4 - wide, 11 + b, 8 + wide * 2, 5 + ht, F.vest);
    if (number) r(7, 11 + b, 2, 3, pal.trim);
    if (F.longHair) r(5, 8 + b, 6, 3, hair);
  } else {
    if (!F.noNeck) {
      r(6, 10 + b, 1, 1, pal.trim);
      r(9, 10 + b, 1, 1, pal.trim);
      r(7, 10 + b, 2, 1, skin);
    }
    if (number) r(7, 12 + b, 2, 2, pal.trim);
  }
  if (f) {
    if (F.stripes) for (const k of F.stripeRows || [0, 2, 4]) if (k <= 4 + ht) r(4 - wide, 11 + b + k, 8 + wide * 2, 1, F.stripes);
    if (F.pin) {
      r(6, 10 + b, 1, 6 + ht, F.pin);
      r(9, 10 + b, 1, 6 + ht, F.pin);
    }
    if (F.vest && !back) {
      r(4 - wide, 11 + b, 2, 5 + ht, F.vest);
      r(10, 11 + b, 2 + wide, 5 + ht, F.vest);
    }
    if (F.chest && !back) {
      const pat = CHEST[F.chest] || [];
      pat.forEach((row, yy) => [...row].forEach((ch, xx) => {
        if (ch === 'x') r(6 + xx, 11 + b + yy, 1, 1, F.chestC || pal.trim);
        else if (ch === 'y') r(6 + xx, 11 + b + yy, 1, 1, F.chestC2 || pal.jersey);
      }));
    }
    if (F.belt) r(4 - wide, 15 + b + ht, 8 + wide * 2, 1, F.belt);
    if (F.cape && !back) {
      r(4 - wide, 10 + b, 1, 1, F.cape);
      r(11 + wide, 10 + b, 1, 1, F.cape);
    }
  }

  // Braços (mangas e luvas das fantasias)
  const armC = F.arms || skin;
  const hand = F.gloves || armC;
  if (pose.armsUp) {
    r(3 - wide, Math.max(0, 3 + b), 1, 8, armC);
    r(12 + wide, Math.max(0, 3 + b), 1, 8, armC);
    r(4 - wide, Math.max(0, 2 + b), 1, 2, hand);
    r(11 + wide, Math.max(0, 2 + b), 1, 2, hand);
  } else {
    r(3 - wide, 11 + b + pose.lArm, 1, 4 + ht, armC);
    r(12 + wide, 11 + b + pose.rArm, 1, 4 + ht, armC);
    r(3 - wide, 15 + b + ht + pose.lArm, 1, 1, hand);
    r(12 + wide, 15 + b + ht + pose.rArm, 1, 1, hand);
    if (F.armStripe) {
      r(3 - wide, 13 + b + pose.lArm, 1, 1, F.armStripe);
      r(12 + wide, 13 + b + pose.rArm, 1, 1, F.armStripe);
    }
    if (F.claws) {
      r(3 - wide, 16 + b + ht + pose.lArm, 1, 2, F.claws);
      r(12 + wide, 16 + b + ht + pose.rArm, 1, 2, F.claws);
    }
    // (loja) munhequeiras
    if (pal.band && !F.gloves) {
      r(3 - wide, 14 + b + ht + pose.lArm, 1, 1, pal.band);
      r(12 + wide, 14 + b + ht + pose.rArm, 1, 1, pal.band);
    }
  }
  if (F.pads) r(3 - wide, 10 + b, 10 + wide * 2, 2, F.pads);

  // Short
  const sy = 16 + b + ht;
  r(4, sy, 8, 3, pal.shorts);
  if (!f) {
    r(4, sy, 1, 3, pal.trim);
    r(11, sy, 1, 3, pal.trim);
  }
  ctx.clearRect(ox + 7, sy + 2, 2, 1);

  // Pernas, meias, tênis (pé sempre na última linha)
  const legC = F.legs || skin;
  const sock = F.legs || (F.noSocks ? skin : '#f4f4f4');
  const leg = (x, lift) => {
    const top = sy + 3;
    const foot = FRAME_H - 2 - lift;
    r(x, top, 2, Math.max(1, foot - top), legC);
    r(x, foot - 1, 2, 1, sock);
    r(x === 5 ? 4 : 9, foot, 3, 2, pal.shoes);
    if (pal.shoes2) r(x === 5 ? 4 : 9, foot + 1, 3, 1, pal.shoes2);
  };
  leg(5, pose.lLift);
  leg(9, pose.rLift);

  if (!f) return;
  // saiote (gladiador, samurai, mulher-maravilha) por cima do short
  if (F.skirt) {
    r(4, sy, 8, 4, F.skirt);
    if (F.skirtB) for (let k = 1; k < 8; k += 2) r(4 + k, sy + 1, 1, 3, F.skirtB);
  }
  if (back) {
    if (F.backpack) {
      r(5, 11 + b, 6, 4, F.backpack);
      r(6, 12 + b, 1, 1, '#e0302a');
      r(9, 12 + b, 1, 1, '#2a62e0');
    }
    if (F.swords) {
      for (let k = 0; k < 6; k++) {
        r(5 + k, 10 + b + k, 1, 1, F.swords);
        r(10 - k, 10 + b + k, 1, 1, F.swords);
      }
      r(4, 9 + b, 1, 1, '#151515');
      r(11, 9 + b, 1, 1, '#151515');
    }
    if (F.cape) {
      r(4, 10 + b, 8, sy + 3 - (10 + b), F.cape);
      r(3, sy + 1, 10, 3, F.cape);
    }
  }
}

// Gera a spritesheet + animações de um jogador (cores do time, altura, pele, cabelo).
// name: jogador real -> pele e cabelo de verdade (tabela src/v3d/looks.js); careca = sem cabelo
export function generatePlayerTexture(scene, key, colors, cm, skinIdx, hairIdx, name = null) {
  const real = name ? lookOf(name) : null;
  const skin = real ? real.skin : SKINS[skinIdx % SKINS.length];
  const hair = real ? (real.hairStyle === 'bald' ? skin : real.hairColor) : HAIRS[hairIdx % HAIRS.length];
  const hp = heightPixels(cm);
  const { tex, ctx } = canvasTexture(scene, key, FRAME_W * 12, FRAME_H);
  ['down', 'up'].forEach((view, v) => {
    POSES.forEach((pose, p) => {
      const ox = (v * 6 + p) * FRAME_W;
      drawPlayerFrame(ctx, ox, colors, skin, hair, view, pose, hp);
      outlineRegion(ctx, ox, 0, FRAME_W, FRAME_H, OUTLINE);
    });
  });
  tex.refresh();
  for (let f = 0; f < 12; f++) tex.add(f, 0, f * FRAME_W, 0, FRAME_W, FRAME_H);
  ['down', 'up'].forEach((view, v) => {
    const base = v * FRAME_LAYOUT.perView;
    const animKey = `${key}-run-${view}`;
    if (scene.anims.exists(animKey)) scene.anims.remove(animKey);
    scene.anims.create({ key: animKey, frames: FRAME_LAYOUT.run.map((f) => ({ key, frame: base + f })), frameRate: 10, repeat: -1 });
  });
  return key;
}

// Textura de uma lenda vestindo o uniforme de um time (gerada sob demanda).
export function legendTexKey(scene, legend, team) {
  const key = `lg_${legend.id}_${team.id}`;
  if (!scene.textures.exists(key)) {
    // sem pele/cabelo definidos (condutores vindos de um elenco): sorteio fixo pelo nome, nunca sem rosto
    const h = [...String(legend.name || legend.id)].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
    generatePlayerTexture(scene, key, team.colors, legend.cm, Number.isFinite(legend.skin) ? legend.skin : h % 6, Number.isFinite(legend.hair) ? legend.hair : (h >> 3) % 6, legend.name);
  }
  return key;
}

function generatePlayers(scene) {
  [...TEAMS, ...EXTRA_TEAMS].forEach((team, ti) => {
    team.players.forEach((pl, i) => {
      generatePlayerTexture(scene, playerTexKey(team.id, i), team.colors, pl.cm, i * 3 + ti * 2, i + ti * 3, pl.name);
    });
  });
}

// ------------------------------------------------------------- pequenos sprites
// Bola (7x7). pal: { a, b, edge, seam, shine } — skins da loja trocam as cores.
export const BALL_PAL = { a: '#ec7a2c', b: '#c0561c', edge: '#7a3410', seam: '#6b2a0c', shine: '#ffb070' };
export function generateBallTex(scene, key, pal = BALL_PAL) {
  const { tex, ctx } = canvasTexture(scene, key, 7, 7);
  const r = rectFn(ctx);
  for (let y = 0; y < 7; y++) {
    for (let x = 0; x < 7; x++) {
      const d = (x - 3) ** 2 + (y - 3) ** 2;
      if (d > 10) continue;
      let c = x + y > 7 ? pal.b : pal.a;
      if (d > 7) c = pal.edge;
      r(x, y, 1, 1, c);
    }
  }
  r(3, 1, 1, 5, pal.seam);
  r(1, 3, 5, 1, pal.seam);
  r(2, 1, 1, 1, pal.shine);
  tex.refresh();
  return key;
}

function generateSmall(scene) {
  {
    generateBallTex(scene, 'ball');
  }
  {
    const { tex, ctx } = canvasTexture(scene, 'ball_shadow', 7, 3);
    const r = rectFn(ctx);
    r(1, 0, 5, 3, 'rgba(0,0,0,0.38)');
    r(0, 1, 7, 1, 'rgba(0,0,0,0.38)');
    tex.refresh();
  }
  {
    const { tex, ctx } = canvasTexture(scene, 'shadow', 14, 5);
    fillEllipse(rectFn(ctx), 7, 2, 6, 2, 'rgba(0,0,0,0.33)');
    tex.refresh();
  }
  {
    const { tex, ctx } = canvasTexture(scene, 'ring', 18, 8);
    const r = rectFn(ctx);
    for (const [x, y] of ellipsePoints(9, 4, 8, 3)) r(x, y, 1, 1, '#ffe14d');
    for (const [x, y] of ellipsePoints(9, 4, 7, 2, (s) => s > 0)) r(x, y, 1, 1, '#c9a51c');
    tex.refresh();
  }
  {
    const { tex, ctx } = canvasTexture(scene, 'target', 9, 7);
    const r = rectFn(ctx);
    r(1, 1, 7, 1, '#ffffff');
    r(2, 2, 5, 1, '#ffffff');
    r(3, 3, 3, 1, '#ffffff');
    r(4, 4, 1, 1, '#ffffff');
    outlineRegion(ctx, 0, 0, 9, 7, OUTLINE);
    tex.refresh();
  }
  {
    const { tex, ctx } = canvasTexture(scene, 'dot', 7, 7);
    const r = rectFn(ctx);
    r(3, 1, 1, 5, '#ffffff');
    r(2, 2, 3, 3, '#ffffff');
    r(1, 3, 5, 1, '#ffffff');
    outlineRegion(ctx, 0, 0, 7, 7, OUTLINE);
    tex.refresh();
  }
  // Ícone de passe (quadradinho com borda) — o número vai por cima
  {
    const { tex, ctx } = canvasTexture(scene, 'icon', 11, 11);
    const r = rectFn(ctx);
    r(1, 1, 9, 9, '#1a1222');
    r(2, 2, 7, 7, '#ffffff');
    tex.refresh();
  }
  {
    const { tex, ctx } = canvasTexture(scene, 'px', 1, 1);
    rectFn(ctx)(0, 0, 1, 1, '#ffffff');
    tex.refresh();
  }
}

// ------------------------------------------------------------- quadra inteira
// pal (skins da loja): { woods: [4 cores], grain, paint, paintLine, apron, line }
function generateCourt(scene) {
  generateCourtTex(scene, 'court');
}
// ------------------------------------------------------------- quadras ESPECIAIS (Barcelona 92 do modo DREAM TEAM e as da loja)
// letras 3x5 para as escritas da quadra
const GLYPH = {
  A: ['010', '101', '111', '101', '101'], B: ['110', '101', '110', '101', '110'], C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'], E: ['111', '100', '110', '100', '111'], F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'], H: ['101', '101', '111', '101', '101'], I: ['111', '010', '010', '010', '111'],
  J: ['001', '001', '001', '101', '010'], K: ['101', '101', '110', '101', '101'], L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'], N: ['111', '101', '101', '101', '101'], O: ['111', '101', '101', '101', '111'],
  P: ['110', '101', '110', '100', '100'], Q: ['111', '101', '101', '111', '001'], R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'], T: ['111', '010', '010', '010', '010'], U: ['101', '101', '101', '101', '111'],
  V: ['101', '101', '101', '101', '010'], W: ['101', '101', '111', '111', '101'], X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'], Z: ['111', '001', '010', '100', '111'],
  0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '011', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'],
  6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'],
  9: ['111', '101', '111', '001', '111'], '-': ['000', '000', '111', '000', '000'], ' ': ['000', '000', '000', '000', '000'],
};
function pixText(r, str, cx, y, k, c, shadow = null) {
  const w = str.length * 4 * k - k;
  let x = Math.round(cx - w / 2);
  for (const ch of str) {
    const g = GLYPH[ch] || GLYPH[' '];
    g.forEach((row, yy) => [...row].forEach((bit, xx) => {
      if (bit !== '1') return;
      if (shadow) r(x + xx * k + 1, y + yy * k + 1, k, k, shadow);
      r(x + xx * k, y + yy * k, k, k, c);
    }));
    x += 4 * k;
  }
}
const STAR = ['00100', '01110', '11111', '01110', '01010'];
const star = (r, x, y, c) => STAR.forEach((row, yy) => [...row].forEach((bit, xx) => bit === '1' && r(x + xx, y + yy, 1, 1, c)));
// estrela grande (emblema do meio)
function bigStar(r, cx, cy, R, c, edge) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? R * 0.42 : R;
    pts.push([cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr * 0.78]);
  }
  const inside = (x, y) => {
    let o = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i];
      const [xj, yj] = pts[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) o = !o;
    }
    return o;
  };
  for (let y = Math.floor(cy - R); y <= cy + R; y++) {
    for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      if (!inside(x + 0.5, y + 0.5)) continue;
      const border = !inside(x - 0.5, y + 0.5) || !inside(x + 1.5, y + 0.5) || !inside(x + 0.5, y - 0.5) || !inside(x + 0.5, y + 1.5);
      r(x, y, 1, 1, border && edge ? edge : c);
    }
  }
}

// d = { top, bottom, left, right: escritas · emblem: 'rings' | 'star' · frame, stripe, starC, center,
//       topC, bottomC, leftC, rightC, shadow }
function drawSpecial(r, P) {
  const d = P.deco;
  const SX = 24;
  const SY = 18;
  const SH = d.shadow || '#0a1230';
  // moldura em volta da quadra
  r(COURT.left - 2, COURT.top - 2, COURT.right - COURT.left + 4, 1, d.frame);
  r(COURT.left - 2, COURT.bottom + 1, COURT.right - COURT.left + 4, 1, d.frame);
  r(COURT.left - 2, COURT.top - 2, 1, COURT.bottom - COURT.top + 4, d.frame);
  r(COURT.right + 1, COURT.top - 2, 1, COURT.bottom - COURT.top + 4, d.frame);
  // faixas nas bordas + estrelas nas laterais
  for (const x of [COURT.left - SX, COURT.right + SX - 3]) {
    r(x, COURT.top - SY, 3, COURT.bottom - COURT.top + 2 * SY, d.stripe);
    r(x + (x < COURT.left ? 3 : -1), COURT.top - SY, 1, COURT.bottom - COURT.top + 2 * SY, d.stripe2 || '#ffffff');
  }
  for (let y = COURT.top + 6; y < COURT.bottom - 6; y += 26) {
    star(r, COURT.left - 15, y, d.starC || '#ffffff');
    star(r, COURT.right + 10, y, d.starC || '#ffffff');
  }
  // escritas nos fundos
  r(COURT.left - SX, COURT.top - SY, COURT.right - COURT.left + 2 * SX, 2, d.stripe);
  r(COURT.left - SX, COURT.bottom + SY - 2, COURT.right - COURT.left + 2 * SX, 2, d.stripe);
  pixText(r, d.top, BASKET.x, COURT.top - 14, 2, d.topC || '#ffffff', SH);
  pixText(r, d.bottom, BASKET.x, COURT.bottom + 4, 2, d.bottomC || d.frame, SH);
  const sw = Math.max(d.top.length, d.bottom.length) * 4 + 10;
  for (const cx of [BASKET.x - sw - 3, BASKET.x + sw - 2]) {
    star(r, cx, COURT.top - 12, d.frame);
    star(r, cx, COURT.bottom + 6, d.starC || '#ffffff');
  }
  // garrafão: faixa por dentro (nas duas metades)
  const ph = PAINT.bottom - PAINT.top;
  for (const top of [PAINT.top, 2 * MID_Y - PAINT.bottom + 1]) {
    r(PAINT.left + 1, top, 2, ph, d.stripe);
    r(PAINT.right - 3, top, 2, ph, d.stripe);
    r(PAINT.left + 1, top === PAINT.top ? PAINT.bottom - 2 : top, PAINT.right - PAINT.left - 2, 2, d.stripe);
  }
  // meio da quadra: escritas dos lados e o emblema no círculo central
  if (d.left) pixText(r, d.left, BASKET.x - 96, MID_Y - 7, d.left.length > 3 ? 2 : 3, d.leftC || P.paint, '#ffffff');
  if (d.right) pixText(r, d.right, BASKET.x + 96, MID_Y - 7, d.right.length > 3 ? 2 : 3, d.rightC || d.stripe, '#ffffff');
  fillEllipse(r, BASKET.x, MID_Y, FT_CIRCLE.rx - 1, FT_CIRCLE.ry - 1, d.center || '#f6eedc');
  if (d.emblem === 'star') bigStar(r, BASKET.x, MID_Y, 22, d.frame, d.stripe);
  else {
    const ring = (dx, dy, c) => {
      for (const [rx, ry] of [[10, 8], [9, 7]]) for (const [x, y] of ellipsePoints(BASKET.x + dx, MID_Y + dy, rx, ry)) r(x, y, 1, 1, c);
    };
    ring(-22, -4, '#2a62e0');
    ring(0, -4, '#151515');
    ring(22, -4, '#c8102e');
    ring(-11, 4, '#f2c418');
    ring(11, 4, '#1f9a4a');
  }
  for (const [x, y] of ellipsePoints(BASKET.x, MID_Y, FT_CIRCLE.rx, FT_CIRCLE.ry)) r(x, y, 1, 1, d.frame);
}

const LIGHT = ['#e6bd7c', '#dfb472', '#ebc688', '#e2b876'];
const USA_CROWD = ['#c8102e', '#ffffff', '#1c2f6e', '#f1c27d', '#8d5524', '#c8102e', '#ffffff', '#2a62e0', '#e8b923'];
const sp = (paint, paintLine, apron, crowd, deco, woods = LIGHT, grain = '#c99a5a') => ({ woods, grain, paint, paintLine, apron, line: '#ffffff', crowd, deco });
// Barcelona 92: a quadra do modo DREAM TEAM (também vendida na loja)
export const BARCELONA_PAL = sp('#1c2f6e', '#22387e', '#132150', USA_CROWD,
  { top: 'BARCELONA 92', bottom: 'DREAM TEAM', left: 'USA', right: '92', emblem: 'rings', frame: '#e8b923', stripe: '#c8102e', leftC: '#1c2f6e', rightC: '#c8102e' });
// as outras especiais da loja
export const SPECIAL_COURTS = {
  allstar: sp('#151a3a', '#1c2248', '#0a0d20', ['#e8b923', '#ffffff', '#2a62e0', '#c8102e', '#f1c27d', '#8d5524', '#fff2b0'],
    { top: 'ALL STAR', bottom: 'JOGO DAS ESTRELAS', left: 'LESTE', right: 'OESTE', emblem: 'star', frame: '#e8b923', stripe: '#2a62e0', leftC: '#2a62e0', rightC: '#c8102e', center: '#151a3a', bottomC: '#e8b923' }),
  showtime: sp('#552583', '#5f2c90', '#3a1a5a', ['#552583', '#fdb927', '#ffffff', '#f1c27d', '#8d5524', '#7a3ab0'],
    { top: 'SHOWTIME', bottom: 'HOLLYWOOD', left: 'SHOW', right: 'TIME', emblem: 'star', frame: '#fdb927', stripe: '#fdb927', stripe2: '#552583', leftC: '#552583', rightC: '#552583', center: '#552583', starC: '#fdb927' }),
  atlanta96: sp('#1f6b3a', '#237843', '#123d22', ['#1f6b3a', '#e8b923', '#ffffff', '#c8102e', '#f1c27d', '#8d5524'],
    { top: 'ATLANTA 96', bottom: 'DREAM TEAM III', left: 'USA', right: '96', emblem: 'rings', frame: '#e8b923', stripe: '#e8b923', leftC: '#1f6b3a', rightC: '#c8102e' }),
  pequim08: sp('#a8231c', '#b52a22', '#6a1410', ['#c8102e', '#e8b923', '#ffffff', '#f1c27d', '#8d5524', '#a8231c'],
    { top: 'PEQUIM 2008', bottom: 'REDEEM TEAM', left: 'USA', right: '08', emblem: 'rings', frame: '#e8b923', stripe: '#e8b923', stripe2: '#a8231c', leftC: '#1c2f6e', rightC: '#a8231c', shadow: '#3a0a08' }),
  rio16: sp('#1f9a4a', '#22a852', '#0f5a2a', ['#1f9a4a', '#f2c418', '#1f4fb0', '#ffffff', '#f1c27d', '#8d5524'],
    { top: 'RIO 2016', bottom: 'BRASIL', left: 'BRA', right: '16', emblem: 'rings', frame: '#f2c418', stripe: '#f2c418', stripe2: '#1f4fb0', leftC: '#1f9a4a', rightC: '#1f4fb0', topC: '#f2c418', bottomC: '#f2c418', shadow: '#06301a' }),
  toquio20: sp('#2a3a8a', '#31449a', '#1a2560', ['#c8102e', '#ffffff', '#2a3a8a', '#f1c27d', '#8d5524', '#ff7bc8'],
    { top: 'TOQUIO 2020', bottom: 'TOQUIO', left: 'JPN', right: '20', emblem: 'rings', frame: '#ffffff', stripe: '#c8102e', leftC: '#c8102e', rightC: '#2a3a8a', bottomC: '#ff7bc8' }),
  paris24: sp('#1c2f6e', '#22387e', '#0e1a45', ['#1c2f6e', '#ffffff', '#c8102e', '#e8b923', '#f1c27d', '#8d5524'],
    { top: 'PARIS 2024', bottom: 'PARIS', left: 'FRA', right: '24', emblem: 'rings', frame: '#e8b923', stripe: '#c8102e', stripe2: '#ffffff', leftC: '#1c2f6e', rightC: '#c8102e' }),
};

export function generateCourtTex(scene, key, pal = null) {
  const P = pal || { woods: ['#c98a4c', '#c08043', '#d19459', '#c58648'], grain: '#a76a35', paint: '#3355a8', paintLine: '#2c4b96', apron: '#7a2f2a', line: '#f3efe6' };
  const { tex, ctx } = canvasTexture(scene, key, WORLD.W, WORLD.H);
  const r = rectFn(ctx);
  const rand = rng(1234);
  const LINE = P.line;

  r(0, 0, WORLD.W, WORLD.H, '#1d1a2b');
  const crowd = P.crowd || ['#e0392f', '#2f6fe4', '#f1c27d', '#8d5524', '#ffd23f', '#c68642', '#ffffff', '#5c3a1e'];
  const drawCrowd = (x0, y0, x1, y1) => {
    for (let y = y0; y < y1; y += 5) {
      for (let x = x0 + ((y / 5) % 2) * 2; x < x1; x += 4) {
        if (rand() < 0.15) continue;
        r(x, y, 2, 2, crowd[Math.floor(rand() * crowd.length)]);
        r(x, y + 2, 2, 2, rand() < 0.5 ? '#2b2740' : '#3a3352');
      }
    }
  };
  // laterais mais largas: faixa fora das linhas onde os jogadores repõem a bola
  const SX = 24;
  const SY = 18;
  drawCrowd(0, 0, WORLD.W, COURT.top - SY - 2);
  drawCrowd(0, COURT.bottom + SY + 2, WORLD.W, WORLD.H);
  drawCrowd(0, COURT.top - SY - 2, COURT.left - SX - 2, COURT.bottom + SY + 2);
  drawCrowd(COURT.right + SX + 2, COURT.top - SY - 2, WORLD.W, COURT.bottom + SY + 2);

  r(COURT.left - SX, COURT.top - SY, COURT.right - COURT.left + 2 * SX, COURT.bottom - COURT.top + 2 * SY, P.apron);
  // bancos dos times na lateral
  for (const y of [MID_Y - 60, MID_Y + 20]) r(COURT.left - SX + 2, y, 5, 40, '#3a3352');
  for (const y of [MID_Y - 60, MID_Y + 20]) r(COURT.right + SX - 7, y, 5, 40, '#3a3352');

  // Tábuas
  const woods = P.woods;
  const H = COURT.bottom - COURT.top;
  for (let x = COURT.left, i = 0; x < COURT.right; x += 6, i++) {
    r(x, COURT.top, 6, H, woods[i % woods.length]);
    let y = COURT.top + Math.floor(rand() * 50);
    while (y < COURT.bottom) {
      r(x, y, 6, 1, P.grain);
      y += 40 + Math.floor(rand() * 40);
    }
    for (let k = 0; k < 26; k++) {
      const gy = COURT.top + Math.floor(rand() * H);
      r(x + 1 + Math.floor(rand() * 4), gy, 1, 2 + Math.floor(rand() * 3), rand() < 0.5 ? '#b5763d' : '#d9a066');
    }
    r(x + 5, COURT.top, 1, H, '#b27238');
  }

  // Desenha uma metade (a de cima); flip = true desenha a de baixo espelhada.
  const half = (flip) => {
    const R = (x, y, w, h, c) => (flip ? r(x, 2 * MID_Y - y - h + 1, w, h, c) : r(x, y, w, h, c));
    const E = (cx, cy, rx, ry, filter, c, dash = null) => {
      for (const [x, y] of ellipsePoints(cx, cy, rx, ry, filter)) {
        if (dash && !dash(x, y)) continue;
        R(x, y, 1, 1, c);
      }
    };
    R(PAINT.left, PAINT.top, PAINT.right - PAINT.left, PAINT.bottom - PAINT.top, P.paint);
    for (let x = PAINT.left; x < PAINT.right; x += 6) R(x + 5, PAINT.top, 1, PAINT.bottom - PAINT.top, P.paintLine);
    R(PAINT.left, PAINT.top, 1, PAINT.bottom - PAINT.top, LINE);
    R(PAINT.right - 1, PAINT.top, 1, PAINT.bottom - PAINT.top, LINE);
    R(PAINT.left, PAINT.bottom, PAINT.right - PAINT.left, 1, LINE);
    for (const y of [86, 100, 114, 128]) {
      R(PAINT.left - 3, y, 3, 1, LINE);
      R(PAINT.right, y, 3, 1, LINE);
    }
    E(BASKET.x, PAINT.bottom, FT_CIRCLE.rx, FT_CIRCLE.ry, () => true, LINE, (x, y) => y >= PAINT.bottom || (x + y) % 4 < 2);
    E(BASKET.x, BASKET.y, RESTRICTED.rx, RESTRICTED.ry, (s) => s >= 0, LINE);
    R(BASKET.x - THREE.rx, COURT.top, 1, BASKET.y - COURT.top, LINE);
    R(BASKET.x + THREE.rx, COURT.top, 1, BASKET.y - COURT.top, LINE);
    E(BASKET.x, BASKET.y, THREE.rx, THREE.ry, (s) => s >= 0, LINE);
    R(COURT.left, COURT.top, COURT.right - COURT.left, 1, LINE); // linha de fundo
  };
  half(false);
  half(true);

  // Laterais, meio da quadra, círculo central
  r(COURT.left, COURT.top, 1, H, LINE);
  r(COURT.right - 1, COURT.top, 1, H, LINE);
  fillEllipse(r, BASKET.x, MID_Y, 14, 10, P.paint);
  r(COURT.left, MID_Y, COURT.right - COURT.left, 1, LINE);
  for (const [x, y] of ellipsePoints(BASKET.x, MID_Y, FT_CIRCLE.rx, FT_CIRCLE.ry)) r(x, y, 1, 1, LINE);

  if (P.deco) drawSpecial(r, P);
  tex.refresh();
}

// ------------------------------------------------------------- quadra de rua (meia quadra, Rua 3x3)
// Asfalto com rachaduras, linhas pintadas gastas, alambrado em volta, calçada e muro com grafite.
function generateStreetCourt(scene) {
  const { tex, ctx } = canvasTexture(scene, 'court_street', WORLD.W, WORLD.H);
  const r = rectFn(ctx);
  const rand = rng(777);
  const LINE = '#e9e4d2';
  const BOTTOM = MID_Y + 4;

  // calçada / grama fora da quadra
  r(0, 0, WORLD.W, WORLD.H, '#3a3f35');
  for (let k = 0; k < 900; k++) r(Math.floor(rand() * WORLD.W), Math.floor(rand() * WORLD.H), 1, 2, rand() < 0.5 ? '#45503d' : '#2f3529');
  // muro de tijolos atrás da cesta, com grafite
  for (let y = 0; y < COURT.top - 12; y += 4) {
    for (let x = (y / 4) % 2 ? 0 : 4; x < WORLD.W; x += 8) {
      r(x, y, 7, 3, ['#8a3b2c', '#7c3427', '#93432f'][Math.floor(rand() * 3)]);
    }
  }
  const graffiti = ['#ff4fa3', '#3ad6ff', '#ffe14d', '#6dff6d'];
  for (let k = 0; k < 6; k++) {
    const gx = 20 + k * 78 + Math.floor(rand() * 20);
    const c = graffiti[k % graffiti.length];
    for (let i = 0; i < 26; i++) r(gx + Math.floor(rand() * 34), 4 + Math.floor(rand() * 14), 3, 2, c);
  }
  // asfalto
  r(COURT.left - 14, COURT.top - 10, COURT.right - COURT.left + 28, BOTTOM - COURT.top + 22, '#4a4c52');
  for (let k = 0; k < 2600; k++) {
    const x = COURT.left - 14 + Math.floor(rand() * (COURT.right - COURT.left + 28));
    const y = COURT.top - 10 + Math.floor(rand() * (BOTTOM - COURT.top + 22));
    r(x, y, 1, 1, ['#55575e', '#404247', '#5d6067', '#393b40'][Math.floor(rand() * 4)]);
  }
  // rachaduras
  for (let c = 0; c < 7; c++) {
    let x = COURT.left + rand() * (COURT.right - COURT.left);
    let y = COURT.top + rand() * (BOTTOM - COURT.top);
    for (let s = 0; s < 40; s++) {
      r(Math.round(x), Math.round(y), 1, 1, '#2b2c30');
      x += rand() * 2 - 1;
      y += rand() * 1.6 - 0.3;
    }
  }
  // poças / manchas
  for (let k = 0; k < 5; k++) fillEllipse(r, Math.round(COURT.left + 30 + rand() * 340), Math.round(COURT.top + 40 + rand() * 200), Math.round(10 + rand() * 12), Math.round(4 + rand() * 4), '#3f4146');

  // linhas pintadas (gastas: alguns pixels falham)
  const P = (x, y, w, h) => {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) if (rand() > 0.12) r(xx, yy, 1, 1, LINE);
  };
  const E = (cx, cy, rx, ry, filter) => {
    for (const [x, y] of ellipsePoints(cx, cy, rx, ry, filter)) if (rand() > 0.12) r(x, y, 1, 1, LINE);
  };
  r(PAINT.left, PAINT.top, PAINT.right - PAINT.left, PAINT.bottom - PAINT.top, '#8a3a33');
  for (let k = 0; k < 400; k++) r(PAINT.left + Math.floor(rand() * (PAINT.right - PAINT.left)), PAINT.top + Math.floor(rand() * (PAINT.bottom - PAINT.top)), 1, 1, '#7a332d');
  P(PAINT.left, PAINT.top, 1, PAINT.bottom - PAINT.top);
  P(PAINT.right - 1, PAINT.top, 1, PAINT.bottom - PAINT.top);
  P(PAINT.left, PAINT.bottom, PAINT.right - PAINT.left, 1);
  E(BASKET.x, PAINT.bottom, FT_CIRCLE.rx, FT_CIRCLE.ry, () => true);
  P(BASKET.x - THREE.rx, COURT.top, 1, BASKET.y - COURT.top);
  P(BASKET.x + THREE.rx, COURT.top, 1, BASKET.y - COURT.top);
  E(BASKET.x, BASKET.y, THREE.rx, THREE.ry, (s) => s >= 0);
  P(COURT.left, COURT.top, COURT.right - COURT.left, 1);
  P(COURT.left, COURT.top, 1, BOTTOM - COURT.top);
  P(COURT.right - 1, COURT.top, 1, BOTTOM - COURT.top);
  P(COURT.left, BOTTOM, COURT.right - COURT.left, 1);
  // logo da quadra no topo
  fillEllipse(r, BASKET.x, BOTTOM - 22, 16, 9, '#ffb000');
  fillEllipse(r, BASKET.x, BOTTOM - 22, 12, 6, '#4a4c52');

  // alambrado (losangos) nas laterais e embaixo
  const fence = (x0, y0, x1, y1) => {
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        if ((x + y) % 4 === 0 || (x - y + 400) % 4 === 0) r(x, y, 1, 1, 'rgba(190,196,206,0.55)');
      }
    }
  };
  fence(COURT.left - 30, COURT.top - 14, COURT.left - 18, BOTTOM + 22);
  fence(COURT.right + 18, COURT.top - 14, COURT.right + 30, BOTTOM + 22);
  fence(COURT.left - 30, BOTTOM + 14, COURT.right + 30, BOTTOM + 22);
  for (const x of [COURT.left - 30, COURT.left - 19, COURT.right + 18, COURT.right + 29]) r(x, COURT.top - 16, 2, BOTTOM - COURT.top + 40, '#9aa0aa');
  for (let x = COURT.left - 30; x < COURT.right + 30; x += 60) r(x, BOTTOM + 12, 2, 12, '#9aa0aa');

  tex.refresh();
}

// ------------------------------------------------------------- cestas
// Cima:  board_top (poste+tabela) atrás · rim_back · net (aro da frente + rede) na frente.
// Baixo: rim_back · net · board_bottom (tabela de VIDRO + poste) na frente de tudo, translúcida.
function generateHoops(scene) {
  const rimX = 30;
  const rimY = 44;
  const RIM = '#e8551c';

  {
    const { tex, ctx } = canvasTexture(scene, 'board_top', 60, 64);
    const r = rectFn(ctx);
    r(rimX - 3, 0, 6, 14, '#4b4f5c');
    r(rimX - 3, 0, 1, 14, '#6b7080');
    const bx = rimX - 24;
    const by = rimY - 30;
    r(bx, by, 48, 27, '#20232b');
    r(bx + 1, by + 1, 46, 25, '#e2e8f1');
    r(bx + 1, by + 1, 46, 1, '#ffffff');
    r(bx + 2, by + 2, 44, 1, '#c8303a');
    r(bx + 2, by + 24, 44, 1, '#c8303a');
    r(bx + 2, by + 2, 1, 23, '#c8303a');
    r(bx + 45, by + 2, 1, 23, '#c8303a');
    r(rimX - 8, by + 13, 16, 1, '#c8303a');
    r(rimX - 8, by + 13, 1, 11, '#c8303a');
    r(rimX + 7, by + 13, 1, 11, '#c8303a');
    r(rimX - 2, by + 26, 4, 3, '#555a66');
    tex.refresh();
  }
  {
    const { tex, ctx } = canvasTexture(scene, 'rim_back', 60, 64);
    const r = rectFn(ctx);
    for (const [x, y] of ellipsePoints(rimX, rimY, 7, 3, (s) => s < 0)) r(x, y, 1, 1, '#a63a12');
    tex.refresh();
  }
  {
    // tabela de vidro vista "por trás": translúcida, com o poste vindo até o chão
    const { tex, ctx } = canvasTexture(scene, 'board_bottom', 60, 130);
    const r = rectFn(ctx);
    const bx = rimX - 24;
    const by = rimY - 22;
    r(bx, by, 48, 27, 'rgba(200,220,240,0.28)');
    r(bx, by, 48, 1, '#20232b');
    r(bx, by + 26, 48, 1, '#20232b');
    r(bx, by, 1, 27, '#20232b');
    r(bx + 47, by, 1, 27, '#20232b');
    r(bx + 1, by + 1, 46, 1, 'rgba(255,255,255,0.6)');
    r(rimX - 2, by - 3, 4, 3, '#555a66');
    r(rimX - 3, by + 27, 6, 70, 'rgba(75,79,92,0.55)');   // poste até o chão (atrás da linha de fundo)
    r(rimX - 8, by + 94, 16, 5, 'rgba(60,64,76,0.7)');
    tex.refresh();
  }
  const drawNet = (key, stretch) => {
    const { tex, ctx } = canvasTexture(scene, key, 60, 72);
    const r = rectFn(ctx);
    const rows = 11 + stretch;
    for (let row = 1; row <= rows; row++) {
      const hw = Math.round(7 - (row / rows) * (stretch ? 4 : 3));
      for (let x = -hw; x <= hw; x++) {
        if ((x + row) % 3 === 0 || (x - row + 30) % 3 === 0 || Math.abs(x) === hw) {
          r(rimX + x, rimY + row, 1, 1, row % 2 ? '#f4f4f4' : '#d6d6d6');
        }
      }
    }
    for (const [x, y] of ellipsePoints(rimX, rimY, 7, 3, (s) => s >= 0)) r(x, y, 1, 1, RIM);
    r(rimX - 7, rimY, 1, 1, RIM);
    r(rimX + 7, rimY, 1, 1, RIM);
    tex.refresh();
  };
  drawNet('net', 0);
  drawNet('net_swish', 4);
}

// Cria os objetos das duas cestas numa cena. Retorna as redes (para animar o "swish").
// single = Rua 3x3: só a cesta de cima, com rede de corrente.
export function addHoops(scene, { single = false } = {}) {
  const t = HOOPS.top;
  const b = HOOPS.bottom;
  scene.add.image(t.x, t.y, 'board_top').setOrigin(0).setDepth(BASKET.y - 4).setTint(single ? 0xc8ccd4 : 0xffffff);
  scene.add.image(t.x, t.y, 'rim_back').setOrigin(0).setDepth(BASKET.y - 3);
  const netTop = scene.add.image(t.x, t.y, 'net').setOrigin(0).setDepth(BASKET.y - 1);
  if (single) {
    netTop.setTint(0x9aa0aa); // corrente
    return { top: netTop, bottom: netTop };
  }
  scene.add.image(b.x, b.y, 'rim_back').setOrigin(0).setDepth(BASKET_BOTTOM.y - 3);
  const netBottom = scene.add.image(b.x, b.y, 'net').setOrigin(0).setDepth(BASKET_BOTTOM.y - 1);
  scene.add.image(b.x, b.y, 'board_bottom').setOrigin(0).setDepth(BASKET_BOTTOM.y + 14);
  return { top: netTop, bottom: netBottom };
}

export function generateAll(scene) {
  generateCourt(scene);
  generateStreetCourt(scene);
  generateHoops(scene);
  generatePlayers(scene);
  generateSmall(scene);
}
