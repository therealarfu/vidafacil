import type {Transaction} from '../types';
export function groupByDay(rows:Transaction[]) {
 const groups=new Map<string,Transaction[]>();
 for(const row of rows){const date=row.date||'';groups.set(date,[...(groups.get(date)||[]),row]);}
 return [...groups].sort(([a],[b])=>b.localeCompare(a)).map(([date,transactions])=>({date,transactions}));
}
