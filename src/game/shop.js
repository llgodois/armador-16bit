// =====================================================================
//  LOJA (16-bit): SKINS (compra permanente, valem em todos os modos) e ITENS (uso único, só no
//  submodo "Competitivo COM ITENS"). Pagos com as moedas da Sobrevivência.
//  Guardado no perfil sem mudar o banco:
//   - skin comprada: profile.unlocked ganha "skin:<id>"
//   - skin em uso:   profile.team_best["@eq:<categoria>"] = número da skin (0 = padrão)
//   - itens:         profile.team_best["@item:<id>"] = quantos você tem
// =====================================================================
export const SKIN_PRICE = 15000;

export const SKIN_CATS = [
  { id: 'tenis', name: 'TENIS' },
  { id: 'banda', name: 'MUNHEQUEIRA E FAIXA' },
  { id: 'bola', name: 'BOLA' },
  { id: 'quadra', name: 'QUADRA' },
  { id: 'uniforme', name: 'UNIFORME' },
];

// n = número da skin dentro da categoria (1, 2, 3...)
export const SKINS = [
  { id: 'tenis_preto', cat: 'tenis', n: 1, name: 'TENIS PRETO', color: '#151515' },
  { id: 'tenis_dourado', cat: 'tenis', n: 2, name: 'TENIS DOURADO', color: '#e8b923' },
  { id: 'tenis_neon', cat: 'tenis', n: 3, name: 'TENIS NEON', color: '#7dff3a' },
  { id: 'tenis_vermelho', cat: 'tenis', n: 4, name: 'TENIS VERMELHO', color: '#e0302a' },
  { id: 'banda_branca', cat: 'banda', n: 1, name: 'MUNHEQUEIRA BRANCA', color: '#f4f4f4' },
  { id: 'banda_preta', cat: 'banda', n: 2, name: 'MUNHEQUEIRA PRETA', color: '#151515' },
  { id: 'banda_dourada', cat: 'banda', n: 3, name: 'MUNHEQUEIRA DOURADA', color: '#e8b923' },
  { id: 'bola_dourada', cat: 'bola', n: 1, name: 'BOLA DOURADA', pal: { a: '#f5cf4a', b: '#c9971c', edge: '#7a5a0c', seam: '#6b4a08', shine: '#fff2b0' } },
  { id: 'bola_rua', cat: 'bola', n: 2, name: 'BOLA DE RUA', pal: { a: '#8c8c8c', b: '#666666', edge: '#2e2e2e', seam: '#222222', shine: '#d0d0d0' } },
  { id: 'bola_aba', cat: 'bola', n: 3, name: 'BOLA ABA', pal: { a: '#e0302a', b: '#2a52c9', edge: '#1a1a3a', seam: '#f4f4f4', shine: '#ffffff' } },
  {
    id: 'quadra_escura', cat: 'quadra', n: 1, name: 'QUADRA ESCURA',
    pal: { woods: ['#5a3b26', '#53361f', '#62422b', '#573923'], grain: '#3f2716', paint: '#5a2a8a', paintLine: '#4a2275', apron: '#1c1c28', line: '#e8e4dc' },
  },
  {
    id: 'quadra_retro', cat: 'quadra', n: 2, name: 'QUADRA RETRO 90',
    pal: { woods: ['#d9a868', '#d2a060', '#e0b274', '#d6a464'], grain: '#b8854a', paint: '#1aa39a', paintLine: '#14857e', apron: '#7a1f6a', line: '#fbf6ea' },
  },
  {
    id: 'quadra_clara', cat: 'quadra', n: 3, name: 'QUADRA CLARA',
    pal: { woods: ['#e6c597', '#e0bd8c', '#ecd0a6', '#e3c393'], grain: '#c9a26b', paint: '#c0392b', paintLine: '#a83123', apron: '#2a3a5a', line: '#ffffff' },
  },
  { id: 'uni_preto', cat: 'uniforme', n: 1, name: 'UNIFORME PRETO', uni: 'preto' },
  { id: 'uni_retro', cat: 'uniforme', n: 2, name: 'UNIFORME RETRO (CORES INVERTIDAS)', uni: 'retro' },
  { id: 'uni_branco', cat: 'uniforme', n: 3, name: 'UNIFORME BRANCO', uni: 'branco' },
];

// Itens de uso único (submodo COM ITENS): escolhidos antes da partida e gastos nela.
export const ITEMS = [
  { id: 'vida', name: 'VIDA EXTRA', desc: 'COMECA COM 4 VIDAS', price: 300 },
  { id: 'escudo', name: 'ESCUDO', desc: 'A 1A POSSE PERDIDA NAO TIRA VIDA', price: 200 },
  { id: 'fogo', name: 'MAO QUENTE', desc: 'COMECA PEGANDO FOGO', price: 150 },
  { id: 'segunda', name: 'SEGUNDA CHANCE', desc: 'SEM VIDAS: CONTINUA 1 VEZ COM 1 VIDA', price: 400 },
  { id: 'dobro', name: 'DOBRO DE MOEDAS', desc: 'A PARTIDA RENDE O DOBRO DE MOEDAS', price: 250 },
  { id: 'relogio', name: 'RELOGIO EXTRA', desc: 'POSSE COM 30 SEGUNDOS', price: 150 },
];

const tb = (p) => (p && p.team_best) || {};
const adm = (p) => !!(p && String(p.name || '').toUpperCase() === 'ADM');
export const ownsSkin = (p, id) => adm(p) || !!(p && (p.unlocked || []).includes(`skin:${id}`));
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
  if (!p || ownsSkin(p, skin.id) || p.coins < SKIN_PRICE) return false;
  p.coins -= SKIN_PRICE;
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

// cores do uniforme alternativo a partir das cores do time
export function uniformColors(team, uni) {
  const c = team.colors;
  if (uni === 'preto') return { jersey: '#1a1a1e', dark: '#0d0d10', trim: c.jersey, shorts: '#1a1a1e', shoes: c.shoes || c.trim };
  if (uni === 'branco') return { jersey: '#f2f2f2', dark: '#cfcfcf', trim: c.jersey, shorts: '#e8e8e8', shoes: c.shoes || c.trim };
  // retrô: as cores invertidas (o detalhe vira a camisa)
  return { jersey: c.trim, dark: c.dark, trim: c.jersey, shorts: c.trim, shoes: c.jersey };
}
