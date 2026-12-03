import type {Transaction} from '../types';
export type ImportMode='append'|'replace';
export function importTransactions(existing:Transaction[],incoming:Transaction[],mode:ImportMode):Transaction[]{
 const base=mode==='append'?existing:[];
 const offset=base.reduce((max,t)=>Math.max(max,t.row),1);
 return [...base,...incoming.map((t,i)=>({...t,id:`import-${crypto.randomUUID()}`,row:offset+i+1}))];
}
