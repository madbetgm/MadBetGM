// BetMG Builder, cotes complètes, détails et matchs à venir.
const BB={m:null,sel:new Set(),odds:{},n:0,odd:0};
const N=[0,1,2,3,4,5],GROUPS=[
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
const qb=(id,k,o,on)=>`<button data-a="pick:${Number(id)}:${k}" class="${on?'gold':''}"><small>${k}</small><b>${Number(o).toFixed(2)}</b></button>`;
const openCard=m=>`<article class="card mc"><div class="row"><small class="g">${E(m.league)}</small><small>${E(when(m.starts))}</small></div><b>${E(m.home)} – ${E(m.away)}</b>${[['1','X','2'],['+2.5','-2.5'],['BTTS oui','BTTS non']].map(g=>g.filter(k=>m.odds[k])).filter(g=>g.length).map(g=>`<div class="odds">${g.map(k=>qb(m.id,k,m.odds[k],slip.get(String(m.id))?.pick===k)).join('')}</div>`).join('')}<button class="more" data-b="open:${Number(m.id)}">Toutes les cotes · Builder</button></article>`;
const upCard=(f,open)=>{const m=open.find(x=>Number(x.ext)===f.fixture.id);return `<article class="up"><header><span>${E(f.league.name)}</span><time>${E(when(f.fixture.date))}</time></header><div class="vs">${['home','away'].map(k=>`<div>${logoOf(f.teams[k].logo,f.teams[k].name)}<b>${E(f.teams[k].name)}</b></div>`).join('<i>VS</i>')}</div>${m?`<div class="odds">${['1','X','2'].map(k=>qb(m.id,k,m.odds[k],slip.get(String(m.id))?.pick===k)).join('')}</div>`:''}<footer><button data-a="${session?'match:'+f.fixture.id:'go:in'}">Détails</button>${m?`<button class="gold" data-b="open:${Number(m.id)}">BetMG Builder</button>`:''}</footer></article>`};
async function builderPage(){const l=(await openList()).filter(m=>new Date(m.starts)>Date.now());
 return `<header class="ph"><h1>BetMG Builder</h1><small>Combinez plusieurs paris sur un même match</small></header>`+(l.map(m=>`<button class="bm" data-b="open:${Number(m.id)}"><small>${E(m.league)} · ${E(when(m.starts))}</small><b>${E(m.home)} – ${E(m.away)}</b></button>`).join('')||empty('Aucun match ouvert pour le moment.'))}
function drawBuilder(extra=''){const m=BB.m,y=dlg.scrollTop;
 popup(`<h2>${E(m.home)} – ${E(m.away)}</h2><small>${E(m.league)} · ${E(when(m.starts))}</small>${extra||BB.extra||''}`+GROUPS.map(([t,ks],i)=>{const a=ks.filter(k=>BB.odds[k]);return a.length?`<details class="comp" data-g="${i}" ${BB.shown.has(i)?'open':''}><summary><b>${t}</b></summary><div class="mk">${a.map(k=>`<button data-b="sel:${k}" class="${BB.sel.has(k)?'gold':''}"><span>${short(k)}</span><b>${Number(BB.odds[k]).toFixed(2)}</b></button>`).join('')}</div></details>`:''}).join('')
 +`<div class="bbar"><small>${BB.sel.size?E(pickName([...BB.sel].join('&'))):'Choisissez vos paris'}</small><div class="row"><b class="g">${BB.sel.size?(BB.odd?'Cote '+BB.odd.toFixed(2):'…'):''}</b><button class="gold" data-b="add" ${BB.odd?'':'disabled'}>Ajouter au coupon</button></div></div>`);dlg.scrollTop=y}
async function openBuilder(id,extra=''){const m=matches.get(String(id))||(await openList()).find(x=>x.id==id);if(!m)throw Error('Ce match n’est plus ouvert.');
 const odds=ok(await sb.rpc('mb_markets',{p_id:Number(id)})),old=slip.get(String(id))?.pick;
 Object.assign(BB,{m,odds,extra,shown:new Set([0,1,2]),sel:new Set(old?old.split('&'):[]),odd:old?slip.get(String(id)).odd:0});drawBuilder()}
document.addEventListener('toggle',e=>{const g=e.target.dataset?.g;if(g!==undefined&&BB.shown)e.target.open?BB.shown.add(+g):BB.shown.delete(+g)},true);
document.addEventListener('click',async e=>{const el=e.target.closest('[data-b]');if(!el)return;const i=el.dataset.b.indexOf(':'),k=i<0?el.dataset.b:el.dataset.b.slice(0,i),v=i<0?'':el.dataset.b.slice(i+1);
 try{if(k==='open'){if(!session){tab='auth';await render()}else await openBuilder(v)}
  else if(k==='sel'){BB.sel.has(v)?BB.sel.delete(v):BB.sel.size<10&&BB.sel.add(v);const n=++BB.n;BB.odd=0;drawBuilder();if(!BB.sel.size)return;
   const q=ok(await sb.rpc('mb_quote',{p_id:Number(BB.m.id),p_pick:[...BB.sel].join('&')}));if(n!==BB.n)return;BB.odd=Number(q)||0;drawBuilder();if(!q)$('#err').textContent='Combinaison impossible ou trop peu probable.'}
  else if(k==='add'){const m=BB.m,pick=[...BB.sel].join('&');slip.set(String(m.id),{...m.odds,...m,pick,odd:BB.odd,hl:m.odds.hl,al:m.odds.al});drawSlip();openSlip()}
 }catch(x){const s=$('#err');if(s&&dlg.open)s.textContent=fr(x.message);else alert(fr(x.message))}});
// Détails : informations de l’API quand elles existent, sinon la fiche complète des cotes.
async function details(id){const f=await get('/api/match/'+Number(id)).catch(()=>null);
 const m=session?(await openList()).find(x=>Number(x.ext)===Number(id)):null;
 if(!f&&!m)return popup('<p>Match introuvable.</p>');
 let x='';const sec=(t,h)=>h?`<details class="comp" open><summary><b>${t}</b></summary>${h}</details>`:'';
 if(f){const[h,w]=f.statistics||[];x=`<div class="row team"><b>${E(f.teams.home.name)}</b><b class="g">${f.goals.home??'–'} : ${f.goals.away??'–'}</b><b>${E(f.teams.away.name)}</b></div><small>${E(f.fixture.venue?.name||'')} ${E(f.fixture.referee||'')}</small>`
  +sec('Statistiques',h&&h.statistics.map((s,i)=>`<div class="line row"><b>${E(s.value??0)}</b><small>${E(s.type)}</small><b>${E(w?.statistics[i]?.value??0)}</b></div>`).join(''))
  +sec('Événements',(f.events||[]).map(e=>`<div class="line"><small>${Number(e.time.elapsed)}′ ${E(e.team.name)} · ${E(e.player.name||'')} (${E(e.detail)})</small></div>`).join(''))
  +sec('Compositions',(f.lineups||[]).map(l=>`<div class="line"><b>${E(l.team.name)}</b><br><small>${l.startXI.map(p=>E(p.player.name)).join(', ')}</small></div>`).join(''))}
 if(m){const p=['1','X','2'].map(k=>1/m.odds[k]),t=p[0]+p[1]+p[2];x+=sec('Probabilités selon les cotes',['Victoire '+m.home,'Match nul','Victoire '+m.away].map((n,i)=>`<div class="line row"><small>${E(n)}</small><b>${Math.round(p[i]/t*100)} %</b></div>`).join(''));return openBuilder(m.id,x)}
 popup(`<h2>${E(f.league.name)}</h2><small>${E(when(f.fixture.date))}</small>${x}`)}
document.head.insertAdjacentHTML('beforeend',`<style>.up{margin:12px 0;padding:14px;border-radius:22px;border:1px solid #8a6a2a;background:radial-gradient(120% 90% at 50% 0,#2c3766,#0e1226 70%);box-shadow:0 14px 30px #0008}
.up header,.up footer{display:flex;justify-content:space-between;gap:8px;font-size:12px}.up header span{color:var(--g);font-weight:700}.up footer button{flex:1}
.up .vs{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;text-align:center;margin:14px 0}.up .vs div{display:flex;flex-direction:column;align-items:center;gap:8px}.up .vs img,.up .vs .ini{width:44px;height:44px;font-size:15px}.up .vs i{font:italic 900 18px system-ui;color:var(--g)}
.up .odds button,.mc .odds button{flex:1}.mc .more{width:100%}.bm{display:block;width:100%;text-align:left;margin:8px 0;padding:14px}.bm small,.bm b{display:block}
.mk{display:grid;grid-template-columns:1fr 1fr;gap:6px}.mk button{display:flex;justify-content:space-between;gap:6px;margin:0;font-size:12px;text-align:left}
.bbar{position:sticky;bottom:-16px;background:var(--c);border-top:1px solid #8a6a2a;padding:10px 0}.bbar .row{justify-content:space-between;align-items:center}</style>`);
