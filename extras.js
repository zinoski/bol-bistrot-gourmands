/* BOL Bistrot Gourmand : table qui tourne (nos plats), ticket imprimé et saut des ingrédients. Ajouté sans toucher au code 3D. */
(()=>{
const red=matchMedia('(prefers-reduced-motion: reduce)').matches;
const q=s=>document.querySelector(s);
const el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
document.body.classList.add('fx-on');

/* ---------- 3. table qui tourne : « Et à côté du bol » */
const D=[
 {img:'fx/plat-bol.webp',n:'Le bol composé',d:'Base, légumes, protéine, sauce et dip au choix. À partir de 800 DA.',cta:['Composer mon bol','#compose']},
 {img:'fx/gourmand/p-salade-poulet.webp',n:'Salade au poulet grillé',d:'Poulet grillé, laitue, tomates cerises, concombre, olives, cornichons, câpres et oignon rouge.'},
 {img:'fx/gourmand/p-salade-fruits.webp',n:'Salade aux fruits',d:'Fraises, orange, grenade, avocat, noix, tomates cerises et dés de fromage.'},
 {img:'fx/gourmand/p-assiette.webp',n:'Saumon',d:'Avec aubergine gratinée, riz aux petits pois, légumes rôtis, houmous de betterave et citron.',p:'1 800 DA'},
 {img:'fx/gourmand/p-assiette-puree.webp',n:'Émincé de poulet à la crème',d:'Avec purée, aubergine gratinée, brocoli et radis.',p:'1 400 DA'},
 {img:'fx/gourmand/p-veloute.webp',n:'Velouté de courgette',d:'Servi chaud avec ses croûtons.',p:'500 DA'},
 {img:'fx/gourmand/p-veloute-graines.webp',n:'Velouté aux graines',d:'Servi chaud, avec des graines de courge et de tournesol.',p:'500 DA'},
 {img:'fx/gourmand/p-tartines.webp',n:'Tartines',d:'Pain complet garni, à prendre dans la vitrine.'},
 {img:'fx/gourmand/p-burgers.webp',n:'Mini burgers et feuilletés',d:'À manger seuls ou avec un bol.'}];
const N=D.length,STEP=72,plats=q('#plats');
const sec=el('section','',`
<div class="fx-tpin">
 <div class="fx-tcol">
  <div class="fx-count"><span id="fx-cn">Plat 1 sur ${N}</span></div>
  <div class="fx-swap" id="fx-sw" aria-live="polite"><h2 class="fx-tname" id="fx-tn"></h2><p class="fx-tdesc" id="fx-td"></p></div>
  <div class="fx-tnav"><button class="fx-arrow" id="fx-prev" aria-label="Plat précédent">←</button><button class="fx-arrow" id="fx-next" aria-label="Plat suivant">→</button><a class="btn go" id="fx-cta" href="#infos">Nous trouver</a></div>
  <p class="fx-thint">Fais tourner la table pour voir la suite.</p>
  <p class="fx-tfoot">Formule : bol, boisson, sandwich et dessert. Pour les prix qui ne sont pas indiqués, demande au comptoir.</p>
 </div>
 <div class="fx-disc" id="fx-disc" aria-hidden="true"><div class="fx-wood"></div><div class="fx-rot" id="fx-rot">${D.map((p,i)=>`<div class="fx-plate" data-i="${i}"><img data-src="${p.img}" alt="" decoding="async" draggable="false"></div>`).join('')}</div></div>
</div>`);
sec.id='fx-table';sec.setAttribute('aria-label','Nos plats');
sec.style.height=(100+N*30)+'vh';
plats.before(sec);
new IntersectionObserver((e,o)=>{if(!e[0].isIntersecting)return;o.disconnect();sec.classList.add('near');sec.querySelectorAll('[data-src]').forEach(i=>i.src=i.dataset.src)},{rootMargin:'700px'}).observe(sec);
const disc=q('#fx-disc'),rot=q('#fx-rot'),bois=q('.fx-wood'),plates=[...rot.children];
const wide=()=>innerWidth>=900&&!document.body.classList.contains('app');
// five plates in sight on the circle, the others wait on the hidden side; the "front" slot faces the text
const slot=[],place=(p,i,s)=>{if(slot[i]===s)return;slot[i]=s;const a=s*STEP*Math.PI/180;p.style.left=(50+Math.cos(a)*30)+'%';p.style.top=(50+Math.sin(a)*30)+'%'};
let cur=-1,angle=0,target=0;
function show(i){if(i===cur)return;const first=cur<0;cur=i;const p=D[i],sw=q('#fx-sw');if(!first)q('.fx-thint').style.visibility='hidden';
 const fill=()=>{q('#fx-tn').textContent=p.n;q('#fx-td').innerHTML=p.d+(p.p?` <b>${p.p}</b>`:'');
  const c=q('#fx-cta');[c.textContent,c.href]=p.cta?[p.cta[0],p.cta[1]]:['Nous trouver','#infos'];sw.classList.remove('out')};
 if(first||red)fill();else{sw.classList.add('out');setTimeout(fill,120)}
 q('#fx-cn').textContent=`Plat ${i+1} sur ${N}`;
 plates.forEach((pl,k)=>pl.classList.toggle('dim',k!==i));q('#fx-prev').disabled=i===0;q('#fx-next').disabled=i===N-1}
const span=()=>sec.offsetHeight-innerHeight,top0=()=>sec.getBoundingClientRect().top+scrollY;
function prog(){return clamp((scrollY-top0())/span(),0,1)*(N-1)}
function goTo(i){scrollTo({top:top0()+span()*i/(N-1),behavior:red?'auto':'smooth'})}
q('#fx-prev').onclick=()=>goTo(Math.max(0,cur-1));q('#fx-next').onclick=()=>goTo(Math.min(N-1,cur+1));
plates.forEach(p=>p.addEventListener('click',()=>{if(!moved)goTo(+p.dataset.i)}));
// drag the table: turning it moves the page so scroll and table stay in step
let dragA=null,moved=false;
const ang=e=>{const r=disc.getBoundingClientRect();return Math.atan2(e.clientY-(r.top+r.height/2),e.clientX-(r.left+r.width/2))*180/Math.PI};
disc.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;dragA=ang(e);moved=false;disc.classList.add('drag');disc.setPointerCapture(e.pointerId)});
disc.addEventListener('pointermove',e=>{if(dragA==null)return;let a=ang(e),d=a-dragA;if(d>180)d-=360;if(d<-180)d+=360;dragA=a;if(Math.abs(d)>.3)moved=true;
 scrollTo(0,scrollY-d/STEP*span()/(N-1))});
