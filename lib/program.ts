import type { Day, Person, Prescription } from './types';
import { plans } from './plans.ts';
export const people = { A: 'Monsieur', B: 'Madame' } as const;
export const days = ['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'] as const;
export const types = ['Récupération','Haut du corps','Jambes & fessiers','Cardio doux','Haut du corps & gainage','Fessiers & tronc','Corps entier'] as const;
export const phases = ['Fondations','Construction','Transformation','Consolidation','Intensification','Maîtrise'] as const;
export const months = ['Janvier – février','Mars – avril','Mai – juin','Juillet – août','Septembre – octobre','Novembre – décembre'] as const;
export const localDate = (d: Date) => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
export function weekDate(day: Day, now = new Date()): string {
  const d = new Date(now);
  d.setDate(d.getDate() + day - d.getDay());
  return localDate(d);
}
export function sessionKey(date: string, p: Person, i: number): string { return date+p+i; }
export function actualKey(date: string,p: Person,i: number,s: number): string { return sessionKey(date,p,i)+':'+s; }
export const workout = (day: Day,p: Person) => plans[day][p];
export function targetLabel([name, , target]: Prescription) {
  if (typeof target !== 'number') return target;
  return name === 'Gainage au mur' ? target+' s' : target+' répétitions';
}
export function unit([name, , target]: Prescription): string {
  if (name.startsWith('Gainage') || (typeof target==='string' && /(?:\s+s|\s+min)$/.test(target))) return 'secondes';
  return typeof target==='string' && target.includes('/côté') ? 'rép./côté' : 'répétitions';
}
