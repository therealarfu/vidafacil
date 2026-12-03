import {parseDate} from './parsers';
export type Period='custom'|'day'|'week'|'month'|'year';
export function periodRange(period:Period,anchor:string) {
 if(period==='custom'||!parseDate(anchor)) return {start:'',end:''};
 const [y,m,d]=anchor.split('-').map(Number),start=new Date(y,m-1,d,12),end=new Date(y,m-1,d,12);
 if(period==='week'){start.setDate(d-(start.getDay()+6)%7);end.setTime(start.getTime());end.setDate(start.getDate()+6);}
 if(period==='month'){start.setDate(1);end.setMonth(m,0);}
 if(period==='year'){start.setMonth(0,1);end.setMonth(11,31);}
 return {start:parseDate(start),end:parseDate(end)};
}
