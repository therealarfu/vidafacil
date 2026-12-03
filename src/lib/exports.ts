import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import {jsPDF} from 'jspdf';
import type {Transaction,Filters} from '../types';
import {reportFor,money,dateBR} from './finance';
import {exampleRows} from '../data/demo';
export function download(blob:Blob,name:string){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function exportCSV(rows:Transaction[]){const records=rows.map(t=>({Data:dateBR(t.date),Descrição:t.description,Valor:((t.amount??0)/100).toFixed(2).replace('.',','),Tipo:t.kind,Categoria:t.category,Natureza:t.nature,Vencimento:t.due?dateBR(t.due):'',Situação:t.status}));download(new Blob(['\uFEFF'+Papa.unparse(records,{delimiter:';',escapeFormulae:true})],{type:'text/csv;charset=utf-8'}),'VidaFacil-movimentacoes.csv');}
export function downloadModel(){const book=XLSX.utils.book_new();XLSX.utils.book_append_sheet(book,XLSX.utils.aoa_to_sheet([exampleRows[0],...exampleRows.slice(1,5)]),'Movimentações');XLSX.writeFile(book,'VidaFacil-modelo.xlsx');}
export function exportPDF(rows:Transaction[],filters:Filters,demo:boolean,save=true){
 const r=reportFor(rows),s=r.stats;const doc=new jsPDF();const W=210;let y=0;
 const header=(title:string)=>{doc.setFillColor(17,44,70);doc.rect(0,0,W,35,'F');doc.setTextColor(255);doc.setFont('helvetica','bold');doc.setFontSize(23);doc.text('VidaFácil',16,18);doc.setFontSize(10);doc.text(title,16,27);doc.setTextColor(30,50,70);y=47;};
 const page=()=>{doc.addPage();header('Relatório financeiro • continuação');};
 const text=(value:string,size=11,bold=false)=>{doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);const lines=doc.splitTextToSize(value,178) as string[];for(const line of lines){if(y>272)page();doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);doc.text(line,16,y);y+=size*.48;}y+=4;};
 header('Relatório das movimentações');text(r.period,16,true);text(demo?'DADOS FICTÍCIOS • Demonstração acadêmica':'Dados importados e revisados pelo usuário',10);
 text(`Filtros: ${filters.start||'início disponível'} até ${filters.end||'fim disponível'}; ${filters.category||'todas as categorias'}; ${filters.kind||'entradas e saídas'}; ${filters.nature||'todas as naturezas'}.`,9);
 for(const [label,v] of [['Entradas',s.income],['Saídas',s.expense],['Saldo das movimentações',s.balance]] as const)text(`${label}: ${money(v)}`,14,true);
 text(`${s.count} movimentações realizadas. ${s.pending.length} previstas, fora do saldo.`,10);text(r.summary);
 text('Destaques',13,true);for(const h of r.highlights.length?r.highlights:['Não há destaques adicionais para esta seleção.'])text(h);
 text('Próximos passos',13,true);for(const a of r.recommendations)text(a);text('Compromissos',13,true);text(r.commitments);for(const t of s.pending)text(`${t.description} - ${t.kind}: ${money(t.amount??0)} - vencimento: ${t.due?dateBR(t.due):'não informado'}.`,10);
 text('Saldo de caixa não é lucro. Este resumo considera apenas os registros e filtros selecionados, sem saldo inicial. Protótipo acadêmico; não substitui acompanhamento contábil.',9);
 page();text('Entradas e saídas por mês',16,true);
 const max=Math.max(1,...s.months.flatMap(m=>[m.Entradas,m.Saídas]));
 for(const m of s.months){if(y>232)page();text(m.month.split('-').reverse().join('/'),11,true);doc.setFillColor(0,143,136);doc.rect(16,y,120*m.Entradas/max,5,'F');doc.setFontSize(9);doc.text(`Entradas ${money(Math.round(m.Entradas*100))}`,140,y+4);y+=9;doc.setFillColor(232,144,76);doc.rect(16,y,120*m.Saídas/max,5,'F');doc.text(`Saídas ${money(Math.round(m.Saídas*100))}`,140,y+4);y+=15;}
 if(y>220)page();text('Despesas por categoria',16,true);for(const c of s.categories){if(y>252)page();text(`${c.name}: ${money(c.cents)} (${s.expense?Math.round(c.cents/s.expense*100):0}%)`,10);doc.setFillColor(0,143,136);doc.rect(16,y,175*c.cents/Math.max(s.expense,1),4,'F');y+=12;}
 if(y>230)page();text('Pessoal e negócio',14,true);for(const n of s.nature)text(`${n.name}: ${n.count} registros; entradas ${money(Math.round(n.Entradas*100))}; saídas ${money(Math.round(n.Saídas*100))}.`,10);
 const count=doc.getNumberOfPages();for(let i=1;i<=count;i++){doc.setPage(i);doc.setFontSize(8);doc.setTextColor(100);doc.text(`VidaFácil • ${i}/${count}`,16,287);}
 if(save)doc.save('VidaFacil-relatorio.pdf');
 return doc;
}
