import {it,expect} from 'vitest';
import {groupByDay} from './days';
import {demoTransactions} from '../data/demo';
it('agrupa datas intercaladas sem perder registros e mantém dias inteiros',()=>{
 const rows=demoTransactions().slice(0,3);
 const input=[rows[0],rows[1],{...rows[2],date:rows[0].date},{...rows[2],id:'missing',date:''}];
 const groups=groupByDay(input);
 expect(groups.map(g=>g.date)).toEqual(['2026-03-02','2026-03-01','']);
 expect(groups[1].transactions).toHaveLength(2);
 expect(groups.flatMap(g=>g.transactions)).toHaveLength(input.length);
 expect(input[0]).toBe(rows[0]);
});
