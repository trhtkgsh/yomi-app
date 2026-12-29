{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],root=document.documentElement;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

// שורות הקוד שממלאות את האות. הרצף חוזר אחרי 600 יחידות, ולכן הגלילה נראית אינסופית
const code=['public class Site : IDesign','{','  var grid = new Layout(12);','  await Build(pages);','  return View(model);','if (idea.IsReady) Launch();','  foreach (var page in book)','    page.Render(font, margin);','SELECT name FROM projects','  colors.Add("#ff7a59");','const app = await start();','  cache.Save(index);'];
let rows='';
for(let i=0;i<60;i++){const t=code[i%12];rows+=`<text x="${150+i%3*14}" y="${i*25+18}" class="${['','g','','l'][i%4]}">${[t,...[5,3,8,2].map(k=>code[(i+k)%12].trim())].join(' ').slice(0,62).replace(/&/g,'&amp;').replace(/</g,'&lt;')}</text>`}
$('#rows').innerHTML=rows;

// קו החיתוך בין קוד לעיצוב: זז לבד, ועוקב אחרי העכבר או האצבע
const scene=$('#scene');let x=400,aim=null,still=false,seen=true;
const cut=v=>{$('#cr').setAttribute('x',v);$('#cr').setAttribute('width',800-v);$('#cl').setAttribute('width',v);$('#cut').setAttribute('transform',`translate(${v} 0)`)};
scene.addEventListener('pointermove',e=>{const r=scene.getBoundingClientRect();aim=Math.max(150,Math.min(650,(e.clientX-r.left)/r.width*800));if(calm||still)cut(x=aim)});
scene.addEventListener('pointerleave',()=>aim=null);
const tick=t=>{if(!still&&seen){const goal=aim??375+Math.sin(t/2300)*130;x+=(goal-x)*.07;cut(+x.toFixed(1))}requestAnimationFrame(tick)};
cut(400);if(!calm)requestAnimationFrame(tick);
new IntersectionObserver(e=>seen=e[0].isIntersecting).observe(scene);

// פיצול הכותרות לאותיות
$$('h2').forEach(h=>{const t=h.textContent;let n=0;h.innerHTML=`<span class="sr">${t}</span><span aria-hidden="true">${t.split(' ').map(w=>`<span style="white-space:nowrap">${[...w].map(c=>`<span class="ch" style="--n:${n++}">${c}</span>`).join('')}</span>`).join(' ')}</span>`});
$$('.prices>div').forEach(e=>e.classList.add('watch'));

// צורות מרחפות ברקע
if(!calm)[['#projects','{ }',4,12,150],['#projects','</>',88,46,120],['#projects','( )',46,84,130],['#skills','#',3,30,170],['#skills','א',92,60,190]].forEach(([s,t,l,p,z],i)=>{const e=document.createElement('i');e.className='fl';e.textContent=t;e.dir='ltr';e.setAttribute('aria-hidden','true');e.style.cssText=`left:${l}%;top:${p}%;--s:${z}px;--t:${11+i*2}s;font-style:normal`;$(s).prepend(e)});

// ניצוצות
const burst=(px,py,n=14)=>{if(calm||still)return;for(let i=0;i<n;i++){const e=document.createElement('i'),a=Math.random()*6.3,r=50+Math.random()*90;e.className='spark';e.style.background=`var(--${['code','art','biz','hc'][i%4]})`;if(i%2)e.style.borderRadius='50%';document.body.append(e);
  e.animate([{transform:`translate(${px-5}px,${py-5}px) scale(1.4)`,opacity:1},{transform:`translate(${px-5+Math.cos(a)*r}px,${py-5+Math.sin(a)*r+50}px) rotate(${r*5}deg) scale(0)`,opacity:.9}],{duration:750+Math.random()*450,easing:'cubic-bezier(.1,.7,.4,1)'}).onfinish=()=>e.remove()}};
addEventListener('click',e=>{if(e.clientX&&e.target.closest('.btn,#pals button,.sw'))burst(e.clientX,e.clientY)});

// כפתורים שנמשכים לעכבר, והיסט עדין של הצילומים בגלילה
if(!calm){$$('.btn,.ico').forEach(b=>{b.addEventListener('pointermove',e=>{if(still||e.pointerType==='touch')return;const r=b.getBoundingClientRect();b.style.setProperty('--tx',(e.clientX-r.left-r.width/2)*.12+'px');b.style.setProperty('--ty',(e.clientY-r.top-r.height/2)*.2+'px')});b.addEventListener('pointerleave',()=>{b.style.removeProperty('--tx');b.style.removeProperty('--ty')})});
  const shots=$$('.shot');addEventListener('scroll',()=>{if(still)return;shots.forEach(s=>{const r=s.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)s.style.setProperty('--py',((r.top+r.height/2)/innerHeight-.5)*34+'px')})},{passive:true})}

