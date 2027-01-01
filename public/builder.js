// BetMG Builder, cotes complètes, détails et matchs à venir.
const BB={m:null,sel:new Set(),odds:{},n:0,odd:0};
const N=[0,1,2,3,4,5],MARKETS=[
 ['Résultat du match',['1','X','2']],['Double chance',['1X','12','X2']],
 ['Total de buts',N.flatMap(n=>['+'+n+'.5','-'+n+'.5'])],['Les deux équipes marquent',['BTTS oui','BTTS non']],
 ['Buts domicile',[0,1,2].flatMap(n=>['D+'+n+'.5','D-'+n+'.5'])],['Buts extérieur',[0,1,2].flatMap(n=>['E+'+n+'.5','E-'+n+'.5'])],
 ['Multi-buts',['MG 1-2','MG 1-3','MG 2-3','MG 2-4','MG 3-5']],['Handicap et clean sheet',['HD-1','HE-1','WN1','WN2','CL1','CL2','PAIR','IMPAIR']],
 ['Score exact',[0,1,2,3,4].flatMap(h=>[0,1,2,3,4].map(a=>'CS '+h+'-'+a))]];
const NAMED={'1':'1','X':'Nul','2':'2','1X':'1 ou nul','12':'1 ou 2','X2':'Nul ou 2','BTTS oui':'Oui','BTTS non':'Non',PAIR:'Total pair',IMPAIR:'Total impair',
 'HD-1':'Domicile de 2+ buts','HE-1':'Extérieur de 2+ buts',WN1:'Domicile gagne à zéro',WN2:'Extérieur gagne à zéro',CL1:'Domicile sans but encaissé',CL2:'Extérieur sans but encaissé'};
const short=k=>NAMED[k]||k.replace(/^([DE]?)\+(.*)/,'$1 plus de $2').replace(/^([DE]?)-(.*)/,'$1 moins de $2').replace(/^D /,'Dom. ').replace(/^E /,'Ext. ').replace(/^CS /,'').replace(/^MG (.)-(.)/,'$1 à $2 buts');
const pickName=p=>String(p).split('&').map(k=>k.startsWith('BTTS')?'Les deux marquent : '+NAMED[k]:k.startsWith('CS ')?'Score '+short(k):short(k)).join(' + ');
const openList=async()=>{const r=await sb.rpc('mb_sport_list',{p_kind:'foot'});const l=r.data?.open||[];l.forEach(m=>matches.set(String(m.id),m));return l};
const qb=(id,k,o)=>`<button data-a="${session?`pick:${Number(id)}:${k}`:'go:in'}" class="${slip.get(String(id))?.pick===k?'gold':''}"><small>${short(k)}</small><b>${Number(o).toFixed(2)}</b></button>`;
// Seules les cotes reçues du fournisseur sont affichées sur les cartes.
const realKeys=o=>['+','-'].flatMap(x=>N.map(n=>x+n+'.5')).filter(k=>o[k]&&!k.endsWith('2.5'));
function matchCard({m,f}){
 const o=m?.odds||f?.odds||{},home=m?m.home:f.teams.home.name,away=m?m.away:f.teams.away.name,at=new Date(m?m.starts:f.fixture.date),tz={timeZone:'Indian/Antananarivo'};
 const row=(title,ks,cls='')=>{const a=ks.filter(k=>o[k]);return a.length?`<div class="mx-t">${title}</div><div class="mx-o ${cls}">${a.map(k=>m?qb(m.id,k,o[k]):`<button data-a="${session?'closed-odds':'go:in'}"><small>${short(k)}</small><b>${Number(o[k]).toFixed(2)}</b></button>`).join('')}</div>`:''};
 const extra=row('Autres totaux de buts',realKeys(o),'two')+row('Les deux équipes marquent',['BTTS oui','BTTS non'],'two'),key='mx-'+(m?.id??f.fixture.id);
 return `<article class="mx"><header><span>${E(m?m.league:f.league.name)}</span><time>${at.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',...tz})}</time></header>
 <div class="mx-vs">${[[home,o.hl||f?.teams.home.logo],[away,o.al||f?.teams.away.logo]].map(([n,l])=>`<div>${logoOf(l,n)}<b>${E(n)}</b></div>`).join('<i>VS</i>')}</div>
 ${row('Résultat du match',['1','X','2'])||'<p class="mx-none">Cotes pas encore publiées par le fournisseur.</p>'}${row('Total de buts',['+2.5','-2.5'],'two')}
 ${extra?`<details data-k="${key}" ${opened.has(key)?'open':''}><summary>Plus de cotes réelles</summary>${extra}</details>`:''}
 <footer>${f?`<button data-a="${session?'match:'+Number(f.fixture.id):'go:in'}">Détails</button>`:''}${m?`<button class="gold" data-b="open:${Number(m.id)}">BetMG Builder</button>`:''}</footer></article>`}
