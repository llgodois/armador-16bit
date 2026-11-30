// Telas da LOJA (skins e itens) e da escolha de itens antes do "Competitivo COM ITENS" (16-bit).
// sc = a CompetitiveScene (usa header, T, profile, onNav/onEnter).
import { VIEW } from '../config.js';
import { sfx } from '../audio/sfx.js';
import { saveProfile } from '../net/backend.js';
import { SKINS, SKIN_CATS, SKIN_PRICE, ITEMS, ownsSkin, equippedN, itemCount, buySkin, equip, buyItem } from './shop.js';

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
  for (let k = 0; k < ROWS; k++) rows.push([sc.T(20, 44 + k * 12, ''), sc.T(W - 20, 44 + k * 12, '', { origin: [1, 0] })]);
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
        r.setText(used ? 'EM USO' : own ? 'COMPRADA' : `${fmt(SKIN_PRICE)} MOEDAS`).setColor(used ? 0x6dff6d : own ? 0xb8b0d0 : p.coins >= SKIN_PRICE ? 0xffe14d : 0x7a7290);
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
      } else if (!buySkin(p, e.skin)) {
        sfx.play('buzzer');
        return msg.setText(`FALTAM ${fmt(SKIN_PRICE - p.coins)} MOEDAS`).setColor(0xff7b6b);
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
