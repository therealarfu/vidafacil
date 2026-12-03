export type DayPlan={note:string;favorite:boolean};
export type Plans=Record<string,DayPlan>;
export const plansKey='vidafacil.calendar.v1';
export function decodePlans(raw:string|null):Plans {
 if(!raw)return {};
 const value=JSON.parse(raw);const result:Plans={};
 if(!value||typeof value!=='object'||Array.isArray(value))return result;
 for(const [date,plan] of Object.entries(value)){
  if(/^\d{4}-\d{2}-\d{2}$/.test(date)&&plan&&typeof plan==='object'&&'note' in plan&&typeof plan.note==='string'&&'favorite' in plan&&typeof plan.favorite==='boolean')result[date]={note:plan.note.slice(0,3000),favorite:plan.favorite};
 }
 return result;
}
export function changePlan(plans:Plans,date:string,patch:Partial<DayPlan>):Plans {
 const next={...plans,[date]:{...(plans[date]??{note:'',favorite:false}),...patch}};
 if(!next[date].note.trim()&&!next[date].favorite)delete next[date];
 return next;
}
