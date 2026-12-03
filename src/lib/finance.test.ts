import {describe,it,expect} from 'vitest';
import * as XLSX from 'xlsx';
import {parseMoney,parseDate,inferMapping,normalizeRows,issues,readFile} from './parsers';
import {filterRows,summarize,reportFor,defaultFilters} from './finance';
import {demoTransactions} from '../data/demo';
describe('Valores e datas',()=>{
 it('interpreta centavos e sinais sem arredondamento acumulado',()=>{expect(['R$ 1.250,50','1250,50','1250.50',1250.5].map(parseMoney)).toEqual([125050,125050,125050,125050]);expect(parseMoney('(25,50)')).toBe(-2550);expect(parseMoney('-0,10')).toBe(-10);expect(parseMoney('1.234')).toBeNull();expect(parseMoney('valor 10')).toBeNull();expect(parseMoney('')).toBeNull();});
 it('rejeita datas impossíveis e aceita data brasileira, ISO e serial Excel',()=>{expect(parseDate('31/02/2026')).toBe('');expect(parseDate('29/02/2024')).toBe('2024-02-29');expect(parseDate('2026-03-01')).toBe('2026-03-01');expect(parseDate('01/03/2026')).toBe('2026-03-01');expect(parseDate(46082)).toBe('2026-03-01');});
});
describe('Revisão sem perda silenciosa',()=>{
 it('preserva inválidos, remove apenas vazios e não assume natureza ou tipo positivo',()=>{const r=[['Data','Histórico','Valor'],['01/03/2026','Teste','25'],['02/03/2026','Gasto','-10'],['','Sem data','x'],['','','']];const t=normalizeRows(r,0,inferMapping(r[0]));expect(t.length).toBe(3);expect(t[0].kind).toBe('');expect(t[0].nature).toBe('Não identificado');expect(t[1].kind).toBe('Saída');expect(t[1].amount).toBe(1000);expect(issues(t[2]).length).toBeGreaterThan(0);expect(t[2].original['Valor [3]']).toBe('x');});
 it('reconhece crédito/débito e sinaliza conflito',()=>{const r=[['Data da transação','Histórico','Crédito','Débito'],['01/03/2026','A',100,''],['02/03/2026','B','',30],['03/03/2026','C',100,30]];const t=normalizeRows(r,0,inferMapping(r[0] as string[]));expect(t[0].kind).toBe('Entrada');expect(t[1].kind).toBe('Saída');expect(t[2].amount).toBeNull();});
 it('não trata status desconhecido como realizado',()=>{const r=[['Data','Descrição','Valor','Tipo','Situação'],['01/03/2026','Teste',100,'Entrada','cancelado']];const t=normalizeRows(r,0,inferMapping(r[0] as string[]));expect(issues(t[0])).toContain('Defina realizado ou previsto');});
});
describe('Cálculos e filtros',()=>{
 it('totaliza a demonstração em centavos e separa previsões',()=>{const s=summarize(demoTransactions());expect(s.income).toBe(438000);expect(s.expense).toBe(160000);expect(s.balance).toBe(278000);expect(s.count).toBe(18);expect(s.pending).toHaveLength(1);});
 it('propaga edições, exclusões e filtros aos indicadores e relatório',()=>{let rows=demoTransactions();rows[0].amount=50000;rows[1].excluded=true;const s=summarize(filterRows(rows,{...defaultFilters,start:'2026-03-01',end:'2026-03-31',nature:'Negócio'}));expect(s.income).toBe(188000);expect(s.expense).toBe(45500);const r=reportFor(filterRows(rows,{...defaultFilters,kind:'Saída',category:'Materiais'}));expect(r.stats.income).toBe(0);expect(r.stats.expense).toBe(82000);});
 it('não inventa compromisso nem relatório quando vazio',()=>{const r=reportFor([]);expect(r.stats.balance).toBe(0);expect(r.summary).toContain('Nenhuma');expect(r.commitments).toContain('Não há informações suficientes');});
});
describe('Arquivos reais',()=>{
 it('lê CSV com vírgula decimal e delimitador ponto e vírgula',async()=>{const src=await readFile(new File(['Data;Descrição;Valor\n01/03/2026;Venda;"1.250,50"'],'teste.csv'));expect(src.sheets[0].rows[1][2]).toBe('1.250,50');});
 it('lê XLSX e XLS com múltiplas abas',async()=>{for(const ext of ['xlsx','xls'] as const){const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Data','Valor'],['01/03/2026',100]]),'Março');XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['A'],['B']]),'Outra');const bytes=XLSX.write(wb,{type:'array',bookType:ext==='xls'?'biff8':'xlsx'});const src=await readFile(new File([bytes],`teste.${ext}`));expect(src.sheets).toHaveLength(2);expect(src.sheets[0].rows[1][1]).toBe(100);}});
 it('rejeita arquivo vazio e cabeçalho sem registros não gera linhas',async()=>{await expect(readFile(new File([],'vazio.csv'))).rejects.toThrow('vazio');expect(normalizeRows([['Data','Valor']],0,inferMapping(['Data','Valor']))).toHaveLength(0);});
});
