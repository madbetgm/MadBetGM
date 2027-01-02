// BetMG Builder, cotes complètes, détails et matchs à venir.
const LOADER='<div class="mload" role="status" aria-label="Chargement"><i></i><i></i><b>M</b></div>';
let league='',feed={at:0,data:null};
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
const TZ={timeZone:'Indian/Antananarivo'};
const dateOf=d=>new Date(d).toLocaleString('fr-FR',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',...TZ});
// Le fournisseur ne donne pas la minute de jeu : on affiche le temps écoulé depuis le coup d’envoi prévu.
const clock=f=>{const s=f.fixture.status.short;return s==='NS'?dateOf(f.fixture.date):s==='FT'?'Terminé · '+dateOf(f.fixture.date):s==='LIVE'?`<em class="on">● En direct, coup d’envoi ${new Date(f.fixture.date).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',...TZ})} (il y a ${Math.max(0,Math.floor((Date.now()-Date.parse(f.fixture.date))/60000))} min)</em>`:'Résultat en attente'};
const teamLine=(n,l,g)=>`<div class="mx-team">${logoOf(l,n)}<b>${E(n)}</b><strong>${g??''}</strong></div>`;
const detailBtn=f=>f?`<button data-a="${session?'match:'+Number(f.fixture.id):'go:in'}">Détails</button>`:'';
const matchRow=f=>`<article class="mx"><header><time>${clock(f)}</time><span>${E(f.league.name)}</span></header>${['home','away'].map(k=>teamLine(f.teams[k].name,f.teams[k].logo,f.goals[k])).join('')}${f.fixture.status.short==='NS'&&f.odds?`<div class="mx-o">${['1','X','2'].map(k=>`<span><small>${short(k)}</small><b>${Number(f.odds[k]).toFixed(2)}</b></span>`).join('')}</div>`:''}<footer>${detailBtn(f)}</footer></article>`;
try{match=matchRow}catch{}
function matchCard({m,f}){
 const o=m?.odds||f?.odds||{},home=m?m.home:f.teams.home.name,away=m?m.away:f.teams.away.name;
 const odds=(ks,cls='')=>{const a=ks.filter(k=>o[k]);return a.length?`<div class="mx-o ${cls}">${a.map(k=>m?qb(m.id,k,o[k]):`<button data-a="${session?'closed-odds':'go:in'}"><small>${short(k)}</small><b>${Number(o[k]).toFixed(2)}</b></button>`).join('')}</div>`:''};
 const extra=odds(['+2.5','-2.5'],'two')+odds(realKeys(o),'two')+odds(['BTTS oui','BTTS non'],'two'),key='mx-'+(m?.id??f.fixture.id);
 return `<article class="mx"><header><time>${dateOf(m?m.starts:f.fixture.date)}</time><span>${E(m?m.league:f.league.name)}</span></header>
 ${teamLine(home,o.hl||f?.teams.home.logo)}${teamLine(away,o.al||f?.teams.away.logo)}
 ${odds(['1','X','2'])||'<p class="mx-none">Cotes pas encore publiées.</p>'}
 ${extra?`<details data-k="${key}" ${opened.has(key)?'open':''}><summary>Plus de cotes</summary>${extra}</details>`:''}
 <footer>${detailBtn(f)}${m?`<button class="go" data-b="open:${Number(m.id)}">BetMG Builder</button>`:''}</footer></article>`}
// Pronostic : le choix le plus probable d’après les cotes 1X2 réelles, marge retirée.
function pronos(open,coming){
 const db=uniq(open),all=[...db.map(m=>({m,o:m.odds,h:m.home,a:m.away,at:m.starts})),...coming.filter(f=>f.odds&&!db.some(m=>sameMatch(m,f))).map(f=>({o:f.odds,h:f.teams.home.name,a:f.teams.away.name,at:f.fixture.date}))]
  .filter(x=>x.o?.['1']&&x.o.X&&x.o['2']&&Date.parse(x.at)>Date.now()).sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)).slice(0,6);
 const rows=all.map(x=>{const inv=['1','X','2'].map(k=>1/x.o[k]),i=inv.indexOf(Math.max(...inv)),k=['1','X','2'][i],p=Math.round(inv[i]/(inv[0]+inv[1]+inv[2])*100);
  return `<button class="pr ${x.m&&slip.get(String(x.m.id))?.pick===k?'gold':''}" data-a="${!session?'go:in':x.m?`pick:${Number(x.m.id)}:${k}`:'closed-odds'}"><span><small>${dateOf(x.at)}</small><b>${E(x.h)} – ${E(x.a)}</b><small>${E(k==='X'?'Match nul':'Victoire '+(k==='1'?x.h:x.a))} · ${p} %</small></span><strong>${Number(x.o[k]).toFixed(2)}</strong></button>`}).join('');
 return '<h2>Pronostics</h2>'+(rows?rows+'<p class="mx-none">Estimations tirées des cotes, sans garantie de gain.</p>':empty('Les pronostics s’affichent dès que des cotes sont publiées.'))}
