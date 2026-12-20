// Refreshes data/stats.json: Strava club members + upcoming club events, Instagram followers.
// Runs weekly from .github/workflows/stats.yml. Each source is skipped when its secrets are missing,
// so the file keeps its last good values. Node 20+, no dependencies.
import { readFile, writeFile } from 'node:fs/promises';

const FILE = new URL('../data/stats.json', import.meta.url);
const env = process.env;
const data = JSON.parse(await readFile(FILE, 'utf8'));
let changed = false;
const set = (obj, key, val) => { if (val != null && obj[key] !== val) { obj[key] = val; changed = true; } };

async function json(url, opts) {
  const r = await fetch(url, opts);
  if (!r.ok) throw new Error(`${r.status} ${url.split('?')[0]}`);
  return r.json();
}

// ---- Strava: needs an app (client id/secret) and a refresh token with read access, from any club member.
if (env.STRAVA_CLIENT_ID && env.STRAVA_CLIENT_SECRET && env.STRAVA_REFRESH_TOKEN) {
  try {
    const tok = await json('https://www.strava.com/oauth/token', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id: env.STRAVA_CLIENT_ID, client_secret: env.STRAVA_CLIENT_SECRET, grant_type: 'refresh_token', refresh_token: env.STRAVA_REFRESH_TOKEN })
    });
    const auth = { headers: { Authorization: `Bearer ${tok.access_token}` } };
    const id = data.strava.club;
    const club = await json(`https://www.strava.com/api/v3/clubs/${id}`, auth);
    set(data.strava, 'members', club.member_count);
    // Special Tuesdays: any upcoming club event whose title is not the plain weekly one.
    try {
      const events = await json(`https://www.strava.com/api/v3/clubs/${id}/group_events?upcoming=true&per_page=30`, auth);
      const specials = [];
      for (const e of events) {
        const when = (e.upcoming_occurrences || [])[0] || e.start_datetime;
        if (!when || !e.title) continue;
        const title = e.title.replace(/^6:ZH Tuesdays\s*\(?|\)$/g, '').trim();
        if (!title || /^6:ZH Tuesdays$/i.test(e.title.trim())) continue;
        specials.push({ date: String(when).slice(0, 10), title });
      }
      if (specials.length) {
        const merged = Object.fromEntries((data.events || []).map(e => [e.date, e]));
        for (const s of specials) merged[s.date] = { ...merged[s.date], ...s };
        const today = new Date().toISOString().slice(0, 10);
        const next = Object.values(merged).filter(e => e.date >= today).sort((a, b) => a.date.localeCompare(b.date));
        if (JSON.stringify(next) !== JSON.stringify(data.events)) { data.events = next; changed = true; }
      }
    } catch (e) { console.warn('Strava events skipped:', e.message); }
  } catch (e) { console.warn('Strava skipped:', e.message); }
} else console.log('Strava: no secrets, skipped');

// ---- Instagram: needs the club account as a Business/Creator account linked to a Facebook page,
//      a long-lived Graph API token and the Instagram user id.
if (env.IG_TOKEN && env.IG_USER_ID) {
  try {
    const ig = await json(`https://graph.facebook.com/v21.0/${env.IG_USER_ID}?fields=followers_count&access_token=${env.IG_TOKEN}`);
    set(data.instagram, 'followers', ig.followers_count);
  } catch (e) { console.warn('Instagram skipped:', e.message); }
} else console.log('Instagram: no secrets, skipped');

if (changed) {
  data.updated = new Date().toISOString().slice(0, 10);
  await writeFile(FILE, JSON.stringify(data, null, 2) + '\n');
  console.log('stats.json updated');
} else console.log('no change');
