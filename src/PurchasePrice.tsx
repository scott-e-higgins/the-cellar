import {useRef,useState,type FormEvent} from 'react'
import type {PurchaseItemRecord} from './lib/cellar-data'
import {supabase} from './lib/supabase'
import {finishSuccessfulAction,type NoticeTone} from './lib/interaction'
import {userError} from './lib/user-error'
export function PurchasePrice({item,wineName,householdId,onSaved,onNotice}:{item:PurchaseItemRecord;wineName:string;householdId:string;onSaved:()=>Promise<void>;onNotice:(text:string,tone?:NoticeTone)=>void}){
 const [editing,setEditing]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');const saving=useRef(false)
 async function save(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!supabase||saving.current)return;const form=e.currentTarget,raw=String(new FormData(form).get('price')??'').trim();const price=raw===''?null:Number(raw)
  if(price!==null&&(!Number.isFinite(price)||price<0)){setMessage('Enter a valid price.');return}
  saving.current=true;setBusy(true);setMessage('')
  try{const unit=price===null?null:Math.round(price*100)/100;const {error}=await supabase.from('purchase_items').update({unit_price:unit,total_cost:unit===null?null:Math.round(unit*item.quantity*100)/100}).eq('household_id',householdId).eq('id',item.id).eq('quantity',item.quantity).select('id').single();if(error)throw error;
   await finishSuccessfulAction({form,refresh:onSaved,finish:()=>setEditing(false),notice:onNotice,message:'Wine price saved.'})
  }catch(error){setMessage(userError(error,'Price could not be saved. Please try again.'))}finally{saving.current=false;setBusy(false)}
 }
 if(!editing)return <button type="button" className="text-button" aria-label={`${item.unitPrice==null?'Set bottle price':'Change bottle price'} · ${wineName}`} onClick={()=>setEditing(true)}>{item.unitPrice==null?'Set price':'Edit'}</button>
 return <form className="workflow-form" aria-busy={busy} onSubmit={save}><label>Price per bottle · {wineName}<input name="price" type="number" inputMode="decimal" min="0" step="0.01" defaultValue={item.unitPrice??''} disabled={busy}/></label><small>Applies only to these {item.quantity} bottle{item.quantity===1?'':'s'}. Other wines are not changed.</small>{message&&<p role="alert">{message}</p>}<div className="form-actions"><button type="button" data-discard className="secondary-button" disabled={busy} onClick={()=>setEditing(false)}>Cancel</button><button className="primary-button" disabled={busy}>Save price</button></div></form>
}
