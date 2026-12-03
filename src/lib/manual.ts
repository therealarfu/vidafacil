import type {Transaction} from '../types';
import {issues,parseDate,parseMoney} from './parsers';

export function createManualTransaction(fields:Record<string,string>,rows:Transaction[]):Transaction {
 const amount=parseMoney(fields.amount);
 if(amount===null||amount<=0) throw Error('Informe um valor maior que zero, como 125,50.');
 const date=parseDate(fields.date),due=parseDate(fields.due);
 if(fields.due&&!due) throw Error('Informe um vencimento válido.');
 if(date>parseDate(new Date())&&fields.status==='Realizado') throw Error('Para uma data futura, selecione a situação Previsto.');
 if(!['Entrada','Saída'].includes(fields.kind)) throw Error('Escolha entrada ou saída.');
 if(!['Realizado','Previsto'].includes(fields.status)) throw Error('Escolha realizado ou previsto.');
 const transaction:Transaction={
  id:`manual-${crypto.randomUUID()}`,row:Math.max(1,...rows.map(t=>t.row))+1,
  date,description:fields.description?.trim()||'',amount,kind:fields.kind as Transaction['kind'],
  category:fields.category?.trim()||'Não categorizado',
  nature:['Negócio','Pessoal'].includes(fields.nature)?fields.nature as Transaction['nature']:'Não identificado',
  due,status:fields.status as Transaction['status'],excluded:false,warnings:[],
  original:{Origem:'Cadastro manual',Data:date,Descrição:fields.description?.trim()||'',Valor:fields.amount,Tipo:fields.kind,Categoria:fields.category?.trim()||'Não categorizado',Natureza:fields.nature,Vencimento:due,Situação:fields.status}
 };
 const errors=issues(transaction);
 if(errors.length) throw Error(errors.join('. '));
 return transaction;
}
