// Run against PostgreSQL WASM (PGlite), with a minimal Supabase auth.uid() simulation.
// PGLITE_MODULE must point to an installed @electric-sql/pglite dist/index.js.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const db=new PGlite();
const A='a0000000-0000-4000-8000-000000000001',B='b0000000-0000-4000-8000-000000000002',C='c0000000-0000-4000-8000-000000000003';
await db.exec(`create role anon; create role authenticated;
 create schema auth; create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 grant usage on schema auth to anon,authenticated;
 grant execute on function auth.uid() to anon,authenticated;
 insert into auth.users values ('${A}'),('${B}'),('${C}');`);
await db.exec(await readFile('supabase/01-schema.sql','utf8'));
const link=(await readFile('supabase/02-link-couple.sql','utf8')).replace('REMPLACER_UUID_MONSIEUR',A).replace('REMPLACER_UUID_MADAME',B);
await db.exec(link);
const w=(await db.query('select * from public.duo_workspaces')).rows[0],id=w.id;
assert.equal(Number(w.revision),0);
await assert.rejects(db.exec(link));
async function as(role,uid){
 await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid]);await db.exec('set role '+role);
}
await as('anon','');
await assert.rejects(db.query('select * from public.duo_workspaces'));
await assert.rejects(db.query('select * from public.duo_save($1,0,$2::jsonb)',[id,JSON.stringify(w.payload)]));
await as('authenticated',C);
assert.equal((await db.query('select * from public.duo_workspaces')).rows.length,0);
assert.equal((await db.query('select * from public.duo_members')).rows.length,0);
await assert.rejects(db.query('select * from public.duo_save($1,0,$2::jsonb)',[id,JSON.stringify(w.payload)]));
await as('authenticated',A);
assert.equal((await db.query('select * from public.duo_members')).rows.length,1);
assert.equal((await db.query('select * from public.duo_workspaces')).rows.length,1);
await assert.rejects(db.query('update public.duo_workspaces set revision=99'));
await assert.rejects(db.query("insert into public.duo_members values ($1,$2,'B')",[C,id]));
const payload={...w.payload,actual:{'2027-01-04A0:0':12}};
const changed=(await db.query('select * from public.duo_save($1,0,$2::jsonb)',[id,JSON.stringify(payload)])).rows;
assert.equal(changed.length,1);assert.equal(Number(changed[0].revision),1);
await as('authenticated',B);
assert.deepEqual((await db.query('select payload from public.duo_workspaces')).rows[0].payload,payload);
assert.equal((await db.query('select * from public.duo_save($1,0,$2::jsonb)',[id,JSON.stringify(w.payload)])).rows.length,0);
await assert.rejects(db.query('select * from public.duo_save($1,1,$2::jsonb)',[id,JSON.stringify({hello:'invalid'})]));
assert.equal((await db.query('select * from public.duo_save($1,1,$2::jsonb)',[id,JSON.stringify(w.payload)])).rows.length,1);
await db.exec('reset role');await db.query('delete from public.duo_members where user_id=$1',[B]);
await as('authenticated',B);assert.equal((await db.query('select * from public.duo_workspaces')).rows.length,0);
await assert.rejects(db.query('select * from public.duo_save($1,2,$2::jsonb)',[id,JSON.stringify(w.payload)]));
await db.close();console.log('PASS: schéma PostgreSQL, 2 comptes, anon/tiers refusés, adhésion protégée, version concurrente, données invalides, révocation.');
