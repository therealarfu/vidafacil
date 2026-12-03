export type Nature = 'Negócio' | 'Pessoal' | 'Não identificado';
export type Kind = 'Entrada' | 'Saída' | '';
export type Transaction = {id:string; row:number; date:string; description:string; amount:number|null; kind:Kind; category:string; nature:Nature; due:string; status:'Realizado'|'Previsto'|''; excluded:boolean; original:Record<string,string>; warnings:string[]};
export type Field = 'date'|'description'|'amount'|'kind'|'category'|'nature'|'credit'|'debit'|'due'|'status';
export type Mapping = Record<Field,string>;
export type Sheet = {name:string; rows:unknown[][]};
export type Source = {name:string; size:number; sheets:Sheet[]; warnings:string[]};
export type Filters = {start:string;end:string;category:string;kind:string;nature:string};