let league='';
function board(open,coming=[],error='',title='Matchs à venir'){
 const now=Date.now(),db=uniq(open).filter(m=>Date.parse(m.starts)>now),api=coming.filter(f=>Date.parse(f.fixture.date)>now);
 const all=[...db.map(m=>({m,f:api.find(f=>sameMatch(m,f)),at:m.starts,l:m.league})),...api.filter(f=>!db.some(m=>sameMatch(m,f))).map(f=>({f,at:f.fixture.date,l:f.league.name}))].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
 const leagues=[...new Set(all.map(x=>x.l))];if(!leagues.includes(league))league='';
 let day='';const list=all.filter(x=>!league||x.l===league).slice(0,40).map(x=>{const d=new Date(x.at).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',timeZone:'Indian/Antananarivo'}),h=d!==day?`<h3 class="mx-day">${day=d}</h3>`:'';return h+matchCard(x)}).join('');
 return `<h2>${title}</h2>`+(leagues.length>1?`<div class="chips">${['',...leagues].map(l=>`<button data-b="lg:${E(l)}" class="${league===l?'gold':''}">${E(l||'Tous')}</button>`).join('')}</div>`:'')+(list||empty(error||'Aucun match annoncé pour le moment.'))}
const upcoming=()=>get('/api/upcoming').catch(()=>[]);
async function builderPage(){const[open,next]=await Promise.all([openList(),upcoming()]);
 return `<header class="bh"><h1>BetMG Builder</h1><p>Réunissez jusqu’à 10 choix d’un même match en une seule cote.</p></header>`+board(open,next,'','Choisissez votre match')}
pages.builder=builderPage;
I.builder='M4 5h16v4a3 3 0 000 6v4H4v-4a3 3 0 000-6zM12 9v6M9 12h6';
const plainSport=sport;
sport=async kind=>{if(kind!=='foot')return plainSport(kind);
 const[d,next]=await Promise.all([sb.rpc('mb_sport_list',{p_kind:kind}).then(ok),upcoming()]);d.open.forEach(m=>matches.set(String(m.id),m));
 return board(d.open,next)+(d.results.length?'<h2>Résultats</h2>'+card(uniq(d.results).map(r=>`<div class="line row"><span>${E(r.home)} – ${E(r.away)}</span><b>${Number(r.sh)} : ${Number(r.sa)}</b></div>`).join('')):'')};
function drawBuilder(extra=''){const m=BB.m,y=dlg.scrollTop;
 popup(`<h2>${E(m.home)} – ${E(m.away)}</h2><small>${E(m.league)} · ${E(when(m.starts))}</small>${extra||BB.extra||''}`+'<p class="mx-key"><u></u> Cote réelle du fournisseur. Les autres sont calculées par MadBetMG à partir de celles-ci.</p>'+MARKETS.map(([t,ks],i)=>{const a=ks.filter(k=>BB.odds[k]);return a.length?`<details class="comp" data-g="${i}" ${BB.shown.has(i)?'open':''}><summary><b>${t}</b></summary><div class="mk">${a.map(k=>`<button data-b="sel:${k}" class="${BB.sel.has(k)?'gold':''}"><span>${m.odds[k]?'<u></u>':''}${short(k)}</span><b>${Number(BB.odds[k]).toFixed(2)}</b></button>`).join('')}</div></details>`:''}).join('')
 +`<div class="bbar"><small>${BB.sel.size?E(pickName([...BB.sel].join('&'))):'Choisissez vos paris'}</small><div class="row"><b class="g">${BB.sel.size?(BB.odd?'Cote '+BB.odd.toFixed(2):'…'):''}</b><button class="gold" data-b="add" ${BB.odd?'':'disabled'}>Ajouter au coupon</button></div></div>`);dlg.scrollTop=y}
async function openBuilder(id,extra=''){const m=matches.get(String(id))||(await openList()).find(x=>x.id==id);if(!m)throw Error('Ce match n’est plus ouvert.');
 const odds=ok(await sb.rpc('mb_markets',{p_id:Number(id)})),old=slip.get(String(id))?.pick;
 Object.assign(BB,{m,odds,extra,shown:new Set([0,1,2]),sel:new Set(old?old.split('&'):[]),odd:old?slip.get(String(id)).odd:0});drawBuilder()}
document.addEventListener('toggle',e=>{const g=e.target.dataset?.g;if(g!==undefined&&BB.shown)e.target.open?BB.shown.add(+g):BB.shown.delete(+g)},true);
document.addEventListener('click',async e=>{const el=e.target.closest('[data-b]');if(!el)return;const i=el.dataset.b.indexOf(':'),k=i<0?el.dataset.b:el.dataset.b.slice(0,i),v=i<0?'':el.dataset.b.slice(i+1);
 try{if(k==='lg'){league=v;await render()}else if(k==='open'){if(!session){tab='auth';await render()}else await openBuilder(v)}
  else if(k==='sel'){BB.sel.has(v)?BB.sel.delete(v):BB.sel.size<10&&BB.sel.add(v);const n=++BB.n;BB.odd=0;drawBuilder();if(!BB.sel.size)return;
   const q=ok(await sb.rpc('mb_quote',{p_id:Number(BB.m.id),p_pick:[...BB.sel].join('&')}));if(n!==BB.n)return;BB.odd=Number(q)||0;drawBuilder();if(!q)$('#err').textContent='Combinaison impossible ou trop peu probable.'}
  else if(k==='add'){const m=BB.m,pick=[...BB.sel].join('&');slip.set(String(m.id),{...m.odds,...m,pick,odd:BB.odd,hl:m.odds.hl,al:m.odds.al});drawSlip();openSlip()}
 }catch(x){const s=$('#err');if(s&&dlg.open)s.textContent=fr(x.message);else alert(fr(x.message))}});
// Détails : informations de l’API quand elles existent, sinon la fiche complète des cotes.
details=async function(id){const f=await get('/api/match/'+Number(id)).catch(()=>null);
 const m=session?(await openList()).find(x=>Number(x.ext)===Number(id)):null;
 if(!f&&!m)return popup('<p>Match introuvable.</p>');
 let x='';const sec=(t,h)=>h?`<details class="comp" open><summary><b>${t}</b></summary>${h}</details>`:'';
 if(f){const[h,w]=f.statistics||[];x=`<div class="row team"><b>${E(f.teams.home.name)}</b><b class="g">${f.goals.home??'–'} : ${f.goals.away??'–'}</b><b>${E(f.teams.away.name)}</b></div><small>${E(f.fixture.venue?.name||'')} ${E(f.fixture.referee||'')}</small>`
  +sec('Statistiques',h&&h.statistics.map((s,i)=>`<div class="line row"><b>${E(s.value??0)}</b><small>${E(s.type)}</small><b>${E(w?.statistics[i]?.value??0)}</b></div>`).join(''))
  +sec('Événements',(f.events||[]).map(e=>`<div class="line"><small>${Number(e.time.elapsed)}′ ${E(e.team.name)} · ${E(e.player.name||'')} (${E(e.detail)})</small></div>`).join(''))
  +sec('Compositions',(f.lineups||[]).map(l=>`<div class="line"><b>${E(l.team.name)}</b><br><small>${l.startXI.map(p=>E(p.player.name)).join(', ')}</small></div>`).join(''))}
 if(m){const p=['1','X','2'].map(k=>1/m.odds[k]),t=p[0]+p[1]+p[2];x+=sec('Probabilités selon les cotes',['Victoire '+m.home,'Match nul','Victoire '+m.away].map((n,i)=>`<div class="line row"><small>${E(n)}</small><b>${Math.round(p[i]/t*100)} %</b></div>`).join(''));return openBuilder(m.id,x)}
 popup(`<h2>${E(f.league.name)}</h2><small>${E(when(f.fixture.date))}</small>${x}`)}
let pay={uid:'',at:0,list:[]};
async function fillPay(box){box.dataset.on=1;const uid=session?.user.id||'';
 if(uid&&(pay.uid!==uid||Date.now()-pay.at>60000)){const r=await sb.rpc('mb_cash_methods');if(!r.error)pay={uid,at:Date.now(),list:r.data}}
 box.innerHTML=Object.keys(PAY).map(k=>{const m=uid&&pay.list.find(x=>x.method===k&&x.number),n=m?String(m.number):'';
  return m?`<div class="pm"><a href="tel:${E(n.replace(/[^\d+]/g,''))}">${opLogo(k)}<span><b>${E(n)}</b><small>${E(m.holder)}</small></span></a><div><button type="button" data-pay="copy:${E(n)}">Copier</button><button type="button" class="gold" data-pay="dep:${k}">Déposer</button></div></div>`
  :`<div class="pm"><button type="button" class="pm-off" data-a="${uid?'closed-pay':'go:in'}">${opLogo(k)}<span><small>${uid?'Numéro indisponible':'Connectez-vous pour voir le numéro'}</small></span></button></div>`}).join('')}
new MutationObserver(()=>{const b=document.querySelector('#paybox:not([data-on])');if(b)fillPay(b)}).observe($('#app'),{childList:true,subtree:true});
document.addEventListener('click',async e=>{const el=e.target.closest('[data-pay]');if(!el)return;const[k,v]=el.dataset.pay.split(':');
 if(k==='copy')return navigator.clipboard?.writeText(v).then(()=>el.textContent='Copié ✔',()=>{});
 await cash('deposit');if(C.list?.some(x=>x.method===v))chooseOp(v)});
document.head.insertAdjacentHTML('beforeend',`<style>
.mx{margin:12px 0;border-radius:22px;overflow:hidden;border:1px solid #f4c76855;background:radial-gradient(120% 70% at 50% 0,#2b386c,#0e1226 72%);box-shadow:0 16px 34px #0009;padding:0 12px 12px}
.mx header{display:flex;justify-content:space-between;gap:10px;margin:0 -12px;padding:10px 14px;background:linear-gradient(90deg,#4a3608,#171d39);font-size:12px;font-weight:700;color:#ffe29a}.mx time{color:#fff;font-size:15px}
.mx-vs{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;text-align:center;margin:16px 0}.mx-vs div{display:flex;flex-direction:column;align-items:center;gap:8px;min-width:0}.mx-vs img,.mx-vs .ini{width:52px;height:52px;font-size:17px}.mx-vs i{font:italic 900 20px system-ui;color:var(--g)}
.mx-t{font-size:12px;color:#aab3d6;margin:8px 0 2px}.mx-o{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.mx-o.two{grid-template-columns:1fr 1fr}.mx-o button{display:flex;flex-direction:column;align-items:center;margin:0;padding:9px 4px;background:#070a17b3}.mx-o b{font-size:18px;font-variant-numeric:tabular-nums}.mx-o small{font-size:11px}.mx-o .gold{background:linear-gradient(135deg,#fbe29b,#d9a23c)}.mx-o .gold small{color:#14100a}
.mx summary{cursor:pointer;color:var(--g);font-size:13px;padding:10px 0 4px;text-align:center}.mx footer{display:flex;gap:8px;margin-top:10px}.mx footer button{flex:1;margin:0}.mx-none{font-size:13px;color:#9aa4c4;text-align:center}.mx-day{margin:20px 0 4px;font-size:14px;color:#c9d0ea;text-transform:capitalize}
.bh{margin:14px 0;padding:24px 18px;border-radius:24px;text-align:center;border:1px solid #f4c768;background:radial-gradient(circle at 50% 0,#5a430c,#10152b 75%)}.bh h1{margin:0;color:#ffe29a}.bh p{color:#d7dcf0;font-size:13px;margin-top:6px}
.mk{display:grid;grid-template-columns:1fr 1fr;gap:6px}.mk button{display:flex;justify-content:space-between;gap:6px;margin:0;font-size:12px;text-align:left}.mk u,.mx-key u{display:inline-block;width:7px;height:7px;border-radius:50%;background:#54f0a8;margin-right:5px}.mx-key{font-size:12px;color:#9aa4c4;margin:8px 0}
.bbar{position:sticky;bottom:-16px;background:var(--c);border-top:1px solid #8a6a2a;padding:10px 0}.bbar .row{justify-content:space-between;align-items:center}
.pm{margin:8px 0;padding:10px;border-radius:18px;border:1px solid #f4c76855;background:#10152b}.pm a,.pm-off{display:flex;align-items:center;gap:12px;color:#fff;text-decoration:none;text-align:left;margin:0}.pm-off{border:0;padding:0;background:none}.pm b,.pm small{display:block}.pm b{font-size:21px;color:var(--g)}.pm>div{display:flex;gap:8px;margin-top:8px}.pm>div button{margin:0;padding:10px}</style>`);
render();
