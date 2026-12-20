// Supabase Edge Function: verify-member
// Secrets needed: DISCORD_BOT_TOKEN, DISCORD_GUILD_ID (bot needs "Server Members Intent")
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };
const json = (o: unknown) => new Response(JSON.stringify(o), { headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const { username, password, mode } = await req.json();
  if (typeof username !== 'string' || !username.startsWith('@') || username.length < 3) return json({ error: 'errAt' });
  if (typeof password !== 'string' || password.length < 8) return json({ error: 'errShort' });
  const name = username.slice(1).toLowerCase();
  const email = `${name}@jakdf.invalid`;

  const url = Deno.env.get('SUPABASE_URL')!;
  const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  if (mode === 'login') {
    const anon = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!);
    const { error } = await anon.auth.signInWithPassword({ email, password });
    return json(error ? { error: 'errCred' } : { ok: true });
  }

  // register: is this username in the JAKDF Discord server?
  const r = await fetch(
    `https://discord.com/api/v10/guilds/${Deno.env.get('DISCORD_GUILD_ID')}/members/search?query=${encodeURIComponent(name)}&limit=10`,
    { headers: { Authorization: `Bot ${Deno.env.get('DISCORD_BOT_TOKEN')}` } },
  );
  if (!r.ok) return json({ error: 'errNet' });
  const members = await r.json();
  const found = members.some((m: any) => (m.user?.username || '').toLowerCase() === name);
  if (!found) return json({ error: 'errNotMember' });

  const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) return json({ error: /already/i.test(error.message) ? 'errTaken' : 'errNet' });
  return json({ ok: true });
});
