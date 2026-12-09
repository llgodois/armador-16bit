// =====================================================================
//  LOJA (16-bit): SKINS (compra permanente, valem em todos os modos) e ITENS (uso único, só no
//  submodo "Competitivo COM ITENS"). Pagos com as moedas da Sobrevivência.
//  Guardado no perfil sem mudar o banco:
//   - skin comprada: profile.unlocked ganha "skin:<id>"
//   - skin em uso:   profile.team_best["@eq:<categoria>"] = número da skin (0 = padrão)
//   - itens:         profile.team_best["@item:<id>"] = quantos você tem
// =====================================================================
// preços: tênis e munhequeira 5 mil (normais) / 10 mil (especiais, duas cores); bolas de 20 mil
// subindo 10 mil; capacetes de 30 mil subindo 10 mil; quadra e uniforme de 50 mil subindo 20 mil (uniformes de seleção: cores fixas). (a lista já vem do mais barato)
import { FANTASIAS, HELMETS_FANT } from './costumes.js';
import { BARCELONA_PAL, SPECIAL_COURTS } from '../art/sprites.js';
import { GREEN_FX, goalReached } from './greenFx.js';

const K = 1000;

export const SKIN_CATS = [
  { id: 'tenis', name: 'TENIS' },
  { id: 'banda', name: 'MUNHEQUEIRA E FAIXA' },
  { id: 'capacete', name: 'CAPACETE' },
  { id: 'bola', name: 'BOLA' },
  { id: 'quadra', name: 'QUADRA' },
  { id: 'uniforme', name: 'UNIFORME' },
  { id: 'fantasia', name: 'FANTASIA (SO O SEU ARMADOR)' },
  { id: 'verde', name: 'ANIMACAO DO VERDE' },
];

