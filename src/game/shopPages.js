// Telas da LOJA (skins e itens) e da escolha de itens antes do "Competitivo COM ITENS" (16-bit).
// sc = a CompetitiveScene (usa header, T, profile, onNav/onEnter).
import { VIEW } from '../config.js';
import { sfx } from '../audio/sfx.js';
import { saveProfile } from '../net/backend.js';
import { SKINS, SKIN_CATS, ITEMS, ownsSkin, equippedN, equippedSkin, itemCount, buySkin, equip, buyItem, uniformColors, pgLook } from './shop.js';
import { playGreenFx, goalText } from './greenFx.js';
import { generatePlayerTexture, generateBallTex, generateCourtTex } from '../art/sprites.js';
import { drawPanel } from '../ui/widgets.js';
import { ballFx } from './ballfx.js';

// time "neutro" da prévia (o uniforme alternativo sai destas cores)
const PREVIEW_TEAM = { id: 'prev', colors: { jersey: '#2a62e0', dark: '#1a3f99', trim: '#f4f4f4', shorts: '#2a62e0', shoes: '#f4f4f4' } };

// Prévia da skin em que o cursor está (com as outras skins em uso junto): jogador de frente e de costas,
// a bola quicando com o efeito, ou a quadra em miniatura.
function makePreview(sc, x, y, w, h) {
  const p = sc.profile;
  drawPanel(sc.g, x, y, w, h, 0x3ad6ff);
  sc.T(x + w / 2, y + 6, 'PREVIA', { origin: [0.5, 0], color: 0x7a7290 });
  let objs = [];
  let timer = null;
  const clear = () => {
    objs.forEach((o) => o.destroy());
    objs = [];
    if (timer) timer.remove();
    timer = null;
  };
  return (skin) => {
    clear();
    if (!skin) return;
    const cx = x + w / 2;
    const pick = (cat) => (skin.cat === cat ? skin : equippedSkin(p, cat));
    if (skin.cat === 'bola') {
      const key = `ball_${skin.id}`;
      if (!sc.textures.exists(key)) generateBallTex(sc, key, skin.pal);
      const floor = y + h - 30;
      const shadow = sc.add.ellipse(cx, floor + 4, 22, 6, 0x000000, 0.35).setDepth(20);
      const ball = sc.add.image(cx, floor - 50, key).setScale(4).setDepth(21);
      objs.push(shadow, ball);
      const hop = () => {
        sc.tweens.add({
          targets: ball,
          y: floor,
          duration: 420,
          ease: 'Quad.easeIn',
          onComplete: () => {
            if (!ball.active) return;
            ballFx(sc, cx, floor + 6, skin.fx, { scale: 3, depth: 22 });
            sc.tweens.add({ targets: ball, y: floor - 50, duration: 420, ease: 'Quad.easeOut', onComplete: () => ball.active && hop() });
          },
        });
      };
      hop();
      return;
    }
    // animação do VERDE: um aro e a animação repetindo
    if (skin.cat === 'verde') {
      const rx = cx;
      const ry = y + h / 2 + 10;
      const board = sc.add.rectangle(rx, ry - 22, 44, 28, 0xf4f4f4).setStrokeStyle(2, 0xb8b0d0).setDepth(19);
      const rim = sc.add.ellipse(rx, ry, 26, 8).setStrokeStyle(2, 0xff7a2a).setDepth(20);
      const net = sc.add.rectangle(rx, ry + 9, 18, 14, 0xffffff, 0.25).setDepth(19);
      objs.push(board, rim, net);
      const fire = () => {
        if (!rim.active) return;
        rim.setStrokeStyle(2, 0x6dff6d);
        sc.time.delayedCall(500, () => rim.active && rim.setStrokeStyle(2, 0xff7a2a));
        playGreenFx(sc, skin.fx, rx, ry, { scale: 1.6, depth: 22 });
      };
      fire();
      timer = sc.time.addEvent({ delay: 1700, loop: true, callback: fire });
      return;
    }
    if (skin.cat === 'quadra') {
      const key = `court_${skin.id}`;
      if (!sc.textures.exists(key)) generateCourtTex(sc, key, skin.pal);
      const img = sc.add.image(cx, y + h / 2 + 6, key).setDepth(20);
      img.setScale(Math.min((w - 12) / img.width, (h - 24) / img.height));
      objs.push(img);
      return;
    }
    // jogador com tênis / faixa / capacete / uniforme
    const uni = pick('uniforme');
    const ten = pick('tenis');
    const ban = pick('banda');
    const cap = pick('capacete');
    // a fantasia em uso só entra na prévia de capacetes e fantasias (senão esconderia o tênis/uniforme)
    const fan = skin.cat === 'fantasia' || skin.cat === 'capacete' ? pick('fantasia') : null;
    const colors = pgLook(uni ? uniformColors(PREVIEW_TEAM, uni.uni) : PREVIEW_TEAM.colors, { uniforme: uni, tenis: ten, banda: ban, capacete: cap, fantasia: fan });
    const key = `prev_${uni ? uni.id : '-'}_${ten ? ten.id : '-'}_${ban ? ban.id : '-'}_${cap ? cap.id : '-'}_${fan ? fan.id : '-'}`;
    if (!sc.textures.exists(key)) generatePlayerTexture(sc, key, colors, 198, 1, 2);
    const front = sc.add.image(cx - 26, y + h / 2 + 8, key, 0).setScale(3).setDepth(20);
    const backV = sc.add.image(cx + 26, y + h / 2 + 8, key, 6).setScale(3).setDepth(20);
    objs.push(front, backV);
    // correndo de frente (mostra o tênis em movimento)
    let f = 0;
    timer = sc.time.addEvent({ delay: 110, loop: true, callback: () => front.active && front.setFrame([1, 2, 3, 4][f++ % 4]) });
  };
}


