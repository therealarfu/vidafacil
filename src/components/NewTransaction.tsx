import {useState} from 'react';
import type {FormEvent} from 'react';
import {Plus, X} from 'lucide-react';
import type {Transaction} from '../types';
import {parseDate} from '../lib/parsers';
import {createManualTransaction} from '../lib/manual';

export function NewTransaction({rows,onAdd,defaultDate}:{rows:Transaction[];onAdd:(t:Transaction)=>void;defaultDate?:string}) {
 const [open,setOpen]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 function submit(event:FormEvent<HTMLFormElement>) {
  event.preventDefault();
  const fields=Object.fromEntries(new FormData(event.currentTarget).entries()) as Record<string,string>;
  try {
   const transaction=createManualTransaction(fields,rows);
   onAdd(transaction);setOpen(false);setError('');
   setMessage(`“${transaction.description}” adicionada. ${transaction.status==='Previsto'?'Registro previsto: não entra no saldo realizado.':'Os totais já foram atualizados.'}`);
  } catch(error) {setError(error instanceof Error?error.message:'Confira os campos e tente novamente.');}
 }
 return <section className="card manual-entry" aria-label="Cadastro manual de movimentações">
  <div className="table-toolbar"><div><h2>Movimentações do dia a dia</h2><p>Adicione novos registros sem importar outra planilha.</p></div><button className="button" aria-expanded={open} aria-controls="new-transaction-form" onClick={()=>{setOpen(!open);setError('');setMessage('');}}>{open?<X size={18}/>:<Plus size={18}/>} {open?'Fechar formulário':'Nova transação'}</button></div>
  {message&&<p className="notice success" role="status">{message}</p>}
  {open&&<form id="new-transaction-form" onSubmit={submit}>
   <div className="manual-grid">
    <label>Descrição *<input autoFocus name="description" required maxLength={250} placeholder="Ex.: Venda de hambúrgueres"/></label>
    <label>Data *<input name="date" type="date" required defaultValue={defaultDate||parseDate(new Date())}/></label>
    <label>Valor (R$) *<input name="amount" inputMode="decimal" required placeholder="Ex.: 125,50"/><small>Use um valor positivo; o tipo define entrada ou saída.</small></label>
    <label>Tipo *<select name="kind" required defaultValue=""><option value="" disabled>Selecione</option><option>Entrada</option><option>Saída</option></select></label>
    <label>Categoria<input name="category" list="categories" placeholder="Ex.: Vendas ou Materiais"/></label>
    <label>Natureza *<select name="nature" defaultValue="Não identificado"><option>Não identificado</option><option>Negócio</option><option>Pessoal</option></select></label>
    <label>Situação *<select name="status" defaultValue={defaultDate&&defaultDate>parseDate(new Date())?'Previsto':'Realizado'}><option>Realizado</option><option>Previsto</option></select></label>
    <label>Vencimento (opcional)<input name="due" type="date"/></label>
   </div>
   <p className="small">Previstos ficam fora do saldo realizado. Para uma data futura, escolha “Previsto”. Você poderá editar ou excluir o registro na tabela.</p>
   {error&&<p className="notice warning" role="alert">{error}</p>}
   <div className="actions"><button className="button" type="submit">Adicionar transação</button><button className="button secondary" type="button" onClick={()=>{setOpen(false);setError('');}}>Cancelar</button></div>
  </form>}
 </section>;
}
