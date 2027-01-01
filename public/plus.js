// Code coupon, promotions, combiné prêt, service client, jeux fermés.
const css=document.createElement('style');
css.textContent=`#err:not(:empty){display:flex;gap:12px;align-items:center;text-align:left;margin:12px 0;padding:14px;border-radius:16px;border:1px solid #ff6b7a88;background:linear-gradient(135deg,#46161f,#171a30);box-shadow:0 10px 24px #0008;color:#ffe3e6;font-weight:600}#err:not(:empty)::before{content:'⚠️';font-size:24px}
.op.lock{opacity:.45;filter:grayscale(1)}.msg{max-width:85%;padding:10px 12px;border-radius:16px;background:#232b4d;margin:6px 0;overflow-wrap:anywhere}.msg.me{margin-left:auto;background:#5a430c}.msg img{width:100%;height:auto}
[data-off]{position:relative;filter:grayscale(1);opacity:.55}[data-off]::after{content:'🔒 Fermé';position:absolute;top:4px;right:4px;font-size:9px;font-weight:700;padding:2px 6px;border-radius:99px;background:#f4c768;color:#14100a}
.adm [data-game]{flex:1 1 45%;border:1px solid #54f0a888;background:linear-gradient(135deg,#123524,#141a2e);color:#d6ffe9}.adm [data-game].no{border-color:#ff6b7a88;background:linear-gradient(135deg,#3a1620,#141a2e);color:#ffd5da}`;
document.head.append(css);
const P=(a,t,g)=>`<button data-p="${a}" class="${g?'gold':''}">${t}</button>`,rpc=async(n,a)=>ok(await sb.rpc(n,a));
const load=(id,m,pick)=>slip.set(String(id),{...m.odds,...m,pick,odd:+m.odds[pick]});
let chatUser=null,photo=null,ready=[],off={};
let page=0;
const av=n=>`<span class="av2" style="background:hsl(${[...String(n)].reduce((a,c)=>a+c.charCodeAt(0),0)%360} 60% 40%)">${E(String(n||'?').slice(0,2).toUpperCase())}</span>`;
const logoIcon=(n,c)=>`<i class="brand-i" style="background:${c};--u:url(https://cdn.jsdelivr.net/npm/simple-icons@13.21.0/icons/${n}.svg)"></i>`;
const contacts=`<a class="ct" href="https://wa.me/message/AMFB2CONDNXYA1" target="_blank" rel="noopener">${logoIcon('whatsapp','#25d366')}WhatsApp</a><a class="ct" href="mailto:madbet.mg@gmail.com?subject=Service%20client%20MadBet">${logoIcon('gmail','#ea4335')}E-mail</a>`;
// La fenêtre s’ouvre toujours : WhatsApp et e-mail restent disponibles même si la base répond mal.
async function support(){
 const top=isAdmin?'<h2>📥 Service client</h2>':`<h2>💬 Service client</h2><div class="row">${contacts}</div>`;
 popup(top+'<small>Chargement…</small>');
 try{await thread()}catch(x){console.error(x);const missing=x.code==='PGRST202'||/Could not find|does not exist/.test(x.message);
  popup(top+empty('La messagerie est momentanément indisponible.')+(isAdmin?card(`<b>Détail pour l’administrateur</b><p><small>${E(x.message)}</small></p>${missing?'<p>Exécutez dans Supabase SQL Editor : 30-plus.sql, puis 31, 32 et 33.</p>':''}`):''))}}
async function thread(){
 if(isAdmin&&!chatUser){const d=await rpc('mb_support_inbox',{p_page:page}),n=Math.max(1,Math.ceil(d.total/10));
  popup(`<h2>📥 Boîte de réception</h2><small>${Number(d.total)} conversation(s)</small>`+(d.items.map(t=>`<button class="mail ${t.unread?'new':''}" data-p="thread:${t.user_id}">${av(t.full_name||t.code)}<span><b>ID ${E(t.code)} · ${t.phone?'0'+E(t.phone):'—'}</b><small>${E(t.full_name||'')}</small><small>${E(t.body||'📷 Photo')}</small></span><small>${when(t.at)}${t.unread?`<em>${Number(t.unread)}</em>`:''}</small></button>`).join('')||empty('Aucun message.'))+`<div class="row">${page?P('page:-1','‹ Précédent'):''}<small>Page ${page+1}/${n}</small>${page+1<n?P('page:1','Suivant ›'):''}</div>`);return}
 const l=await rpc('mb_support_list',{p_user:chatUser});
 popup('<h2>💬 Service client</h2>'+(chatUser?P('threads','‹ Boîte de réception'):`<div class="row">${contacts}</div>`)+(l.map(m=>`<div class="msg ${!!chatUser===m.from_admin?'me':''}">${E(m.body)}${m.image?`<img src="${E(m.image)}" alt="Photo jointe">`:''}<br><small>${when(m.created_at)}</small></div>`).join('')||empty('Écrivez-nous : un administrateur vous répondra ici.'))+'<input id="sm" maxlength="1000" placeholder="Votre message…" aria-label="Message"><input id="sf" type="file" accept="image/*" aria-label="Photo">'+P('send','Envoyer',1));dlg.scrollTop=dlg.scrollHeight}