const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// ---------------------------------------------------------------- LOJA
export function pageShop(sc) {
  const W = VIEW.W;
  const p = sc.profile;
  sc.header('LOJA', 0x3ad6ff);
  if (!p) {
    sc.T(W / 2, 110, 'ENTRE NUMA CONTA PARA COMPRAR', { origin: [0.5, 0], color: 0xff9a4d });
    sc.onEnter = () => sc.scene.restart({ page: 'menu' });
    return;
  }
  const tab = sc.shopTab || 'skins';
  sc.T(20, 30, `< ESQ/DIR: ${tab === 'skins' ? '[SKINS]  ITENS' : 'SKINS  [ITENS]'} >`, { color: 0x7a7290 });
  const ROWS = 14;
  const rows = [];
  const PX = tab === 'skins' ? 150 : 20; // na aba de skins a prévia ocupa a direita
  for (let k = 0; k < ROWS; k++) rows.push([sc.T(20, 44 + k * 12, ''), sc.T(W - PX, 44 + k * 12, '', { origin: [1, 0] })]);
  const preview = tab === 'skins' ? makePreview(sc, W - 140, 42, 128, 170) : null;
  const msg = sc.T(W / 2, VIEW.H - 42, '', { origin: [0.5, 0] });
  sc.T(20, VIEW.H - 30, tab === 'skins' ? 'ENTER: COMPRA / USA / TIRA   ESC VOLTA' : 'ENTER: COMPRA 1 (USE NO COMPETITIVO COM ITENS)   ESC VOLTA', { color: 0xb8b0d0 });
  // lista: cabeçalhos de categoria + skins (ou só os itens)
  const list = [];
  if (tab === 'skins') {
    for (const c of SKIN_CATS) {
      list.push({ head: c.name });
      for (const s of SKINS.filter((x) => x.cat === c.id)) list.push({ skin: s });
    }
  } else for (const it of ITEMS) list.push({ item: it });
  const sel = list.map((e, i) => (e.head ? -1 : i)).filter((i) => i >= 0);
  let at = Math.min(sel.length - 1, sc.shopAt || 0);
  if (sc.shopMsg) msg.setText(sc.shopMsg[0]).setColor(sc.shopMsg[1]);
  sc.shopMsg = null;
  const draw = () => {
    const idx = sel[at];
    if (preview) preview(list[idx].skin);
    // animação por meta: mostra o que falta
    const cur = list[idx].skin;
    if (cur && cur.goal && !ownsSkin(p, cur.id) && !msg.main.text) msg.setText(goalText(p, cur.goal)).setColor(0x6fa0ff);
    else if (cur && cur.goal === undefined && msg.main.text.startsWith('META:')) msg.setText('');
    const start = Math.max(0, Math.min(list.length - ROWS, idx - 6));
    rows.forEach(([l, r], k) => {
      const e = list[start + k];
      if (!e) {
        l.setText('');
        r.setText('');
        return;
      }
      const on = start + k === idx;
      if (e.head) {
        l.setText(e.head).setColor(0x3ad6ff);
        r.setText('');
        return;
      }
      if (e.skin) {
        const own = ownsSkin(p, e.skin.id);
        const used = own && equippedN(p, e.skin.cat) === e.skin.n;
        l.setText(`${on ? '> ' : '  '}${e.skin.name}`.slice(0, 44)).setColor(on ? 0xffe14d : own ? 0xffffff : 0x9a92b0);
        r.setText(used ? 'EM USO' : own ? (e.skin.goal ? 'LIBERADA' : 'COMPRADA') : e.skin.goal ? 'META' : `${fmt(e.skin.price)} MOEDAS`).setColor(used ? 0x6dff6d : own ? 0xb8b0d0 : e.skin.goal ? 0x6fa0ff : p.coins >= e.skin.price ? 0xffe14d : 0x7a7290);
      } else {
        const n = itemCount(p, e.item.id);
        l.setText(`${on ? '> ' : '  '}${e.item.name}  -  ${e.item.desc}`.slice(0, 56)).setColor(on ? 0xffe14d : 0xffffff);
        r.setText(`${n ? `TEM ${n}  ` : ''}${fmt(e.item.price)}`).setColor(p.coins >= e.item.price ? 0xffe14d : 0x7a7290);
      }
    });
  };
  sc.onNav = (dy, dx) => {
    if (dx) {
      sc.shopTab = tab === 'skins' ? 'itens' : 'skins';
      sc.shopAt = 0;
      sfx.play('select');
      return sc.scene.restart({ page: 'shop' });
    }
    if (!dy) return;
    at = (at + dy + sel.length) % sel.length;
    msg.setText('');
    sfx.play('select');
    draw();
  };
  sc.onEnter = async () => {
    const e = list[sel[at]];
    if (e.skin) {
      if (ownsSkin(p, e.skin.id)) {
        equip(p, e.skin);
        sfx.play('select');
        msg.setText(equippedN(p, e.skin.cat) === e.skin.n ? `${e.skin.name}: EM USO` : 'VOLTOU AO PADRAO').setColor(0x6dff6d);
      } else if (e.skin.goal) {
        sfx.play('buzzer');
        return msg.setText(goalText(p, e.skin.goal)).setColor(0x6fa0ff);
      } else if (!buySkin(p, e.skin)) {
        sfx.play('buzzer');
        return msg.setText(`FALTAM ${fmt(e.skin.price - p.coins)} MOEDAS`).setColor(0xff7b6b);
      } else {
        sfx.play('play');
        msg.setText(`${e.skin.name} COMPRADA E EM USO!`).setColor(0x6dff6d);
      }
    } else {
      if (!buyItem(p, e.item)) {
        sfx.play('buzzer');
        return msg.setText(`FALTAM ${fmt(e.item.price - p.coins)} MOEDAS`).setColor(0xff7b6b);
      }
      sfx.play('play');
      msg.setText(`+1 ${e.item.name} (TEM ${itemCount(p, e.item.id)})`).setColor(0x6dff6d);
    }
    // salva e recarrega a tela (o saldo de moedas do topo atualiza)
    sc.shopAt = at;
    sc.shopMsg = [msg.main.text, msg.main.tintTopLeft];
    await saveProfile(p);
    sc.scene.restart({ page: 'shop' });
  };
  draw();
}