// n = número fixo da skin dentro da categoria (é o que fica salvo como "em uso": nunca renumerar)
// color2 = segunda cor (tênis: a sola · faixa: as listras)
const BASE_SKINS = [
  { id: 'tenis_preto', cat: 'tenis', n: 1, name: 'TENIS PRETO', price: 5 * K, color: '#151515' },
  { id: 'tenis_branco', cat: 'tenis', n: 5, name: 'TENIS BRANCO', price: 5 * K, color: '#f4f4f4' },
  { id: 'tenis_vermelho', cat: 'tenis', n: 4, name: 'TENIS VERMELHO', price: 5 * K, color: '#e0302a' },
  { id: 'tenis_azul', cat: 'tenis', n: 6, name: 'TENIS AZUL', price: 5 * K, color: '#2a62e0' },
  { id: 'tenis_roxo', cat: 'tenis', n: 7, name: 'TENIS ROXO', price: 5 * K, color: '#7a3ad6' },
  { id: 'tenis_dourado', cat: 'tenis', n: 2, name: 'TENIS DOURADO', price: 10 * K, color: '#e8b923', color2: '#7a5a0c' },
  { id: 'tenis_neon', cat: 'tenis', n: 3, name: 'TENIS NEON', price: 10 * K, color: '#7dff3a', color2: '#151515' },
  { id: 'tenis_preto_ouro', cat: 'tenis', n: 8, name: 'TENIS PRETO COM SOLA DOURADA', price: 10 * K, color: '#151515', color2: '#e8b923' },
  { id: 'tenis_branco_verm', cat: 'tenis', n: 9, name: 'TENIS BRANCO E VERMELHO', price: 10 * K, color: '#f4f4f4', color2: '#e0302a' },
  { id: 'tenis_gelo', cat: 'tenis', n: 10, name: 'TENIS GELO', price: 10 * K, color: '#9ee6ff', color2: '#f4f4f4' },
  { id: 'tenis_lava', cat: 'tenis', n: 11, name: 'TENIS LAVA', price: 10 * K, color: '#e0302a', color2: '#ff9a1f' },
  { id: 'tenis_rosa', cat: 'tenis', n: 12, name: 'TENIS ROSA CHOQUE', price: 10 * K, color: '#ff4fb8', color2: '#151515' },
  { id: 'tenis_prata', cat: 'tenis', n: 13, name: 'TENIS PRATA', price: 10 * K, color: '#c8ccd4', color2: '#5a5f6a' },

  { id: 'banda_branca', cat: 'banda', n: 1, name: 'MUNHEQUEIRA BRANCA', price: 5 * K, color: '#f4f4f4' },
  { id: 'banda_preta', cat: 'banda', n: 2, name: 'MUNHEQUEIRA PRETA', price: 5 * K, color: '#151515' },
  { id: 'banda_vermelha', cat: 'banda', n: 4, name: 'MUNHEQUEIRA VERMELHA', price: 5 * K, color: '#e0302a' },
  { id: 'banda_azul', cat: 'banda', n: 5, name: 'MUNHEQUEIRA AZUL', price: 5 * K, color: '#2a62e0' },
  { id: 'banda_dourada', cat: 'banda', n: 3, name: 'MUNHEQUEIRA DOURADA', price: 10 * K, color: '#e8b923', color2: '#fff2b0' },
  { id: 'banda_neon', cat: 'banda', n: 6, name: 'MUNHEQUEIRA NEON', price: 10 * K, color: '#7dff3a', color2: '#ff4fb8' },
  { id: 'banda_listrada', cat: 'banda', n: 7, name: 'MUNHEQUEIRA LISTRADA', price: 10 * K, color: '#f4f4f4', color2: '#151515' },
  { id: 'banda_fogo', cat: 'banda', n: 8, name: 'MUNHEQUEIRA FOGO', price: 10 * K, color: '#e0302a', color2: '#ff9a1f' },
  { id: 'banda_gelo', cat: 'banda', n: 9, name: 'MUNHEQUEIRA GELO', price: 10 * K, color: '#9ee6ff', color2: '#f4f4f4' },

  { id: 'cap_obra', cat: 'capacete', n: 1, name: 'CAPACETE DE OBRA', price: 30 * K, helmet: { kind: 'obra', a: '#f5c518', b: '#d9a400' } },
  { id: 'cap_bombeiro', cat: 'capacete', n: 2, name: 'CAPACETE DE BOMBEIRO', price: 40 * K, helmet: { kind: 'bombeiro', a: '#d42a22', b: '#a81c16', v: '#e8b923' } },
  { id: 'cap_americano', cat: 'capacete', n: 3, name: 'FUTEBOL AMERICANO (CORES DO TIME)', price: 50 * K, helmet: { kind: 'americano', a: 'time', b: 'time', v: '#b0b4bc' } },
  { id: 'cap_americano_ouro', cat: 'capacete', n: 4, name: 'FUTEBOL AMERICANO DOURADO', price: 60 * K, helmet: { kind: 'americano', a: '#e8b923', b: '#ffffff', v: '#3a3a40' } },
  { id: 'cap_f1_verm', cat: 'capacete', n: 5, name: 'FORMULA 1 VERMELHO', price: 70 * K, helmet: { kind: 'f1', a: '#e0302a', b: '#ffffff', v: '#151520' } },
  { id: 'cap_f1_prata', cat: 'capacete', n: 6, name: 'FORMULA 1 PRATA', price: 80 * K, helmet: { kind: 'f1', a: '#c8ccd4', b: '#16b8a8', v: '#151520' } },
  { id: 'cap_viking', cat: 'capacete', n: 7, name: 'CAPACETE VIKING', price: 90 * K, helmet: { kind: 'viking', a: '#8a8f99', b: '#6b4a20', v: '#f0e6c8' } },
  { id: 'cap_cavaleiro', cat: 'capacete', n: 8, name: 'ELMO DE CAVALEIRO', price: 100 * K, helmet: { kind: 'cavaleiro', a: '#c8ccd4', b: '#e0302a', v: '#151520' } },
  { id: 'cap_astronauta', cat: 'capacete', n: 9, name: 'CAPACETE DE ASTRONAUTA', price: 110 * K, helmet: { kind: 'astronauta', a: '#f4f4f4', b: '#2a62e0', v: '#e8b923' } },

  { id: 'bola_rua', fx: { c: ['#9a9a9a', '#cfcfcf'], n: 5 }, cat: 'bola', n: 2, name: 'BOLA DE RUA', price: 20 * K, pal: { a: '#8c8c8c', b: '#666666', edge: '#2e2e2e', seam: '#222222', shine: '#d0d0d0' } },
  { id: 'bola_rosa', fx: { c: ['#ff7bc8', '#ffd0ea', '#ff4fb8'], ring: '#ff7bc8', n: 6 }, cat: 'bola', n: 4, name: 'BOLA ROSA', price: 30 * K, pal: { a: '#ff7bc8', b: '#d94a9c', edge: '#6a1a48', seam: '#4a1032', shine: '#ffd0ea' } },
  { id: 'bola_neon', fx: { c: ['#a8ff3a', '#eaffc0'], ring: '#a8ff3a', n: 6 }, cat: 'bola', n: 5, name: 'BOLA NEON', price: 40 * K, pal: { a: '#a8ff3a', b: '#6fd11a', edge: '#2a5a08', seam: '#151515', shine: '#eaffc0' } },
  { id: 'bola_gelo', fx: { c: ['#ffffff', '#bdf0ff', '#7cc8e8'], ring: '#bdf0ff', n: 9 }, cat: 'bola', n: 6, name: 'BOLA DE GELO', price: 50 * K, pal: { a: '#bdf0ff', b: '#7cc8e8', edge: '#2a5a7a', seam: '#ffffff', shine: '#ffffff' } },
  { id: 'bola_aba', fx: { c: ['#e0302a', '#2a52c9', '#ffffff'], n: 8 }, cat: 'bola', n: 3, name: 'BOLA ABA', price: 60 * K, pal: { a: '#e0302a', b: '#2a52c9', edge: '#1a1a3a', seam: '#f4f4f4', shine: '#ffffff' } },
  { id: 'bola_fogo', fx: { c: ['#ffe14d', '#ff9a1f', '#e0302a'], ring: '#ff7a1f', n: 10, up: true }, cat: 'bola', n: 7, name: 'BOLA DE FOGO', price: 70 * K, pal: { a: '#ff7a1f', b: '#e0302a', edge: '#5a1008', seam: '#ffe14d', shine: '#fff2b0' } },
  { id: 'bola_preta_ouro', fx: { c: ['#e8b923', '#fff2b0'], ring: '#e8b923', n: 8 }, cat: 'bola', n: 8, name: 'BOLA PRETA E DOURADA', price: 80 * K, pal: { a: '#2a2a2e', b: '#151518', edge: '#000000', seam: '#e8b923', shine: '#8a8a90' } },
  { id: 'bola_dourada', fx: { c: ['#fff2b0', '#f5cf4a', '#ffffff'], ring: '#f5cf4a', n: 10, up: true }, cat: 'bola', n: 1, name: 'BOLA DOURADA', price: 90 * K, pal: { a: '#f5cf4a', b: '#c9971c', edge: '#7a5a0c', seam: '#6b4a08', shine: '#fff2b0' } },

  {
    id: 'quadra_escura', cat: 'quadra', n: 1, name: 'QUADRA ESCURA', price: 50 * K,
    pal: { woods: ['#5a3b26', '#53361f', '#62422b', '#573923'], grain: '#3f2716', paint: '#5a2a8a', paintLine: '#4a2275', apron: '#1c1c28', line: '#e8e4dc' },
  },
  {
    id: 'quadra_clara', cat: 'quadra', n: 3, name: 'QUADRA CLARA', price: 70 * K,
    pal: { woods: ['#e6c597', '#e0bd8c', '#ecd0a6', '#e3c393'], grain: '#c9a26b', paint: '#c0392b', paintLine: '#a83123', apron: '#2a3a5a', line: '#ffffff' },
  },
  {
    id: 'quadra_retro', cat: 'quadra', n: 2, name: 'QUADRA RETRO 90', price: 90 * K,
    pal: { woods: ['#d9a868', '#d2a060', '#e0b274', '#d6a464'], grain: '#b8854a', paint: '#1aa39a', paintLine: '#14857e', apron: '#7a1f6a', line: '#fbf6ea' },
  },
  { id: 'quadra_azul', cat: 'quadra', n: 4, name: 'QUADRA AZUL', price: 110 * K, pal: { woods: ['#2f5fb8','#2b58ad','#3466c2','#2d5bb3'], grain: '#24498f', paint: '#e8b923', paintLine: '#c99a12', apron: '#16233f', line: '#ffffff' } },
  { id: 'quadra_rua', cat: 'quadra', n: 5, name: 'QUADRA DE RUA (ASFALTO)', price: 130 * K, pal: { woods: ['#55585e','#505359','#5a5d63','#52555b'], grain: '#45484d', paint: '#c0392b', paintLine: '#a83123', apron: '#2a2b2f', line: '#f4f4f4' } },
  { id: 'quadra_brasil', cat: 'quadra', n: 6, name: 'QUADRA BRASIL', price: 150 * K, pal: { woods: ['#c98a4c','#c08043','#d19459','#c58648'], grain: '#a76a35', paint: '#1f9a4a', paintLine: '#187a3a', apron: '#f2c418', line: '#ffffff' } },
  { id: 'quadra_eua', cat: 'quadra', n: 7, name: 'QUADRA EUA', price: 170 * K, pal: { woods: ['#d6a464','#cf9c5c','#dcad70','#d3a060'], grain: '#b8854a', paint: '#1c2f6e', paintLine: '#15245a', apron: '#b3202a', line: '#ffffff' } },
  { id: 'quadra_neon', cat: 'quadra', n: 8, name: 'QUADRA NEON', price: 190 * K, pal: { woods: ['#17121f','#141019','#1b1524','#16111d'], grain: '#0d0a12', paint: '#ff2fa8', paintLine: '#c71f82', apron: '#0a0810', line: '#3affe0' } },
  { id: 'quadra_gelo', cat: 'quadra', n: 9, name: 'QUADRA DE GELO', price: 210 * K, pal: { woods: ['#dff4ff','#d6efff','#e8f8ff','#dbf2ff'], grain: '#b9ddf0', paint: '#6fc3f0', paintLine: '#4aa8dc', apron: '#2a5a7a', line: '#2a62e0' } },
  { id: 'quadra_praia', cat: 'quadra', n: 10, name: 'QUADRA DE PRAIA (AREIA)', price: 230 * K, pal: { woods: ['#ecd29a','#e6ca8e','#f1d9a6','#e9ce94'], grain: '#d4b474', paint: '#1aa3c9', paintLine: '#1588a8', apron: '#1a7a9a', line: '#ffffff' } },
  { id: 'quadra_roxa', cat: 'quadra', n: 11, name: 'QUADRA ROXA E DOURADA', price: 250 * K, pal: { woods: ['#d9a868','#d2a060','#e0b274','#d6a464'], grain: '#b8854a', paint: '#552583', paintLine: '#3f1b63', apron: '#fdb927', line: '#ffffff' } },
  { id: 'quadra_ouro', cat: 'quadra', n: 12, name: 'QUADRA DOURADA', price: 270 * K, pal: { woods: ['#e8bd4a','#dfb240','#efc756','#e4b846'], grain: '#c4962a', paint: '#151515', paintLine: '#000000', apron: '#151515', line: '#fff2b0' } },
  { id: 'uni_preto', cat: 'uniforme', n: 1, name: 'UNIFORME PRETO', price: 50 * K, uni: 'preto' },
  { id: 'uni_branco', cat: 'uniforme', n: 3, name: 'UNIFORME BRANCO', price: 70 * K, uni: 'branco' },
  { id: 'uni_retro', cat: 'uniforme', n: 2, name: 'UNIFORME RETRO (CORES INVERTIDAS)', price: 90 * K, uni: 'retro' },
  { id: 'uni_eua', cat: 'uniforme', n: 4, name: 'SELECAO AMERICANA (BRANCO)', price: 110 * K, uni: { jersey: '#f4f4f4', dark: '#cfd3dc', trim: '#1c2f6e', shorts: '#f4f4f4', shoes: '#1c2f6e' } },
  { id: 'uni_eua_azul', cat: 'uniforme', n: 5, name: 'SELECAO AMERICANA (AZUL)', price: 130 * K, uni: { jersey: '#1c2f6e', dark: '#132150', trim: '#e0302a', shorts: '#1c2f6e', shoes: '#f4f4f4' } },
  { id: 'uni_brasil', cat: 'uniforme', n: 6, name: 'SELECAO BRASILEIRA (AMARELO)', price: 150 * K, uni: { jersey: '#f2c418', dark: '#c99f0c', trim: '#1f9a4a', shorts: '#1f4fb0', shoes: '#1f9a4a' } },
  { id: 'uni_brasil_azul', cat: 'uniforme', n: 7, name: 'SELECAO BRASILEIRA (AZUL)', price: 170 * K, uni: { jersey: '#1f4fb0', dark: '#163a85', trim: '#f2c418', shorts: '#f4f4f4', shoes: '#f2c418' } },
  { id: 'uni_argentina', cat: 'uniforme', n: 8, name: 'SELECAO ARGENTINA', price: 190 * K, uni: { jersey: '#8fd0ff', dark: '#5fb0e8', trim: '#f4f4f4', shorts: '#151515', shoes: '#f4f4f4' } },
  { id: 'uni_espanha', cat: 'uniforme', n: 9, name: 'SELECAO ESPANHOLA', price: 210 * K, uni: { jersey: '#c8102e', dark: '#9a0c23', trim: '#f2c418', shorts: '#c8102e', shoes: '#f2c418' } },
  { id: 'uni_franca', cat: 'uniforme', n: 10, name: 'SELECAO FRANCESA', price: 230 * K, uni: { jersey: '#1c3f94', dark: '#142e6e', trim: '#e0302a', shorts: '#1c3f94', shoes: '#f4f4f4' } },
  { id: 'uni_servia', cat: 'uniforme', n: 11, name: 'SELECAO SERVIA', price: 250 * K, uni: { jersey: '#c6363c', dark: '#9a282d', trim: '#f4f4f4', shorts: '#0c4076', shoes: '#f4f4f4' } },
  { id: 'uni_lituania', cat: 'uniforme', n: 12, name: 'SELECAO LITUANA', price: 270 * K, uni: { jersey: '#006a44', dark: '#004f32', trim: '#fdb913', shorts: '#006a44', shoes: '#fdb913' } },
  { id: 'uni_canada', cat: 'uniforme', n: 13, name: 'SELECAO CANADENSE', price: 290 * K, uni: { jersey: '#e0302a', dark: '#b02018', trim: '#f4f4f4', shorts: '#e0302a', shoes: '#151515' } },
];
// + capacetes das fantasias e as fantasias (src/game/costumes.js)
// escada de preços (mil moedas): 1º item, + a cada próximo — a lista de cada categoria já vem em ordem
// (tênis e munhequeira têm preço fixo: 5 mil normais, 10 mil especiais; fantasias: costumes.js)
const LADDER = { bola: [15, 5], capacete: [15, 5], quadra: [25, 5], uniforme: [25, 5] };
const ladder = (list) => {
  const seen = {};
  return list.map((s) => {
    const l = LADDER[s.cat];
    if (!l || s.fixed) return s;
    const i = (seen[s.cat] = (seen[s.cat] ?? -1) + 1);
    return { ...s, price: (l[0] + l[1] * i) * K };
  });
};
// quadras ESPECIAIS (escritas, estrelas e emblema no meio): preço fixo, depois das quadras normais
const SPECIAL = [
  ['quadra_allstar', 13, 'ESPECIAL: ALL STAR', 100, SPECIAL_COURTS.allstar],
  ['quadra_showtime', 14, 'ESPECIAL: SHOWTIME', 110, SPECIAL_COURTS.showtime],
  ['quadra_atlanta96', 15, 'ESPECIAL: ATLANTA 96', 120, SPECIAL_COURTS.atlanta96],
  ['quadra_pequim08', 16, 'ESPECIAL: PEQUIM 2008', 130, SPECIAL_COURTS.pequim08],
  ['quadra_rio16', 17, 'ESPECIAL: RIO 2016', 140, SPECIAL_COURTS.rio16],
  ['quadra_toquio20', 18, 'ESPECIAL: TOQUIO 2020', 150, SPECIAL_COURTS.toquio20],
  ['quadra_paris24', 19, 'ESPECIAL: PARIS 2024', 160, SPECIAL_COURTS.paris24],
  ['quadra_barcelona92', 20, 'ESPECIAL: BARCELONA 92', 180, BARCELONA_PAL],
].map(([id, n, name, price, pal]) => ({ id, cat: 'quadra', n, name, price: price * K, pal, fixed: true }));
// animações do VERDE (greenFx.js): 5 na loja, 5 por meta de verdes (price 0 + goal)
export const SKINS = ladder([...BASE_SKINS, ...SPECIAL, ...HELMETS_FANT, ...FANTASIAS, ...GREEN_FX.map((g) => ({ ...g, cat: 'verde', fixed: true }))]);