css.textContent+=`.mail{display:flex;gap:10px;align-items:center;text-align:left}.mail>span{flex:1;min-width:0}.mail small{display:block;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.mail.new{border-color:#f4c768;background:#2a2440}.mail em{display:block;font-style:normal;background:#e11d48;border-radius:9px;text-align:center}.av2{flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-weight:800}.ct{flex:1;display:flex;gap:8px;justify-content:center;align-items:center;padding:12px;border-radius:14px;border:1px solid #2a3354;color:#fff;text-decoration:none}.brand-i{width:22px;height:22px;-webkit-mask:var(--u) center/contain no-repeat;mask:var(--u) center/contain no-repeat}`;
async function promos(){const p=await rpc('mb_promo_get');
 popup('<h2>🎁 Promotions</h2>'+(p.bonus?card(`<b>Bonus de bienvenue : ${ar(p.bonus)}</b><p>Premier dépôt validé de plus de ${ar(p.min)}. Une seule fois par compte, ajouté automatiquement au solde.</p><b class="g">${p.got?'✔ Reçu : '+ar(p.got):p.first?'○ En attente de votre premier dépôt':'Réservé au premier dépôt'}</b>`)+(!p.got&&p.first?'<button class="gold" data-a="cash:deposit">Faire un dépôt</button>':''):empty('Aucune promotion active pour le moment.'))+(isAdmin?card(`<small>Dépôt minimum (Ar)</small><input id="pmin" type="number" value="${p.min}"><small>Bonus (Ar), 0 = désactivé</small><input id="pbon" type="number" value="${p.bonus}">${P('promoset','Enregistrer',1)}`):''))}
// Trois combinés sans aucun match en commun, avec des types de paris variés.
function buildCombos(open){const used=new Set(),out=[];
 for(const [name,size,aim] of [['🛡️ Prudent',3,1.45],['⚖️ Équilibré',3,2.1],['🚀 Audacieux',4,2.6]]){
  const legs=[],types=new Map();
  while(legs.length<size){let best=null;
   for(const m of open){if(used.has(m.id))continue;
    for(const k of ['1','X','2','+2.5','-2.5','BTTS oui','BTTS non']){const o=+m.odds[k];if(!(o>=1.2))continue;
     const score=Math.abs(Math.log(o/aim))+(types.get(k)||0)*.35;if(!best||score<best.score)best={m,k,o,score}}}
   if(!best)break;legs.push(best);used.add(best.m.id);types.set(best.k,(types.get(best.k)||0)+1)}
  if(legs.length===size)out.push({name,legs,t:legs.reduce((t,x)=>t*x.o,1)})}
 return out}
async function combine(){const d=await rpc('mb_sport_list',{p_kind:'foot'});
 
 ready=buildCombos(d.open);
 popup('<h2>🧩 Combiné prêt</h2><small>Plus la cote est haute, moins le combiné a de chances de passer.</small>'+(ready.map((r,i)=>card(`<div class="row"><b>${r.name}</b><b class="g">Cote ${r.t.toFixed(2)}</b></div>${r.legs.map(x=>`<div class="line"><small>${E(x.m.home)} – ${E(x.m.away)} · ${x.k} @${x.o.toFixed(2)}</small></div>`).join('')}${P('use:'+i,'Choisir',1)}`)).join('')||empty('Pas assez de matchs ouverts pour le moment.')))}
const coupon=()=>popup('<h2>🎫 Code coupon</h2><input id="code" maxlength="8" placeholder="MB7K2Q" autocapitalize="characters" aria-label="Code">'+P('load','Charger le coupon',1)+'<small>Pour partager : ajoutez des matchs à votre coupon puis « Créer un code ».</small>');
document.addEventListener('click',async e=>{const el=e.target.closest('[data-p]');if(!el)return;const [k,v]=el.dataset.p.split(':');
 if(!session){tab='auth';signup=false;return render()}el.disabled=true;
 try{if(k==='coupon')coupon();else if(k==='promo')await promos();else if(k==='combi')await combine();else if(k==='support'){chatUser=null;await support()}
 else if(k==='threads'){chatUser=null;await support()}else if(k==='page'){page+=Number(v);await support()}else if(k==='thread'){chatUser=v;await support()}
 else if(k==='send'){const f=$('#sf').files[0];await rpc('mb_support_send',{p_body:$('#sm').value,p_image:f?await shrink(f):null,p_user:chatUser});await support()}
 else if(k==='promoset'){await rpc('mb_promo_set',{p_min:Number($('#pmin').value),p_bonus:Number($('#pbon').value)});await promos()}
 else if(k==='use'){slip.clear();for(const x of ready[v].legs)load(x.m.id,{...x.m,hl:x.m.odds.hl,al:x.m.odds.al},x.k);drawSlip();openSlip()}
 else if(k==='share'){const c=await rpc('mb_coupon_create',{p_picks:[...slip].map(([id,p])=>({id:Number(id),pick:p.pick}))});el.textContent='Code : '+c+' (copié)';navigator.clipboard?.writeText(c).catch(()=>{})}
 else if(k==='load'){const l=await rpc('mb_coupon_load',{p_code:$('#code').value});if(!l.length)throw Error('Compte : code introuvable, ou tous les matchs ont commencé.');slip.clear();for(const m of l)load(m.id,{...m,hl:m.odds.hl,al:m.odds.al},m.pick);drawSlip();openSlip()}
 }catch(x){const m=$('#err');if(m&&dlg.open)m.textContent=fr(x.message);else alert(fr(x.message))}el.disabled=false});
