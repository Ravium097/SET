import { haptic } from '../../services/haptics';
import { tr } from '../../i18n/runtime';
/** A short-lived themed dialog. It inherits the current BASE theme variables. */
export function confirmBase(message:string,action=tr('Bestätigen')):Promise<boolean>{
 return new Promise(resolve=>{
  const dialog=document.createElement('dialog');dialog.className='base-confirm';
  const text=document.createElement('p');text.textContent=message;
  const actions=document.createElement('div');actions.className='base-confirm-actions';
  const cancel=document.createElement('button');cancel.type='button';cancel.textContent=tr('Abbrechen');
  const accept=document.createElement('button');accept.type='button';accept.className='primary';accept.textContent=action;
  actions.append(cancel,accept);dialog.append(text,actions);document.body.append(dialog);
  let done=false;const finish=(value:boolean)=>{if(done)return;done=true;void haptic(value?'medium':'selection');dialog.close();dialog.remove();resolve(value);};
  cancel.addEventListener('click',()=>finish(false));accept.addEventListener('click',()=>finish(true));
  dialog.addEventListener('cancel',e=>{e.preventDefault();finish(false)});
  dialog.showModal();cancel.focus();
 });
}
