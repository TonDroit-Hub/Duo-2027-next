import {library} from '../lib/library';
export default function ExerciseDetails({name,onBack}:{name:string;onBack:()=>void}) {
 const x=library[name];
 if(!x)return null;
 return <><button onClick={onBack}>← Retour</button><section><span className="tag">{x[0]}</span><h2>{name}</h2>{['Exécution','À éviter','Plus facile','Progression possible'].map((title,i)=><div key={title}><h3>{title}</h3><p>{x[i+1]}</p></div>)}<p className="muted">Arrêter en cas de douleur articulaire nette ou croissante.</p></section></>;
}
