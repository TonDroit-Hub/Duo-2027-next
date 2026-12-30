import {createClient,type SupabaseClient} from '@supabase/supabase-js';
import type {DuoData} from './types';
import {parseMember,parseRemote,type Member,type Remote} from './sync.ts';
const url=process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()??'';
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()??'';
export const cloudConfigured=!!url&&!!key;
let client:SupabaseClient|null=null;
export function cloudClient(){
 if(!cloudConfigured)throw Error('Supabase n’est pas configuré.');
 // Only the public key is permitted. Reject legacy/service JWT keys or secret keys.
 if(!key.startsWith('sb_publishable_'))throw Error('Utiliser la clé publishable Supabase, jamais une clé secrète.');
 if(!/^https:\/\/[^/]+(?:\/)?$/.test(url))throw Error('URL Supabase HTTPS invalide.');
 return client??=createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:'duo2027-auth-v1'},global:{fetch:(input,init)=>fetch(input,{...init,cache:'no-store'})}});
}
export async function membership(c:SupabaseClient,userId:string):Promise<Member>{
 const {data,error}=await c.from('duo_members').select('user_id,duo_id,profile').eq('user_id',userId).maybeSingle();
 if(error)throw error;if(!data)throw Error('Compte non rattaché à un duo. Vérifiez le script 02.');
 return parseMember({userId:data.user_id,duoId:data.duo_id,profile:data.profile});
}
export async function readRemote(c:SupabaseClient,m:Member):Promise<Remote>{
 const {data,error}=await c.from('duo_workspaces').select('id,revision,payload,updated_at').eq('id',m.duoId).maybeSingle();
 if(error)throw error;if(!data)throw Error('Espace inaccessible. Vérifiez le rattachement du compte.');
 return parseRemote(data,m.duoId);
}
export async function saveRemote(c:SupabaseClient,m:Member,revision:number,data:DuoData):Promise<Remote|null>{
 const {data:rows,error}=await c.rpc('duo_save',{p_duo:m.duoId,p_revision:revision,p_payload:data});
 if(error)throw error;
 if(!Array.isArray(rows))throw Error('Réponse de synchronisation invalide.');
 return rows.length?parseRemote(rows[0],m.duoId):null;
}
