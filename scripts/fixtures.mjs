import {createServer} from 'vite';
import fs from 'node:fs/promises';
import XLSX from 'xlsx';
import * as fsSync from 'node:fs';
XLSX.set_fs(fsSync);
const server=await createServer({server:{middlewareMode:true}});
try {
const {exampleRows,demoTransactions}=await server.ssrLoadModule('/src/data/demo.ts');
const {exportPDF}=await server.ssrLoadModule('/src/lib/exports.ts');
await fs.mkdir('exemplos',{recursive:true});
for(const [name,rows] of [['VidaFacil-modelo',[exampleRows[0],...exampleRows.slice(1,5)]],['VidaFacil-demonstracao',exampleRows]]){
const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),'Movimentações');XLSX.writeFile(wb,`exemplos/${name}.xlsx`);await fs.writeFile(`exemplos/${name}.csv`,'\uFEFF'+XLSX.utils.sheet_to_csv(wb.Sheets['Movimentações'],{FS:';'}));
}
const multi=XLSX.utils.book_new();XLSX.utils.book_append_sheet(multi,XLSX.utils.aoa_to_sheet([['INSTRUÇÃO'],['Selecione a aba Dados no site.']]),'Leia-me');XLSX.utils.book_append_sheet(multi,XLSX.utils.aoa_to_sheet([['Data da transação','Histórico','Crédito','Débito','Natureza'],['01/03/2026','Venda',250,'','Negócio'],['02/03/2026','Material','',85,'Negócio'],['03/03/2026','Almoço','',45,'Pessoal']]),'Dados');XLSX.writeFile(multi,'exemplos/duas-abas.xlsx');XLSX.writeFile(multi,'exemplos/duas-abas.xls');
await fs.writeFile('exemplos/revisao-pendencias.csv','\uFEFFData;Descrição;Valor;Tipo;Natureza\n31/02/2026;Data inválida;50;Saída;Negócio\n01/03/2026;Sem tipo;120;;\n02/03/2026;Valor inválido;abc;Entrada;\n03/03/2026;Compra;-30;Saída;Pessoal\n;;;;\n');
const pdf=exportPDF(demoTransactions(),{start:'',end:'',category:'',kind:'',nature:''},true,false);await fs.writeFile('exemplos/relatorio-demonstracao.pdf',new Uint8Array(pdf.output('arraybuffer')));
console.log('Planilhas e PDF gerados. Páginas do PDF:',pdf.getNumberOfPages());
}finally{await server.close();}
