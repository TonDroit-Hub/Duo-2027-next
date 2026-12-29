import type {ExerciseFeedback,Feel,Technique} from '../lib/types';
export default function Feedback({label,value,onChange,onStop}:{label:string;value:ExerciseFeedback;onChange:(v:ExerciseFeedback)=>void;onStop:()=>void}){
 return <div className="feedback"><label><small>Ressenti de l’exercice</small><select aria-label={'Ressenti exercice – '+label} value={value.feel??''} onChange={e=>onChange({...value,feel:(e.target.value||undefined) as Feel|undefined})}><option value="">Non renseigné</option>{['Facile','Adapté','Difficile','Inconfort'].map(f=><option key={f}>{f}</option>)}</select></label>
 <label><small>Technique</small><select aria-label={'Technique – '+label} value={value.technique??''} onChange={e=>onChange({...value,technique:(e.target.value||undefined) as Technique|undefined})}><option value="">Non renseignée</option><option>Propre</option><option>À améliorer</option></select></label>
 {value.feel==='Inconfort'&&<div className="status error"><small>Arrêter ce mouvement. Ne pas forcer pour terminer.</small><button className="full" onClick={onStop}>Passer les séries restantes</button></div>}</div>;
}
