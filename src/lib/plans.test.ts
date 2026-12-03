import {it,expect} from 'vitest';
import {changePlan,decodePlans} from './plans';
it('preserva anotações ao favoritar e remove somente dias vazios sem estrela',()=>{
 const a=changePlan({},'2026-12-03',{note:'09h — Ana'});
 const b=changePlan(a,'2026-12-03',{favorite:true});
 expect(b['2026-12-03']).toEqual({note:'09h — Ana',favorite:true});
 const c=changePlan(b,'2026-12-03',{note:''});expect(c['2026-12-03'].favorite).toBe(true);
 expect(changePlan(c,'2026-12-03',{favorite:false})).toEqual({});
 expect(a['2026-12-03'].note).toBe('09h — Ana');
});
it('restaura notas salvas e ignora dados com formato incorreto',()=>{
 const plans={'2026-12-03':{note:'Entrega',favorite:true}};
 expect(decodePlans(JSON.stringify(plans))).toEqual(plans);
 expect(decodePlans('{"x":42}')).toEqual({});expect(decodePlans(null)).toEqual({});
});