// Alerte de nouveau message (admin et joueur), avec compteur dans le tableau de bord.
let unread=0;const adnClick=$('#adn').onclick;
$('#adn').onclick=e=>{const n=$('#adn');if(n.querySelector('i')?.textContent!=='💬')return adnClick(e);n.hidden=true;chatUser=null;page=0;support()};
const badge=()=>{const b=document.querySelector('.amenu [data-p="support"]');if(!b)return;b.querySelector('.nb')?.remove();if(unread)b.insertAdjacentHTML('beforeend',`<em class="nb">${Number(unread)}</em>`)};
async function poll(){if(!session||document.hidden)return;const r=await sb.rpc('mb_support_unread');if(r.error)return;
 const fresh=r.data>unread;unread=window.mbUnread=Number(r.data);badge();
 if(!fresh)return;const n=$('#adn');n.innerHTML=`<i>💬</i><span><b>${unread} message(s) non lu(s)</b><small>Service client</small></span><em>Voir ›</em>`;n.hidden=false;
 try{if(Notification.permission==='granted')new Notification('Service client : nouveau message')}catch{}}
setInterval(poll,10000);setTimeout(poll,2500);
// Jeux rapides de l'accueil : cadenas sur les jeux fermés.
const KEYS={AviaD:'aviad',Rocketa:'rocketa',Roulette:'roulette',Grattage:'scratch',Mines:'mines',Keno:'keno'};
const mark=()=>document.querySelectorAll('.hs button').forEach(b=>{const k=KEYS[b.lastChild.textContent];if(off[k]===false){b.dataset.off=1;b.dataset.a='closed'}});
const status=async()=>{const r=await sb.rpc('mb_games_status');if(!r.error){off=r.data;mark()}};status();setInterval(status,30000);
new MutationObserver(mark).observe($('#app'),{childList:true});
document.addEventListener('click',e=>{if(e.target.closest('[data-a="closed"]'))popup('<div class="center"><h2>🔒 Jeu momentanément fermé</h2><p>Il reviendra bientôt.</p></div>')});
// Paris live, dans l'onglet Live → Parier.
const livePage=pages.live;let pickLive=null;
pages.live=async()=>{const h=await livePage();if(foot!=='bet')return h;const d=await get('/api/livebets').catch(e=>({on:true,matches:[],error:e.message}));if(!d.on)return h;
 return h+'<h2>🔴 Paris live</h2>'+(d.matches.map(m=>card(`<div class="row"><small class="g">● ${Number(m.elapsed)}′ · ${E(m.league)}</small><b>${E(m.score)}</b></div><b>${E(m.home)} – ${E(m.away)}</b><div class="odds">${Object.entries(m.odds).map(([k,o])=>`<button data-p="lb:${Number(m.ext)}:${k}:${o}"><small>${k}</small><b>${o.toFixed(2)}</b></button>`).join('')}</div>`)).join('')||empty(d.error||'Aucun match ouvert en direct.'))};
document.addEventListener('click',async e=>{const el=e.target.closest('[data-p^="lb"]');if(!el||!session)return;const [k,ext,pick,odd]=el.dataset.p.split(':');
 if(k==='lb'){pickLive={ext:+ext,pick,odd:+odd};return popup(`<h2>🔴 Pari live</h2><p>Choix ${E(pick)} · cote <b class="g">${(+odd).toFixed(2)}</b></p><input id="lstake" type="number" value="1000" min="500" max="50000" aria-label="Mise">${P('lbgo','Parier',1)}`)}
 el.disabled=true;el.textContent='Vérification en cours (12 s)…';
 try{const r=await fetch('/api/livebet',{method:'POST',headers:{Authorization:'Bearer '+session.access_token},body:JSON.stringify({...pickLive,stake:Number($('#lstake').value)})}),j=await r.json();if(!r.ok)throw Error(j.error);popup('<div class="center"><h2>✔ Pari live enregistré</h2><p>Retrouvez-le dans Mes paris.</p></div>')}
 catch(x){$('#err').textContent=x.message;el.disabled=false;el.textContent='Parier'}});
