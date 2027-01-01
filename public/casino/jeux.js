(() => {
const RED=[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36], C=['A',2,3,4,5,6,7,8,9,10,'V','D','R'];
const comb=(n,k)=>{let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return Math.round(r)};
const card=r=>1+r(13), dice=(r,n)=>Array.from({length:n},()=>1+r(6)), sum=a=>a.reduce((x,y)=>x+y,0);
const draw=(r,n,k)=>{const a=Array.from({length:n},(_,i)=>i+1);return Array.from({length:k},()=>a.splice(r(a.length),1)[0])};
const need=(ok)=>{if(!ok)throw Error('Choix invalide.')};
const opt=(c,list)=>need(list.includes(c));
const nums=(c,max,lo,hi)=>{const a=c.split(',').map(Number);need(new Set(a).size===a.length&&a.length>=lo&&a.length<=hi&&a.every(n=>Number.isInteger(n)&&n>=1&&n<=max));return a};
// id: nom, logo, couleur, choix, règle, jeu(r, choix) -> [texte, multiplicateur]
const G={
 pf:['Pile ou Face','🪙','#d9a23c',['Pile','Face'],'Gain x1,94.',(r,c)=>{opt(c,['Pile','Face']);const x=r(2)?'Face':'Pile';return[x,x===c?1.94:0,x]}],
 roue:['Roue de la Fortune','🎡','#c0392b',['Tourner'],'Cases : x0 (5), x1,5 (3), x2, x3.',r=>{const i=r(10),m=[0,0,0,0,0,1.5,1.5,1.5,2,3][i];return['x'+m,m,i]}],
 mines:['Mines','💣','#2f9e6b',25,'3 mines sur 25 cases. Ouvrez 1 à 10 cases, puis validez.',(r,c)=>{const p=nums(c,25,1,10),m=draw(r,25,3),ok=p.every(n=>!m.includes(n));return['Mines : '+m.join(', '),ok?Math.floor(96*comb(25,p.length)/comb(22,p.length))/100:0,m]}],
 plinko:['Plinko','🔻','#8e44ad',['Lâcher la bille'],'Cases : x13, x3, x1,3, x0,7, x0,35 (centre).',r=>{let k=0,path='';for(let i=0;i<8;i++){const d=r(2);k+=d;path+=d?'↘':'↙'}const m=[13,3,1.3,.7,.35,.7,1.3,3,13][k];return[path+' x'+m,m,path]}],
 hilo:['HiLo','🔼','#2980b9',['Basse','Haute'],'Basse : A à 6. Haute : 8 à R. Le 7 perd. Gain x2,08.',(r,c)=>{opt(c,['Basse','Haute']);const n=card(r);return['Carte : '+C[n-1],(c==='Basse'?n<7:n>7)?2.08:0,n]}],
 dragon:['Dragon Tiger','🐉','#b03a2e',['Dragon','Tigre','Égalité'],'x2 (moitié rendue si égalité). Égalité x12.',(r,c)=>{opt(c,['Dragon','Tigre','Égalité']);const a=card(r),b=card(r),w=a>b?'Dragon':a<b?'Tigre':'Égalité';return['Dragon '+C[a-1]+' · Tigre '+C[b-1],c===w?(w==='Égalité'?12:2):w==='Égalité'?.5:0,[a,b]]}],
 andar:['Andar Bahar','🃏','#16a085',['Andar','Bahar'],'Andar x1,9. Bahar x2.',(r,c)=>{opt(c,['Andar','Bahar']);const d=draw(r,52,52).map(n=>(n-1)%13),j=d[0],i=d.indexOf(j,1),w=i%2?'Andar':'Bahar';return['Joker '+C[j]+' · '+w+' après '+i+' cartes',c===w?(w==='Andar'?1.9:2):0,d.slice(0,i+1)]}],
 bacc:['Baccarat','🎴','#1e8449',['Joueur','Banque','Égalité'],'Joueur x2, Banque x1,95, Égalité x9. Mise rendue à Joueur/Banque si égalité.',(r,c)=>{opt(c,['Joueur','Banque','Égalité']);const val=n=>n>9?0:n,p=[card(r),card(r)],b=[card(r),card(r)],t=a=>sum(a.map(val))%10;if(t(p)<8&&t(b)<8){let x;if(t(p)<6){const n=card(r);p.push(n);x=val(n)};const s=t(b);if(x===undefined?s<6:s<3||(s===3&&x!==8)||(s===4&&x>1&&x<8)||(s===5&&x>3&&x<8)||(s===6&&x>5&&x<8))b.push(card(r))}const a=t(p),z=t(b),w=a>z?'Joueur':a<z?'Banque':'Égalité';return['Joueur '+a+' · Banque '+z,c===w?{Joueur:2,Banque:1.95,'Égalité':9}[w]:w==='Égalité'?1:0,[p,b]]}],
 sicbo:['Sic Bo','🎲','#af601a',['Petit','Grand','Triple'],'Petit 4-10 et Grand 11-17 : x2 (perdent sur triple). Triple : x31.',(r,c)=>{opt(c,['Petit','Grand','Triple']);const d=dice(r,3),s=sum(d),t=d[0]===d[1]&&d[1]===d[2];return[d.join(' ')+' = '+s,c==='Triple'?(t?31:0):!t&&(c==='Petit'?s<11:s>10)?2:0,d]}],
 craps:['Craps','🎯','#6c3483',['Passe','Ne passe pas'],'Ligne de passe, x2. "Ne passe pas" : mise rendue sur 12 au premier lancer.',(r,c)=>{opt(c,['Passe','Ne passe pas']);const seen=[],roll=()=>{const a=dice(r,2);seen.push(a);return sum(a)},f=roll(),seq=[f];let pass;if(f===7||f===11)pass=true;else if([2,3,12].includes(f))pass=false;else{let x;do seq.push(x=roll());while(x!==f&&x!==7);pass=x===f}return[seq.join(' → '),c==='Passe'?(pass?2:0):f===12?1:pass?0:2,seen]}],
 rus:['Roulette Américaine','◉','#922b21',['Rouge','Noir','Pair','Impair','1-18','19-36','1re douzaine','2e douzaine','3e douzaine','1re colonne','2e colonne','3e colonne','00',...Array.from({length:37},(_,i)=>''+i)],'38 cases (0 et 00). Une mise par tour. Chance simple x2, douzaine et colonne x3, numéro x36.',(r,c)=>{opt(c,G.rus[3]);const n=r(38),s=n===37?'00':''+n;let m=0;if(c===s)m=36;else if(n>0&&n<37){m={Rouge:RED.includes(n),Noir:!RED.includes(n),Pair:n%2===0,Impair:n%2===1,'1-18':n<19,'19-36':n>18}[c]?2:c.includes('douz')&&Math.ceil(n/12)===+c[0]?3:c.includes('colonne')&&(n-1)%3+1===+c[0]?3:0}return[s,m,s]}],
 slot3:['Slots 3 rouleaux','🍒','#c2185b',['Tourner'],'Paire x1. Trois identiques : x5, x8, x10, x12, x24.',r=>{const S=['🍒','🍋','🔔','💎','7️⃣'],a=[r(5),r(5),r(5)],n=new Set(a).size;return[a.map(i=>S[i]).join(' '),n===1?[5,8,10,12,24][a[0]]:n===2?1:0,a.map(i=>S[i])]}],
 slot5:['Slots 5 rouleaux','🎰','#5e35b1',['Tourner'],'3 identiques x3, 4 x15, 5 x100.',r=>{const S=['🍒','🍋','🔔','💎','⭐','7️⃣'],a=Array.from({length:5},()=>r(6)),k=Math.max(...a.map(x=>a.filter(y=>y===x).length));return[a.map(i=>S[i]).join(' '),{3:3,4:15,5:100}[k]||0,a.map(i=>S[i])]}],
 loto:['Loto','🎱','#0277bd',30,'Choisissez 5 numéros sur 30. 2 trouvés x3, 3 x15, 4 x150, 5 x2000.',(r,c)=>{const p=nums(c,30,5,5),d=draw(r,30,5),h=p.filter(n=>d.includes(n)).length;return['Tirage : '+d.join(', ')+' ('+h+' trouvés)',[0,0,3,15,150,2000][h],d]}],
 bingo:['Bingo','🅱️','#00897b',['Jouer ma carte'],'Carte 5x5, case centrale offerte, 38 boules sur 75. 1 ligne x1,5, 2 lignes x4, 3 ou plus x15.',r=>{const card=draw(r,75,25),balls=draw(r,75,38),ok=i=>i===12||balls.includes(card[i]),seq=[0,1,2,3,4];const lines=[...seq.map(a=>seq.map(b=>a*5+b)),...seq.map(a=>seq.map(b=>b*5+a)),seq.map(a=>a*6),seq.map(a=>4+a*4)].filter(l=>l.every(ok)).length;return[lines+' ligne(s)',[0,1.5,4,15][Math.min(lines,3)],{card,balls}]}],
 poker3:['Poker 3 cartes','♠️','#37474f',['Distribuer'],'Votre main contre la banque. Victoire x1,95, égalité remboursée. Quinte flush > brelan > suite > couleur > paire.',r=>{const d=draw(r,52,6).map(n=>n-1),a=d.slice(0,3),b=d.slice(3),rank=h=>{const v=h.map(c=>(c%13)||13).sort((x,y)=>y-x),f=h.every(c=>(c/13|0)===(h[0]/13|0)),st=(v[0]-v[1]===1&&v[1]-v[2]===1)||v.join()==='13,2,1',t=v[0]===v[2],pr=v[0]===v[1]?v[0]:v[1]===v[2]?v[1]:0;return[st&&f?5:t?4:st?3:f?2:pr?1:0,pr,...v]};const x=rank(a),y=rank(b),i=x.findIndex((n,k)=>n!==y[k]),w=i<0?0:x[i]>y[i]?1:-1;return[w>0?'Vous gagnez':w<0?'La banque gagne':'Égalité',w>0?1.95:w<0?0:1,[a,b]]}]};
function play(id,choice,stake,rng){
 need(Object.hasOwn(G,id));if(!(Number.isInteger(stake)&&stake>=1000&&stake<=100000))throw Error('Mise autorisée : 1 000 à 100 000 MGA.');
 const [text,m,v]=G[id][5](rng,String(choice));return{text,v,payout:Math.floor(stake*m+1e-6)}}
if(typeof module!=='undefined'){module.exports={play,G};return}
const d=document.createElement('dialog');d.id='jeu';
d.innerHTML=`<style>
#jeu{position:fixed;inset:0;width:100%;height:100dvh;max-width:none;max-height:none;margin:0;border:0;overflow:auto;color:#fdf6e3}
#jeu{padding:12px max(12px,calc(50vw - 260px));background:radial-gradient(circle at 50% 0,var(--c),#0b0718 55%);font:15px system-ui}
#jeu button,#jeu input{font:inherit;color:#fff;background:#ffffff12;border:1px solid #ffffff26;border-radius:12px;padding:10px;cursor:pointer}
#jeu .row{display:flex;gap:6px;align-items:center;margin:8px 0}#jeu .row>*{flex:1;min-width:0}
#jeu .s{background:linear-gradient(#ffe9a8,#d9a23c);color:#14100a;font-weight:800}
#jt{margin:0;font:900 24px Georgia,serif;color:#f6d375}#jb{text-align:center;font-weight:800;color:#f6d375}
#stage{min-height:250px;margin:8px 0;padding:14px;border:3px solid #d9a23c;border-radius:28px;background:radial-gradient(#14784c,#06291b);box-shadow:inset 0 0 40px #000a,0 10px 30px #0008;display:flex;flex-wrap:wrap;gap:8px;place-content:center;align-items:center;position:relative}
#jr{text-align:center;min-height:32px;font-size:20px;font-weight:900}#jr.win{color:#5dffa8;text-shadow:0 0 18px #19c56b;animation:pop .5s}#jr.lose{color:#ff8a8a}
#jg{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}#jg button{min-width:46px}#jg.g{display:grid;grid-template-columns:repeat(var(--n),1fr)}
#jeu .pc{width:52px;height:76px;border-radius:8px;background:#fff;color:#111;display:grid;place-items:center;font:900 20px Georgia;line-height:1;animation:pop .4s}#jeu .pc.red{color:#c81e3a}#jeu .pc.back{background:repeating-linear-gradient(45deg,#8c1d35 0 6px,#d9a23c 6px 8px)}
#jeu .lab{width:100%;text-align:center;font-weight:800;color:#f6d375}
#jeu .die{display:grid;grid:repeat(3,1fr)/repeat(3,1fr);width:58px;height:58px;padding:7px;border-radius:12px;background:#fff;animation:roll .7s}#jeu .die i{width:11px;height:11px;border-radius:50%;background:#b0142f;place-self:center}
#jeu .coin{width:140px;height:140px;border-radius:50%;display:grid;place-items:center;font:900 30px Georgia;color:#5a3b00;background:radial-gradient(circle at 35% 30%,#fff3bd,#e5ab2f 60%,#8c5d0a);border:6px double #8c5d0a}#jeu .flip{animation:flip 1.4s}
#jeu .whl{width:230px;height:230px;border-radius:50%;border:8px solid #d9a23c;position:relative;transition:transform 2.8s cubic-bezier(.15,.7,.1,1)}#jeu .whl b{position:absolute;inset:0;text-align:center;font-size:10px;padding-top:4px}
#jeu .ptr{position:absolute;top:6px;left:50%;translate:-50%;z-index:2;color:#fff;font-size:26px}
#jeu .reel{width:58px;height:86px;border-radius:10px;background:linear-gradient(#999,#fff 30% 70%,#999);display:grid;place-items:center;font-size:36px}#jeu .reel.sp{filter:blur(2px)}
#jeu .ball{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-weight:900;color:#14100a;background:radial-gradient(circle at 35% 30%,#fff,#f2c45a 55%,#a8721a);animation:pop .4s}
#jeu .pl{position:relative;width:270px;height:230px}#jeu .pl i{position:absolute;width:7px;height:7px;border-radius:50%;background:#fff9;translate:-50%}#jeu .pl u{position:absolute;bottom:0;width:28px;translate:-50%;text-align:center;text-decoration:none;font-size:10px;font-weight:800;background:#d9a23c;color:#111;border-radius:5px;padding:5px 0}#jeu .pl s{position:absolute;width:15px;height:15px;border-radius:50%;background:#ff3d71;translate:-50%;transition:.22s;box-shadow:0 0 12px #ff3d71}
#jeu .tile{width:18%;aspect-ratio:1;display:grid;place-items:center;font-size:24px;border-radius:10px;background:#ffffff18;border:1px solid #ffffff30}#jeu .tile.me{outline:3px solid #f6d375}
#jeu .h{display:flex;justify-content:space-between;padding:8px 10px;margin:4px 0;border-radius:10px;background:#ffffff0d;font-size:12px}
#jeu .sum{display:grid;grid-template-columns:1fr 1fr 2fr;gap:6px;margin-bottom:8px}#jeu .sum div{text-align:center;padding:10px 4px;border-radius:14px;border:1px solid #f2c45a66;background:linear-gradient(160deg,#ffffff18,#0000)}#jeu .sum b{display:block;font-size:17px}#jeu .sum small{color:#c9c3e0}
#jeu .h{align-items:center;gap:10px;border:1px solid #ffffff18;border-left:4px solid var(--k,#aaa)}#jeu .h span:nth-child(2){flex:1}#jeu .h small{display:block;color:#c9c3e0}#jeu .h .ic{width:34px;height:34px;flex:none;display:grid;place-items:center;border-radius:50%;background:var(--k,#666);color:#08140d;font-size:16px}#jeu .h strong{color:var(--k,#fff);font-size:14px}#jeu .w{--k:#5dffa8;background:linear-gradient(90deg,#1c6b4555,#ffffff08)}#jeu .l{--k:#ff7b86;background:linear-gradient(90deg,#7a1f3355,#ffffff08)}#jeu .e{--k:#f2c45a}
@keyframes pop{from{transform:scale(.3) translateY(-30px);opacity:0}}@keyframes roll{from{transform:rotate(-540deg) scale(.4)}}@keyframes flip{to{transform:rotateY(1800deg)}}
@media(prefers-reduced-motion:reduce){#jeu *{animation-duration:.01s!important;transition-duration:.01s!important}}
#jeu,#jeu *{box-sizing:border-box}#jeu{overflow-x:hidden;overscroll-behavior:contain;touch-action:pan-y;padding:12px max(12px,calc(50% - 260px));background:radial-gradient(circle at 50% 0,var(--c),#080a14 45%)}
#jeu #jg button{min-width:0}#jeu #jg.g button{padding:9px 0}#jeu #stage{max-width:100%;overflow:hidden;border-color:#f2c45a}
#jeu .brand,#keno .brand{font:900 20px system-ui;color:#fff;border-bottom:1px solid #f2c45a55;padding-bottom:8px;margin-bottom:8px}#jeu .brand i,#keno .brand i{color:#f2c45a}
</style><div class="brand"><img src="/brand/logo.svg" alt="MadBetMG" style="height:44px;max-width:100%;vertical-align:middle"></div><div class="row"><h3 id="jt"></h3><button id="jx" style="flex:0 0 auto" aria-label="Fermer">✕</button></div><div class="row"><button id="jdemo">Démo</button><button id="jreel">Réel</button></div><div id="jb"></div><div id="stage"></div><div id="jr" role="status"></div><div id="jg"></div><div class="row" id="jc"></div><div class="row"><button id="jm" style="flex:0 0 auto">½</button><input id="js" type="number" value="1000" min="1000" max="100000" aria-label="Mise (MGA)"><button id="j2" style="flex:0 0 auto">x2</button></div><div class="row"><button id="jp" class="s" style="padding:16px;font-size:20px">Jouer</button></div><details><summary>Règles et gains</summary><p id="jd"></p></details><h4>Historique</h4><div id="jh"></div>`;
document.body.append(d);
// Une table propre à chaque jeu : [couleur d'accent, enseigne, décor, bord, habillage]
const T={
pf:['#ffd766','TRÉSOR ROYAL','repeating-conic-gradient(#3b2500 0 10deg,#5a3a05 10deg 20deg)','10px double #e5ab2f','border-radius:50%;aspect-ratio:1;max-width:320px;margin:8px auto'],
roue:['#ffcf3f','GRANDE FOIRE','repeating-linear-gradient(90deg,#8f1525 0 30px,#f4e3c1 30px 60px)','9px dotted #ffe27a','border-radius:160px 160px 20px 20px'],
plinko:['#d36bff','NÉON DROP','linear-gradient(#0000 23px,#d36bff22 24px) 0 0/24px 24px,linear-gradient(90deg,#0000 23px,#d36bff22 24px) 0 0/24px 24px #12002b','2px solid #d36bff','border-radius:8px;box-shadow:0 0 24px #d36bff,inset 0 0 30px #d36bff66'],
hilo:['#5ad1ff','HAUT OU BAS','linear-gradient(#0f7a4a 0 40%,#f2c45a 40% 60%,#9c1f3a 60%)','4px solid #5ad1ff','border-radius:120px'],
dragon:['#ffb02e','🐉 DRAGON · TIGRE 🐅','linear-gradient(100deg,#8d0e0e 0 49.5%,#ffd766 49.5% 50.5%,#b86a00 50.5%)','6px ridge #ffb02e','border-radius:6px'],
andar:['#ff9f43','ANDAR · BAHAR','repeating-radial-gradient(circle,#0b5d5a 0 18px,#0e6e66 18px 36px)','8px groove #ff9f43','border-radius:46px 6px'],
bacc:['#e8c873','SALON BACCARAT','radial-gradient(ellipse,#0f6b3f,#06321e)','14px solid #5b2d12','border-radius:50%/34%;outline:2px solid #e8c873;outline-offset:-22px;min-height:350px;padding:30px'],
sicbo:['#ff5a4e','骰寶 · SIC BO','radial-gradient(circle,#fff3d6 0 34%,#d9a23c 35% 37%,#7d0b12 38%)','8px double #ffd766','border-radius:18px'],
craps:['#fff','PASS LINE','repeating-linear-gradient(0deg,#0000 0 56px,#fff3 56px 58px),#0b6b35','12px solid #3a1c0a','border-radius:90px 90px 16px 16px'],
slot3:['#ffe14d','★ JACKPOT RÉTRO ★','linear-gradient(#b3122f,#5c0716)','10px ridge #d9d9e3','border-radius:40px 40px 10px 10px'],
slot5:['#35f2ff','GALAXY 5','linear-gradient(#0000 49%,#35f2ff 49.5% 50.5%,#0000 51%),linear-gradient(135deg,#1b0b4d,#4a0d6b,#050a2e)','3px solid #35f2ff','border-radius:14px;box-shadow:0 0 30px #35f2ff88;gap:4px;padding:10px 2px'],
loto:['#7fd0ff','LE GRAND TIRAGE','radial-gradient(circle,#bfe8ff55 0 45%,#7fd0ff 46% 48%,#0a3d73 49%)','5px solid #fff','border-radius:50%;min-height:330px;padding:30px'],
bingo:['#ff7ac3','B · I · N · G · O','radial-gradient(#ffffff2b 2px,#0000 3px) 0 0/18px 18px,#6a1457','6px dashed #ff7ac3','border-radius:22px'],
poker3:['#d8dee9','♠ ♥ CLUB POKER ♦ ♣','radial-gradient(ellipse,#2b3550,#0b0f1a)','14px solid #24140c','border-radius:120px/90px;min-height:330px']};
const ACC=Object.fromEntries(Object.entries(T).map(([k,v])=>[k,v[0]]));
const theme=document.createElement('style');theme.textContent=Object.entries(T).map(([k,[c,t,bg,bd,x]])=>`#jeu[data-g=${k}] #stage{background:${bg};border:${bd};${x}}#jeu[data-g=${k}] #stage::before{content:'${t}';width:100%;text-align:center;font:900 15px Georgia;letter-spacing:1px;color:${c};text-shadow:0 2px 4px #000,0 0 8px #000}#jeu[data-g=${k}] #jt,#jeu[data-g=${k}] #jb{color:${c}}#jeu[data-g=${k}] #jg button,#jeu[data-g=${k}] #js{border-color:${c}88}#jeu[data-g=${k}] #jp{background:${c};color:#14100a}`).join('')+
`#jeu[data-g=hilo] .pc{width:90px;height:132px;font-size:36px;border:4px solid #5ad1ff}
#jeu[data-g=dragon] .pc{width:72px;height:108px;font-size:28px;background:linear-gradient(#fff6d8,#ffd766);border:3px solid #7a0000}#jeu[data-g=dragon] .pc.back{background:repeating-radial-gradient(circle,#7a0000 0 7px,#ffb02e 7px 10px)}
#jeu[data-g=andar] .pc{border-radius:24px 24px 4px 4px;background:#fff4df;border:3px solid #ff9f43}#jeu[data-g=andar] .pc.back{background:repeating-conic-gradient(#ff9f43 0 20deg,#0b5d5a 20deg 40deg)}
#jeu[data-g=bacc] .pc{width:44px;height:66px}#jeu[data-g=bacc] .pc.back{background:repeating-linear-gradient(-45deg,#06321e 0 5px,#e8c873 5px 7px)}
#jeu[data-g=poker3] .pc{background:linear-gradient(145deg,#fff,#cfd6e4);box-shadow:0 6px 12px #000c}#jeu[data-g=poker3] .pc.back{background:repeating-conic-gradient(#111 0 25%,#b3173a 0 50%) 0 0/14px 14px}
#jeu[data-g=sicbo] .die{background:linear-gradient(145deg,#fffdf2,#e8d9b0);box-shadow:0 8px 12px #0008}
#jeu[data-g=craps] .die{width:72px;height:72px;background:linear-gradient(145deg,#ff4a5c,#9a0017);box-shadow:0 10px 14px #0009}#jeu[data-g=craps] .die i{background:#fff}
#jeu[data-g=slot3] .reel{width:76px;height:116px;font-size:48px;border:4px solid #ffe14d}
#jeu[data-g=slot5] .reel{width:18%;max-width:60px;background:#080a24;border:2px solid #35f2ff;box-shadow:inset 0 0 14px #35f2ff99;font-size:30px}
#jeu[data-g=loto] .ball{background:radial-gradient(circle at 35% 30%,#fff,#7fd0ff 55%,#0a5aa0)}
#jeu[data-g=bingo] .ball{border-radius:10px;background:#fff;border:2px solid #ff7ac3}
#jeu[data-g=pf] .coin{width:160px;height:160px}`;
const small=document.createElement('style');small.textContent='#lobby .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(82px,1fr));gap:7px}#lobby .card{padding:8px 4px;min-width:0;width:auto;font-size:11px;border-radius:12px;display:flex;flex-direction:column;align-items:center;gap:4px}#lobby .card[hidden]{display:none}#lobby .card canvas,#lobby .card svg{width:44px;height:44px}#lobby .card small{display:none}';theme.textContent+='#jeu .tile{width:16%}#jeu .ptr{position:static;translate:none;width:100%;text-align:center;line-height:18px;margin-bottom:-14px}';document.head.append(small,theme);
const q=s=>d.querySelector(s),st=q('#stage');let id,sel=[],demo=!!window.KENO_DEMO,fun=100000,busy=false;const hist=[];
const rnd=n=>Math.floor(Math.random()*n),fmt=n=>Number(n).toLocaleString('fr-FR'),wait=t=>new Promise(f=>setTimeout(f,t));
const el=(cls,html='',parent=st)=>{const e=document.createElement('div');e.className=cls;e.innerHTML=html;parent.append(e);return e};
const pc=n=>{const s=rnd(4);el('pc'+(s<2?' red':''),C[n-1]+'<br>'+'♥♦♠♣'[s])},lab=t=>el('lab',t);
const die=n=>el('die',Array.from({length:9},(_,i)=>[[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]][n-1].includes(i)?'<i></i>':'<span></span>').join(''));
const SEG=[0,0,0,0,0,1.5,1.5,1.5,2,3],SY=['🍒','🍋','🔔','💎','⭐','7️⃣'];
function wheel(labels,colors){el('ptr','▼');const w=el('whl'),a=360/labels.length;w.style.background=`conic-gradient(from ${-a/2}deg,${colors.map((c,i)=>c+' '+i*a+'deg '+(i+1)*a+'deg').join()})`;w.innerHTML=labels.map((t,i)=>`<b style="transform:rotate(${i*a}deg)">${t}</b>`).join('');return w}
const segw=()=>wheel(SEG.map(m=>'x'+m),SEG.map((m,i)=>m>1.5?'#d9a23c':m?'#2563a8':i%2?'#3a1d5c':'#59267f'));
function plinko(){const p=el('pl');for(let r=0;r<8;r++)for(let i=0;i<=r;i++){const x=el('','',p);x.outerHTML=`<i style="left:${135+(i-r/2)*30}px;top:${18+r*22}px"></i>`}[13,3,1.3,.7,.35,.7,1.3,3,13].forEach((m,i)=>p.insertAdjacentHTML('beforeend',`<u style="left:${15+i*30}px">${m}</u>`));p.insertAdjacentHTML('beforeend','<s style="left:135px;top:0"></s>');return p}
const tiles=()=>{for(let n=1;n<=25;n++)el('tile'+(sel.includes(''+n)?' me':''),'💠')};
const reels=n=>Array.from({length:n},()=>el('reel',SY[rnd(5)]));
function idle(){st.replaceChildren();
 if(id==='pf')el('coin',''),st.lastChild.innerHTML='<img src="/brand/icone.svg" alt="MadBetMG" style="width:80%">';else if(id==='roue')segw();else if(id==='rus')RUS.mount(st);else if(id==='plinko')plinko();else if(id==='mines')tiles();
 else if(id.startsWith('slot'))reels(+id[4]);else if(id==='sicbo'){die(1);die(3);die(5)}else if(id==='craps'){die(3);die(4)}else if(id==='loto')for(let i=0;i<5;i++)el('ball','?');
 else if(id==='bingo')el('coin','BINGO');else for(let i=0;i<(id==='hilo'?1:id==='bacc'?4:id==='poker3'?6:2);i++)el('pc back')}
async function anim(v){if(id==='rus'){d.scrollTo({top:0,behavior:'smooth'});return RUS.spin(v)}st.replaceChildren();
 if(id==='pf'){el('coin flip','✦');await wait(1400);st.firstChild.textContent=v;st.firstChild.className='coin'}
 else if(id==='roue'){const w=segw();w.offsetWidth;w.style.transform=`rotate(${1800-v*360/SEG.length}deg)`;await wait(2900)}
 else if(id==='mines'){tiles();for(const [i,t] of [...st.children].entries())if(sel.includes(''+(i+1))){await wait(220);t.textContent=v.includes(i+1)?'💥':'💎'}for(const n of v)st.children[n-1].textContent='💣'}
 else if(id==='plinko'){const p=plinko(),b=p.querySelector('s');let x=135,y=0;for(const c of v){await wait(240);x+=c==='↘'?15:-15;y+=24;b.style.left=x+'px';b.style.top=y+'px'}await wait(300)}
 else if(id.startsWith('slot')){const R=reels(v.length);R.forEach(r=>r.classList.add('sp'));const t=setInterval(()=>R.forEach(r=>{if(r.classList.contains('sp'))r.textContent=SY[rnd(6)]}),80);for(let i=0;i<v.length;i++){await wait(450);R[i].classList.remove('sp');R[i].textContent=v[i]}clearInterval(t)}
 else if(id==='sicbo'){v.forEach(die);await wait(800)}
 else if(id==='craps'){for(const pair of v){st.replaceChildren();pair.forEach(die);lab('Total : '+(pair[0]+pair[1]));await wait(1000)}}
 else if(id==='loto'){for(const n of v){el('ball',n).style.outline=sel.includes(''+n)?'4px solid #5dffa8':'';await wait(450)}}
 else if(id==='hilo'){pc(v);await wait(500)}
 else if(id==='bingo'){const g5=el('','');g5.style.cssText='display:grid;grid-template-columns:repeat(5,44px);gap:5px';const cells=v.card.map((n,i)=>el('ball',i===12?'★':n,g5));cells.forEach(c=>c.style.cssText='width:44px;height:44px;filter:grayscale(1)');cells[12].style.filter='';const now=lab('');for(const n of v.balls){now.textContent='Boule : '+n;const i=v.card.indexOf(n);if(i>=0)cells[i].style.filter='';await wait(110)}}
 else if(id==='poker3'){for(const [i,name] of ['Vous','Banque'].entries()){lab(name);for(const c of v[i]){el('pc'+((c/13|0)<2?' red':''),C[c%13]+'<br>'+'♥♦♠♣'[c/13|0]);await wait(350)}}}
 else if(id==='dragon'){lab('Dragon');pc(v[0]);await wait(600);lab('Tigre');pc(v[1]);await wait(500)}
 else if(id==='bacc'){for(const [i,name] of ['Joueur','Banque'].entries()){lab(name);for(const n of v[i]){pc(n);await wait(400)}}}
 else{lab('Joker');pc(v[0]+1);for(const [i,n] of v.slice(1).entries()){if(i%2===0){st.replaceChildren();lab('Joker : '+C[v[0]]);}lab(i%2?'Bahar':'Andar');pc(n+1);await wait(v.length>12?120:350)}}}
const show=list=>{const box=q('#jh');box.replaceChildren();if(!list.length)return void el('h','Aucune partie pour le moment.',box);
 const net=list.reduce((t,h)=>t+h.payout-h.stake,0),won=list.filter(h=>h.payout>h.stake).length;
 el('sum',`<div><b>${list.length}</b><small>parties</small></div><div><b>${won}</b><small>gagnées</small></div><div><b style="color:${net<0?'#ff8a8a':'#5dffa8'}">${net>0?'+':''}${fmt(net)}</b><small>bilan MGA</small></div>`,box);
 for(const h of list){const n=h.payout-h.stake,[cls,ico,t]=n>0?['w','🏆','Gagné']:n<0?['l','✖','Perdu']:['e','↺','Remboursé'];
 el('h '+cls,`<span class="ic">${ico}</span><span><b>${t}</b><small>${new Date(h.created_at).toLocaleTimeString('fr-FR')} · mise ${fmt(h.stake)} · reçu ${fmt(h.payout)}</small></span><strong>${n>0?'+':''}${fmt(n)}</strong>`,box)}};
let money=null;function bal(b){money=b;q('#jb').textContent=(demo?'Solde démo : ':'Solde : ')+fmt(b)+' MGA';const e=document.getElementById('balance');if(!demo&&e)e.textContent=fmt(b)+' MGA'}
async function refresh(){if(demo){bal(fun);return show(hist.filter(h=>h.game===id))}const g=id;q('#jb').textContent='Chargement du solde…';q('#jh').replaceChildren();
 try{if(!token)throw Error('Connectez-vous pour jouer en Réel.');const x=await fetch('/api/jeu?game='+g,{headers:{Authorization:'Bearer '+token}}),r=await x.json();if(!x.ok)throw Error(r.error);if(g===id&&!demo){bal(r.balance);show(r.history)}}catch(e){q('#jb').textContent=e.message}}
const setm=v=>{demo=v;q('#jdemo').className=v?'s':'';q('#jreel').className=v?'':'s';refresh()};
function open(g){id=g;sel=[];const [name,logo,color,ch,rule]=G[g];d.style.setProperty('--c',color);d.dataset.g=id;q('#jt').textContent=logo+' '+name;q('#jd').textContent=rule;q('#jr').textContent='';const grid=q('#jg'),multi=typeof ch==='number';grid.className=multi?'g':'';grid.style.setProperty('--n',g==='loto'?6:g==='mines'?5:6);
 grid.replaceChildren(...(multi?Array.from({length:ch},(_,i)=>''+(i+1)):ch).map(v=>{const b=document.createElement('button');b.textContent=v;b.dataset.v=v;b.onclick=()=>{if(busy)return;const max=g==='loto'?5:10;if(!multi)sel=[v];else if(sel.includes(v))sel=sel.filter(x=>x!==v);else if(sel.length<max)sel.push(v);[...grid.children].forEach(x=>x.className=sel.includes(x.dataset.v)?'s':'');if(g==='mines')idle()};return b}));
 q('#jc').replaceChildren();if(multi)for(const [t,f] of [['Au hasard',()=>{const n=g==='loto'?5:sel.length||3;sel=[];while(sel.length<n){const v=''+(1+rnd(ch));if(!sel.includes(v))sel.push(v)}}],['Effacer',()=>{sel=[]}]]){const b=el('',t,q('#jc'));b.outerHTML=`<button>${t}</button>`;q('#jc').lastChild.onclick=()=>{if(busy)return;f();[...grid.children].forEach(x=>x.className=sel.includes(x.dataset.v)?'s':'');if(g==='mines')idle()}}
 if(g==='rus')RUS.layout(grid);if(!multi)grid.firstChild.click();idle();d.showModal();setm(demo)}
q('#jdemo').onclick=()=>busy||setm(true);q('#jreel').onclick=()=>busy||(window.KENO_DEMO?q('#jr').textContent='Le mode Réel fonctionne dans l’application.':setm(false));
q('#jx').onclick=()=>busy||d.close();d.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
for(const [s,f] of [['#jm',.5],['#j2',2]])q(s).onclick=()=>{q('#js').value=Math.min(1e5,Math.max(1000,Math.floor(q('#js').value*f)))};
q('#jp').onclick=async()=>{if(busy)return;busy=true;q('#jp').disabled=true;q('#jr').textContent='';const stake=Number(q('#js').value),choice=sel.join(',');
 try{if(!await mbAsk(d,G[id][0],stake,demo?fun:money,ACC[id]||'#f2c45a')){busy=false;q('#jp').disabled=false;return}let r;if(demo){if(stake>fun)throw Error('Solde démo insuffisant.');r=play(id,choice,stake,rnd);fun+=r.payout-stake;hist.unshift({game:id,stake,payout:r.payout,created_at:Date.now()});hist.splice(50)}
 else{if(!token)throw Error('Connectez-vous pour jouer en Réel.');const x=await fetch('/api/jeu',{method:'POST',headers:{Authorization:'Bearer '+token},body:JSON.stringify({game:id,choice,stake})});r=await x.json();if(!x.ok)throw Error(r.error);
  if(r.wait){const t=r.ticket;for(let s=r.wait;s>0;s--){q('#jr').textContent='Tirage partagé dans '+s+' s';await wait(1000)}const y=await fetch('/api/tour?id='+t,{headers:{Authorization:'Bearer '+token}});r=await y.json();if(!y.ok)throw Error(r.error)}}
 q('#jg').querySelector('.hit')?.classList.remove('hit');await anim(r.v);if(id==='rus')q(`#jg [data-v="${r.v}"]`).classList.add('hit');q('#jr').className=r.payout>stake?'win':r.payout?'':'lose';q('#jr').textContent=r.payout>stake?'Gagné : '+fmt(r.payout)+' MGA':r.payout?'Rendu : '+fmt(r.payout)+' MGA':'Perdu';
 if(!demo)bal(r.balance);await refresh()}catch(e){q('#jr').className='lose';q('#jr').textContent=e.message}busy=false;q('#jp').disabled=false};
const lobby=document.getElementById('lobby'),h=document.createElement('h3'),g=document.createElement('div');h.textContent='Nouveaux jeux';g.className='cards';
for(const [k,[name,logo,color,,]] of Object.entries(G)){const b=document.createElement('button');b.className='card';b.dataset.k=k;b.style.setProperty('--c',color);b.innerHTML=`<span style="font-size:42px;display:grid;place-items:center;width:76px;height:76px;border-radius:22px;background:radial-gradient(circle at 30% 25%,#fff6,${color} 55%)">${logo}</span><b>${name}</b>`;b.onclick=()=>open(k);g.append(b)}
lobby.append(h,g);
})();
