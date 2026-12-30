import {numberLabel,shortDate,type Point} from '../lib/dashboard';
export default function TrendChart({points,unit,label}:{points:Point[];unit:string;label:string}){
 if(!points.length)return <div className="chart-empty"><span className="chart-empty-line" aria-hidden="true"/><p>Aucune donnée dans cette période.</p></div>;
 const vals=points.map(p=>p.value),min=Math.min(...vals),max=Math.max(...vals);
 const pad=max===min?Math.max(1,Math.abs(max)*.025):(max-min)*.12;
 const low=Math.max(0,min-pad),high=max+pad;
 const t=(date:string)=>Date.parse(date+'T12:00:00Z');
 const start=t(points[0].date),end=t(points.at(-1)!.date);
 const x=(d:string)=>start===end?188:48+278*(t(d)-start)/(end-start);
 const y=(v:number)=>137-121*(v-low)/(high-low);
 const path=points.map((p,i)=>(i?'L':'M')+x(p.date).toFixed(2)+','+y(p.value).toFixed(2)).join(' ');
 const ticks=[high,(low+high)/2,low];
 return <><div className="trend-chart">
  <svg viewBox="0 0 340 174" role="img" aria-label={label+' : '+points.length+' relevé(s), de '+numberLabel(points[0].value)+' à '+numberLabel(points.at(-1)!.value)+' '+unit}>
   <title>{label} · {unit}</title>
   {ticks.map((v,i)=><g key={i}><line x1="48" x2="326" y1={y(v)} y2={y(v)} stroke="#d4dfd1" strokeDasharray="3 4"/><text x="42" y={y(v)+4} textAnchor="end" fill="#52675b" fontSize="10">{numberLabel(v)}</text></g>)}
   {points.length>1&&<path d={path} stroke="#286345" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" fill="none"/>}
   {points.map((p,i)=><circle key={p.date} cx={x(p.date)} cy={y(p.value)} r={points.length>100?1.8:3.5} fill={i===points.length-1?'#173f32':'#286345'} stroke="#ffffff" strokeWidth=".9"><title>{p.date} · {numberLabel(p.value)} {unit}</title></circle>)}
   <text x={start===end?188:48} y="157" textAnchor={start===end?'middle':'start'} fill="#52675b" fontSize="11">{shortDate(points[0].date)}</text>
   {start!==end&&<text x="326" y="157" textAnchor="end" fill="#52675b" fontSize="11">{shortDate(points.at(-1)!.date)}</text>}
  </svg>
 </div><details className="dashboard-details"><summary>Voir les relevés ({points.length})</summary><div className="chart-table-scroll"><table className="data-table"><thead><tr><th>Date</th><th>{unit}</th></tr></thead><tbody>{points.slice().reverse().map(p=><tr key={p.date}><td>{p.date}</td><td>{numberLabel(p.value)}</td></tr>)}</tbody></table></div></details></>;
}
