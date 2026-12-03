import {describe,it,expect} from 'vitest';
import {periodRange} from './periods';
import {importTransactions} from './imports';
import {demoTransactions} from '../data/demo';
import {filterRows,defaultFilters,summarize} from './finance';
describe('Períodos do relatório',()=>{
 it('seleciona dia, semana com virada de ano, mês bissexto e ano completo',()=>{
  expect(periodRange('day','2026-03-05')).toEqual({start:'2026-03-05',end:'2026-03-05'});
  expect(periodRange('week','2026-01-01')).toEqual({start:'2025-12-29',end:'2026-01-04'});
  expect(periodRange('week','2026-01-04')).toEqual({start:'2025-12-29',end:'2026-01-04'});
  expect(periodRange('month','2024-02-20')).toEqual({start:'2024-02-01',end:'2024-02-29'});
  expect(periodRange('year','2026-12-20')).toEqual({start:'2026-01-01',end:'2026-12-31'});
 });
 it('aplica o atalho aos mesmos registros e totais do filtro personalizado',()=>{
  const rows=filterRows(demoTransactions(),{...defaultFilters,...periodRange('month','2026-03-20')});
  expect(summarize(rows).balance).toBe(122500);
 });
});
describe('Importação acumulativa',()=>{
 it('preserva edições e exclusões e impede colisões de identificadores entre arquivos',()=>{
  const old=demoTransactions();old[0].description='Editada';old[1].excluded=true;
  const incoming=demoTransactions(),result=importTransactions(old,incoming,'append');
  expect(result).toHaveLength(38);expect(result[0]).toBe(old[0]);expect(result[1].excluded).toBe(true);
  expect(new Set(result.map(t=>t.id)).size).toBe(result.length);
  expect(new Set(result.map(t=>t.row)).size).toBe(result.length);
  const updated=result.map(t=>t.id===result[19].id?{...t,amount:100}:t);
  expect(updated[0].amount).toBe(old[0].amount);expect(updated[19].amount).toBe(100);
 });
 it('substitui somente quando solicitado e não altera os arrays de origem',()=>{
  const old=demoTransactions(),incoming=demoTransactions().slice(0,1);
  expect(importTransactions(old,incoming,'replace')).toHaveLength(1);
  expect(old).toHaveLength(19);expect(incoming).toHaveLength(1);
 });
 it('uma edição no dia escolhido mantém os outros dias e atualiza totais',()=>{
  const rows=demoTransactions(),id=rows.find(t=>t.date==='2026-03-01')!.id;
  const edited=rows.map(t=>t.id===id?{...t,amount:50000}:t);
  expect(edited).toHaveLength(rows.length);
  expect(summarize(edited).balance).toBe(summarize(rows).balance+2000);
  expect(edited.filter(t=>t.date!=='2026-03-01')).toEqual(rows.filter(t=>t.date!=='2026-03-01'));
 });
});
