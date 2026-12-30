import type { NextConfig } from 'next';
// This app is a static export. Refuse accidental publication of secret keys.
const url=process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()??'';
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim()??'';
if(url||key){
  if(!url||!key.startsWith('sb_publishable_'))throw Error('DUO: renseignez l’URL Supabase et uniquement sa clé sb_publishable_ (jamais sb_secret_ ni service_role).');
  const parsed=new URL(url);
  if(parsed.protocol!=='https:'||parsed.username||parsed.password||parsed.search||parsed.hash||parsed.pathname!=='/')throw Error('DUO: URL HTTPS du projet Supabase attendue, sans chemin.');
}
const config: NextConfig = {
  output: 'export',
  poweredByHeader: false,
  reactStrictMode: true,
};
export default config;
