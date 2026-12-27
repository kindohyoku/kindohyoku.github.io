import {showPicks} from "./picks.js"
import {likeButton} from "./likes.js?v=3"
import {geoOrthographic, geoPath, geoGraticule10, geoDistance, mesh, map, borders} from './map.js'
import films from './films.js'
import links from './links.js'
const $=id=>document.getElementById(id), dlg=$('atlas'),cv=$('earth'),ctx=cv.getContext('2d'),sel=$('places')
const lines=mesh(map,map.objects.land),grid=geoGraticule10(),p=geoOrthographic().precision(.32),path=geoPath(p,ctx)
const data=films.map(([name,x,y,...items])=>({name,xy:[x,y],items}))
const boundaries={type:'MultiLineString',coordinates:borders}
for(const [i,d] of data.entries())sel.add(new Option(d.name,i))
const dark=matchMedia('(prefers-color-scheme: dark)'),reduce=matchMedia('(prefers-reduced-motion: reduce)')
let zoom=1,lon=116,lat=25,index=-1,size,w,h,cx,cy,drag,frame
function draw(){
 if(!size)return
 p.scale((size/2-6)*zoom).rotate([-lon,-lat])
 $('minus').disabled=zoom<=1;$('plus').disabled=zoom>=10
 cv.dataset.zoom=zoom.toFixed(4)
 ctx.clearRect(0,0,w,h)
 const [ink,line,accent]=dark.matches?['#b5bac2','#35373d','#9dc9ff']:['#555e68','#e0e3e7','#215da9']
 function trace(d,color,w){
  ctx.beginPath();path(d);ctx.lineWidth=w;ctx.strokeStyle=color;ctx.stroke()

 }
 const detail=Math.min(1.65,Math.sqrt(zoom))
 trace(grid,line,.58*detail)
 trace(lines,ink,.74*detail)
 trace(boundaries,ink,.65*detail)
 trace({type:'Sphere'},ink,1)
 data.forEach((d,i)=>{
  if(geoDistance([lon,lat],d.xy)>1.54)return
  const [x,y]=p(d.xy)
  ctx.beginPath();ctx.arc(x,y,(index===i?3.5:2.6)*detail,0,2*Math.PI);ctx.fillStyle=accent;ctx.fill()
  if(index===i){ctx.beginPath();ctx.arc(x,y,8.5*detail,0,2*Math.PI);ctx.strokeStyle=accent;ctx.lineWidth=1;ctx.stroke()}
 })
}
function resize(){
 if(!dlg.open)return
 w=cv.clientWidth;h=cv.clientHeight
 const portrait=w<=700&&h>w
 size=portrait?Math.min(w*.94,h*.49):Math.min(w*.57,h*.82)
 cx=!portrait?w*.32:w/2
 cy=portrait?h*.335:h/2
 const scale=Math.min(devicePixelRatio||1,3)
 cv.width=Math.round(w*scale);cv.height=Math.round(h*scale);ctx.scale(scale,scale)
 p.translate([cx,cy]).scale(size/2-6)
 draw()
}
function externalLink(text,url,label=text){
 const a=document.createElement('a')
 a.href=url
 a.target='_blank'
 a.rel='noopener noreferrer'
 a.textContent=text
 a.setAttribute('aria-label',label+' (opens in a new tab)')
 return a
}
function show(i){
 if(index===i)return
 index=i;sel.value=i
 const d=data[i];$('name').classList.toggle('long',d.name.length>16);$('name').textContent=d.name
 $('atlas-films').replaceChildren(...d.items.map((entry,j)=>{
  const [title,director,year]=entry.split('|'),row=document.createElement('li')
  for(const [tag,t] of [['span','0'+(j+1)],['cite',title],['small',director+'  ·  '+year]]){
   const el=document.createElement(tag)
   if(tag==='cite' && links[title]){
    const label=title==='Twin Peaks'?'Twin Peaks, original series':title
    el.append(externalLink(title,links[title],label))
   }else if(tag==='small' && title==='Twin Peaks'){
    el.append(director+'  ·  1990–1991, ',externalLink('2017','https://www.imdb.com/title/tt4093826/','Twin Peaks: The Return, 2017'))
   }else el.textContent=t
   row.append(el)
  }
  row.append(likeButton(title))
  return row
 }))
 showPicks(d.name,d.items)
 draw()
}
function go(i){
 stop();show((i+data.length)%data.length)
 const [x,y]=data[index].xy,dx=((x-lon)%360+540)%360-180,dy=y-lat,start=performance.now(),a=lon,b=lat
 function tick(now){
  const t=reduce.matches?1:Math.max(0,Math.min(1,(now-start)/650)),k=t*t*(3-2*t)
  lon=a+k*dx;lat=b+k*dy;draw()
  if(t<1)frame=requestAnimationFrame(tick);else frame=null
 }
 frame=requestAnimationFrame(tick)
}
const hint=$('hint'),points=new Map()
const clamp=(x,l,h)=>Math.min(h,Math.max(l,x))
function point(e){
 const r=cv.getBoundingClientRect()
 return [e.clientX-r.left,e.clientY-r.top]
}
function pick(e){
 const pt=point(e)
 if(Math.hypot(pt[0]-cx,pt[1]-cy)>p.scale())return null
 let closest=-1,dist=e.pointerType==='touch'?14:7
 data.forEach((d,i)=>{
  if(geoDistance([lon,lat],d.xy)>1.54)return
  const [x,y]=p(d.xy),delta=Math.hypot(x-pt[0],y-pt[1])
  if(delta<dist){closest=i;dist=delta}
 })
 if(closest>=0)return {i:closest,name:data[closest].name}
 return null
}
function hide(){hint.hidden=true;cv.style.cursor=''}
function hover(e){
 if(frame||zoomFrame||e.pointerType==='touch')return
 const hit=pick(e)
 if(!hit){hide();return}
 const [x,y]=point(e)
 cv.style.cursor=hit.i>=0?'pointer':'grab'
 hint.textContent=hit.name;hint.hidden=false
 hint.style.left=clamp(x+10,0,w-hint.offsetWidth)+'px'
 hint.style.top=(y<(90)?y+18:y-34)+'px'
}
let zoomFrame=0,target=1,focus
function stop(){
 cancelAnimationFrame(frame);frame=null;hide()
 cancelAnimationFrame(zoomFrame);zoomFrame=0;target=zoom
}
function zoomTo(factor,anchor=[cx,cy]){
 const next=clamp(factor,1,10)
 if(next===zoom)return
 const dx=anchor[0]-cx,dy=anchor[1]-cy,old=p.scale()
 const source=p.invert(anchor)
 const r=(size/2-6)*next
 if(dx*dx+dy*dy<Math.min(old,r)**2){
  const [lambda,phi]=source.map(x=>x*Math.PI/180)
  const x=dx/r,y=-dy/r,z=Math.sqrt(Math.max(0,1-x*x-y*y))
  const a=Math.asin(clamp(x/Math.max(1e-6,Math.cos(phi)),-1,1))
  lon=(lambda-a)*180/Math.PI
  lat=clamp((Math.atan2(Math.sin(phi),Math.cos(phi)*Math.cos(a))-Math.atan2(y,z))*180/Math.PI,-88,88)
 }
 zoom=next;draw()
}
function smoothZoom(multiplier,anchor=[cx,cy]){
 const dest=clamp((zoomFrame?target:zoom)*multiplier,1,10)
 focus=anchor
 if(zoomFrame){target=dest;return}
 stop();target=dest
 if(reduce.matches){zoomTo(target,focus);return}
 let previous=performance.now()
 function step(now){
  const dt=clamp(now-previous,1,32);previous=now
  const remaining=Math.log(target/zoom)
  if(Math.abs(remaining)<.001){zoomTo(target,focus);zoomFrame=0;return}
  zoomTo(zoom*Math.exp(remaining*(1-Math.exp(-dt/65))),focus)
  zoomFrame=requestAnimationFrame(step)
 }
 zoomFrame=requestAnimationFrame(step)
}
$('plus').onclick=()=>smoothZoom(1.45)
$('minus').onclick=()=>smoothZoom(1/1.45)
cv.addEventListener('wheel',e=>{
 e.preventDefault()
 smoothZoom(Math.exp(-e.deltaY*(e.deltaMode?0.05:e.ctrlKey?.01:.002)),point(e))
},{passive:false})
function pair(){
 const [[x,y],[a,b]]=points.values()
 return {distance:Math.max(1,Math.hypot(a-x,b-y)),middle:[(x+a)/2,(y+b)/2]}
}
let pinch
cv.onpointerdown=e=>{
 if(e.button!==0||points.size>=2)return
 stop();cv.setPointerCapture(e.pointerId);points.set(e.pointerId,point(e))
 if(points.size===2){pinch=pair();drag.moved=true;return}
 drag={pt:point(e),lon,lat}
}
cv.onpointermove=e=>{
 if(!points.has(e.pointerId)){if(!points.size)hover(e);return}
 points.set(e.pointerId,point(e))
 if(points.size===2){
  const now=pair();zoomTo(zoom*now.distance/pinch.distance,now.middle);pinch=now;return
 }
 const [a,b]=point(e),x=a-drag.pt[0],y=b-drag.pt[1]
 if(Math.hypot(x,y)>4)drag.moved=true
 if(drag.moved){lon=drag.lon-x*125/(size*zoom*Math.max(.35,Math.cos(drag.lat*Math.PI/180)));lat=clamp(drag.lat+y*125/(size*zoom),-88,88);draw()}
}
function end(e){
 if(!points.delete(e.pointerId))return
 if(points.size){drag={pt:points.values().next().value,lon,lat,moved:true};return}
 if(!drag.moved&&e.type==='pointerup'){
  const hit=pick(e);if(hit&&hit.i>=0)go(hit.i)
 }
 drag=null
}
cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=end
cv.onpointerleave=hide
sel.onchange=()=>go(+sel.value)
$('prev').onclick=()=>go(index-1);$('next').onclick=()=>go(index+1)
dlg.onkeydown=e=>{if(e.target!==sel&&e.target.tagName!=="INPUT"&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();go(index+(e.key==='ArrowRight'?1:-1))}}
$('close').onclick=()=>dlg.close()
dlg.onclick=e=>{if(e.target===dlg)dlg.close()}
function open(){dlg.showModal();dlg.focus();index=-1;show(0);resize()}
export function openGlobe(){if(dlg.open)return;zoom=1;lon=116;lat=25;open()}
dlg.onclose=()=>{
 if(location.hash==='#films-around-the-world')history.replaceState(null,'',location.pathname+location.search)
 stop();points.clear();$('launch').focus()}
new ResizeObserver(resize).observe(cv);dark.onchange=draw