// ---------------------------------------------------------------- escolher itens (COM ITENS)
export function pageItems(sc) {
  const W = VIEW.W;
  const p = sc.profile;
  sc.header('COMPETITIVO COM ITENS', 0xffb24d);
  if (!p) {
    sc.T(W / 2, 110, 'ENTRE NUMA CONTA PARA USAR ITENS', { origin: [0.5, 0], color: 0xff9a4d });
    sc.onEnter = () => sc.scene.restart({ page: 'menu' });
    return;
  }
  sc.T(W / 2, 34, 'ESCOLHA OS ITENS DESTA PARTIDA (CADA UM E GASTO NELA)', { origin: [0.5, 0], color: 0xd8d0ee });
  const chosen = new Set();
  const list = [...ITEMS.map((it) => ({ item: it })), { play: true }];
  const rows = list.map((_, k) => sc.T(40, 56 + k * 14, ''));
  const msg = sc.T(W / 2, VIEW.H - 42, '', { origin: [0.5, 0] });
  sc.T(20, VIEW.H - 30, 'ENTER: ESCOLHE / JOGAR   ESC VOLTA   (COMPRE ITENS NA LOJA)', { color: 0xb8b0d0 });
  let at = 0;
  const draw = () => {
    list.forEach((e, k) => {
      const on = k === at;
      if (e.play) {
        rows[k].setText(`${on ? '> ' : '  '}JOGAR${chosen.size ? ` COM ${chosen.size} ITEM(NS)` : ' SEM ITENS'}`).setColor(on ? 0xffe14d : 0x6dff6d);
        return;
      }
      const n = itemCount(p, e.item.id);
      rows[k].setText(`${on ? '> ' : '  '}[${chosen.has(e.item.id) ? 'X' : ' '}] ${e.item.name} (TEM ${n})  -  ${e.item.desc}`.slice(0, 64)).setColor(n ? (on ? 0xffe14d : 0xffffff) : 0x7a7290);
    });
  };
  sc.onNav = (dy) => {
    if (!dy) return;
    at = (at + dy + list.length) % list.length;
    sfx.play('select');
    draw();
  };
  sc.onEnter = async () => {
    const e = list[at];
    if (e.play) {
      const ids = [...chosen]; // (gastos só quando a partida começar)
      sfx.play('play');
      return sc.scene.start('Select', { survival: true, survItems: true, items: ids });
    }
    if (!itemCount(p, e.item.id)) {
      sfx.play('buzzer');
      return msg.setText('VOCE NAO TEM ESSE ITEM: COMPRE NA LOJA').setColor(0xff7b6b);
    }
    if (chosen.has(e.item.id)) chosen.delete(e.item.id);
    else chosen.add(e.item.id);
    sfx.play('select');
    draw();
  };
  draw();
}
