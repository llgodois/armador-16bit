// =====================================================================
//  BACKEND — perfis (nome + PIN), moedas, jogadores desbloqueados e ranking.
//  Online: Supabase (REST/PostgREST, sem biblioteca extra).
//  Offline (sem configuração ou sem internet): localStorage deste navegador.
//  O PIN nunca é salvo: guardamos só um hash SHA-256 (nome + PIN).
// =====================================================================
import { SUPABASE } from './config.js';

// v2: contas e ranking zerados em 25/11/2026 (os dados antigos deste navegador são apagados)
const LOCAL_PROFILES = 'armador_perfis_v2';
const LOCAL_RANKING = 'armador_ranking_v2';
const LAST_NAME = 'armador_ultimo_nome_v2';
try {
  ['armador_perfis', 'armador_ranking', 'armador_ultimo_nome'].forEach((k) => localStorage.removeItem(k));
} catch {
  /* ignore */
}

export const isOnline = () => !!(SUPABASE.url && SUPABASE.anonKey);

// Tabelas do Supabase. O 16-bit usa players/scores; a versão 3D (Armador 64)
// chama useTables('64') e passa a usar players64/scores64 (contas e ranking separados).
const T = { players: 'players', scores: 'scores' };
export function useTables(suffix) {
  T.players = `players${suffix}`;
  T.scores = `scores${suffix}`;
}

const readLS = (k, def) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? def;
  } catch {
    return def;
  }
};
const writeLS = (k, v) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* ignore */
  }
};

export const lastName = () => readLS(LAST_NAME, '');
export const knownNames = () => Object.keys(readLS(LOCAL_PROFILES, {}));

