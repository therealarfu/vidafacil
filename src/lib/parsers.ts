import * as XLSX from 'xlsx';
import Papa from 'papaparse';
import type {Field,Mapping,Source,Transaction,Kind,Nature} from '../types';
export const norm=(s:unknown)=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export const fields:Record<Field,string>={date:'Data',description:'Descrição',amount:'Valor único',kind:'Tipo (entrada/saída)',category:'Categoria',nature:'Pessoal ou negócio',credit:'Coluna de entradas',debit:'Coluna de saídas',due:'Vencimento (opcional)',status:'Situação (realizado/previsto)'};
const aliases:Record<Field,string[]>={date:['data','data da transacao','data transacao','date','data movimentacao','data da movimentacao'],description:['descricao','historico','description','lancamento','movimentacao'],amount:['valor','valor r$','valor (r$)','amount','total'],kind:['tipo','tipo de movimentacao','tipo da movimentacao','natureza da operacao'],category:['categoria','category','grupo'],nature:['natureza','pessoal/empresarial','pessoal ou empresarial','pessoal/negocio','origem'],credit:['entrada','entradas','credito','credit','receita'],debit:['saida','saidas','debito','debit','despesa'],due:['vencimento','data de vencimento','data vencimento'],status:['situacao','status','pagamento']};
export function inferMapping(headers:string[]):Mapping {return Object.fromEntries(Object.keys(fields).map(key=>[key,String(headers.findIndex(h=>aliases[key as Field].includes(norm(h))))])).valueOf() as Mapping;}
export function headersFor(rows:unknown[][],header:number){const width=Math.max(0,...rows.slice(header).map(r=>r.length));return Array.from({length:width},(_,i)=>String(rows[header]?.[i]??'').trim()||`Coluna ${i+1}`);}
export async function readFile(file:File):Promise<Source>{
 if(!/\.(xlsx|xls|csv)$/i.test(file.name))throw Error('Escolha um arquivo Excel (.xlsx ou .xls) ou CSV.');
 if(file.size>10*1024*1024)throw Error('O limite deste protótipo é 10 MB por arquivo. Divida a planilha em arquivos menores.');
 if(!file.size)throw Error('Este arquivo está vazio. Escolha uma planilha com registros.');
 const buffer=await file.arrayBuffer();let sheets:Source['sheets'];const warnings:string[]=[];
 if(/\.csv$/i.test(file.name)){
  let text=new TextDecoder('utf-8').decode(buffer);if(text.includes('\uFFFD')){text=new TextDecoder('windows-1252').decode(buffer);warnings.push('Arquivo lido como Windows-1252. Confira os acentos nas descrições.');}
  const result=Papa.parse<string[]>(text,{skipEmptyLines:false});
  if(result.errors.some(e=>e.type==='Quotes'))throw Error('Há aspas incompletas no CSV. Corrija o arquivo e importe novamente.');
  result.errors.forEach(e=>warnings.push(`CSV: ${e.code}. Confira as colunas antes de continuar.`));
  sheets=[{name:'CSV',rows:result.data}];
 }else{
  const book=XLSX.read(buffer,{type:'array',cellDates:true});
  sheets=book.SheetNames.map(name=>({name,rows:XLSX.utils.sheet_to_json<unknown[]>(book.Sheets[name],{header:1,defval:'',raw:true,blankrows:true})}));
 }
 if(!sheets.length||sheets.every(s=>s.rows.every(r=>r.every(v=>String(v??'').trim()===''))))throw Error('A planilha não contém dados.');
 if(sheets.some(s=>s.rows.length>10001))throw Error('Cada aba pode ter até 10.000 registros neste protótipo.');
 return {name:file.name,size:file.size,sheets,warnings};
}
export function parseMoney(raw:unknown):number|null{
 if(typeof raw==='number')return Number.isFinite(raw)&&Math.abs(raw)<1e12?Math.round(raw*100):null;
 let s=String(raw??'').trim();if(!s)return null;
 const negative=/^\(.*\)$/.test(s);s=s.replace(/^\((.*)\)$/,'$1').replace(/R\$|\s/gi,'');
 if(!/^[+-]?[\d.,]+$/.test(s))return null;
 if(s.includes(',')&&s.includes('.')){if(s.lastIndexOf(',')>s.lastIndexOf('.')){if(!/^[+-]?\d{1,3}(\.\d{3})*,\d{1,2}$/.test(s))return null;s=s.replace(/\./g,'').replace(',','.');}else{if(!/^[+-]?\d{1,3}(,\d{3})*\.\d{1,2}$/.test(s))return null;s=s.replace(/,/g,'');}}
 else if(s.includes(',')){if(!/^[+-]?\d+,\d{1,2}$/.test(s))return null;s=s.replace(',','.');}
 else if(!/^[+-]?\d+(\.\d{1,2})?$/.test(s))return null;
 const n=Number(s);return Number.isFinite(n)&&Math.abs(n)<1e12?Math.round(n*100)*(negative?-1:1):null;
}
export function parseDate(raw:unknown):string{
 if(raw instanceof Date&&!isNaN(raw.valueOf()))return `${raw.getFullYear()}-${String(raw.getMonth()+1).padStart(2,'0')}-${String(raw.getDate()).padStart(2,'0')}`;
 if(typeof raw==='number'&&raw>0&&raw<2958466){const d=XLSX.SSF.parse_date_code(raw);return d?validDate(d.y,d.m,d.d):'';}
 const s=String(raw??'').trim();let m=s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[ T].*)?$/);if(m)return validDate(+m[1],+m[2],+m[3]);
 m=s.match(/^(\d{1,2})[/.\-](\d{1,2})[/.\-](\d{4})$/);return m?validDate(+m[3],+m[2],+m[1]):'';
}
function validDate(y:number,m:number,d:number){const dt=new Date(Date.UTC(y,m-1,d));return y>=1900&&dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d?`${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`:'';}
export function guessCategory(description:string,kind:Kind){const n=norm(description);if(/fornecedor/.test(n))return 'Fornecedores';if(/material|ingrediente|embalage/.test(n))return 'Materiais';if(/combustivel|uber|transporte|onibus/.test(n))return 'Transporte';if(/almoco|aliment|lanche/.test(n))return 'Alimentação';if(/imposto|\bdas\b/.test(n))return 'Impostos';if(/energia|internet|aluguel|agua/.test(n))return 'Contas';if(kind==='Entrada'&&/venda/.test(n))return 'Vendas';if(kind==='Entrada'&&/servico/.test(n))return 'Serviços';return 'Não categorizado';}
export function normalizeRows(rows:unknown[][],header:number,m:Mapping,positiveAsEntry=false):Transaction[]{
 const headers=headersFor(rows,header);const result:Transaction[]=[];
 rows.slice(header+1).forEach((raw,i)=>{
 if(raw.every(v=>String(v??'').trim()===''))return;
 const get=(f:Field)=>Number(m[f])>=0?raw[Number(m[f])]:'';
 const warnings:string[]=[];let amount=parseMoney(get('amount'));let kind:Kind='';const k=norm(get('kind'));
 if(['entrada','credito','receita','recebimento','c','credit'].includes(k))kind='Entrada';else if(['saida','debito','despesa','pagamento','d','debit'].includes(k))kind='Saída';
 if(+m.credit>=0||+m.debit>=0){const c=parseMoney(get('credit')),d=parseMoney(get('debit'));if(c!==null&&c!==0&&d!==null&&d!==0){amount=null;warnings.push('Entrada e saída preenchidas na mesma linha. Separe ou corrija o valor.');}else if((String(get('credit')??'').trim()&&c===null)||(String(get('debit')??'').trim()&&d===null)){amount=null;warnings.push('Valor inválido na coluna de entrada ou saída.');}else if(c!==null&&c!==0){amount=Math.abs(c);kind='Entrada';if(c<0)warnings.push('Crédito negativo: confirme o tipo.');}else if(d!==null&&d!==0){amount=Math.abs(d);kind='Saída';if(d<0)warnings.push('Débito negativo: confirme o tipo.');}else{amount=c??d;}}
 else if(amount!==null){if(!kind){if(amount<0)kind='Saída';else if(positiveAsEntry)kind='Entrada';}else if(amount<0&&kind==='Entrada'){warnings.push('Valor negativo com tipo Entrada. Confirme antes de analisar.');kind='';}amount=Math.abs(amount);}
 const n=norm(get('nature'));const nature:Nature=['negocio','empresarial','empresa','pj','profissional'].includes(n)?'Negócio':['pessoal','pf'].includes(n)?'Pessoal':'Não identificado';
 const st=norm(get('status'));let status:Transaction['status']=+m.status<0?'Realizado':['pago','paga','realizado','realizada','recebido','recebida','concluido'].includes(st)?'Realizado':['previsto','prevista','pendente','a pagar','a receber','em aberto'].includes(st)?'Previsto':'';
 const date=parseDate(get('date'));const due=parseDate(get('due'));const today=parseDate(new Date());
 if(+m.status<0&&due>today){status='';warnings.push('Vencimento futuro sem situação: confirme se já foi pago/recebido ou se é previsto.');}
 if(date>today&&status==='Realizado'){status='Previsto';warnings.push('Data futura: tratado como previsto. Confirme a situação.');}
 if(String(get('due')??'').trim()&&!due)warnings.push('Vencimento não reconhecido. Corrija a data.');
 const description=String(get('description')??'').trim();const category=String(get('category')??'').trim()||guessCategory(description,kind);
 if(!String(get('category')??'').trim()&&category!=='Não categorizado')warnings.push('Categoria sugerida por palavras-chave. Confira.');
 result.push({id:`r-${header+i+2}`,row:header+i+2,date,description,amount,kind,category,nature,due,status,excluded:false,warnings,original:Object.fromEntries(headers.map((h,j)=>[`${h} [${j+1}]`,raw[j] instanceof Date?parseDate(raw[j]):String(raw[j]??'')]))});
 });return result;
}
export function issues(t:Transaction){return [!t.date&&'Informe uma data válida',!t.description.trim()&&'Informe a descrição',(t.amount===null||!Number.isSafeInteger(t.amount)||t.amount<0)&&'Corrija o valor (use 1250,50)',!t.kind&&'Escolha entrada ou saída',!t.status&&'Defina realizado ou previsto'].filter(Boolean) as string[];}
