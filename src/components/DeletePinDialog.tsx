import {useEffect,useRef} from 'react';
import {dateBR} from '../lib/finance';

export function DeletePinDialog({date,onCancel,onConfirm}:{date:string;onCancel:()=>void;onConfirm:()=>void}){
 const cancel=useRef<HTMLButtonElement>(null),confirm=useRef<HTMLButtonElement>(null);
 useEffect(()=>{
  const previous=document.activeElement as HTMLElement|null;
  const overflow=document.body.style.overflow;
  document.body.style.overflow='hidden';cancel.current?.focus();
  return ()=>{document.body.style.overflow=overflow;if(previous?.isConnected)previous.focus();};
 },[]);
 return <div className="modal-backdrop"><section className="modal" role="dialog" aria-modal="true" aria-labelledby="delete-pin-title" aria-describedby="delete-pin-description" onKeyDown={e=>{
  if(e.key==='Escape'){e.preventDefault();onCancel();}
  if(e.key==='Tab'){
   if(e.shiftKey&&document.activeElement===cancel.current){e.preventDefault();confirm.current?.focus();}
   else if(!e.shiftKey&&document.activeElement===confirm.current){e.preventDefault();cancel.current?.focus();}
  }
 }}><h2 id="delete-pin-title">Excluir o pin de {dateBR(date)}?</h2><p id="delete-pin-description">A anotação e o favorito desse dia serão removidos. As movimentações financeiras serão mantidas. Esta ação não pode ser desfeita.</p><div className="actions"><button ref={cancel} type="button" className="button secondary" onClick={onCancel}>Cancelar</button><button ref={confirm} type="button" className="button" onClick={onConfirm}>Excluir pin</button></div></section></div>;
}