// הופעה בגלילה
const add=(s,c='')=>$$(s).forEach(e=>{e.classList.add('rv');if(c)e.classList.add(c)});
add('.head>*');add('.side');add('.caps section');add('.works figure');add('.about>*');add('.path>*');add('.note');add('.contact>*');add('.tools');
$$('article').forEach((a,i)=>{const[s,d]=a.children;s.classList.add('rv',i%2?'fs':'fe');d.classList.add('rv',i%2?'fe':'fs')});
$$('.caps section,.works figure,.path>*').forEach(e=>e.style.setProperty('--d',[...e.parentNode.children].indexOf(e)%4*.09+'s'));
const io=new IntersectionObserver(l=>l.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
$$('.rv,.tangle,.watch').forEach(e=>io.observe(e));

// ניווט: סימון החלק הנוכחי ופס התקדמות
const links=$$('#bar nav a'),parts=links.map(a=>$(a.getAttribute('href'))),pill=$('#pill'),nav=$('#bar nav');let now;
const mark=force=>{
  const max=root.scrollHeight-innerHeight;$('#progress').style.transform=`scaleX(${max>0?scrollY/max:0})`;
  let i=-1;parts.forEach((p,n)=>{if(p.getBoundingClientRect().top<=innerHeight*.35)i=n});
  if(scrollY>=max-4&&max>0)i=parts.length-1;
  if(i===now&&!force)return;now=i;
  links.forEach((a,n)=>n===i?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));
  const a=links[i];pill.style.width=a?a.offsetWidth+'px':0;
  if(a){pill.style.transform=`translateX(${a.offsetLeft}px)`;
    if(nav.scrollWidth>nav.clientWidth){const n=nav.getBoundingClientRect(),b=a.getBoundingClientRect();nav.scrollBy({left:b.left+b.width/2-n.left-n.width/2,behavior:calm?'auto':'smooth'})}}
};
addEventListener('scroll',()=>mark(),{passive:true});addEventListener('resize',()=>mark(true));document.fonts.ready.then(()=>mark(true));mark(true);
new ResizeObserver(()=>root.style.scrollPaddingTop=$('#bar').offsetHeight-1+'px').observe($('#bar'));

// הטיה של צילומי הפרויקטים ואור שעוקב אחרי העכבר
if(!calm)$$('.shot').forEach(s=>{
  s.addEventListener('pointermove',e=>{if(still||e.pointerType==='touch')return;const r=s.getBoundingClientRect();s.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*12+'deg');s.style.setProperty('--rx',(.5-(e.clientY-r.top)/r.height)*9+'deg')});
  s.addEventListener('pointerleave',()=>{s.style.removeProperty('--rx');s.style.removeProperty('--ry')})});
$$('.caps section').forEach(c=>c.addEventListener('pointermove',e=>{const r=c.getBoundingClientRect();c.style.setProperty('--mx',e.clientX-r.left+'px');c.style.setProperty('--my',e.clientY-r.top+'px')}));

// הגדלת עבודות
const big=$('#big');
$$('.open').forEach(b=>b.addEventListener('click',()=>{const i=b.querySelector('img'),o=big.querySelector('img');o.src=i.src;o.alt=i.alt;o.className=i.naturalWidth>i.naturalHeight*2?'wideimg':'';big.showModal()}));
big.addEventListener('click',e=>{if(e.target.tagName!=='IMG')big.close()});

// עצירת האנימציות
const btn=$('#motion');
btn.addEventListener('click',()=>{still=!still;root.classList.toggle('still',still);btn.setAttribute('aria-pressed',still);
  const t=still?'הפעלת האנימציות':'עצירת האנימציות';btn.title=t;btn.setAttribute('aria-label',t);btn.querySelector('use').setAttribute('href',still?'#i-play':'#i-pause')});

// ערכות צבעים
const pals=[['blue','כחול חשמלי',['#1a2ee0','#ffd92e','#d2370f']],['night','לילה טכנולוגי',['#0a1216','#56d3e8','#ff7a59']],['wine','יין וזהב',['#4a0a1f','#f2c14e','#1f6f5c']],['lime','גרפיט וליים',['#1a1b18','#c6ff3d','#ff9d5c']]];
$('#pals').innerHTML=pals.map(([k,t,c])=>`<button type="button" data-k="${k}">${c.map(v=>`<i style="background:${v}"></i>`).join('')}${t}</button>`).join('');
const paint=(k,save)=>{if(save){root.dataset.touched=1;tip.hidden=true;root.classList.add('turn');setTimeout(()=>root.classList.remove('turn'),700);try{localStorage.colors=k}catch{}}
  root.dataset.pal=k;$('meta[name=theme-color]').content=pals.find(p=>p[0]===k)[2][0];$$('#pals button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k))};
paint(root.dataset.pal);
$('#pals').addEventListener('click',e=>{const b=e.target.closest('button');if(b)paint(b.dataset.k,true)});
const palBtn=$('#palBtn'),tip=$('#tip'),menu=on=>{if(on)tip.hidden=true;$('#pals').hidden=!on;palBtn.setAttribute('aria-expanded',on)};
palBtn.addEventListener('click',()=>menu($('#pals').hidden));
addEventListener('click',e=>{if(!e.target.closest('.pick'))menu(false)});
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#pals').hidden){menu(false);palBtn.focus()}});
$('#sw').addEventListener('click',()=>paint(pals[(pals.findIndex(p=>p[0]===root.dataset.pal)+1)%pals.length][0],true));

// רמז לבחירת צבעים: מוצג פעם אחת, למי שעוד לא בחר
{let known=false;try{known=!!(localStorage.colors||localStorage.tip)}catch{}
if(!known)setTimeout(()=>{if(!$('#pals').hidden||root.dataset.touched)return;tip.hidden=false;try{localStorage.tip=1}catch{}setTimeout(()=>tip.hidden=true,8000)},2500)}

// העתקת המייל
$('#copy').addEventListener('click',async()=>{const s=$('#copy span');try{await navigator.clipboard.writeText('ariel@ariel-adi.co.il');s.textContent='המייל הועתק'}catch{s.textContent='ariel@ariel-adi.co.il'}setTimeout(()=>s.textContent='העתקת המייל',2500)});
}
