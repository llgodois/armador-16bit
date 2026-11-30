// Escolha da ÉPOCA na tela "Monte seu jogo" (16-bit e 64): cada franquia pode ter vários times
// históricos; ESQ/DIR na versão histórica troca a época. sel.homeV / sel.awayV = índice na lista
// historicsOf (sem escolha: o histórico "lendário" da franquia).
import { TEAMS, FRANCHISES, HISTORIC, historicOf, teamById } from '../data/teams.js';
import { draftTeam } from './dreamDraft.js';

// todas as versões históricas de uma franquia, da mais nova para a mais antiga
export const historicsOf = (frId) => HISTORIC.filter((h) => h.base === frId).sort((a, b) => b.era - a.era);

export function verIndex(scene, side, fr) {
  const hs = historicsOf(fr.id);
  const v = scene.sel[side + 'V'];
  if (v != null && v >= 0 && v < hs.length) return v;
  return Math.max(0, hs.indexOf(historicOf(fr.id)));
}

// temporada escrita por extenso: 1996 -> "1995-96"
export const seasonOf = (h) => h.season || `${h.era - 1}-${String(h.era).slice(2)}`;

export function installEraSelect(SelectScene) {
  if (SelectScene.prototype.__eras) return;
  SelectScene.prototype.__eras = true;
  SelectScene.prototype.team = function (side) {
    if (this.sel[side + 'D']) return teamById('dream92'); // (16-bit) Dream Team 92
    if (side === 'home' && this.sel.homeC && this.draft) return draftTeam(this); // (16-bit) time montado no DREAM TEAM
    const fr = FRANCHISES[this.sel[side]];
    if (!this.sel[side + 'H']) return fr;
    return historicsOf(fr.id)[verIndex(this, side, fr)] || historicOf(fr.id) || fr;
  };
  const nav0 = SelectScene.prototype.nav;
  SelectScene.prototype.nav = function (dx, dy) {
    const s = this.steps[this.step];
    const c = this.cur;
    if ((s === 'home' || s === 'away') && c.focus === 'ver') {
      const fr = FRANCHISES[this.sel[s]];
      const hs = historicsOf(fr.id);
      if (dy) {
        c.ver = 1 - c.ver;
        this.sel[s + 'H'] = c.ver === 1;
      } else if (dx && c.ver === 1 && hs.length > 1) {
        this.sel[s + 'V'] = (verIndex(this, s, fr) + dx + hs.length) % hs.length;
      }
      return;
    }
    const before = this.sel[s];
    nav0.call(this, dx, dy);
    if ((s === 'home' || s === 'away') && this.sel[s] !== before) this.sel[s + 'V'] = null; // outra franquia: volta ao lendário
  };
  const create0 = SelectScene.prototype.create;
  SelectScene.prototype.create = function () {
    create0.call(this);
    // a época usada na última partida volta escolhida
    const prev = this.registry.get('setup') || {};
    for (const side of ['home', 'away']) {
      const t = TEAMS.find((x) => x.id === prev[side] && x.era);
      this.sel[side + 'V'] = t ? historicsOf(t.base).indexOf(t) : null;
    }
    if (this.survival) this.sel.awayV = null; // Competitivo: sempre o Bulls 96
    this.refresh();
  };
}
