(function(){
const S=(q,n)=>n.querySelector(q);
const A=(q,n)=>Array.from(n.querySelectorAll(q));
const norm=s=>s.trim().toUpperCase().normalize('NFC');
function status(root,msg,ok=false){const out=S('.feedback',root);out.textContent=msg;out.classList.toggle('ok',ok)}
function shell(root,html){root.innerHTML='<div class="puzzle-panel">'+html+'</div><div class="feedback" role="status"></div>'}
function answerForm(root,correct,finish,ready=()=>true){
 const f=document.createElement('form');f.className='answer-form';f.innerHTML='<label class="field" for="letter-input">Odczytana litera</label><input id="letter-input" type="text" maxlength="1" autocomplete="off" autocapitalize="characters" required placeholder="Wpisz literę"><div class="actions"><button class="action" type="submit">Sprawdź</button></div>';root.append(f);
 f.addEventListener('submit',e=>{e.preventDefault();if(!ready()){status(root,'Najpierw ukończ zadanie na tablicy.');return} if(norm(S('input',f).value)===correct){finish()}else status(root,'To jeszcze nie ta litera. Spróbuj ponownie.')});
}
const games={
 thread(root,finish){
  shell(root,'<svg class="thread" viewBox="0 0 300 210" role="group" aria-label="Tablica z czterema gwoździami"><defs><linearGradient id="board" x2="1" y2="1"><stop stop-color="#8a6845"/><stop offset="1" stop-color="#513a24"/></linearGradient></defs><rect x="6" y="6" width="288" height="198" rx="8" fill="url(#board)" stroke="#4e3825" stroke-width="3"/><path d="M15 55h270M15 110h270M15 165h270" stroke="#ac8b6030" stroke-width="2"/><polyline id="thread-line" points="" fill="none" stroke="#e9d1a5" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'+[[1,70,55],[2,230,55],[3,70,155],[4,230,155]].map(([n,x,y])=>'<g class="pin" data-pin="'+n+'" role="button" tabindex="0" aria-label="Gwóźdź '+n+'"><circle cx="'+x+'" cy="'+y+'" r="18" fill="#bca783" stroke="#3e2b1a" stroke-width="2"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" font-size="15" fill="#302418">'+n+'</text></g>').join('')+'</svg><div class="actions"><button class="action secondary" type="button" id="reset-thread">Od nowa</button></div>');
  const pts=[[70,55],[230,55],[70,155],[230,155]];let used=0;
  function pick(n){if(n!==used+1){status(root,'Wybieraj gwoździe w kolejności od 1 do 4.');return}used++;S('#thread-line',root).setAttribute('points',pts.slice(0,used).map(p=>p.join(',')).join(' '));status(root,used===4?'Nić jest rozpięta. Odczytaj znak.':'Połączono '+used+' z 4 gwoździ.',used===4)}
  A('.pin',root).forEach(pin=>{pin.addEventListener('click',()=>pick(+pin.dataset.pin));pin.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(+pin.dataset.pin)}})});S('#reset-thread',root).onclick=()=>{used=0;S('#thread-line',root).setAttribute('points','');status(root,'')};answerForm(root,'Z',finish,()=>used===4);
 },
 keys(root,finish){
  const keys=[['A',5,3,'okrągła'],['E',6,5,'kwadratowa'],['B',6,4,'kwadratowa'],['R',4,3,'kwadratowa']];
  shell(root,'<div class="key-grid">'+keys.map(([letter,len,teeth,shape])=>'<button class="keycard" type="button" data-key="'+letter+'"><svg viewBox="0 0 150 64" aria-hidden="true"><g fill="#94734a" stroke="#4c3723" stroke-width="2">'+(shape==='okrągła'?'<circle cx="29" cy="26" r="19"/>':'<rect x="10" y="7" width="38" height="38" rx="3"/>')+'<rect x="43" y="21" width="'+len*13+'" height="12" rx="2"/>'+Array.from({length:teeth},(_,i)=>'<rect x="'+(51+i*12)+'" y="32" width="7" height="11"/>').join('')+'</g><text x="29" y="31" text-anchor="middle" font-size="16" font-weight="bold" fill="#f7e5bd">'+letter+'</text></svg><b>Klucz '+letter+'</b><small>'+len+' cm · '+teeth+' ząbki<br>Główka '+shape+'</small></button>').join('')+'</div>');
  A('[data-key]',root).forEach(b=>b.onclick=()=>b.dataset.key==='E'?finish():status(root,'Ten klucz nie spełnia wszystkich trzech warunków.'));
 },
 morse(root,finish){
  shell(root,'<div class="morse-signal" role="img" aria-label="kropka, kropka, kreska, kropka"><i></i><i></i><i class="long"></i><i></i></div>');
  answerForm(root,'F',finish);
 },
 wires(root,finish){
  const left=['△ 2','○ 1','△ 1','□ 3','◇ 2','○ 3'];
  const right=['3 ○','1 △','2 ◇','3 □','2 △','1 ○'];
  const colors=['#d9a75d','#a6c98c','#d58476','#93bdd6','#cfb2e5','#dfd4ba'];
  const matchIndex=i=>right.indexOf(left[i].split(' ').reverse().join(' '));
  shell(root,'<div class="wire-board"><svg class="wire-lines" preserveAspectRatio="none" viewBox="0 0 100 100" aria-hidden="true"></svg><div class="wire-col">'+left.map((s,i)=>'<button type="button" data-left="'+i+'" aria-label="Lewy zacisk '+s+'">'+s+'</button>').join('')+'</div><div></div><div class="wire-col">'+right.map((s,i)=>'<button type="button" data-right="'+i+'" aria-label="Prawy zacisk '+s+'">'+s+'</button>').join('')+'</div></div><div class="actions"><button class="action" type="button" id="check-wires">Uruchom obwód</button><button class="action secondary" type="button" id="reset-wires">Rozłącz przewody</button></div>');
  let selected=null;const connections=new Map();
  function repaint(){
   A('[data-left]',root).forEach(b=>{const i=+b.dataset.left;b.classList.toggle('sel',selected===i);b.classList.toggle('connected',connections.has(i));b.setAttribute('aria-pressed',String(selected===i))});
   const used=new Set(connections.values());A('[data-right]',root).forEach(b=>{b.classList.toggle('connected',used.has(+b.dataset.right));});
   const svg=S('.wire-lines',root),rect=svg.getBoundingClientRect();if(!rect.width||!rect.height)return;
   svg.innerHTML=Array.from(connections,([i,j])=>{const l=S('[data-left="'+i+'"]',root).getBoundingClientRect(),r=S('[data-right="'+j+'"]',root).getBoundingClientRect();const x1=(l.right-rect.left)*100/rect.width,x2=(r.left-rect.left)*100/rect.width,y1=(l.top+l.height/2-rect.top)*100/rect.height,y2=(r.top+r.height/2-rect.top)*100/rect.height;return '<path vector-effect="non-scaling-stroke" stroke="'+colors[i]+'" d="M '+x1+' '+y1+' C 43 '+y1+' 57 '+y2+' '+x2+' '+y2+'"/>'}).join('');
  }
  A('[data-left]',root).forEach(b=>b.onclick=()=>{const i=+b.dataset.left;selected=selected===i?null:i;repaint();status(root,selected===null?'':'Wybierz zacisk po prawej stronie.')});
  A('[data-right]',root).forEach(b=>b.onclick=()=>{if(selected===null){status(root,'Najpierw wybierz zacisk po lewej.');return}const j=+b.dataset.right;for(const [i,k] of connections)if(k===j)connections.delete(i);connections.set(selected,j);selected=null;repaint();status(root,'Połączono '+connections.size+' z '+left.length+' przewodów.',true)});
  S('#check-wires',root).onclick=()=>{selected=null;repaint();if(connections.size!==left.length){status(root,'Najpierw podłącz wszystkie przewody.');return}if(left.every((_,i)=>connections.get(i)===matchIndex(i))){finish();return}status(root,'Obwód nie działa. Sprawdź oznaczenia i przełóż przewody.')};
  S('#reset-wires',root).onclick=()=>{selected=null;connections.clear();repaint();status(root,'')};
 },
 sudoku(root,finish){
  const givens=[1,0,0,4,0,4,1,0,2,0,4,0,0,3,0,1];
  shell(root,'<div class="sudoku">'+givens.map((n,i)=>'<input type="text" inputmode="numeric" maxlength="1" aria-label="Wiersz '+(Math.floor(i/4)+1)+', kolumna '+(i%4+1)+'" '+(n?'class="fixed" readonly value="'+n+'"':'')+'>').join('')+'</div><div class="actions"><button class="action" type="button" id="check-sudoku">Sprawdź sudoku</button><button class="action secondary" type="button" id="reset-sudoku">Wyczyść</button></div>');
  const fields=A('input',root);fields.filter(x=>!x.readOnly).forEach(x=>x.addEventListener('input',()=>{x.value=x.value.replace(/[^1-4]/g,'');fields.forEach(y=>y.classList.remove('invalid'))}));
  function check(){const values=fields.map(x=>+x.value);if(values.some(x=>!x)){status(root,'Uzupełnij wszystkie pola.');return}const groups=[];for(let i=0;i<4;i++){groups.push([i*4,i*4+1,i*4+2,i*4+3],[i,i+4,i+8,i+12])}for(let y=0;y<4;y+=2)for(let x=0;x<4;x+=2){const p=y*4+x;groups.push([p,p+1,p+4,p+5])}let ok=true;fields.forEach(x=>x.classList.remove('invalid'));groups.forEach(g=>{if(new Set(g.map(i=>values[i])).size!==4){ok=false;g.forEach(i=>fields[i].classList.add('invalid'))}});ok?finish():status(root,'W zaznaczonych wierszach, kolumnach lub kwadratach są powtórzenia.')}
  S('#check-sudoku',root).onclick=check;S('#reset-sudoku',root).onclick=()=>{fields.forEach(x=>{if(!x.readOnly)x.value='';x.classList.remove('invalid')});status(root,'')};
 },
 maze(root,finish){
  const map=['###########','S.....#...#','#####.#.#.#','#...#...#.#','#.#.#####.#','#.#.#.....#','#.###.#####','#.#...#...#','#.#.###.#.#','#.......#.B','###########'];
  const startY=map.findIndex(r=>r.includes('S')),startX=map[startY].indexOf('S');
  let pos=[startX,startY];const visited=new Set([pos.join(',')]);
  shell(root,'<div class="maze" tabindex="0" style="--maze-size:'+map[0].length+'" role="group" aria-label="Labirynt. Użyj strzałek klawiatury, aby poruszać gołębiem.">'+map.flatMap((r,y)=>Array.from(r,(cell,x)=>'<button type="button" data-x="'+x+'" data-y="'+y+'" class="'+(cell==='#'?'wall':'')+'" '+(cell==='#'?'disabled':'')+' tabindex="-1" aria-label="'+(cell==='#'?'Ściana':cell==='B'?'Chleb':'Pole '+(y+1)+', '+(x+1))+'"></button>')).join('')+'</div><div class="maze-nav"><button type="button" data-move="-1,0" aria-label="W lewo">←</button><button type="button" data-move="0,-1" aria-label="W górę">↑</button><button type="button" data-move="0,1" aria-label="W dół">↓</button><button type="button" data-move="1,0" aria-label="W prawo">→</button></div><div class="actions"><button class="action secondary" type="button" id="maze-reset">Od nowa</button></div>');
  const board=S('.maze',root);let completed=false;
  function paint(){A('[data-x]',root).forEach(b=>{const x=+b.dataset.x,y=+b.dataset.y;const current=x===pos[0]&&y===pos[1];b.classList.toggle('current',current);b.classList.toggle('visited',visited.has(x+','+y));b.textContent=current?'🕊':map[y][x]==='B'?'🍞':'';b.setAttribute('aria-current',current?'location':'false')})}
  function move(x,y){if(completed)return;if(Math.abs(x-pos[0])+Math.abs(y-pos[1])!==1||!map[y]?.[x]||map[y][x]==='#'){status(root,'Możesz przejść tylko na sąsiednie wolne pole.');return}pos=[x,y];visited.add(x+','+y);paint();status(root,'');if(map[y][x]==='B'){completed=true;finish()}}
  A('[data-x]',root).forEach(b=>b.onclick=()=>{move(+b.dataset.x,+b.dataset.y);if(!completed)board.focus({preventScroll:true})});
  A('[data-move]',root).forEach(b=>b.onclick=()=>{const [dx,dy]=b.dataset.move.split(',').map(Number);move(pos[0]+dx,pos[1]+dy);if(!completed)board.focus({preventScroll:true})});
  S('#maze-reset',root).onclick=()=>{pos=[startX,startY];visited.clear();visited.add(pos.join(','));paint();status(root,'');board.focus({preventScroll:true})};
  root.addEventListener('keydown',e=>{const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(delta){e.preventDefault();move(pos[0]+delta[0],pos[1]+delta[1])}});paint();
  requestAnimationFrame(()=>{if(board.isConnected&&root.closest('dialog')?.open)board.focus({preventScroll:true})});
 },
 typewriter(root,finish){shell(root,'<div class="typed"><span>W_GILIA</span><span>L_ST</span><span>Z_MA</span><span>W_NDA</span></div>');answerForm(root,'I',finish)},
 path(root,finish){
  const rows=['MRAS','TENP','O★KD','UCGL'];const path=[[1,2],[1,1],[1,0],[2,0],[3,0],[3,1],[2,1],[2,2]];let step=0;
  shell(root,'<div class="path-grid">'+rows.flatMap((row,y)=>Array.from(row,(c,x)=>'<button type="button" data-cell="'+x+','+y+'" aria-label="Pole '+(y+1)+', '+(x+1)+': '+c+'">'+c+'</button>')).join('')+'</div><div class="actions"><button class="action secondary" type="button" id="reset-path">Zacznij od gwiazdy</button></div>');
  function paint(){A('[data-cell]',root).forEach(b=>{b.classList.toggle('step',path.slice(0,step).some(p=>p.join(',')===b.dataset.cell));b.classList.toggle('current',path[step].join(',')===b.dataset.cell)})}
  A('[data-cell]',root).forEach(b=>b.onclick=()=>{if(step===path.length-1){status(root,'Dotarłeś do końca. Wpisz literę.');return}if(b.dataset.cell!==path[step+1].join(',')){status(root,'Sprawdź kolejny krok z instrukcji.');return}step++;paint();status(root,step===path.length-1?'Ostatnie pole. Odczytaj jego literę.':'Krok '+step+' z '+(path.length-1),step===path.length-1)});S('#reset-path',root).onclick=()=>{step=0;paint();status(root,'')};paint();answerForm(root,'K',finish,()=>step===path.length-1)
 }
};
window.AdwentPuzzles={mount:(game,root,finish)=>games[game](root,finish)};
})();
