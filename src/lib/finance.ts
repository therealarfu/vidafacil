import type {Transaction,Filters} from '../types';
import {issues} from './parsers';
export const money=(cents:number)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(cents/100);
export const dateBR=(s:string)=>s?s.split('-').reverse().join('/'):'Sem data';
export const defaultFilters:Filters={start:'',end:'',category:'',kind:'',nature:''};
export function filterRows(rows:Transaction[],f:Filters){return rows.filter(t=>!t.excluded&&(!f.start||t.date>=f.start)&&(!f.end||t.date<=f.end)&&(!f.category||t.category===f.category)&&(!f.kind||t.kind===f.kind)&&(!f.nature||t.nature===f.nature));}
export function summarize(rows:Transaction[]){
 const valid=rows.filter(t=>!t.excluded&&!issues(t).length&&t.status==='Realizado');
 const income=valid.filter(t=>t.kind==='Entrada').reduce((s,t)=>s+t.amount!,0),expense=valid.filter(t=>t.kind==='Saída').reduce((s,t)=>s+t.amount!,0);
 const months:Record<string,{month:string;Entradas:number;Saídas:number}>= {},cats:Record<string,number>={},daily:Record<string,number>={};
 for(const t of valid){const m=t.date.slice(0,7);months[m]??={month:m,Entradas:0,Saídas:0};months[m][t.kind==='Entrada'?'Entradas':'Saídas']+=t.amount!/100;if(t.kind==='Saída')cats[t.category]=(cats[t.category]??0)+t.amount!;daily[t.date]=(daily[t.date]??0)+(t.kind==='Entrada'?t.amount!:-t.amount!);}
 let running=0;const evolution=Object.keys(daily).sort().map(date=>({date,saldo:(running+=daily[date])/100}));
 const categories=Object.entries(cats).map(([name,cents])=>({name,cents,value:cents/100})).sort((a,b)=>b.cents-a.cents);
 const nature=['Negócio','Pessoal','Não identificado'].map(name=>{const r=valid.filter(t=>t.nature===name);return {name,count:r.length,Entradas:r.filter(t=>t.kind==='Entrada').reduce((s,t)=>s+t.amount!/100,0),Saídas:r.filter(t=>t.kind==='Saída').reduce((s,t)=>s+t.amount!/100,0)};});
 return {valid,income,expense,balance:income-expense,count:valid.length,months:Object.values(months).sort((a,b)=>a.month.localeCompare(b.month)),categories,evolution,nature,pending:rows.filter(t=>!t.excluded&&t.status==='Previsto'),invalid:rows.filter(t=>!t.excluded&&issues(t).length)};
}
export function reportFor(rows:Transaction[]){const s=summarize(rows);const dates=s.valid.map(t=>t.date).sort();const period=dates.length?`${dateBR(dates[0])} a ${dateBR(dates.at(-1)!)}`:'Sem movimentações realizadas';const highlights:string[]=[];const recommendations:string[]=[];
 const top=s.categories[0];if(top&&s.expense){highlights.push(`${top.name} concentra ${Math.round(top.cents/s.expense*100)}% das saídas (${money(top.cents)}).`);if(top.cents/s.expense>=.4)recommendations.push(`Acompanhe os registros de ${top.name.toLowerCase()} ao conferir suas despesas.`);}
 const deficit=s.months.filter(m=>m.Saídas>m.Entradas);if(deficit.length)highlights.push(`As saídas superaram as entradas em ${deficit.map(m=>m.month.split('-').reverse().join('/')).join(', ')}. Isso descreve somente os registros selecionados.`);
 const unknown=s.valid.filter(t=>t.nature==='Não identificado').length;if(unknown){highlights.push(`${unknown} movimentação(ões) ainda sem identificação pessoal ou do negócio.`);recommendations.push('Identifique esses registros para consultar as contas do negócio separadamente.');}
 if(s.nature[0].count&&s.nature[1].count)highlights.push('Há registros pessoais e do negócio nesta seleção. Use o filtro de natureza para consultar cada grupo.');
 const uncat=s.valid.filter(t=>t.category==='Não categorizado').length;if(uncat)recommendations.push(`Revise a categoria de ${uncat} registro(s) para detalhar melhor as despesas.`);
 if(!recommendations.length)recommendations.push('Confira se todas as entradas e saídas do período estão na planilha antes de usar o resumo.');
 const summary=s.count?`No período de ${period}, os ${s.count} registros realizados selecionados somam ${money(s.income)} em entradas e ${money(s.expense)} em saídas. O saldo das movimentações é ${s.balance<0?'negativo':s.balance>0?'positivo':'zero'}: ${money(s.balance)}.`:'Nenhuma movimentação realizada corresponde aos filtros. Ajuste a seleção para gerar seu resumo.';
 const commitments=s.pending.length?`${s.pending.length} compromisso(s) previsto(s), fora do saldo realizado. Entradas previstas: ${money(s.pending.filter(t=>t.kind==='Entrada').reduce((a,t)=>a+(t.amount??0),0))}. Saídas previstas: ${money(s.pending.filter(t=>t.kind==='Saída').reduce((a,t)=>a+(t.amount??0),0))}. Confira vencimentos e situação na tabela.`:'Não há informações suficientes nesta seleção para analisar compromissos futuros.';
 return {summary,period,highlights,recommendations,commitments,stats:s};}
