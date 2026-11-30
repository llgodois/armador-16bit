// =====================================================================
//  FANTASIAS da LOJA (16-bit): só o seu armador veste. Trocam a roupa inteira.
//   - fantasias de tema: 60 mil, subindo 20 mil (combinam com os capacetes da loja)
//   - heróis: 100 mil, subindo 20 mil (já vêm com a máscara; ignoram o capacete)
//  look = cores base (camisa, sombra, detalhe, short, calçado) · fant = detalhes do desenho (sprites.js)
//  helmet = máscara/capacete próprio do herói
//  n = número fixo (é o que fica salvo como "em uso"): nunca renumerar.
// =====================================================================
const K = 1000;
const L = (jersey, dark, trim, shorts, shoes) => ({ jersey, dark, trim, shorts, shoes });

const THEMES = [
  { id: 'fan_viking', n: 1, name: 'VIKING', look: L('#7a5a3a', '#5a3f26', '#c8c0b0', '#4a3a2a', '#3a2a1a'), fant: { belt: '#2a1a0a', pads: '#c8c0b0' } },
  { id: 'fan_pirata', n: 2, name: 'PIRATA', look: L('#f4f4f4', '#cfcfcf', '#151515', '#151515', '#151515'), fant: { stripes: '#e0302a', vest: '#151515', belt: '#e0302a', noNeck: true } },
  { id: 'fan_bombeiro', n: 3, name: 'BOMBEIRO', look: L('#2a2a2a', '#1a1a1a', '#f2e61a', '#2a2a2a', '#151515'), fant: { arms: '#2a2a2a', legs: '#2a2a2a', gloves: '#151515', stripes: '#f2e61a', stripeRows: [3], armStripe: '#f2e61a', noNeck: true } },
  { id: 'fan_f1', n: 4, name: 'PILOTO DE F1', look: L('#e0302a', '#b02018', '#ffffff', '#e0302a', '#151515'), fant: { arms: '#e0302a', legs: '#e0302a', gloves: '#151515', stripes: '#ffffff', stripeRows: [1], noNeck: true } },
  { id: 'fan_americano', n: 5, name: 'FUTEBOL AMERICANO', look: L('#1c2f6e', '#132150', '#f4f4f4', '#f4f4f4', '#151515'), fant: { pads: '#1c2f6e', legs: '#f4f4f4', number: true } },
  { id: 'fan_astronauta', n: 6, name: 'ASTRONAUTA', look: L('#f4f4f4', '#cfd3dc', '#ff7a1f', '#f4f4f4', '#cfd3dc'), fant: { arms: '#f4f4f4', legs: '#f4f4f4', gloves: '#cfd3dc', backpack: '#cfd3dc', chest: 'panel', chestC: '#e0302a', chestC2: '#2a62e0', noNeck: true } },
  { id: 'fan_cavaleiro', n: 7, name: 'CAVALEIRO', look: L('#c8ccd4', '#9a9fa8', '#e0302a', '#9a9fa8', '#9a9fa8'), fant: { arms: '#c8ccd4', legs: '#9a9fa8', gloves: '#9a9fa8', chest: 'cross', chestC: '#e0302a', noNeck: true } },
  { id: 'fan_gladiador', n: 8, name: 'GLADIADOR', look: L('#e8b923', '#c99a12', '#e8b923', '#7a4a20', '#7a4a20'), fant: { skirt: '#7a4a20', skirtB: '#5a3410', cape: '#c0392b', belt: '#7a4a20' } },
  { id: 'fan_samurai', n: 9, name: 'SAMURAI', look: L('#a8231c', '#7a1712', '#e8b923', '#151515', '#151515'), fant: { stripes: '#151515', stripeRows: [1, 3], pads: '#a8231c', skirt: '#a8231c', skirtB: '#151515', arms: '#151515', noNeck: true } },
  { id: 'fan_ninja', n: 10, name: 'NINJA', look: L('#151518', '#0a0a0c', '#2a2a30', '#151518', '#151518'), fant: { arms: '#151518', legs: '#151518', belt: '#c0392b', noNeck: true } },
  { id: 'fan_hoquei', n: 11, name: 'HOQUEI NO GELO', look: L('#c0392b', '#9a2a1f', '#f4f4f4', '#151515', '#cfd3dc'), fant: { arms: '#c0392b', armStripe: '#f4f4f4', stripes: '#f4f4f4', stripeRows: [4], pads: '#c0392b', legs: '#c0392b', number: true } },
  { id: 'fan_beisebol', n: 12, name: 'BEISEBOL', look: L('#f4f4f4', '#d8d8d8', '#1c2f6e', '#f4f4f4', '#151515'), fant: { pin: '#1c2f6e', belt: '#151515', arms: '#1c2f6e', legs: '#1c2f6e' } },
  { id: 'fan_motoqueiro', n: 13, name: 'MOTOQUEIRO', look: L('#1a1a1e', '#0d0d10', '#8a8f99', '#2a3a5a', '#3a2a1a'), fant: { arms: '#1a1a1e', legs: '#2a3a5a', gloves: '#0d0d10', chest: 'zip', chestC: '#8a8f99', noNeck: true } },
  { id: 'fan_heroi', n: 14, name: 'SUPER-HEROI', look: L('#2a62e0', '#1a3f99', '#e0302a', '#e0302a', '#e0302a'), fant: { arms: '#2a62e0', legs: '#2a62e0', gloves: '#e0302a', cape: '#e0302a', chest: 'star', chestC: '#e8b923', belt: '#e8b923', noNeck: true } },
];