// Itens de uso único (submodo COM ITENS): escolhidos antes da partida e gastos nela.
export const ITEMS = [
  { id: 'vida', short: 'VIDA+1', name: 'VIDA EXTRA', desc: 'COMECA COM 4 VIDAS', price: 300 },
  { id: 'escudo', short: 'ESCUDO', name: 'ESCUDO', desc: 'A 1A POSSE PERDIDA NAO TIRA VIDA', price: 200 },
  { id: 'fogo', short: 'FOGO', name: 'MAO QUENTE', desc: 'COMECA PEGANDO FOGO', price: 150 },
  { id: 'segunda', short: '2A CHANCE', name: 'SEGUNDA CHANCE', desc: 'SEM VIDAS: CONTINUA 1 VEZ COM 1 VIDA', price: 400 },
  { id: 'dobro', short: 'MOEDAS X2', name: 'DOBRO DE MOEDAS', desc: 'A PARTIDA RENDE O DOBRO DE MOEDAS', price: 250 },
  { id: 'relogio', short: 'RELOGIO', name: 'RELOGIO EXTRA', desc: 'POSSE COM 30 SEGUNDOS', price: 150 },
];

const tb = (p) => (p && p.team_best) || {};
const adm = (p) => !!(p && String(p.name || '').toUpperCase() === 'ADM');
export const ownsSkin = (p, id) => {
  if (adm(p)) return true;
  if (!p) return false;
  const s = SKINS.find((x) => x.id === id);
  if (s && s.goal) return goalReached(p, s.goal); // liberada por meta (não se compra)
  return (p.unlocked || []).includes(`skin:${id}`);
};
export const equippedN = (p, cat) => tb(p)[`@eq:${cat}`] || 0;
export const equippedSkin = (p, cat) => SKINS.find((s) => s.cat === cat && s.n === equippedN(p, cat) && ownsSkin(p, s.id)) || null;
export const itemCount = (p, id) => (adm(p) ? 9 : tb(p)[`@item:${id}`] || 0);

