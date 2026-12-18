import * as T from './vendor/three.module.min.js'
import {build} from './model.mjs'
import {views,room,move,walls,furniture} from './walk.mjs'
const $=id=>document.getElementById(id)
const canvas=$('world'),map=$('map'),stick=$('stick'),camera=new T.PerspectiveCamera(67,1,1.8,2200)
const photos=views.map((_,i)=>'photos/'+(i+1)+'.jpg')
const p={x:0,z:0}, keys=new Set()
let idx=0,inPhoto=true,renderer,scene,yaw=0,pitch=0,h=150,last=0,dirty=true,drag=null,joy=null,sx=0,sy=0,timer,ready=false
const pad=i=>String(i+1).padStart(2,'0')
function info(message,ms=4500){
 clearTimeout(timer);$('hint').textContent=message;$('hint').hidden=false
 timer=setTimeout(()=>$('hint').hidden=true,ms)
}
function help(){info(inPhoto?'Стрелки листают кадры. Нажмите «Гулять в 3D», чтобы войти в квартиру.':matchMedia('(pointer:coarse)').matches?'Слева джойстик для ходьбы. Ведите пальцем по комнате, чтобы осмотреться.':'WASD или стрелки — идти · Потяните мышью, чтобы осмотреться · M — план · F — рендер')}
function label(){
 $('sceneTitle').textContent=views[idx][0]
 $('number').textContent=pad(idx)+' / 09  ·  '+(inPhoto?'Визуализация':'Прогулка')
 $('toggle').textContent=inPhoto?'Гулять в 3D':'Рендер'
}
function stop(){keys.clear();sx=sy=0;drag=joy=null;stick.firstElementChild.style.transform=''}
function jump(i){
 stop();idx=(i+views.length)%views.length
 const [,x,z,tx,tz,height]=views[idx];Object.assign(p,{x,z});h=height
 yaw=Math.atan2(tx-x,z-tz);pitch=idx===8?-.25:-.09
 $('still').src=photos[idx];$('still').alt=views[idx][0];label();dirty=true
 if(map.open)map.close()
}
function resize(){
 if(!renderer)return
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6,Math.sqrt(2350000/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight,false)
 camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<1?82:67;camera.updateProjectionMatrix();dirty=true
}
let starting=false
async function toggle(){
 if(starting)return
 if(!renderer){
 try{
 starting=true
 const data=await fetch('./scene.json').then(r=>r.json())
 scene=build(data)
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
 renderer.debug.onShaderError=(gl,program,vs,fs)=>{console.error(gl.getProgramInfoLog(program),gl.getShaderInfoLog(fs));throw Error('Shader error')}
 renderer.setClearColor(0xe9dfca);resize()
 renderer.render(scene,camera)
 starting=false
 }catch(e){starting=false;renderer=null;console.error(e);info('Для прогулки нужен WebGL 2. Пока можно смотреть кадры и план.');return}
 }
 stop();inPhoto=!inPhoto
 if(inPhoto){$('still').src=photos[idx];$('still').alt=views[idx][0]}
 $('still').hidden=!inPhoto;stick.hidden=inPhoto;dirty=true;label()
 $('hint').hidden=true
 if(!ready){ready=true;help()}
}
function frame(now){
 requestAnimationFrame(frame)
 const dt=Math.min(.05,(now-last)/1000);last=now
 if(inPhoto||map.open||!renderer)return
 const down=(a,b)=>+(keys.has(a)||keys.has(b))
 let u=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+sx
 let v=down('KeyW','ArrowUp')-down('KeyS','ArrowDown')-sy
 if(u||v){
 const speed=dt*142/Math.max(1,Math.hypot(u,v))
 move(p,speed*(u*Math.cos(yaw)+v*Math.sin(yaw)),speed*(u*Math.sin(yaw)-v*Math.cos(yaw)))
 let i=room(p.x,p.z);if(i!==idx){idx=i;label()}dirty=true
 }
 if(!dirty)return
 camera.position.set(p.x,h,p.z)
 camera.rotation.set(pitch,-yaw,0,'YXZ')
 renderer.render(scene,camera);dirty=false
}
function showPlan(){
 stop()
 const c=$('plan').getContext('2d')
 c.setTransform(1,0,0,1,34,36);c.clearRect(-34,-36,1300,740)
 c.fillStyle='#efe5d3';c.fillRect(0,0,1232,668)
 c.fillStyle='#deded2';c.fillRect(379,0,352,135);c.fillRect(732,0,206,227)
 c.fillStyle='#cab495';for(const r of furniture)c.fillRect(...r)
 c.fillStyle=c.strokeStyle='#403c30';c.lineWidth=13;c.strokeRect(0,0,1232,668)
 for(const r of walls)if(r[0]!==592)c.fillRect(...r);c.fillRect(592,130,7,111);c.fillRect(565,241,167,12);c.fillRect(723,130,9,119)
 c.fillStyle='#797464';c.font='24px Arial';c.textAlign='center';c.fillText('Лестница',548,77)
 views.forEach(([name,x,z],i)=>{
 c.fillStyle=i===idx?'#a14327':'#43392f';c.beginPath();c.arc(x,z,24,0,7);c.fill()
 c.fillStyle='white';c.font='bold 22px Arial';c.fillText(pad(i),x,z+8)
 $('choices').children[i].classList.toggle('active',i===idx)
 })
 c.fillStyle='#387989';for(const r of [[0,295,10,129],[0,461,10,131],[1222,325,10,74]])c.fillRect(...r);c.strokeStyle='#387989';c.lineWidth=4;c.setLineDash([9,7]);for(const r of [[159,16,74,36],[608,424,77,74]])c.strokeRect(...r);c.setLineDash([]);c.translate(p.x,p.z);c.rotate(yaw);c.fillStyle='#17786c';c.strokeStyle='#fff';c.lineWidth=3
 c.beginPath();c.moveTo(0,-53);c.lineTo(15,-25);c.lineTo(-15,-25);c.closePath();c.fill();c.stroke()
 map.showModal()
}
views.forEach(([name],i)=>{const b=document.createElement('button');b.innerHTML='<b>'+pad(i)+'</b>'+name;b.onclick=()=>jump(i);$('choices').append(b)})
$('plan').onclick=e=>{
 const r=e.target.getBoundingClientRect(),x=(e.clientX-r.left)*1300/r.width-34,z=(e.clientY-r.top)*740/r.height-36
 const d=views.map(([,a,b])=>Math.hypot(a-x,b-z));if(Math.min(...d)<74)jump(d.indexOf(Math.min(...d)))
}
$('layout').onclick=showPlan;$('closeMap').onclick=()=>map.close();$('toggle').onclick=toggle
$('prev').onclick=()=>jump(idx-1);$('next').onclick=()=>jump(idx+1);$('help').onclick=help
$('full').hidden=!document.fullscreenEnabled
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
window.onresize=resize;window.onblur=stop
window.onkeydown=e=>{
 if(map.open||e.altKey||e.ctrlKey||e.metaKey)return
 if(e.code.startsWith('Arrow'))e.preventDefault()
 if(!e.repeat){
 if(e.code==='KeyM')return showPlan()
 if(e.code==='KeyF')return toggle()
 if(/^Digit[1-9]$/.test(e.code))return jump(+e.code.slice(-1)-1)
 if(inPhoto&&['ArrowLeft','ArrowRight'].includes(e.code))return jump(idx+(e.code==='ArrowRight'?1:-1))
 }
 if(!inPhoto)keys.add(e.code)
}
window.onkeyup=e=>keys.delete(e.code)
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e;$('hint').hidden=true}
canvas.onpointermove=e=>{
 if(drag?.pointerId!==e.pointerId)return
 yaw-=(e.clientX-drag.clientX)*.0045;pitch=Math.max(-1.28,Math.min(1.28,pitch+(e.clientY-drag.clientY)*.0045));drag=e;dirty=true
}
canvas.onlostpointercapture=()=>drag=null
stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);joy=e.pointerId;stick.onpointermove(e)}
stick.onpointermove=e=>{
 if(e.pointerId!==joy)return
 const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,l=Math.max(35,Math.hypot(x,y))
 sx=x/l;sy=y/l;stick.firstElementChild.style.transform='translate('+sx*35+'px,'+sy*35+'px)'
}
stick.onlostpointercapture=()=>{sx=sy=0;joy=null;stick.firstElementChild.style.transform=''}
let start
$('still').onpointerdown=e=>{start=e.clientX;e.preventDefault()}
$('still').onpointerup=e=>{if(Math.abs(start-e.clientX)>45)jump(idx+Math.sign(start-e.clientX))}
jump(0);requestAnimationFrame(frame)