const H = (kind, a, b, v, extra = {}) => ({ kind, a, b, v, ...extra });
const HEROES = [
  { id: 'her_aranha', n: 15, name: 'HOMEM-ARANHA', look: L('#d42a22', '#a81c16', '#d42a22', '#1f4fb0', '#d42a22'), fant: { arms: '#1f4fb0', legs: '#1f4fb0', gloves: '#d42a22', chest: 'spider', chestC: '#151515', noNeck: true }, helmet: H('mascara', '#d42a22', '#7a1010', '#f4f4f4', { big: true }) },
  { id: 'her_batman', n: 16, name: 'BATMAN', look: L('#5a5f6a', '#3a3e46', '#151515', '#151515', '#151515'), fant: { arms: '#5a5f6a', legs: '#5a5f6a', gloves: '#151515', cape: '#151515', belt: '#e8b923', chest: 'bat', chestC: '#151515', noNeck: true }, helmet: H('capuz', '#151515', '#151515', '#f4f4f4', { ears: true }) },
  { id: 'her_ferro', n: 17, name: 'HOMEM DE FERRO', look: L('#b3201a', '#8a1712', '#e8b923', '#e8b923', '#b3201a'), fant: { arms: '#b3201a', legs: '#b3201a', gloves: '#e8b923', chest: 'reactor', chestC: '#9ee6ff', noNeck: true }, helmet: H('mascara', '#b3201a', '#e8b923', '#9ee6ff', { plate: true }) },
  { id: 'her_superman', n: 18, name: 'SUPERMAN', look: L('#1f4fb0', '#163a85', '#e0302a', '#e0302a', '#e0302a'), fant: { arms: '#1f4fb0', legs: '#1f4fb0', cape: '#e0302a', chest: 'S', chestC: '#e0302a', chestC2: '#f2c418', belt: '#f2c418', hair: '#151515', noNeck: true } },
  { id: 'her_maravilha', n: 19, name: 'MULHER-MARAVILHA', look: L('#c8102e', '#9a0c23', '#e8b923', '#1f3fa0', '#c8102e'), fant: { skirt: '#1f3fa0', skirtB: '#f4f4f4', gloves: '#c8ccd4', belt: '#e8b923', chest: 'eagle', chestC: '#e8b923', hair: '#151515', longHair: true }, helmet: H('tiara', '#e8b923', '#e0302a', null) },
  { id: 'her_hulk', n: 20, name: 'HULK', look: L('#5aa83a', '#468a2c', '#5aa83a', '#6a2a8a', '#5aa83a'), fant: { skin: '#5aa83a', hair: '#151515', pads: '#5aa83a', noSocks: true, noNeck: true } },
  { id: 'her_capitao', n: 21, name: 'CAPITAO AMERICA', look: L('#1f3fa0', '#163080', '#f4f4f4', '#1f3fa0', '#c8102e'), fant: { arms: '#1f3fa0', legs: '#1f3fa0', gloves: '#c8102e', chest: 'star', chestC: '#f4f4f4', stripes: '#c8102e', stripeRows: [3], belt: '#7a4a20', noNeck: true }, helmet: H('capuz', '#1f3fa0', '#f4f4f4', '#f4f4f4', { wings: true, letter: true }) },
  { id: 'her_thor', n: 22, name: 'THOR', look: L('#3a3e46', '#26292f', '#c8ccd4', '#151515', '#5a3f26'), fant: { cape: '#c0392b', chest: 'discs', chestC: '#c8ccd4', hair: '#f2d24a', longHair: true, legs: '#151515' }, helmet: H('thor', '#c8ccd4', '#f4f4f4', null) },
  { id: 'her_pantera', n: 23, name: 'PANTERA NEGRA', look: L('#1a1a20', '#0d0d10', '#c8ccd4', '#1a1a20', '#1a1a20'), fant: { arms: '#1a1a20', legs: '#1a1a20', chest: 'necklace', chestC: '#c8ccd4', noNeck: true }, helmet: H('mascara', '#1a1a20', '#c8ccd4', '#c8ccd4', { ears: true }) },
  { id: 'her_wolverine', n: 24, name: 'WOLVERINE', look: L('#f2c418', '#c99f0c', '#1f3fa0', '#1f3fa0', '#1f3fa0'), fant: { arms: '#f2c418', legs: '#f2c418', gloves: '#1f3fa0', belt: '#c0392b', claws: '#c8ccd4', noNeck: true }, helmet: H('capuz', '#f2c418', '#151515', '#f4f4f4', { points: true }) },
  { id: 'her_deadpool', n: 25, name: 'DEADPOOL', look: L('#b3201a', '#7a1712', '#151515', '#151515', '#151515'), fant: { arms: '#b3201a', legs: '#b3201a', gloves: '#151515', belt: '#151515', swords: '#c8ccd4', noNeck: true }, helmet: H('mascara', '#b3201a', '#151515', '#f4f4f4', { patch: true }) },
  { id: 'her_flash', n: 26, name: 'FLASH', look: L('#d42a22', '#a81c16', '#f2c418', '#d42a22', '#f2c418'), fant: { arms: '#d42a22', legs: '#d42a22', belt: '#f2c418', chest: 'bolt', chestC: '#f2c418', chestC2: '#f4f4f4', noNeck: true }, helmet: H('capuz', '#d42a22', '#f2c418', '#f4f4f4', { wings: true }) },
  { id: 'her_lanterna', n: 27, name: 'LANTERNA VERDE', look: L('#1f9a4a', '#187a3a', '#151515', '#151515', '#1f9a4a'), fant: { arms: '#151515', legs: '#151515', gloves: '#f4f4f4', chest: 'lantern', chestC: '#f4f4f4', noNeck: true }, helmet: H('domino', '#1f9a4a', null, '#f4f4f4') },
  { id: 'her_aquaman', n: 28, name: 'AQUAMAN', look: L('#ff8a1f', '#d06a10', '#e8b923', '#1f9a4a', '#1f9a4a'), fant: { stripes: '#e8b923', stripeRows: [1, 3], arms: '#1f9a4a', legs: '#1f9a4a', belt: '#e8b923', hair: '#d9b040', longHair: true, noNeck: true } },
  { id: 'her_venom', n: 29, name: 'VENOM', look: L('#101014', '#060608', '#101014', '#101014', '#101014'), fant: { arms: '#101014', legs: '#101014', chest: 'spider', chestC: '#f4f4f4', pads: '#101014', noNeck: true }, helmet: H('mascara', '#101014', null, '#f4f4f4', { big: true }) },
  { id: 'her_marvel', n: 30, name: 'CAPITA MARVEL', look: L('#1f3fa0', '#163080', '#c8102e', '#c8102e', '#c8102e'), fant: { arms: '#c8102e', legs: '#1f3fa0', chest: 'star', chestC: '#e8b923', belt: '#e8b923', hair: '#e8c860', longHair: true, noNeck: true } },
  { id: 'her_robin', n: 31, name: 'ROBIN', look: L('#c8102e', '#9a0c23', '#f2c418', '#1f9a4a', '#1f9a4a'), fant: { arms: '#1f9a4a', legs: '#1f9a4a', gloves: '#1f9a4a', cape: '#151515', chest: 'dot', chestC: '#f2c418', belt: '#f2c418', hair: '#151515', noNeck: true }, helmet: H('domino', '#151515', null, '#f4f4f4') },
  { id: 'her_coringa', n: 32, name: 'CORINGA', look: L('#6a2a8a', '#4a1d63', '#1f9a4a', '#6a2a8a', '#151515'), fant: { skin: '#f4f0ea', hair: '#2a9a3a', arms: '#6a2a8a', legs: '#6a2a8a', vest: '#1f9a4a', mouth: '#e0302a', noNeck: true } },
  { id: 'her_formiga', n: 33, name: 'HOMEM-FORMIGA', look: L('#b3201a', '#8a1712', '#151515', '#151515', '#151515'), fant: { arms: '#b3201a', legs: '#151515', gloves: '#151515', belt: '#c8ccd4', chest: 'dot', chestC: '#c8ccd4', noNeck: true }, helmet: H('mascara', '#c8ccd4', '#c8ccd4', '#e0302a', { big: true, antennas: true }) },
  { id: 'her_estranho', n: 34, name: 'DOUTOR ESTRANHO', look: L('#1f3fa0', '#163080', '#e8b923', '#1f3fa0', '#7a4a20'), fant: { cape: '#c0392b', arms: '#1f3fa0', legs: '#1f3fa0', belt: '#e8b923', chest: 'amulet', chestC: '#e8b923', hair: '#3a2a1a', noNeck: true } },
  { id: 'her_ciclope', n: 35, name: 'CICLOPE', look: L('#1f3fa0', '#163080', '#f2c418', '#1f3fa0', '#f2c418'), fant: { arms: '#1f3fa0', legs: '#1f3fa0', gloves: '#f2c418', belt: '#f2c418', chest: 'X', chestC: '#f2c418', hair: '#5a3f26', noNeck: true }, helmet: H('visor', '#1f3fa0', null, '#e0302a') },
  { id: 'her_gata', n: 36, name: 'MULHER-GATO', look: L('#151518', '#0a0a0c', '#151518', '#151518', '#151518'), fant: { arms: '#151518', legs: '#151518', chest: 'zip', chestC: '#c8ccd4', hair: '#151518', noNeck: true }, helmet: H('capuz', '#151518', null, '#9ee6ff', { ears: true }) },
];