// tudo que está em uso (para a partida aplicar)
export function cosmeticsOf(p) {
  if (!p) return {};
  const o = {};
  for (const c of SKIN_CATS) {
    const s = equippedSkin(p, c.id);
    if (s) o[c.id] = s;
  }
  return o;
}

export function buySkin(p, skin) {
  if (!p || skin.goal || ownsSkin(p, skin.id) || p.coins < skin.price) return false;
  p.coins -= skin.price;
  p.unlocked = [...(p.unlocked || []), `skin:${skin.id}`];
  equip(p, skin);
  return true;
}
// usar / tirar (usar de novo a mesma = volta ao padrão)
export function equip(p, skin) {
  const k = `@eq:${skin.cat}`;
  const cur = tb(p)[k] || 0;
  p.team_best = { ...tb(p), [k]: cur === skin.n ? 0 : skin.n };
}
export function buyItem(p, item) {
  if (adm(p)) return true;
  if (!p || p.coins < item.price) return false;
  p.coins -= item.price;
  p.team_best = { ...tb(p), [`@item:${item.id}`]: itemCount(p, item.id) + 1 };
  return true;
}
export function useItems(p, ids) {
  if (adm(p)) return;
  const t = { ...tb(p) };
  for (const id of ids) t[`@item:${id}`] = Math.max(0, (t[`@item:${id}`] || 0) - 1);
  p.team_best = t;
}

