// Fenêtre premium à la place de alert() (qui affiche l'adresse du site) et copie bloquée.
(() => {
const css = document.createElement('style');
css.textContent = `*{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}input,textarea{-webkit-user-select:text;user-select:text}img{-webkit-user-drag:none}
#mb-alert{width:min(88vw,340px);padding:22px;border:1px solid #f4c768;border-radius:22px;text-align:center;color:#fff;background:linear-gradient(160deg,#222a4e,#0c0f20);box-shadow:0 20px 60px #000c}
#mb-alert::backdrop{background:#000b}#mb-alert b{display:block;font:900 22px system-ui;margin-bottom:10px}#mb-alert b i{font-style:normal;color:#f4c768}#mb-alert p{color:#cfd6ee;margin:0 0 16px}
#mb-alert button{width:100%;padding:12px;border:0;border-radius:14px;font-weight:800;color:#14100a;background:linear-gradient(135deg,#fbe29b,#d9a23c)}`;
document.head.append(css);
window.alert = text => {
  let d = document.getElementById('mb-alert');
  if (!d) { d = document.createElement('dialog'); d.id = 'mb-alert'; d.innerHTML = '<b>Mad<i>Bet</i>MG</b><p></p><form method="dialog"><button>OK</button></form>'; document.body.append(d); }
  d.querySelector('p').textContent = text; if (!d.open) d.showModal();
};
for (const type of ['copy', 'cut', 'contextmenu', 'dragstart', 'selectstart']) addEventListener(type, e => { if (!e.target.closest?.('input,textarea')) e.preventDefault(); }, true);
})();

// Son court (moins d'une seconde) à chaque notification.
(()=>{let ctx,last=0;addEventListener('pointerdown',()=>{try{ctx||=new AudioContext();ctx.resume()}catch{}},true);
const ding=()=>{if(!ctx||Date.now()-last<800)return;last=Date.now();[[880,0],[1320,.12]].forEach(([f,t])=>{const o=ctx.createOscillator(),g=ctx.createGain(),at=ctx.currentTime+t;o.frequency.value=f;g.gain.setValueAtTime(.2,at);g.gain.exponentialRampToValueAtTime(.001,at+.25);o.connect(g).connect(ctx.destination);o.start(at);o.stop(at+.26)})};
const shown=new WeakMap(),check=()=>{for(const id of ['adn','win','mb-alert']){const e=document.getElementById(id);if(!e)continue;const on=id==='adn'?!e.hidden:id==='win'?e.classList.contains('on'):e.open;if(on&&!shown.get(e))ding();shown.set(e,on)}};
addEventListener('DOMContentLoaded',()=>new MutationObserver(check).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class','open']}))})();
