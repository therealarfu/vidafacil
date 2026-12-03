import {describe,it,expect} from 'vitest';
import {createManualTransaction} from './manual';
import {demoTransactions} from '../data/demo';
import {summarize} from './finance';

const fields={date:'2026-03-20',description:'Nova venda',amount:'125,50',kind:'Entrada',category:'Vendas',nature:'Negócio',status:'Realizado',due:''};
describe('Cadastro manual',()=>{
 it('acrescenta ao importado sem perder registros e atualiza o saldo em centavos',()=>{
  const rows=demoTransactions(),before=summarize(rows),t=createManualTransaction(fields,rows);
  const next=[...rows,t],after=summarize(next);
  expect(next).toHaveLength(rows.length+1);expect(after.income).toBe(before.income+12550);expect(after.balance).toBe(before.balance+12550);
  expect(t.row).toBe(Math.max(...rows.map(r=>r.row))+1);expect(t.original.Origem).toBe('Cadastro manual');
  expect(createManualTransaction(fields,next).id).not.toBe(t.id);
 });
 it('separa despesa prevista e aceita começar sem planilha',()=>{
  const t=createManualTransaction({...fields,kind:'Saída',status:'Previsto',due:'2026-12-30'},[]);
  expect(summarize([t]).balance).toBe(0);expect(summarize([t]).pending).toHaveLength(1);
  expect(summarize([{...t,status:'Realizado'}]).balance).toBe(-12550);
 });
 it('bloqueia valores inválidos, descrição vazia e datas impossíveis',()=>{
  for(const amount of ['','abc','-10','0','1.234']) expect(()=>createManualTransaction({...fields,amount},[])).toThrow();
  expect(()=>createManualTransaction({...fields,description:'   '},[])).toThrow();
  expect(()=>createManualTransaction({...fields,date:'2026-02-31'},[])).toThrow();
  expect(()=>createManualTransaction({...fields,date:'2099-01-01'},[])).toThrow('Previsto');
 });
});