// Visual do SEU armador: cores do uniforme + tênis, munhequeira, capacete ou a FANTASIA (que troca tudo;
// herói já vem com máscara e ignora o capacete). cos = { tenis, banda, capacete, fantasia } em uso.
export function pgLook(base, cos) {
  const f = cos.fantasia;
  if (f) {
    const c = { ...base, ...f.look, fant: f.fant, helmet: f.helmet || (!f.hero && cos.capacete ? cos.capacete.helmet : null) };
    if (!f.hero && cos.banda && !f.fant.gloves) Object.assign(c, { band: cos.banda.color, band2: cos.banda.color2 });
    return c;
  }
  const c = { ...base };
  if (cos.tenis) Object.assign(c, { shoes: cos.tenis.color, shoes2: cos.tenis.color2 });
  if (cos.banda) Object.assign(c, { band: cos.banda.color, band2: cos.banda.color2 });
  if (cos.capacete) c.helmet = cos.capacete.helmet;
  return c;
}

// cores do uniforme alternativo a partir das cores do time
export function uniformColors(team, uni) {
  const c = team.colors;
  if (uni && typeof uni === 'object') return { ...uni }; // seleções: cores fixas
  if (uni === 'preto') return { jersey: '#1a1a1e', dark: '#0d0d10', trim: c.jersey, shorts: '#1a1a1e', shoes: c.shoes || c.trim };
  if (uni === 'branco') return { jersey: '#f2f2f2', dark: '#cfcfcf', trim: c.jersey, shorts: '#e8e8e8', shoes: c.shoes || c.trim };
  // retrô: as cores invertidas (o detalhe vira a camisa)
  return { jersey: c.trim, dark: c.dark, trim: c.jersey, shorts: c.trim, shoes: c.jersey };
}
