(function(){
'use strict';
const rank=s=>s==='done'?2:s==='opened'?1:0;
const max=3**24;
const alphabet='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function checksum(text){
 let hash=2166136261;
 for(let i=0;i<text.length;i++)hash=Math.imul(hash^text.charCodeAt(i),16777619)>>>0;
 return (hash%1296).toString(36).toUpperCase().padStart(2,'0');
}
function prefix(year,demo){return (demo?'FD':'FL')+String(year).slice(-2)}
function encode(progress,year,demo){
 let n=0;
 for(let d=24;d>=1;d--)n=n*3+rank(progress[d]);
 const payload=n.toString(36).toUpperCase().padStart(8,'0'),p=prefix(year,demo);
 return p+'-'+payload.slice(0,4)+'-'+payload.slice(4)+'-'+checksum(p+payload);
}
function decode(value,year,demo){
 let text=String(value||'').trim();
 if(/^https?:\/\//i.test(text)){
  try{text=new URLSearchParams(new URL(text).hash.slice(1)).get('postep')||''}catch{throw Error('Nieprawidłowy link do postępu.')}
 }
 const s=text.toUpperCase().replace(/[\s-]/g,'');
 const p=prefix(year,demo);
 if(s.length!==14||s.slice(0,4)!==p||![...s].every(c=>alphabet.includes(c)))throw Error('Nieprawidłowy kod tego kalendarza. Sprawdź, czy został przepisany w całości.');
 const payload=s.slice(4,12);
 if(checksum(p+payload)!==s.slice(12))throw Error('Kod zawiera błąd. Skopiuj lub przepisz go ponownie.');
 let n=parseInt(payload,36);
 if(!Number.isSafeInteger(n)||n>=max||n<0)throw Error('Nieprawidłowy zapis postępu.');
 const result={};
 for(let d=1;d<=24;d++){const v=n%3;n=Math.floor(n/3);if(v)result[d]=v===2?'done':'opened'}
 return result;
}
function merge(current,incoming){
 const result={};
 for(let d=1;d<=24;d++){const n=Math.max(rank(current[d]),rank(incoming[d]));if(n)result[d]=n===2?'done':'opened'}
 return result;
}
function drawQR(text,host){
 if(!window.AdwentQR)return false;
 const matrix=window.AdwentQR(text),n=matrix.length,ns='http://www.w3.org/2000/svg';
 const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 '+(n+8)+' '+(n+8));svg.setAttribute('role','img');svg.setAttribute('aria-label','Kod QR do przeniesienia postępu');svg.setAttribute('shape-rendering','crispEdges');
 const back=document.createElementNS(ns,'rect');back.setAttribute('width',n+8);back.setAttribute('height',n+8);back.setAttribute('fill','#fff');svg.append(back);
 const path=document.createElementNS(ns,'path');let data='';
 for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(matrix[y][x])data+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';
 path.setAttribute('d',data);path.setAttribute('fill','#000');svg.append(path);host.replaceChildren(svg);
 return true;
}
function init({year,demo,getProgress,applyProgress}){
 const dialog=document.getElementById('transfer-dialog');
 if(!dialog)return;
 const title=document.getElementById('transfer-title'),content=document.getElementById('transfer-body');
 const exportBtn=document.getElementById('export-progress'),importBtn=document.getElementById('import-progress');
 function close(){if(dialog.open)dialog.close()}
 dialog.addEventListener('click',e=>{if(e.target===dialog||e.target.closest('.x'))close()});
 function present(){if(!dialog.open)dialog.showModal()}
 function status(message,ok=false){const output=content.querySelector('.feedback');output.textContent=message;output.classList.toggle('ok',ok)}
 async function copy(value,field){
  try{await navigator.clipboard.writeText(value);status('Skopiowano!',true)}
  catch{
   if(field){field.focus();field.select();try{if(document.execCommand('copy')){status('Skopiowano!',true);return}}catch{}}
   status('Nie udało się skopiować automatycznie. Skopiuj kod lub link ręcznie.');
  }
 }
 function showExport(){
  const code=encode(getProgress(),year,demo);
  const base=demo?location.href.split('#')[0]:location.origin+location.pathname;
  const url=base+'#postep='+encodeURIComponent(code);
  title.textContent='Eksportuj wyniki';
  content.innerHTML='<p>Zeskanuj QR na drugim urządzeniu lub skopiuj kod i wpisz go w opcji „Importuj”.</p><div class="transfer-qr" id="transfer-qr"></div><label class="field" for="transfer-code">Twój kod postępu</label><input id="transfer-code" class="transfer-code" type="text" readonly spellcheck="false"><div class="actions"><button type="button" class="action" id="transfer-copy">Kopiuj kod</button><button type="button" class="action secondary" id="transfer-link">Kopiuj link</button></div><p class="fine transfer-hint">Kod przenosi szufladki i zebrane litery, nie zawiera danych osobowych. Zachowaj go dla siebie.</p><div class="feedback" aria-live="polite"></div>';
  const field=content.querySelector('#transfer-code'),qr=content.querySelector('#transfer-qr');field.value=code;
  try{if(!drawQR(url,qr))qr.hidden=true}catch{qr.hidden=true}
  content.querySelector('#transfer-copy').onclick=()=>copy(code,field);
  content.querySelector('#transfer-link').onclick=()=>copy(url,null);
  present();
 }
 function showImport(prefill=''){
  title.textContent='Importuj wyniki';
  content.innerHTML='<p>Wklej kod lub link z drugiego urządzenia. Nowy postęp połączy się z obecnym, nic nie zostanie utracone.</p><form id="transfer-form"><label class="field" for="transfer-input">Kod lub link do postępu</label><input id="transfer-input" name="progress" type="text" maxlength="250" required autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="FL26-XXXX-XXXX-XX"><div class="actions"><button type="submit" class="action">Importuj</button><button type="button" class="action secondary" id="transfer-cancel">Anuluj</button></div><div class="feedback" aria-live="polite"></div></form>';
  const field=content.querySelector('#transfer-input');field.value=prefill;
  content.querySelector('#transfer-cancel').onclick=close;
  content.querySelector('#transfer-form').addEventListener('submit',e=>{
   e.preventDefault();
   try{const progress=decode(field.value,year,demo);const result=applyProgress(progress);title.textContent='Wyniki zaimportowane';content.replaceChildren();
    const msg=document.createElement('p');msg.className='success-banner';msg.textContent='Postęp został połączony. Odkryte szufladki: '+result.opened+'/24. Zebrane litery: '+result.letters+'/6.';
    const btn=document.createElement('button');btn.type='button';btn.className='action';btn.textContent='Gotowe';btn.onclick=close;content.append(msg,btn);btn.focus();
   }catch(err){status(err.message||'Nie udało się przenieść postępu.')}
  });
  present();
 }
 exportBtn.addEventListener('click',showExport);importBtn.addEventListener('click',()=>showImport());
 function fromHash(){
  const value=new URLSearchParams(location.hash.slice(1)).get('postep');
  if(value===null)return;
  // Only prefill: scanning a QR never modifies progress without explicit confirmation.
  try{history.replaceState(null,'',location.pathname+location.search)}catch{}
  showImport(value.slice(0,250));
 }
 window.addEventListener('hashchange',fromHash);fromHash();
}
window.AdwentTransfer={encode,decode,merge,init};
})();
