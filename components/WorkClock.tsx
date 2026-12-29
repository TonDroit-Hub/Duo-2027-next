'use client';
import {useEffect,useState} from 'react';
export default function WorkClock({target,label,onRecord,disabled}:{target:number|null;label:string;onRecord:(n:number)=>void;disabled:boolean}){
 const [clock,setClock]=useState({elapsed:0,start:null as number|null});
 const [now,setNow]=useState(0);
 const elapsed=Math.min(target??600,Math.max(0,Math.floor((clock.elapsed+(clock.start!==null?Math.max(0,now-clock.start):0))/1000)));
 const ended=target!==null&&elapsed>=target;
 const running=clock.start!==null&&!ended&&elapsed<600&&!disabled;
 useEffect(()=>{if(!running)return;const tick=()=>setNow(Date.now());const id=window.setInterval(tick,200);document.addEventListener('visibilitychange',tick);return()=>{window.clearInterval(id);document.removeEventListener('visibilitychange',tick);};},[running]);
 const pause=()=>setClock(c=>({elapsed:Math.min((target??600)*1000,c.elapsed+(c.start===null?0:Date.now()-c.start)),start:null}));
 useEffect(()=>{if(disabled&&clock.start!==null)pause();},[disabled]); // stop a clock when the series has been handled or discomfort reported
 const start=()=>{const t=Date.now();setNow(t);setClock(c=>({elapsed:c.elapsed,start:t}));};
 const reset=()=>setClock({elapsed:0,start:null});
 const display=target===null?elapsed:Math.max(0,target-elapsed);
 return <div className="work-clock"><small>{target===null?'Temps écoulé':'Temps restant'}</small><div className="work-time" aria-label={'Chronomètre – '+label}>{Math.floor(display/60)}:{String(display%60).padStart(2,'0')}</div>
 <div className="clock-actions"><button disabled={disabled||ended||elapsed>=600} onClick={running?pause:start}>{running?'Pause':elapsed?'Reprendre':'Démarrer'}</button><button onClick={reset} aria-label={'Réinitialiser chrono – '+label}>↺</button></div>
 {target!==null&&<button className="full small-button" disabled={disabled||!elapsed} onClick={()=>{pause();onRecord(elapsed);}}>Reporter {elapsed} s</button>}</div>;
}
