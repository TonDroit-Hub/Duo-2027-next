export default function RestTimer({remaining,onStart,running,onPause}:{remaining:number;onStart:(n:number)=>void;running:boolean;onPause:()=>void}) {
 return <section className="timer-panel"><h2>Repos commun</h2><div className="timer" aria-label="Temps de repos">{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</div><div className="flex">{[60,90,0].map(n=><button key={n} onClick={()=>onStart(n)}>{n?n+' s':'Arrêter'}</button>)}</div>{remaining>0&&<button className="full" onClick={onPause}>{running?'Pause repos':'Reprendre le repos'}</button>}</section>;
}
