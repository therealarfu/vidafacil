import {useState} from 'react';
import {ChevronLeft,ChevronRight,Star,Pin} from 'lucide-react';
import type {Transaction} from '../types';
import {parseDate} from '../lib/parsers';
import {dateBR,money,summarize} from '../lib/finance';
import {DayNotes} from './DayNotes';
import type {Plans,DayPlan} from '../lib/plans';
import {Transactions} from './Transactions';

export function Calendar({rows,setRows,onReport,initialDate,plans,onPlanChange}:{initialDate:string;plans:Plans;onPlanChange:(date:string,patch:Partial<DayPlan>)=>void;rows:Transaction[];setRows:(rows:Transaction[])=>void;onReport:()=>void}) {
 const [selected,setSelected]=useState(initialDate);
 const [month,setMonth]=useState(()=>selected.slice(0,7));
 const [y,m]=month.split('-').map(Number);
 const first=new Date(y,m-1,1,12),offset=(first.getDay()+6)%7,days=new Date(y,m,0).getDate();
 const summary=summarize(rows.filter(t=>t.date===selected));
 function select(date:string){if(!parseDate(date))return;setSelected(date);setMonth(date.slice(0,7));}
 function move(delta:number){setMonth(parseDate(new Date(y,m-1+delta,1,12)).slice(0,7));}
 return <><div className="page-heading"><div><span className="eyebrow">SEU ESPAÇO</span><h1>Calendário financeiro</h1><p>Escolha um dia para consultar, adicionar ou corrigir suas movimentações.</p></div></div>
 <section className="card calendar"><div className="calendar-toolbar"><button className="icon-button" aria-label="Mês anterior" onClick={()=>move(-1)}><ChevronLeft/></button><h2>{first.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</h2><button className="icon-button" aria-label="Próximo mês" onClick={()=>move(1)}><ChevronRight/></button><label>Ir para uma data<input aria-label="Ir para uma data" type="date" value={selected} onChange={e=>select(e.target.value)}/></label><button className="button secondary" onClick={()=>select(parseDate(new Date()))}>Hoje</button></div>
 <div className="calendar-grid">{['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map(day=><strong key={day}>{day}</strong>)}{Array.from({length:offset},(_,i)=><span key={`blank-${i}`}/>)}{Array.from({length:days},(_,i)=>{const date=`${month}-${String(i+1).padStart(2,'0')}`,count=rows.filter(t=>!t.excluded&&t.date===date).length;return <button key={date} className={`calendar-day ${date===selected?'selected':''}`} aria-pressed={date===selected} aria-label={`${dateBR(date)}, ${count} movimentações${plans[date]?.favorite?", favoritado":""}${plans[date]?.note?", com anotação":""}`} onClick={()=>setSelected(date)}><span>{i+1}</span><span className="calendar-markers">{plans[date]?.favorite&&<Star size={12} fill="currentColor"/>}{plans[date]?.note&&<Pin size={12}/>}</span>{count>0&&<small>{count} registro{count>1?'s':''}</small>}</button>;})}</div>
 <p className="calendar-summary" role="status">{dateBR(selected)} · Entradas: {money(summary.income)} · Saídas: {money(summary.expense)} · Saldo: {money(summary.balance)} · {summary.pending.length} prevista(s)</p></section>
 <DayNotes key={`note-${selected}`} date={selected} plan={plans[selected]} onChange={onPlanChange}/><Transactions key={selected} rows={rows} setRows={setRows} onReport={onReport} dateFilter={selected}/></>;
}