const up=()=>{if(dragA==null)return;dragA=null;disc.classList.remove('drag');setTimeout(()=>moved=false,50);goTo(Math.round(prog()))};
disc.addEventListener('pointerup',up);disc.addEventListener('pointercancel',up);
// gentle snap when the visitor stops scrolling inside the table
let snapT;addEventListener('scroll',()=>{clearTimeout(snapT);const r=sec.getBoundingClientRect();if(r.top<-10&&r.bottom>innerHeight+10&&dragA==null)snapT=setTimeout(()=>{const f=prog(),i=Math.round(f);if(Math.abs(f-i)>.04&&Math.abs(f-i)<.45)goTo(i)},260)},{passive:true});
let turning=false;const turn=()=>{if(!turning){turning=true;requestAnimationFrame(tick)}};
function tick(){const r=sec.getBoundingClientRect();
 if(!(wide()&&r.bottom>0&&r.top<innerHeight)){turning=false;return}
 {const was=angle;const f=prog();show(Math.round(f));
  const front=wide()?180:-90;target=front-f*STEP;const now=performance.now(),dt=Math.min(.05,(now-(tick.t||now-16))/1000);tick.t=now;angle+=(target-angle)*(red?1:1-Math.exp(-dt*12));
  rot.style.transform=bois.style.transform=`rotate(${angle}deg)`;
  plates.forEach((p,k)=>{const s=k===cur?1.12:.92;const v=(front-angle)/STEP,n=k-N*Math.round((k-v)/N),o=clamp((2.6-Math.abs(n-v))*5,0,1);place(p,k,n);p.style.opacity=o;p.style.visibility=o?'visible':'hidden';p.style.transform=`rotate(${-angle+(n-v)*16}deg) scale(${s})`});
  if(Math.abs(angle-was)<.004&&Math.abs(target-angle)<.03){turning=false;return}}
 requestAnimationFrame(tick)}
addEventListener('scroll',turn,{passive:true});addEventListener('resize',turn);
show(0);angle=target=wide()?180:-90;turn();

sec.style.position='relative';
// from 900 px the table replaces the carousel, so the menu link goes to it
q('header .np')?.addEventListener('click',e=>{if(wide()){e.preventDefault();sec.scrollIntoView({behavior:red?'auto':'smooth'})}});
})();

/* ---------- 5. composeur : étiquette d'étape, ticket imprimé, saut des ingrédients (lit le panneau, ne le modifie pas) */
(()=>{
const red=matchMedia('(prefers-reduced-motion: reduce)').matches;
const q=s=>document.querySelector(s),panel=q('#panel'),comp=q('#compose');if(!panel||!comp)return;
const rc=document.createElement('div');rc.className='fx-rcpt';rc.setAttribute('aria-hidden','true');
rc.innerHTML=`<div class="fx-slot"></div><div class="fx-paper" id="fx-pp"></div>`;document.body.append(rc);document.body.classList.add('fx-rc');
const pp=rc.querySelector('#fx-pp');let seen=new Set();
const d=new Date(),dt=d.toLocaleDateString('fr-FR')+' '+d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
function sync(){
 const done=panel.classList.contains('done');
 rc.classList.toggle('end',done||/^(dip|supp)$/.test(panel.dataset.step));
 const lis=[...panel.querySelectorAll('.ticket li')];
 let html=`<h4>BOL Bistrot Gourmand</h4><div class="c">Bir El Djir, ${dt}</div><hr>`;const now=new Set();
 if(!lis.length)html+=`<div class="th">Choisis ta formule</div>`;
 lis.forEach(li=>{const k=li.querySelector('b')?.textContent||'',v=li.querySelector('span')?.textContent||'';
  if(li.classList.contains('todo'))return;
  if(k==='Formule'){const id='f:'+v;now.add(id);html+=`<div class="l t${seen.has(id)?'':' new'}"><span>${v}</span></div>`;return}
  html+=`<div class="k">${k}</div>`;v.split(', ').forEach(x=>{const id=k+':'+x;now.add(id);html+=`<div class="l${seen.has(id)?'':' new'}"><span>${x}</span></div>`})});
 const tot=panel.querySelector('.total span')?.textContent;
 if(tot)html+=`<hr><div class="l t"><span>Total</span><span>${tot}</span></div>`;
 html+=`${done?'<div class="th">À montrer au comptoir</div>':''}`;
 pp.innerHTML=html;seen=now}
new MutationObserver(sync).observe(panel,{childList:true,subtree:true});sync();
function vis(){const r=comp.getBoundingClientRect();document.body.classList.toggle('fx-cmp',r.top<innerHeight*.45&&r.bottom>innerHeight*.6)}
addEventListener('scroll',vis,{passive:true});addEventListener('resize',vis);vis();
})();