function board(open,coming=[],error='',title='Matchs à venir',live=[]){
 const now=Date.now(),db=uniq(open).filter(m=>Date.parse(m.starts)>now),api=coming.filter(f=>Date.parse(f.fixture.date)>now);
 const all=[...db.map(m=>({m,f:api.find(f=>sameMatch(m,f)),at:m.starts,l:m.league})),...api.filter(f=>!db.some(m=>sameMatch(m,f))).map(f=>({f,at:f.fixture.date,l:f.league.name}))].sort((a,b)=>Date.parse(a.at)-Date.parse(b.at));
 const leagues=[...new Set(all.map(x=>x.l))];if(!leagues.includes(league))league='';
 let day='';const list=all.filter(x=>!league||x.l===league).slice(0,40).map(x=>{const d=new Date(x.at).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',timeZone:'Indian/Antananarivo'}),h=d!==day?`<h3 class="mx-day">${day=d}</h3>`:'';return h+matchCard(x)}).join('');
 return `<h2>${title}</h2>`+live.filter(f=>!league||f.league.name===league).map(matchRow).join('')+(leagues.length>1?`<div class="chips">${['',...leagues].map(l=>`<button data-b="lg:${E(l)}" class="${league===l?'gold':''}">${E(l||'Tous')}</button>`).join('')}</div>`:'')+(list||(live.length?'':empty(error||'Aucun match annoncé pour le moment.')))}
async function feeds(){if(Date.now()-feed.at<25000)return feed.data;
 const data=await Promise.all([get('/api/upcoming').catch(e=>Object.assign([],{error:e.message})),get('/api/live').catch(()=>[])]);
 if(!data[0].error)feed={at:Date.now(),data};return data}
async function builderPage(){const[open,[next,now]]=await Promise.all([openList(),feeds()]);
 return `<header class="bh"><h1>BetMG Builder</h1><p>Réunissez jusqu’à 10 choix d’un même match en une seule cote.</p></header>`+board(open,next,'','Choisissez votre match',now)}
pages.builder=builderPage;
I.builder='M4 5h16v4a3 3 0 000 6v4H4v-4a3 3 0 000-6zM12 9v6M9 12h6';
const plainSport=sport;
sport=async kind=>{if(kind!=='foot')return plainSport(kind);
 const[d,[next,now]]=await Promise.all([sb.rpc('mb_sport_list',{p_kind:kind}).then(ok),feeds()]);d.open.forEach(m=>matches.set(String(m.id),m));
 return board(d.open,next,next.error,'Matchs',now)+(d.results.length?'<h2>Résultats</h2>'+(uniq(d.results).map(r=>`<div class="line row"><span>${E(r.home)} – ${E(r.away)}</span><b>${Number(r.sh)} : ${Number(r.sa)}</b></div>`).join('')):'')};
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
const detailsView=async function(id){const f=await get('/api/match/'+Number(id)).catch(()=>null);
 const m=session?(await openList()).find(x=>Number(x.ext)===Number(id)):null;
 if(!f&&!m)return popup('<p>Match introuvable.</p>');
 let x='';const sec=(t,h)=>h?`<details class="comp" open><summary><b>${t}</b></summary>${h}</details>`:'';
 if(f){const[h,w]=f.statistics||[];x=`<div class="row team"><b>${E(f.teams.home.name)}</b><b class="g">${f.goals.home??'–'} : ${f.goals.away??'–'}</b><b>${E(f.teams.away.name)}</b></div><small>${E(f.fixture.venue?.name||'')} ${E(f.fixture.referee||'')}</small>`
  +sec('Statistiques',h&&h.statistics.map((s,i)=>`<div class="line row"><b>${E(s.value??0)}</b><small>${E(s.type)}</small><b>${E(w?.statistics[i]?.value??0)}</b></div>`).join(''))
  +sec('Événements',(f.events||[]).map(e=>`<div class="line"><small>${Number(e.time.elapsed)}′ ${E(e.team.name)} · ${E(e.player.name||'')} (${E(e.detail)})</small></div>`).join(''))
  +sec('Compositions',(f.lineups||[]).map(l=>`<div class="line"><b>${E(l.team.name)}</b><br><small>${l.startXI.map(p=>E(p.player.name)).join(', ')}</small></div>`).join(''))}
 if(m){const p=['1','X','2'].map(k=>1/m.odds[k]),t=p[0]+p[1]+p[2];x+=sec('Probabilités selon les cotes',['Victoire '+m.home,'Match nul','Victoire '+m.away].map((n,i)=>`<div class="line row"><small>${E(n)}</small><b>${Math.round(p[i]/t*100)} %</b></div>`).join(''));return openBuilder(m.id,x)}
 popup(`<h2>${E(f.league.name)}</h2><small>${E(when(f.fixture.date))}</small>${x}`)}
try{details=detailsView}catch{}
let pay={uid:'',at:0,list:[]};
async function fillPay(box){box.dataset.on=1;const uid=session?.user.id||'';
 if(uid&&(pay.uid!==uid||Date.now()-pay.at>60000)){const r=await sb.rpc('mb_cash_methods');if(!r.error)pay={uid,at:Date.now(),list:r.data}}
 box.innerHTML=Object.keys(PAY).map(k=>{const m=uid&&pay.list.find(x=>x.method===k&&x.number);
  return m?`<a class="pm" href="tel:${E(String(m.number).replace(/[^\d+]/g,''))}" aria-label="Appeler ${PAY[k]}">${opLogo(k)}</a>`
  :`<button type="button" class="pm" aria-label="${PAY[k]}" ${uid?'data-pay="none"':'data-a="go:in"'}>${opLogo(k)}</button>`}).join('')}
new MutationObserver(()=>{const b=document.querySelector('#paybox:not([data-on])');if(b)fillPay(b)}).observe($('#app'),{childList:true,subtree:true});
let promo={uid:'',at:0,p:null,error:''};
async function fillPromo(box){box.dataset.on=1;const uid=session?.user.id||'';
 if(!uid)return box.innerHTML='<button type="button" class="promo" data-a="go:up"><b>🎁 Promotion de bienvenue</b><small>Connectez-vous pour voir l’offre du moment</small></button>';
 if(promo.uid!==uid||Date.now()-promo.at>60000){const r=await sb.rpc('mb_promo_get');promo={uid,at:Date.now(),p:r.data,error:r.error?.message||''}}
 const p=promo.p;
 box.innerHTML=p?.bonus?`<button type="button" class="promo" data-p="promo"><b>🎁 Bonus de bienvenue : ${ar(p.bonus)}</b><small>${p.got?'Bonus déjà reçu':p.first?'Premier dépôt de plus de '+ar(p.min):'Réservé au premier dépôt'}</small></button>`
 :isAdmin?`<button type="button" class="promo" data-promo="on"><b>🎁 Activer la promotion</b><small>${promo.error?E(promo.error):'Bonus 1 000 Ar, premier dépôt de plus de 5 000 Ar'}</small></button>`:''}
const watchPromo=()=>{const b=document.querySelector('#promobox:not([data-on])');if(b)fillPromo(b)};
new MutationObserver(watchPromo).observe($('#app'),{childList:true,subtree:true});
document.addEventListener('click',async e=>{if(!e.target.closest('[data-promo]'))return;
 const r=await sb.rpc('mb_promo_set',{p_min:5000,p_bonus:1000});
 if(r.error)return alert('Activation impossible : '+r.error.message);
 promo.at=0;const b=$('#promobox');if(b)await fillPromo(b);alert('Promotion activée.')});
// Après un changement dans la fenêtre Promotions, l’accueil relit l’offre.
dlg.addEventListener('close',()=>{promo.at=0;const b=$('#promobox');if(b)fillPromo(b)});
// Top 10 : uniquement les gains réels renvoyés par la base.
let topDays=7,topSeen={};
async function fillTop(box){box.dataset.on=1;const n=topDays;
 if(!topSeen[n]||Date.now()-topSeen[n].at>60000){const r=await sb.rpc('mb_top',{p_days:n});if(r.error)return;topSeen[n]={at:Date.now(),list:r.data||[]}}
 if(n!==topDays)return;const l=topSeen[n].list;
 box.innerHTML=`<h2>Top 10 gagnants</h2><div class="chips">${[7,30].map(d=>`<button type="button" data-top="${d}" class="${d===n?'gold':''}">${d} jours</button>`).join('')}</div>`+(l.map((w,i)=>`<div class="top-row"><b>${i+1}</b><span>${E(w.num)}<small>${E(w.game)}</small></span><strong>${ar(w.payout)}</strong></div>`).join('')||'<p class="mx-none">Aucun gain sur cette période.</p>')}
new MutationObserver(()=>{const b=document.querySelector('#topbox:not([data-on])');if(b)fillTop(b)}).observe($('#app'),{childList:true,subtree:true});
document.addEventListener('click',e=>{const b=e.target.closest('[data-top]');if(!b)return;topDays=Number(b.dataset.top);fillTop($('#topbox'))});
// Jeux rapides : ouvre directement le jeu choisi, sans passer par la liste du casino.
document.addEventListener('click',async e=>{const b=e.target.closest('[data-jeu]');if(!b||!session||b.dataset.off)return;
 history.pushState(null,'','/casino/'+b.dataset.jeu);readPath();await render();if(frame.src)goFrame(frame,'casino')});
document.addEventListener('click',e=>{if(e.target.closest('[data-pay="none"]'))alert('Numéro indisponible pour le moment.')});
document.head.insertAdjacentHTML('beforeend',`<style>
.mx{padding:12px 0;border-bottom:1px solid #ffffff2b}.mx header{display:flex;justify-content:space-between;gap:10px;font-size:12px;color:#c3cbe6;margin-bottom:6px}.mx time{color:#ffe29a;font-weight:700}.mx time .on{font-style:normal;color:#54f0a8}
.mx-team{display:flex;align-items:center;gap:8px;padding:2px 0;font-size:14px;color:#fff}.mx-team b{flex:1;min-width:0}.mx-team img,.mx-team .ini{width:20px;height:20px;font-size:9px}
.mx-o{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-top:6px}.mx-o.two{grid-template-columns:1fr 1fr}.mx-o>*{display:flex;justify-content:space-between;align-items:center;gap:4px;margin:0;padding:6px 8px;border-radius:8px;border:0;background:#ffffff12;font-size:13px}.mx-o small{font-size:11px;color:#c3cbe6}.mx-o .gold{background:linear-gradient(135deg,#fbe29b,#d9a23c)}.mx-o .gold small{color:#14100a}
.mx summary{cursor:pointer;color:var(--g);font-size:12px;padding-top:6px}.mx footer{display:flex;justify-content:flex-end;gap:16px}.mx footer button{width:auto;margin:4px 0 0;padding:4px 0;border:0;background:none;font-size:12px;color:#c3cbe6}.mx footer .go{color:var(--g);font-weight:700}.mx-none{font-size:12px;color:#9aa4c4;margin-top:6px}.mx-day{margin:14px 0 0;font-size:13px;color:#fff;text-transform:capitalize}
.pr{display:flex;align-items:center;gap:10px;text-align:left;margin:0;padding:10px 0;border:0;border-bottom:1px solid #ffffff2b;border-radius:0;background:none}.pr span{flex:1;min-width:0}.pr b,.pr small{display:block}.pr strong{font-size:18px;color:var(--g)}.pr.gold{padding-left:8px;padding-right:8px}.pr.gold :is(small,strong){color:#14100a}
.combos{display:block}.combo{width:100%;margin:0;padding:12px 0;border:0!important;border-bottom:1px solid #ffffff2b!important;border-radius:0;background:none!important;box-shadow:none!important}
.promo{display:block;margin:10px 0;padding:14px;text-align:left;border:1px solid #f4c768;background:linear-gradient(110deg,#5a430c,#1b2340)}.promo b,.promo small{display:block}.promo b{color:#ffe29a;font-size:16px}.promo small{color:#e6e9f7}
.social{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:10px 0 18px}.social a{display:grid;place-items:center;height:64px;border-radius:18px;border:1px solid #f4c768;box-shadow:0 8px 18px #0007}.social img{width:32px;height:32px;filter:brightness(0) invert(1)}.social a:active{transform:scale(.95)}
.so-facebook{background:#0866ff}.so-instagram{background:linear-gradient(45deg,#f9a13a,#e1306c 50%,#6a39c9)}.so-tiktok{background:#000}.so-whatsapp{background:#25d366}
.ver summary{cursor:pointer;list-style:none;padding:12px;font-size:13px}.ver summary::-webkit-details-marker{display:none}
.top-row{display:flex;align-items:center;gap:12px;padding:10px 2px;border-bottom:1px solid #ffffff2b}.top-row>b{width:24px;color:#f4c768}.top-row span{flex:1}.top-row small{display:block;font-size:12px;color:#9aa4c4}.top-row strong{color:#54f0a8}
.comp>summary{background:none;border:0;border-bottom:1px solid #ffffff2b;border-radius:0;padding:12px 0}
.bh{margin:14px 0;padding:24px 18px;border-radius:24px;text-align:center;border:1px solid #f4c768;background:radial-gradient(circle at 50% 0,#5a430c,#10152b 75%)}.bh h1{margin:0;color:#ffe29a}.bh p{color:#d7dcf0;font-size:13px;margin-top:6px}
.mk{display:grid;grid-template-columns:1fr 1fr;gap:6px}.mk button{display:flex;justify-content:space-between;gap:6px;margin:0;font-size:12px;text-align:left}.mk u,.mx-key u{display:inline-block;width:7px;height:7px;border-radius:50%;background:#54f0a8;margin-right:5px}.mx-key{font-size:12px;color:#9aa4c4;margin:8px 0}
.bbar{position:sticky;bottom:-16px;background:var(--c);border-top:1px solid #8a6a2a;padding:10px 0}.bbar .row{justify-content:space-between;align-items:center}
.oplogo{width:112px;height:64px;border-radius:14px;background:#fff!important;border:1px solid #f4c768;box-shadow:0 8px 18px #0007}.oplogo img{padding:3px;background:#fff}.oplogo img[src$="mvola.png"]{background:#ffd000;padding:0;object-fit:cover}
body{background-attachment:scroll}html,body{overscroll-behavior-y:none}button,summary,a{touch-action:manipulation;-webkit-tap-highlight-color:transparent}button:active{filter:brightness(1.35)}
body:has(.site){padding-bottom:0}.site{margin-bottom:0;padding-bottom:0}.copy{margin-bottom:0;padding-bottom:96px}body:has(nav[hidden]) .copy{padding-bottom:24px}
.about summary{display:flex;align-items:center;gap:12px;cursor:pointer;list-style:none}.about summary::-webkit-details-marker{display:none}.about summary h3{flex:1;font-size:17px}.about summary i{font-style:normal;font-size:28px;color:var(--g)}.about[open] summary i{rotate:90deg}
.oplogo img[src$="mvola.png"]{object-fit:contain!important;padding:2px!important}.oplogo{font-size:0}
#paybox{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0}.pm{display:block;width:100%;margin:0;padding:0;border:0;background:none}.pm .oplogo{display:grid;width:100%;height:76px}.pm:active .oplogo{transform:scale(.96)}
.op .oplogo{width:112px;height:64px}.wiz .center>.oplogo{width:170px;height:96px}</style>`);
// Réponse immédiate au toucher : l’onglet s’active et la dernière vue connue s’affiche pendant l’actualisation.
const seen2=new Map(),viewKey=()=>[session?.user.id,tab,sub,foot].join('|');
for(const name of ['home','live','builder','account']){const page=pages[name];pages[name]=async()=>{const key=viewKey(),html=await page();seen2.set(key,html);return html}}
let shownKey='';const slowRender=render;
render=async()=>{const key=viewKey();
 if(session&&key!==shownKey&&['home','live','builder','account'].includes(tab)){shownKey=key;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.a==='tab:'+tab));
  $('#app').innerHTML=(tab==='home'?head():'')+(seen2.get(key)||LOADER);scrollTo(0,0)}
 else shownKey=key;
 await slowRender()};
render();
