const book=document.querySelector('main'),pages=[...book.children],mq=matchMedia('(max-width:850px),(max-height:580px)'),output=document.querySelector('output'),$=id=>document.getElementById(id)
for(const e of document.querySelectorAll('[data-n]')){e.loading='lazy';e.src=urls[e.dataset.n]}
for(const e of document.querySelectorAll('[data-bg]')){e.style.backgroundImage='url('+urls[e.dataset.bg]+')';e.tabIndex=0;e.role='button';e.ariaLabel=english?'Full image':'查看全图'}
for(const e of document.querySelectorAll("[data-detail]"))e.style.backgroundImage="url("+urls[e.dataset.detail]+")"
const photo=i=>pages[i]?.querySelector('[data-n],[data-bg]')?.dataset
const cover=i=>urls[photo(i)?.n||photo(i)?.bg||coverId]
for(const b of document.querySelectorAll('[data-i]')){let im=new Image;im.src=cover(+b.dataset.i);b.prepend(im)}
let current=0,touch,busy=false,queue=null
function size(){
 const single=mq.matches||!current,w=single?540:1080
 const sc=Math.max(.1,Math.min((innerWidth*(mq.matches?.94:.84))/w,(innerHeight-(mq.matches?110:132))/740,1.6))
 book.classList.toggle('single',single);book.style.width=w+'px';book.style.transform='scale('+sc+')'
 $('stage').style.cssText='width:'+w*sc+'px;height:'+740*sc+'px'
}
function fans(){
 book.querySelectorAll('.fan').forEach(e=>e.remove())
 if(mq.matches)return
 for(let d of [-1,1])for(let j=4;j;j--){
 const i=current+d*j*2;if(i<0||i>28)continue
 const e=document.createElement('div');e.className='fan'
 e.style.cssText='left:'+(d>0&&current?540:0)+'px;background-image:linear-gradient(#1114,#1114),url('+cover(i)+');transform:translateX('+d*j*24+'px) scaleY('+(1-j*.044)+')'
 book.insertBefore(e,pages[0])
 }
}
function show(n,animate=true){
 const single=mq.matches
 n=Math.max(0,Math.min(28,n))
 if(!single&&n&&n%2===0)n--
 if(busy){queue=n;return}
 const old=current,forward=n>old,move=animate&&n!==old&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 const wide=move&&!single&&old&&n
 const still=wide?pages[old+(forward?0:1)].cloneNode(true):null
 const front=move?pages[old+(wide&&forward?1:0)].cloneNode(true):null
 current=n
 pages.forEach((p,i)=>{p.classList.toggle('live',n===i||(!single&&n>0&&i===n+1));p.classList.toggle('right',i%2===0&&i>0)})
 for(const image of book.querySelectorAll('.live img'))image.loading='eager'
 size();fans()
 output.textContent=n?(single?n:n+' – '+(n+1))+' / 28':''+(english?'Open book':'封面 · 翻开')+''
 $('next').textContent=n>=(single?28:27)?'↺':'→'
 $('prev').disabled=!n;$('prev').style.opacity=n?1:.3
 if(!move)return
 busy=true
 const duration=wide?790:590,easing='cubic-bezier(.31,.08,.18,1)'
 const sheet=document.createElement('div');sheet.className='sheet';sheet.inert=true
 sheet.style.left=wide&&forward?'540px':'0px'
 sheet.style.transformOrigin=forward?'left center':'right center'
 sheet.append(front)
 if(wide){
 still.inert=true;still.style.zIndex=4;book.append(still)
 sheet.append(pages[n+(forward?0:1)].cloneNode(true))
 }else if(!single&&!old){sheet.style.left='270px'}
 book.append(sheet)
 for(let face of sheet.children){let s=document.createElement('div');s.className='shade';face.append(s);s.animate([{opacity:0},{opacity:1,offset:.48},{opacity:0}],{duration,easing,fill:'both'})}
 const sign=forward?-1:1
 // Each face stays on its own side of the spine. Never expose reversed text.
 sheet.style.transformStyle='flat'
 sheet.style.width=wide?'1080px':'540px'
 if(wide)sheet.style.left='0px'
 const effects=Array.from(sheet.children,(face,index)=>{
   const left=wide && (forward ? index===1 : index===0)
   face.style.left=wide&&!left?'540px':'0px'
   face.style.transformOrigin=(wide?left:!forward)?'right center':'left center'
   face.style.transform='none'
   const frames=[0,.16,.35,.499,.5,.501,.65,.84,1].map(t=>{
     const progress=wide?(index?Math.min(1,(1-t)*2):Math.min(1,t*2)):t
     const angle=sign*(index?-1:1)*progress*89.95
     const bend=Math.sin(Math.PI*t)
     return {offset:t,transform:'perspective(2500px) rotateY('+angle+'deg) skewY('+(sign*bend*2.8)+'deg) scaleX('+(1-.035*bend)+')',
       opacity:wide?(index?Number(t>.5):Number(t<.5)):Math.min(1,(1-t)*5)}
   })
   return face.animate(frames,{duration,easing,fill:'both'})
 })
 const fx=effects[0]
 if(!wide)pages[n].animate([{opacity:.25,transform:'translateX('+(-sign*50)+'px) rotateY('+(-sign*12)+'deg)'},{opacity:1,transform:'none'}],{duration,easing})
 fx.onfinish=()=>{sheet.remove();still?.remove();busy=false;if(queue!==null){let q=queue;queue=null;show(q)}}
}
function go(d){show(d>0&&current>=(mq.matches?28:27)?0:current+(mq.matches||!current?1:2)*d)}
$('next').onclick=()=>go(1);$('prev').onclick=()=>go(-1)
$('toc').onclick=()=>$('menu').showModal();$('expand').onclick=()=>{
 const target=$('reading')
 target.replaceChildren()
 for(const p of pages.filter(p=>p.classList.contains('live'))){
  for(const el of p.querySelectorAll('.item,img,.back')){
   if(el.matches('.item'))target.append(el.cloneNode(true))
   else {const image=new Image();image.src=urls[el.dataset.n||el.dataset.bg];target.append(image)}
  }
 }
 $('reader').showModal()
 $('reader').scrollTop=0
}
document.querySelectorAll('dialog').forEach(d=>{d.querySelector('.close').onclick=()=>d.close();d.onclick=e=>{if(e.target===d)d.close()}})
$('menu').onclick=e=>{const b=e.target.closest('[data-i]');if(b){$('menu').close();show(+b.dataset.i)}}
book.onclick=e=>{if(!current)go(1);else if(e.target.matches('[data-n],[data-bg]')){$('zoom').querySelector('img').src=urls[e.target.dataset.n||e.target.dataset.bg];$('zoom').showModal()}else if(e.target.closest("article"))go(e.clientX<innerWidth/2?-1:1)}
document.onkeydown=e=>{if(document.querySelector('dialog[open]'))return
if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1)
if(e.key==='Enter'&&e.target.matches('[data-n],[data-bg]'))e.target.click()}
book.addEventListener('touchstart', event => {
  const point = event.touches[0]
  touch = event.touches.length === 1 ? [point.clientX, point.clientY] : null
}, {passive: true})
book.addEventListener('touchcancel', () => { touch = null })
book.addEventListener('touchend', event => {
  if (!touch || event.changedTouches.length !== 1) return
  const point = event.changedTouches[0]
  const dx = point.clientX - touch[0], dy = point.clientY - touch[1]
  touch = null
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) go(dx < 0 ? 1 : -1)
}, {passive: true})
mq.onchange=()=>show(current,false);show(0,false)
window.addEventListener('resize',size)

// A nested frame may initially have zero dimensions when the host is hydrating.
new ResizeObserver(size).observe(document.documentElement)
window.addEventListener('pageshow', size)
