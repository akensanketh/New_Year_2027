import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './config.js';

const LOCAL_WISHES_KEY = 'ny2027_local_wishes';
const LOCAL_SCORES_KEY = 'ny2027_local_scores';

// Modern sb_publishable_ keys are NOT JWTs: pass only in `apikey` (never `Authorization: Bearer`).
function headers(extra = {}) {
  return {
    apikey: SUPABASE_PUBLISHABLE_KEY,
    'Content-Type': 'application/json',
    ...extra,
  };
}

async function request(path, options = {}) {
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    throw new Error('Supabase not configured');
  }
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: headers(options.headers),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Supabase ${res.status}: ${body || res.statusText}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

function readLocal(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]');
  } catch {
    return [];
  }
}

function writeLocal(key, items) {
  try {
    localStorage.setItem(key, JSON.stringify(items.slice(0, 50)));
  } catch {
    // ignore storage quota errors
  }
}

export async function fetchRecentWishes(limit = 12) {
  try {
    const rows = await request(
      `wishes?select=id,recipient,message,created_at&order=created_at.desc&limit=${limit}`
    );
    return { rows: rows || [], source: 'supabase' };
  } catch {
    return { rows: readLocal(LOCAL_WISHES_KEY).slice(0, limit), source: 'local' };
  }
}

export async function saveWish({ recipient, message }) {
  const cleanRecipient = (recipient || 'Anushi').trim().slice(0, 40) || 'Anushi';
  const cleanMessage = (message || '').trim().slice(0, 140);
  if (!cleanMessage) throw new Error('Wish message is required');

  try {
    const rows = await request('wishes', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify({ recipient: cleanRecipient, message: cleanMessage }),
    });
    return { row: rows?.[0] || { recipient: cleanRecipient, message: cleanMessage }, source: 'supabase' };
  } catch {
    const localItem = {
      id: `local-${Date.now()}`,
      recipient: cleanRecipient,
      message: cleanMessage,
      created_at: new Date().toISOString(),
    };
    const existing = readLocal(LOCAL_WISHES_KEY);
    writeLocal(LOCAL_WISHES_KEY, [localItem, ...existing]);
    return { row: localItem, source: 'local' };
  }
}

export async function fetchLeaderboard(limit = 5) {
  try {
    const rows = await request(
      `leaderboard_scores?select=id,player_name,score,caught,max_combo,tier,created_at&order=score.desc,created_at.asc&limit=${limit}`
    );
    return { rows: rows || [], source: 'supabase' };
  } catch {
    const local = readLocal(LOCAL_SCORES_KEY)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);
    return { rows: local, source: 'local' };
  }
}

export async function submitLeaderboardScore({ player_name, score, caught, max_combo, tier }) {
  const cleanName = (player_name || '').trim().slice(0, 24);
  if (!cleanName) throw new Error('Enter a name to submit your score');

  const payload = {
    player_name: cleanName,
    score: Math.max(0, Math.min(50000, Math.floor(score))),
    caught: Math.max(0, Math.min(5000, Math.floor(caught))),
    max_combo: Math.max(1, Math.min(8, Math.floor(max_combo))),
    tier: (tier || 'Spark Starter').slice(0, 40),
  };

  try {
    const rows = await request('leaderboard_scores', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(payload),
    });
    return { row: rows?.[0] || payload, source: 'supabase' };
  } catch {
    const localItem = {
      id: `local-${Date.now()}`,
      ...payload,
      created_at: new Date().toISOString(),
    };
    const existing = readLocal(LOCAL_SCORES_KEY);
    writeLocal(LOCAL_SCORES_KEY, [localItem, ...existing]);
    return { row: localItem, source: 'local' };
  }
}

export async function saveDreamsCapsule(goals) {
  const [dream_1 = '', dream_2 = '', dream_3 = ''] = goals.map((g) => (g || '').trim().slice(0, 120));
  if (!dream_1 && !dream_2 && !dream_3) {
    throw new Error('Write at least one dream first');
  }
  try {
    await request('dreams_capsule', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ dream_1, dream_2, dream_3 }),
    });
    return 'supabase';
  } catch {
    return 'local';
  }
}