export async function hashPin(name, pin) {
  const data = new TextEncoder().encode(`armador|${name.toUpperCase()}|${pin}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function rest(path, { method = 'GET', body, prefer } = {}) {
  const headers = {
    apikey: SUPABASE.anonKey,
    'Content-Type': 'application/json',
  };
  // chave antiga (JWT "eyJ...") também vai no Authorization; a nova (sb_publishable_...) só no apikey
  if (!SUPABASE.anonKey.startsWith('sb_')) headers.Authorization = `Bearer ${SUPABASE.anonKey}`;
  if (prefer) headers.Prefer = prefer;
  const res = await fetch(`${SUPABASE.url.replace(/\/$/, '')}/rest/v1/${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${(await res.text()).slice(0, 120)}`);
  const txt = await res.text();
  return txt ? JSON.parse(txt) : null;
}

const blank = (name, pinHash) => ({ name, pin_hash: pinHash, coins: 0, unlocked: [], best: 0, games: 0, team_best: {} });

// Entra (ou cria a conta se o nome é novo). Retorna { ok, profile, created, error, offline }.
export async function login(rawName, pin) {
  const name = rawName.trim().toUpperCase();
  if (name.length < 2) return { ok: false, error: 'APELIDO COM 2 LETRAS OU MAIS' };
  if (!/^\d{4}$/.test(pin)) return { ok: false, error: 'O PIN TEM 4 NUMEROS' };
  if (name === 'ADM' && pin !== '1234') return { ok: false, error: 'PIN ERRADO' };
  const pinHash = await hashPin(name, pin);
  writeLS(LAST_NAME, name);
  if (isOnline()) {
    try {
      const rows = await rest(`${T.players}?name=eq.${encodeURIComponent(name)}&select=*`);
      if (rows.length) {
        if (rows[0].pin_hash !== pinHash) return { ok: false, error: 'PIN ERRADO' };
        return { ok: true, profile: rows[0] };
      }
      const created = await rest(T.players, { method: 'POST', body: blank(name, pinHash), prefer: 'return=representation' });
      return { ok: true, profile: created[0], created: true };
    } catch (e) {
      // tabela inexistente (ex.: players64 antes de rodar o supabase64.sql)
      if (/PGRST205|404/.test(e.message)) return { ok: false, error: 'CONTAS DESTA VERSAO AINDA NAO ATIVADAS NO SERVIDOR', detail: e.message };
      return { ok: false, error: 'SEM CONEXAO COM O SERVIDOR', detail: e.message };
    }
  }
  const all = readLS(LOCAL_PROFILES, {});
  if (all[name]) {
    if (all[name].pin_hash !== pinHash) return { ok: false, error: 'PIN ERRADO' };
    return { ok: true, profile: all[name], offline: true };
  }
  all[name] = blank(name, pinHash);
  writeLS(LOCAL_PROFILES, all);
  return { ok: true, profile: all[name], created: true, offline: true };
}

// Salva moedas / desbloqueados / recorde do perfil.
export async function saveProfile(p) {
  const patch = { coins: p.coins, unlocked: p.unlocked, best: p.best, games: p.games, team_best: p.team_best || {} };
  if (isOnline()) {
    try {
      await rest(`${T.players}?name=eq.${encodeURIComponent(p.name)}`, { method: 'PATCH', body: patch });
      return true;
    } catch {
      return false;
    }
  }
  const all = readLS(LOCAL_PROFILES, {});
  all[p.name] = { ...all[p.name], ...patch };
  writeLS(LOCAL_PROFILES, all);
  return true;
}

export async function submitScore(entry) {
  const row = { name: entry.name, score: entry.score, baskets: entry.baskets, assists: entry.assists, pg: entry.pg };
  if (isOnline()) {
    try {
      await rest(T.scores, { method: 'POST', body: row });
      return true;
    } catch {
      return false;
    }
  }
  const list = readLS(LOCAL_RANKING, []);
  list.push({ ...row, created_at: new Date().toISOString() });
  list.sort((a, b) => b.score - a.score);
  writeLS(LOCAL_RANKING, list.slice(0, 100));
  return true;
}

// mode: 'estilo' | 'classico' | null (16-bit: o Competitivo ESTILO tem ranking próprio, marcado no campo pg)
const STYLE_TAG = ' | ESTILO';
// (16-bit) em que lugar do ranking do modo esta pontuação entraria (antes de salvar). Empate: quem fez antes fica na frente.
// Retorna 1..5, ou 0 se ficar fora do TOP 5 (ou sem conexão).
export async function placeOf(score, mode) {
  if (isOnline()) {
    try {
      const rows = await rest(`${T.scores}?select=score&score=gte.${score}&order=score.desc&limit=5${modeFilter(mode)}`);
      return rows.length < 5 ? rows.length + 1 : 0;
    } catch {
      return 0;
    }
  }
  const rows = (await topScores(100, mode)) || [];
  const n = rows.filter((r) => r.score >= score).length;
  return n < 5 ? n + 1 : 0;
}
const modeFilter = (mode) =>
    mode === 'estilo' ? '&pg=like.*%7C%20ESTILO' : mode === 'pontos' ? '&pg=like.*%7C%20PONTOS' : mode === 'itens' ? '&pg=like.*%7C%20ITENS' : mode === 'dream' ? '&pg=like.*%7C%20DREAM' : mode === 'treinador' ? '&pg=like.*%7C%20TREINADOR' : mode === 'tempo' ? '&pg=like.*%7C%20TEMPO'
      : mode === 'classico' ? '&pg=not.like.*%7C%20ESTILO&pg=not.like.*%7C%20PONTOS&pg=not.like.*%7C%20ITENS&pg=not.like.*%7C%20DREAM&pg=not.like.*%7C%20TREINADOR&pg=not.like.*%7C%20TEMPO' : '';
export async function topScores(limit = 10, mode = null) {
  const f = modeFilter(mode);
  if (isOnline()) {
    try {
      return await rest(`${T.scores}?select=name,score,baskets,assists,pg,created_at&order=score.desc,created_at.asc&limit=${limit}${f}`);
    } catch {
      return null;
    }
  }
  const all = readLS(LOCAL_RANKING, []);
  const tag = (r) => (String(r.pg || '').endsWith(STYLE_TAG) ? 'estilo' : String(r.pg || '').endsWith(' | PONTOS') ? 'pontos' : String(r.pg || '').endsWith(' | ITENS') ? 'itens' : String(r.pg || '').endsWith(' | DREAM') ? 'dream' : String(r.pg || '').endsWith(' | TREINADOR') ? 'treinador' : String(r.pg || '').endsWith(' | TEMPO') ? 'tempo' : 'classico');
  return (mode ? all.filter((r) => tag(r) === mode) : all).slice(0, limit);
}