export const FANTASIAS = [
  ...THEMES.map((c, i) => ({ ...c, cat: 'fantasia', price: 60 * K + i * 20 * K })),
  ...HEROES.map((c, i) => ({ ...c, cat: 'fantasia', hero: true, price: 100 * K + i * 20 * K })),
].sort((a, b) => a.price - b.price);

// capacetes que combinam com as fantasias (continuam a escada dos capacetes: 120 mil, +10 mil)
export const HELMETS_FANT = [
  { id: 'cap_pirata', n: 10, name: 'CHAPEU DE PIRATA', price: 120 * K, helmet: { kind: 'pirata', a: '#151515', b: '#f4f4f4' } },
  { id: 'cap_romano', n: 11, name: 'ELMO DE GLADIADOR', price: 130 * K, helmet: { kind: 'romano', a: '#e8b923', b: '#c0392b' } },
  { id: 'cap_kabuto', n: 12, name: 'KABUTO DE SAMURAI', price: 140 * K, helmet: { kind: 'kabuto', a: '#7a1712', b: '#e8b923' } },
  { id: 'cap_ninja', n: 13, name: 'MASCARA NINJA', price: 150 * K, helmet: { kind: 'ninja', a: '#151518', b: '#c0392b' } },
  { id: 'cap_hoquei', n: 14, name: 'CAPACETE DE HOQUEI', price: 160 * K, helmet: { kind: 'hoquei', a: '#c0392b', v: '#c8ccd4' } },
  { id: 'cap_bone', n: 15, name: 'BONE DE BEISEBOL', price: 170 * K, helmet: { kind: 'bone', a: '#1c2f6e', b: '#1c2f6e' } },
  { id: 'cap_moto', n: 16, name: 'CAPACETE DE MOTO', price: 180 * K, helmet: { kind: 'moto', a: '#1a1a1e', b: '#e0302a', v: '#5a6a8a' } },
  { id: 'cap_mascara', n: 17, name: 'MASCARA DE HEROI', price: 190 * K, helmet: { kind: 'domino', a: '#151515', v: '#f4f4f4' } },
].map((c) => ({ ...c, cat: 'capacete' }));
