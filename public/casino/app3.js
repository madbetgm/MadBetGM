// Moteur DÉMO : argent fictif, dans le navigateur. Aucun appel au serveur.
const RATE={aviad:.06,jetav:.06,skyme:.06,oriz:.06,protex:.06,splix:.06,rocketa:.06,balona:.06,helika:.06,kintana:.06};
const W={balance:10000,plays:[],g:{},mine:[],chat:[],n:0};
async function round(id,no){const seed=hex(crypto.getRandomValues(new Uint8Array(32))),point=await pointFrom(seed,id,no,92,CAPS[id]);
 return{round_no:no,seed,seed_hash:hex(await crypto.subtle.digest('SHA-512',new TextEncoder().encode(seed))),point,start:Date.now()+5000,bets:[],done:false}}
function pay(b,m){b.status='won';b.multiplier=m;b.payout=Math.min(1e7,Math.floor(b.stake*m));W.balance+=b.payout}
const did=n=>String(1000000+(n*2654435761)%1000000),MYID=(()=>{let v;try{v=localStorage.getItem('mb-demo-id')}catch{}v||=String(1000000+crypto.getRandomValues(new Uint32Array(1))[0]%1000000);try{localStorage.setItem('mb-demo-id',v)}catch{}return v})();
const stakeOf=(t,v)=>{const[a,b]=t<.75?[1,20]:t<.95?[20,100]:t<.999?[100,500]:[500,5000];return Math.round(a+(b-a)*v*v)*100};
// Participants simulés d'un tour : la mise et la cible de chacun sont fixées au départ.
// Les 300 premiers sont des habitués : même ID et mise proche d'un tour à l'autre.
const rnd=seed=>{let s=seed%2147483646+1;return()=>(s=(s*48271)%2147483647)/2147483647};
const habit=i=>{const u=rnd(i*104729+7);u();u();return{player:did(i+1000),stake:stakeOf(u(),u())}};
const crowd=(id,no)=>{const g=[...id].reduce((n,c)=>n*31+c.charCodeAt(0),7)%99991,u=rnd(no*7919+g);u();u();
 return Array.from({length:600+Math.floor(u()*2400)},(_,i)=>{const h=habit(g*10000000+(i<300?i:300+no*3000+i)),v=u(),w=u();
  return{player:h.player,stake:h.stake,target:Math.floor(100*(v<.08?1.2+.8*w:v<.8?2+3*w*w:5+25*w*w*w))/100}})};
// Compteurs simulés calculés à chaque image, pour une baisse joueur par joueur.
function crowdNow(id,m,joined=1){const r=W.g[id]?.cur;if(!r)return null;r.crowd||(r.crowd=budget(crowd(id,r.round_no)));
 let players=0,out=0,staked=0,won=0;const paid=[],n=Math.floor(r.crowd.length*joined);
 for(let i=0;i<n;i++){const p=r.crowd[i];players++;staked+=p.stake;if(p.target<=m){out++;won+=Math.floor(p.stake*p.target);paid.push(p)}}
 for(const b of r.bets){players++;staked+=b.stake;if(b.status==='won'){out++;won+=b.payout}}
 return{round:id+r.round_no,players,remaining:players-out,staked,won,paid}}
// Mode réel : robots d'affichage, toujours marqués « BOT ». Ils ne misent aucun argent et n'entrent
// ni dans les compteurs des joueurs réels, ni dans les gains, ni dans le Top 10.
// Tirage fixé par le jeu et le numéro du tour : tout le monde voit les mêmes.
const botCache={};
function botRound(id,no){const key=id+no;if(botCache[id]?.key!==key){
  const g=[...id].reduce((n,c)=>n*31+c.charCodeAt(0),7)%99991,u=rnd(no*7919+g);u();u();
  const count=1000+Math.floor(u()*4001),max=1+Math.floor(u()*5),big=15+Math.floor(u()*25);
  // Mises de 100 à 500 000 Ar, à la dizaine près : 1 à 5 au maximum, quelques grosses, le reste modeste.
  const bet=i=>i<max?500000:i<max+big?Math.round((20000+470000*u()**2)/10)*10:Math.round(100*200**(u()**1.5)/10)*10;
  botCache[id]={key,list:Array.from({length:count},(_,i)=>{const v=u(),w=u();
    return{name:'2*****'+String((g+i*7+no)%100).padStart(2,'0'),stake:bet(i),target:Math.floor(100*(v<.35?1.1+1.4*w:v<.85?2+3*w*w:5+20*w*w*w))/100,at:u()}})};}
 return botCache[id].list}
// m : coefficient actuel ; joined : part des robots déjà inscrits pendant les mises.
function botBets(id,no,phase,m,joined=1){return botRound(id,no).filter(b=>b.at<=joined).map(b=>{
  const won=phase!=='betting'&&b.target<=m;
  return{name:b.name,stake:b.stake,status:won?'won':phase==='crashed'?'lost':'pending',multiplier:won?b.target:null}})}
// Simulation : au-delà de 90 % des mises redistribuées, plus aucun participant simulé n'encaisse.
function budget(list){const max=Math.min(5e7,.9*list.reduce((n,p)=>n+p.stake,0));let paid=0;
 [...list].sort((a,b)=>a.target-b.target).forEach(p=>{const g=Math.floor(p.stake*p.target);if(paid+g<=max)paid+=g;else p.target=Infinity});return list}
