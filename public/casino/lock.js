// Cadenas premium sur les jeux désactivés par l'administrateur.
(()=>{const KEY='sb_publishable_MYXR0wBHSJvp9a9vLXZ6LA_izdFuMIP',names={Grattage:'scratch',Roulette:'roulette','Dés':'dice'};
for(const [id,g] of Object.entries(GAMES))names[g[0]]=id;
names.Keno='keno';
const s=document.createElement('style');s.textContent=`#lobby .card[data-off]{position:relative;filter:grayscale(1);opacity:.55}#lobby .card[data-off]::after{content:'🔒 Fermé';position:absolute;top:4px;right:4px;font-size:9px;font-weight:700;padding:2px 6px;border-radius:99px;background:#f4c768;color:#14100a}
#locked{width:min(88vw,340px);padding:24px;text-align:center;color:#fff;border:1px solid #f4c768;border-radius:22px;background:linear-gradient(160deg,#222a4e,#0c0f20)}#locked::backdrop{background:#000b}`;document.head.append(s);
const d=document.createElement('dialog');d.id='locked';d.innerHTML='<h2>🔒 Jeu momentanément fermé</h2><p>Il reviendra bientôt.</p><form method="dialog"><button>Compris</button></form>';document.body.append(d);
const run=async()=>{try{const r=await fetch('https://oxjmimvtnqzwzzgxfgbu.supabase.co/rest/v1/rpc/mb_games_status',{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:'{}'});if(!r.ok)return;const on=await r.json();
 document.querySelectorAll('#lobby .card').forEach(c=>{const k=c.dataset.k||names[c.querySelector('b').textContent];c.toggleAttribute('data-off',on[k]===false)})}catch{}};
addEventListener('click',e=>{if(e.target.closest?.('#lobby .card[data-off]')){e.stopPropagation();e.preventDefault();d.showModal()}},true);
run();setInterval(run,120000);window.mbRT?.(['mb_crash_games','mb_instant_games'],run)})();
