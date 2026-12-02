(function(){
const cfg=window.AdwentConfig,days=window.AdwentData,grid=document.getElementById('grid'),dlg=document.getElementById('dlg'),body=document.getElementById('dlg-body');
const previewAllowed=location.protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const demo=previewAllowed&&new URLSearchParams(location.search).has('demo');
const key='familock-adwent-'+cfg.year+(demo?'-preview':'');
const letters=days.map((d,i)=>({day:i+1,letter:d.letter})).filter(x=>x.letter);
const label={locked:'zamknięta',available:'do odkrycia',opened:'otwarta',done:'ukończona'};
let opened={},last=null,busy=false,toastTimer,count=0;
try{opened=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
const done=d=>opened[d]==='done';
function save(){try{localStorage.setItem(key,JSON.stringify(opened))}catch{}}
function warsawDate(){return Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:cfg.zone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).filter(x=>x.type!=='literal').map(x=>[x.type,Number(x.value)]))}
function nowDay(){if(demo)return 24;const p=warsawDate();if(p.year<cfg.year||p.year===cfg.year&&p.month<12)return 0;if(p.year>cfg.year)return 24;return Math.min(p.day,24)}
function toast(msg){const t=document.getElementById('toast');t.textContent=msg;t.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,3200)}
function state(d){return d>count?'locked':done(d)?'done':opened[d]==='opened'?'opened':'available'}
// Wszystkie widoczne fronty mają jeden punkt odniesienia: środek metalowej tabliczki.
// Wyrównujemy oryginalne fotografie bez zmiany plików źródłowych.
const drawerFaces={
 1:[124.5,56.6,.3],2:[126,49.6,.9],3:[124.5,45,1.4],4:[124.5,39.7,.9],
 5:[126.2,58.8,1.4],6:[124.7,49.1,1.4],7:[123.5,44.1,1.4],8:[125,35,1.1],
 9:[125.5,60.5,2],10:[124.7,52.5,2],13:[124.7,54,2.6],14:[124.5,42.1,2.9]
};
// Optyczne środki wnętrza mosiężnych tabliczek, zmierzone na frontach 249 × 171.
const drawerLabelCenters={
 1:[125.5,56.8,-.7],2:[128.5,52.2,-1.0],3:[126,46.2,-1.1],4:[127.6,41.5,-.9],
 5:[127.7,57.8,-1.4],6:[126.7,49,-1.5],7:[125.4,42.5,-1.5],8:[125.9,34.4,-1.2],
 9:[128.5,61.7,-2.0],10:[128,51.7,-2.1],13:[128.5,56.3,-2.6],14:[127.5,43.2,-2.9]
};
function labelPlacement(n){
 const [px,py,rotation]=drawerFaces[n],[x,y,tilt]=drawerLabelCenters[n];
 const a=rotation*Math.PI/180,dx=x-px,dy=y-py;
 return [110+dx*Math.cos(a)-dy*Math.sin(a),33+dx*Math.sin(a)+dy*Math.cos(a),rotation+tilt];
}
const drawerOrder=[1,6,3,10,5,2,13,8,9,14,7,4,3,10,1,6,13,8,5,2,7,4,9,14];
// Stała kolejność wizualna szuflad; zawartość, daty i postęp pozostają przypisane do numeru dnia.
const dayOrder=[17,3,14,9,6,22,1,19,12,8,24,4,20,15,10,23,2,18,5,13,16,7,21,11];
function build(){
 grid.innerHTML='';for(let i=0;i<dayOrder.length;i++){const d=dayOrder[i],n=drawerOrder[i],[px,py,rotation]=drawerFaces[n],li=document.createElement('li');li.className='slot';li.dataset.day=d;
 const b=document.createElement('button');b.type='button';b.className='front';const [nx,ny,nr]=labelPlacement(n);b.style.setProperty('--b',(1.04+(i%3)*.012).toFixed(2));
 const asset='assets/drawers/f'+String(n).padStart(2,'0')+'.webp';
 b.innerHTML='<svg class="face" viewBox="0 0 220 126" preserveAspectRatio="none" aria-hidden="true" focusable="false"><image href="'+asset+'" x="0" y="0" width="249" height="171" preserveAspectRatio="none" transform="translate(110 33) rotate('+rotation+') translate('+(-px)+' '+(-py)+')"/><defs><linearGradient id="num-brass-'+d+'" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ead3a9"/><stop offset="1" stop-color="#bd9b68"/></linearGradient></defs><text class="num" x="'+nx.toFixed(2)+'" y="'+ny.toFixed(2)+'" transform="rotate('+nr.toFixed(2)+' '+nx.toFixed(2)+' '+ny.toFixed(2)+')" fill="url(#num-brass-'+d+')">'+d+'</text></svg><span class="seal" aria-hidden="true">✓</span>';b.onclick=()=>openDay(d,li,b);li.append(b);grid.append(li)}
 paint();
}
function paint(){A('.slot',grid).forEach(li=>{const d=+li.dataset.day,s=state(d);li.dataset.state=s;const b=li.querySelector('button');b.setAttribute('aria-label','Szufladka '+d+', '+label[s]);b.setAttribute('aria-disabled',String(s==='locked'))});progress()}
function A(q,n){return Array.from(n.querySelectorAll(q))}
function progress(){const n=days.reduce((a,_,i)=>a+(opened[i+1]&&i+1<=count?1:0),0);document.getElementById('prog').textContent='Odkryto '+n+' z 24 szufladek';document.getElementById('meter').style.width=n/24*100+'%';const earned=letters.filter(x=>done(x.day)&&x.day<=count);document.getElementById('letters-count').textContent=earned.length+'/6 liter';const strip=document.getElementById('letter-strip');strip.innerHTML='';letters.forEach(({day,letter})=>{const c=document.createElement('div');const found=done(day)&&day<=count;c.className='letter-chip'+(found?' found':'');c.innerHTML='<small>'+day+' XII</small><span>'+(found?letter:'·')+'</span>';c.setAttribute('aria-label',found?'Litera '+letter+' z dnia '+day:'Nieodkryta litera z dnia '+day);strip.append(c)})}
function mark(d,value){if(!done(d))opened[d]=value;save();paint()}
function openDay(d,li,b){if(busy||dlg.open)return;count=nowDay();paint();if(state(d)==='locked'){li.classList.remove('shake');void li.offsetWidth;li.classList.add('shake');toast('Tę szufladkę otworzymy '+d+' grudnia.');return}
 busy=true;last=b;li.classList.add('pulling');setTimeout(()=>{li.classList.remove('pulling');busy=false;if(!done(d))mark(d,'opened');render(d);dlg.showModal();window.AdwentStats?.open(d);},matchMedia('(prefers-reduced-motion:reduce)').matches?0:240)}
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function action(text,fn,secondary=false){const b=el('button','action'+(secondary?' secondary':''),text);b.type='button';b.onclick=fn;return b}
function link(href,text){const a=el('a','action',text);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a}
function success(d,paper,letter){const first=!done(d);mark(d,'done');if(first)window.AdwentStats?.solved(d);const root=paper.querySelector('.activity');if(root)root.replaceChildren();const pane=root||paper;pane.append(el('div','success-banner',letter?'Zagadka rozwiązana! Twoja litera:':'Brawo! Zadanie ukończone.'));if(letter)pane.append(el('div','success-letter',letter));pane.append(el('p','fine',letter?'Litera została zapisana w Twoim kalendarzu. Wróć w Wigilię z kompletem sześciu liter.':'Postęp został zapisany w Twoim kalendarzu.'));const a=el('div','actions');a.append(action('Zamknij szufladkę',()=>dlg.close()));pane.append(a)}
function render(d){
 const c=days[d-1];body.replaceChildren();const paper=el('article','paper');const kind={story:'Ciekawostka',photo:'Z archiwum',link:'Familock online',puzzle:'Wyzwanie',prize:'Niespodzianka',final:'Finał'};paper.append(el('p','kicker',d+' grudnia · '+kind[c.type]));const h=el('h2','',c.title);h.id='dialog-title';paper.append(h,el('p','',c.text));body.append(paper);
 if(c.type==='photo'){const f=el('figure');const im=el('img');im.src=c.image;im.alt=c.alt;f.append(im,el('figcaption','',c.alt));paper.append(f)}
 if(c.type==='puzzle'){const area=el('div','activity');paper.append(area);if(done(d))success(d,paper,c.letter);else window.AdwentPuzzles.mount(c.game,area,()=>success(d,paper,c.letter));return}
 if(c.type==='prize'||c.type==='final'){if(c.type==='prize'){paper.append(el('span','reward-badge',c.qty+' × '+c.prize));if(c.valid)paper.append(el('p','fine','Ważność rabatu: do '+c.valid+'.'));}const area=el('div','activity');paper.append(area);entryForm(d,c,area);return}
 const actions=el('div','actions');if(c.href){const a=link(c.href,c.label);a.addEventListener('click',()=>mark(d,'done'));actions.append(a)}
 actions.append(action(done(d)?'Zamknij':'Przeczytane',()=>{mark(d,'done');dlg.close()},Boolean(c.href)));paper.append(actions)
}
function entryForm(d,c,root){
 const translation=c.type==='prize'&&typeof c.word==='string';
 const pin=translation&&d===6;
 const terms=translation?cfg.translationTermsUrl:cfg.termsUrl;
 if(done(d)){root.append(el('div','success-banner',demo?'To okienko zostało już ukończone.':'Twoje zgłoszenie zostało już zapisane.'),action('Zamknij',()=>dlg.close()));return}
 if(c.type==='prize'&&!demo&&(!(translation?cfg.translationEntriesEnabled:cfg.prizeEntriesEnabled)||!terms)){root.append(el('p','notice','Szczegóły i zasady zgłoszeń do tej niespodzianki pojawią się po ich zatwierdzeniu.'));return}
 const td=warsawDate();if(!demo&&(td.year>cfg.year||td.year===cfg.year&&td.month===12&&td.day>(d===24?31:24))){root.append(el('p','notice','Termin przyjmowania zgłoszeń już minął.'));return}
 if(!demo&&(!cfg.supabaseUrl||!cfg.supabaseKey)){root.append(el('p','notice','Formularz nie jest jeszcze aktywny.'));return}
 const f=el('form');const final=c.type==='final';f.append(el('p','fine',final?'Zgłoszenia od 24 do 31 grudnia 2026 r.':'Zgłoszenia do 24 grudnia 2026 r.'));
 if(translation){const w=el('div','translation-word',c.word);w.lang='szl';f.append(w);const al=el('label','field','Tłumaczenie na język polski');al.htmlFor='answer';const ans=el('input');ans.type='text';ans.id='answer';ans.name='answer';ans.placeholder='Wpisz tłumaczenie';ans.maxLength=100;ans.required=true;ans.autocomplete='off';f.append(al,ans)}
 if(final){const al=el('label','field','Hasło z sześciu liter');al.htmlFor='answer';const ans=el('input');ans.type='text';ans.id='answer';ans.name='answer';ans.maxLength=6;ans.minLength=6;ans.required=true;ans.autocomplete='off';ans.autocapitalize='characters';f.append(al,ans)}
 const lab=el('label','field','Twój adres e-mail');lab.htmlFor='email';const mail=el('input');mail.type='email';mail.id='email';mail.name='email';mail.maxLength=254;mail.required=true;mail.autocomplete='email';f.append(lab,mail);
 if(translation){const note=el('p','fine');note.append(pin?'O przyznaniu przypinki decyduje kolejność poprawnych zgłoszeń. Z nagrodzonymi osobami skontaktujemy się e-mailem, aby ustalić sposób odbioru lub wysyłki. Samo wysłanie zgłoszenia nie gwarantuje nagrody. ':'O przyznaniu rabatu decyduje kolejność poprawnych zgłoszeń. Kod prześlemy e-mailem do nagrodzonych osób po weryfikacji. Samo wysłanie zgłoszenia nie gwarantuje rabatu. ',linkPlain(terms,'Zasady akcji'),'.');f.append(note)}
 const info=el('p','privacy');info.append('Administratorem danych jest Łukasz Dyłka Familock, ul. Cmentarna 5/3, 41-600 Świętochłowice. Adres e-mail przetwarzamy na podstawie zgody (art. 6 ust. 1 lit. a RODO), wyłącznie w celu obsługi zgłoszenia i kontaktu w sprawie akcji. Nie wykorzystujemy go do marketingu. Dane przechowujemy do zakończenia akcji, obsługi nagród i ewentualnych reklamacji, a następnie usuwamy, z wyjątkiem danych wymaganych przepisami. Dostęp mają uprawnione osoby Familocka i dostawcy usług technicznych (w tym hostingu bazy danych). Masz prawo żądać dostępu, sprostowania, usunięcia, ograniczenia przetwarzania oraz przeniesienia danych, wycofać zgodę poprzez e-mail bez wpływu na wcześniejsze przetwarzanie i złożyć skargę do Prezesa UODO. Podanie danych jest dobrowolne, ale konieczne do zgłoszenia. ',linkPlain(cfg.privacyUrl,'Polityka prywatności'),'. Kontakt: kontakt@familock.pl.');const disclosure=el('details','privacy-box');disclosure.append(el('summary','','Informacje o przetwarzaniu danych osobowych'),info);f.append(disclosure);
 const consent=el('label','claim');const check=el('input');check.type='checkbox';check.required=true;check.name='consent';const wording=el('span');wording.append('Wyrażam zgodę na przetwarzanie mojego adresu e-mail w celu obsługi zgłoszenia do kalendarza adwentowego Familocka.');if(terms){wording.append(' Zapoznałem/am się z ',linkPlain(terms,'zasadami akcji'),'.')}consent.append(check,wording);f.append(consent);
 const send=el('button','action',demo?'Sprawdź zgłoszenie':'Wyślij zgłoszenie');send.type='submit';const fb=el('div','feedback');fb.setAttribute('role','status');f.append(send,fb);root.append(f);
 f.addEventListener('submit',async e=>{e.preventDefault();if(!f.reportValidity())return;const answer=final?f.elements.answer.value.trim().toUpperCase():translation?f.elements.answer.value.trim():null;if(translation&&(!answer||answer.length>100)){fb.textContent='Wpisz tłumaczenie słowa.';return}if(final&&!/^[A-Z]{6}$/.test(answer)){fb.textContent='Wpisz dokładnie sześć liter bez spacji.';return}
 send.disabled=true;fb.className='feedback';fb.textContent='Zapisywanie zgłoszenia…';
 try{
 if(demo){if(final&&answer!==letters.map(x=>x.letter).join('')){fb.textContent='Hasło jest niepoprawne. Sprawdź kolejność liter.';return}}
 else{
 const resp=await fetch(cfg.supabaseUrl.replace(/\/$/,'')+'/rest/v1/familock_adwent_entries',{method:'POST',headers:{apikey:cfg.supabaseKey,'Content-Type':'application/json',Prefer:'return=minimal'},body:JSON.stringify({day:d,email:mail.value.trim().toLowerCase(),answer,consent:true,privacy_version:cfg.privacyVersion})});
 if(!resp.ok){const err=await resp.json().catch(()=>({}));if(resp.status===409&&err.code==='23505'){fb.textContent='Dla tego adresu e-mail istnieje już zgłoszenie do tej szufladki.';return}if(final&&['23514','42501'].includes(err.code)){fb.textContent='Hasło jest niepoprawne lub termin zgłoszeń się zakończył.';return}if(translation&&err.code==='42501'){fb.textContent='Nie można przyjąć zgłoszenia poza terminem akcji.';return}throw Error('Zgłoszenie nie zostało zapisane. Spróbuj ponownie.')}
 }
 mark(d,'done');root.replaceChildren(el('div','success-banner',demo?'Podgląd zakończony pomyślnie.':pin?'Dziękujemy! Twoje tłumaczenie zostało zapisane. Jeśli znajdziesz się wśród pierwszych dziesięciu osób z poprawną odpowiedzią, skontaktujemy się z Tobą e-mailem w sprawie przypinki.':translation?'Dziękujemy! Twoje tłumaczenie zostało zapisane. Jeśli znajdziesz się wśród pierwszych osób z poprawną odpowiedzią, dostaniesz kod rabatowy na podany e-mail.':'Dziękujemy! Twoje zgłoszenie zostało zapisane.'),action('Zamknij',()=>dlg.close()));
 }catch(err){fb.textContent=err.message==='Failed to fetch'?'Brak połączenia. Spróbuj ponownie.':err.message}finally{send.disabled=false}
 });
}
function linkPlain(href,txt){const a=el('a','',txt);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a}
dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('.x'))dlg.close()});dlg.addEventListener('close',()=>{body.replaceChildren();last?.focus()});
count=nowDay();build();window.AdwentStats?.view();
if(window.AdwentTransfer){
 const merge=window.AdwentTransfer.merge;
 function currentProgress(){
  try{return merge(opened,JSON.parse(localStorage.getItem(key)||'{}')||{})}catch{return merge(opened,{})}
 }
 window.AdwentTransfer.init({
  year:cfg.year,demo,
  getProgress:()=>{const p=currentProgress(),today=nowDay();for(let d=today+1;d<=24;d++)delete p[d];return p},
  applyProgress:incoming=>{
   const today=nowDay();
   if(Object.keys(incoming).some(d=>Number(d)>today))throw Error('Kod zawiera postęp z przyszłych dni. Sprawdź datę na obu urządzeniach.');
   const merged=merge(currentProgress(),incoming);
   try{localStorage.setItem(key,JSON.stringify(merged))}catch{throw Error('Nie można zapisać postępu na tym urządzeniu. Sprawdź ustawienia pamięci przeglądarki.')}
   opened=merged;count=today;paint();
   return {opened:days.reduce((a,_,i)=>a+(opened[i+1]&&i+1<=count?1:0),0),letters:letters.filter(x=>done(x.day)&&x.day<=count).length};
  }
 });
}
setInterval(()=>{const v=nowDay();if(v!==count){count=v;paint()}},30000);
})();
