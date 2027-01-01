// Grattage et Dés en plein écran.
(()=>{const css=document.createElement('style');css.textContent=`#solo{position:fixed;inset:0;width:100%;max-width:none;height:100dvh;max-height:none;margin:0;border:0;padding:14px;color:#fff;overflow:auto}#solo.scratch{background:radial-gradient(at 50% 0,#6b4a08,#100b02 70%)}#solo.dice{background:radial-gradient(at 50% 0,#0d5b3a,#03130c 70%)}
#solo .r{display:flex;gap:8px;align-items:center;justify-content:space-between;margin:8px 0}#solo .r>*{flex:1}#solo button.on,#solo .go{background:#f4c768;color:#14100a;font-weight:800}
#tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:14px 0}#tiles button{aspect-ratio:1;font-size:38px;border:2px solid #f4c768;background:linear-gradient(135deg,#d9d9e3,#8c8ca0)}#tiles button.open{background:#221a05}
#die{font-size:72px;font-weight:900;text-align:center;margin:18px 0}#bar{position:relative;height:14px;border-radius:9px;background:#5a1d28}#bar i{position:absolute;inset:0 auto 0 0;background:#2fbf7a;border-radius:9px}#bar b{position:absolute;top:-8px;width:6px;height:30px;background:#fff;left:0;transition:left 1s}#solo table{width:100%;text-align:center}`;document.head.append(css);
const d=document.createElement('dialog');d.id='solo';document.body.append(d);
const q=s=>d.querySelector(s),money=n=>Number(n).toLocaleString('fr-FR')+' MGA',full=v=>parent.postMessage({type:'mb-full',v},location.origin),hist=[];
let kind,choice='48',busy=false;
function open(k){kind=k;const dice=k==='dice';d.className=k;
 d.innerHTML=`<div class="r"><button id="x">‹ Accueil</button><b>${dice?'🎲 Dés':'🎟️ Grattage'}</b><span id="bal">Solde —</span></div>
 ${dice?'<div id="die">00</div><div id="bar"><i></i><b></b></div><div class="r">'+[['48',2],['32',3],['12',8]].map(([v,m])=>`<button data-c="${v}">Sous ${v}<br>x${m}</button>`).join('')+'</div>':'<div id="tiles">'+'<button class="t" aria-label="Case">?</button>'.repeat(9)+'</div>'}
 <h3 id="res" style="text-align:center;min-height:24px" role="status"></h3>
 <div class="r"><button data-s="half">½</button><input id="st" type="number" min="1000" max="100000" value="1000" aria-label="Mise"><button data-s="dbl">x2</button></div><div class="r">${[1000,5000,20000,100000].map(v=>`<button data-s="${v}">${v/1000}k</button>`).join('')}</div>
 <div class="r"><button class="go" id="go">${dice?'Lancer les dés':'Acheter un ticket'}</button></div>
 <h4>Gains</h4>${dice?'<p>Le tirage va de 0 à 99. Vous gagnez s’il est sous votre seuil. Retour théorique : 96 %.</p>':'<table>'+[[50,'0,2'],[20,'0,5'],[5,'4'],[2,'13'],[1,'30']].map(([m,p])=>`<tr><td>x${m}</td><td>${p} %</td></tr>`).join('')+'</table><p>Retour théorique : 96 %.</p>'}<h4>Mes derniers coups</h4><div id="hist"></div>`;
 mark();list();d.showModal();full(true)}
const mark=()=>{d.querySelectorAll('[data-c]').forEach(b=>b.classList.toggle('on',b.dataset.c===choice));if(q('#bar i'))q('#bar i').style.width=choice+'%'};
const list=()=>q('#hist').innerHTML=hist.filter(h=>h[0]===kind).slice(0,10).map(h=>`<div class="r"><small>Mise ${money(h[1])}</small><small>${h[2]?'+'+money(h[2]):'Perdu'}</small></div>`).join('')||'<small>Aucun pour le moment.</small>';
const wait=ms=>new Promise(f=>setTimeout(f,ms));
async function go(){const stake=Number(q('#st').value);if(!(stake>=1000&&stake<=100000))throw Error('Mise de 1 000 à 100 000 MGA.');q('#res').textContent='';
 const dice=kind==='dice',r=await api(dice?'play':'scratch',dice?{game:'dice',choice,stake}:{stake});
 if(dice){for(let i=0;i<12;i++){q('#die').textContent=Math.floor(Math.random()*100);await wait(70)}q('#die').textContent=r.result;q('#bar b').style.left=r.result+'%'}
 else{const m=r.multiplier,all=['x1','x2','x5','x20','x50'],g=m?['x'+m,'x'+m,'x'+m]:[];
  for(const v of all.filter(v=>v!=='x'+m).flatMap(v=>[v,v]))if(g.length<9)g.push(v);g.sort(()=>Math.random()-.5);
  for(const [i,t] of [...d.querySelectorAll('.t')].entries()){await wait(150);t.textContent=g[i];t.classList.add('open')}}
 q('#res').textContent=r.payout?'Gagné : '+money(r.payout):'Perdu';q('#bal').textContent=money(r.balance);hist.unshift([kind,stake,r.payout]);list()}
d.onclick=async e=>{const b=e.target.closest('button');if(!b||busy)return;const s=q('#st');
 if(b.id==='x'){d.close();full(false)}else if(b.dataset.c){choice=b.dataset.c;mark()}else if(b.dataset.s){const v=b.dataset.s;s.value=Math.min(1e5,Math.max(1000,v==='half'?s.value/2:v==='dbl'?s.value*2:+v))}
 else if(b.id==='go'){busy=true;b.disabled=true;try{await go()}catch(x){q('#res').textContent=x.message}busy=false;b.disabled=false}};
d.addEventListener('cancel',e=>{e.preventDefault();if(!busy){d.close();full(false)}});
addEventListener('click',e=>{const c=e.target.closest?.('#lobby .card');if(!c||c.hasAttribute('data-off'))return;const n=c.querySelector('b').textContent,k=n==='Dés'?'dice':n==='Grattage'?'scratch':'';if(k){e.stopPropagation();e.preventDefault();open(k)}},true)})();
