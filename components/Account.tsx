'use client';
import {useState} from 'react';
import {people} from '../lib/program';
import {pending,summarize} from '../lib/sync';
import type {DuoStore} from '../lib/use-duo-store';
export default function Account({store}:{store:DuoStore}){
 const [email,setEmail]=useState(''),[password,setPassword]=useState('');
 const {member,cache,candidate,conflict,busy,authBusy,reauth,notice,authNotice,configured,data}=store;
 const form=<form onSubmit={e=>{e.preventDefault();const pass=password;setPassword('');void store.signIn(email,pass);}}>
   <label>Adresse e-mail<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
   <label>Mot de passe<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>
   <button className="primary" disabled={authBusy||busy||!configured} type="submit">{authBusy?'Connexion…':'Se connecter'}</button>
 </form>;
 return <><h2>Compte & synchronisation</h2>
 {authNotice&&<p className="status" role="status">{authNotice}</p>}
 {!configured&&<section><h3>Mode local</h3><p>Supabase n’est pas encore configuré dans ce déploiement. Les séances et sauvegardes locales restent disponibles.</p></section>}
 {configured&&!member&&!candidate&&<section><h3>Retrouver votre duo</h3><p>Connectez votre compte créé par l’administrateur. Les deux membres d’un même duo ont accès à toutes les données de cet espace, y compris les mesures et ressentis.</p>{form}</section>}
 {candidate&&!member&&<section>
 <h3>Activer votre espace privé</h3><p>Profil {people[candidate.member.profile]+' ('+candidate.member.profile+')'}. Les deux comptes autorisés pourront consulter et modifier les données des deux profils.</p>
 <div className="duo-progress"><div><small>Sur cet appareil</small><b>{data?summarize(data).sessions:0}</b><small>bilans enregistrés</small></div><div><small>Dans le duo</small><b>{summarize(candidate.remote.payload).sessions}</b><small>bilans enregistrés</small></div></div>
 {candidate.existing?<button className="primary" onClick={()=>store.join(false)}>Reprendre ma copie privée</button>:<><p className="muted">La copie v0.7 d’origine n’est jamais effacée. Le choix de fusion envoie aussi les données locales des deux profils au duo.</p><button className="primary" onClick={()=>store.join(true)}>Fusionner mes données locales</button><button className="full" onClick={()=>store.join(false)}>Récupérer uniquement le duo</button></>}
 <button className="full" onClick={()=>void store.cancelJoin()}>Annuler</button>
 </section>}
 {member&&<><section><div className="topline"><h3>Espace privé DUO</h3><span className="tag">Profil {member.profile}</span></div><p className="sync-notice" role="status">{notice}</p>
 {cache&&<><p>{pending(cache)?'Des modifications restent à envoyer.':'Aucune modification locale en attente.'}</p><small>Révision connue : {cache.revision}{cache.lastSync?' · dernière version : '+new Date(cache.lastSync).toLocaleString('fr-CA'):''}</small></>}
 <button className="primary sync-button" onClick={()=>void store.sync()} disabled={busy||authBusy||!configured}>{busy?'Synchronisation…':'Synchroniser maintenant'}</button>
 <p className="muted">L’application conserve sa copie sur cet appareil. Synchronisation automatique lorsque l’application est ouverte et connectée, notamment au retour en ligne.</p>
 {reauth&&<><h3>Reconnecter ce même compte</h3>{form}</>}
 </section>
 {conflict&&<section className="sync-conflict"><h3>Modifications concurrentes</h3><p>Les éléments suivants ont été modifiés des deux côtés. Aucune version n’a été écrasée.</p><ul>{conflict.conflicts.map(c=><li key={c.id}>{c.label}</li>)}</ul><p>Exportez les deux versions avant de choisir. Les autres éléments seront fusionnés automatiquement.</p><div className="flex"><button onClick={()=>store.exportConflict('local')}>Exporter ma copie</button><button onClick={()=>store.exportConflict('remote')}>Exporter le cloud</button></div><button className="full" disabled={busy} onClick={()=>store.resolve('local')}>Conserver ma version des conflits</button><button className="full" disabled={busy} onClick={()=>store.resolve('remote')}>Conserver la version cloud des conflits</button></section>}
 <section><h3>Déconnexion</h3><p className="muted">Utilisez uniquement un appareil de confiance. Une copie locale hors ligne n’est pas chiffrée. La déconnexion laisse les anciennes données v0.7 et conserve uniquement les modifications cloud non synchronisées pour ce même compte.</p><button disabled={busy||authBusy} className="full" onClick={()=>void store.signOut()}>Déconnecter cet appareil</button></section></>}
 </>;
}
