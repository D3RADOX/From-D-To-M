import {security,patrol,displays,clamp,project,move,hit,shoppers,updateShoppers,tier,reward,target} from './rules.mjs'
const $=id=>document.getElementById(id)
const ctx=document.querySelector('canvas').getContext('2d')
let g,paused,fx,ctxAudio,muted=false,best=0
try{
 const saved=Number(localStorage.merryBest)
 if(Number.isSafeInteger(saved)&&saved>0)best=saved
}catch{}
const keys=new Set()
function reset(){
 paused=false;fx=[];keys.clear();release()
 g={...security(),dash:0,recharge:0,camera:240,x:240,y:190,id:0,score:0,time:90,combo:0,chain:0,swing:0,vx:0,vy:0,
 stacks:displays(),people:shoppers()}
 $('overlay').hidden=true
 $('hint').textContent='Move to start • Smack shoppers with speech bubbles • Quiet shoppers −200'
 $('best').value=best
 render(performance.now())
}
function tone(hz){
 if(muted||!window.AudioContext)return
 ctxAudio??=new AudioContext()
 const osc=ctxAudio.createOscillator(),amp=ctxAudio.createGain()
 osc.type='triangle';osc.frequency.value=hz
 osc.frequency.exponentialRampToValueAtTime(hz*2,ctxAudio.currentTime+.12)
 amp.gain.value=.2;amp.gain.exponentialRampToValueAtTime(.001,ctxAudio.currentTime+.22)
 osc.connect(amp).connect(ctxAudio.destination);osc.start();osc.stop(ctxAudio.currentTime+.23)
}
function crack(){
 if(muted||!ctxAudio)return
 const rate=ctxAudio.sampleRate
 const buffer=ctxAudio.createBuffer(1,Math.floor(rate*.12),rate)
 const samples=buffer.getChannelData(0)
 for(let i=0;i<samples.length;i++){
  const t=i/rate
  samples[i]=(Math.random()-.5)*Math.exp(-42*t)+.55*Math.sin(950*t-3000*t*t)*Math.exp(-27*t)
 }
 const source=ctxAudio.createBufferSource()
 source.buffer=buffer
 source.connect(ctxAudio.destination)
 source.start()
}
function panel(){
 $('overlay').hidden=false
 document.querySelector('h2').textContent=paused?'PAUSED':'CLOSING TIME!'
 document.querySelector('#overlay p').textContent='Score '+g.score+' • Best '+best+' • Gifts '+g.stacks.filter(s=>s.broken).length+'/6'
 $('restart').textContent=paused?'RESUME':'PLAY AGAIN'
}
function pause(){
 if(!g.started||!g.time)return
 paused=!paused;keys.clear();release()
 if(paused)panel()
 else {last=Math.max(last,performance.now());$("overlay").hidden=true}
}
function press(k){
 if(k==='p'||k==='escape')return pause()
 if(!g.time&&k==='enter')return reset()
 if(paused||!g.time||!['shift','touch','a','w','s','d','arrowleft','arrowright','arrowup','arrowdown',' '].includes(k))return
 if(k!=='shift'&&k!=='touch'&&k!==' ')keys.add(k)
 if(!g.started){
  last=Math.max(last,performance.now());g.started=true;tone(330)
  $('hint').textContent='Dash past guards • ICE freezes patrols • 2× doubles hit points'
 }
 if(k==='shift'&&g.recharge<=0){
  const {x,y}=direction()
  g.heading=x||y?Math.atan2(y,x):g.facing||0
  g.dash=.16
  g.recharge=1.2
  tone(240)
 }
 if(k!==' '||g.swing>0)return
 g.swing=.32
 g.pending=true
 const p=target(g)
 g.angle=p?Math.atan2(p.y-g.y,p.x-g.x):g.facing||0
}
function impact(){
 g.pending=false
 const result=hit(g)
 if(!result){tone(90);return}
 const {nearest:p,points,stack,finisher}=result
 g.angle=Math.atan2(p.y-g.y,p.x-g.x)
 g.freeze=finisher?.095:.045
 crack()
 tone(points>0?450:65)
 fx.push({stack,finisher,x:p.x,y:p.y,t:1,str:points>0?'+'+points:'−200'})
}
function direction(){
 const held=(a,b)=>Number(keys.has(a)||keys.has(b)||directions.has(b))
 const x=held('d','arrowright')-held('a','arrowleft'),y=held('s','arrowdown')-held('w','arrowup')
 return {x,y}
}
function step(dt){
 if(!g.started||paused||!g.time)return
 g.time=g.time-dt<1e-8?0:g.time-dt
 if(g.freeze>0){
  const held=Math.min(dt,g.freeze)
  dt-=held;g.freeze-=held
 }
 g.chain-=dt;g.swing-=dt
 if(g.pending&&g.swing<=.26)impact()
 const {x,y}=direction()
 g.walk=x||y||g.dash>0
 if(x||y)g.facing=Math.atan2(y,x)
 const speed=132/(Math.hypot(x,y)||1)
 const blend=1-Math.exp(-dt*32)
 g.vx=g.vx*(1-blend)+x*speed*blend
 g.vy=g.vy*(1-blend)+y*speed*blend
 if(g.dash>0){
  move(g,dt*355*Math.cos(g.heading),dt*355*Math.sin(g.heading))
 }else move(g,g.vx*dt,g.vy*dt)
 g.dash=Math.max(0,g.dash-dt)
 g.recharge=Math.max(0,g.recharge-dt)
 if(x)g.left=x<0
 g.camera+=(clamp(g.x,120,840)-g.camera)*(1-Math.exp(-dt*9))
 patrol(g,dt)
 updateShoppers(g.people,dt)
 fx=fx.filter(f=>(f.t-=dt)>0)
 if(!g.time){
  best=Math.max(best,g.score);$('best').value=best
  try{localStorage.merryBest=best}catch{}
  panel()
 }
}
const ink='#19132f',cream='#fff8dc',yellow='#ffda36',red='#fa234c',mint='#44f2ce'
const palette=[red,'#7857df','#00af98','#fc843c','#3e91e9','#ed469f']
let pen=ctx
function paint(color,width){
 pen.fillStyle=color;pen.fill()
 if(width){pen.strokeStyle=ink;pen.lineWidth=width;pen.stroke()}
}
function rect(x,y,w,h,c,r=0,b=0){
 pen.beginPath();pen.roundRect(x,y,w,h,r);paint(c,b)
}
function oval(x,y,w,h,c,b=3){
 pen.beginPath();pen.ellipse(x,y,w,h,0,0,Math.PI*2);paint(c,b)
}
function shape(points,c,b=3){
 pen.beginPath()
 for(let i=0;i<points.length;i+=2)pen.lineTo(points[i],points[i+1])
 pen.closePath();paint(c,b)
}
function line(x,y,a,b,c,w){
 pen.beginPath();pen.moveTo(x,y);pen.lineTo(a,b)
 pen.strokeStyle=c;pen.lineWidth=w;pen.stroke()
}
function word(str,x,y,size,c=cream,b=0){
 pen.font='italic 1000 '+size+'px Arial,sans-serif'
 pen.textAlign='center';pen.textBaseline='middle'
 if(b){pen.strokeStyle=ink;pen.lineWidth=b;pen.strokeText(str,x,y)}
 pen.fillStyle=c;pen.fillText(str,x,y)
}
// Painted once. Background scrolls more slowly than the shop floor.
function shop(){
 const wall=document.createElement('canvas')
 wall.width=2880;wall.height=260
 pen=wall.getContext('2d');pen.lineJoin='round'
 rect(0,0,2880,260,'#365473')
 for(let i=0;i<8;i++){
  const x=i*360
  rect(x+6,50,348,200,'#28435d',6,6)
  for(let row=0;row<3;row++){
   const y=77+row*55
   for(let j=0;j<10;j++){
    const a=x+17+j*33
    const c=palette[(i+row+Math.floor(j/3))%6]
    rect(a+6,y-5,15,9,cream,2,2)
    rect(a,y,28,38,c,5,2)
    rect(a+3,y+4,3,28,'#ffffff66')
    oval(a+15,y+17,9,8,cream,0)
    word(['★','♥','!'][row],a+15,y+18,12,c)
   }
   rect(x+10,y+38,340,10,'#a4ced1',1,3)
   for(let j=0;j<3;j++)rect(x+48+j*104,y+39,24,11,yellow,2,2)
  }
  for(let j=0;j<=18;j++){
   const a=x+j*20,y=10+21*Math.sin(j*Math.PI/18)
   oval(a,y,17,13,'#087761',0)
   oval(a,y+11,6,7,[yellow,mint,red][j%3],2)
  }
  rect(x+62,12,236,48,'#007165',10,5)
  word(['BAKERY','TOYS','CANDY','GIFTS','COCOA','TREATS','DELI','CHECKOUT'][i],x+180,38,30,cream,3)
  for(const a of [x+84,x+276])word('★',a,37,17,yellow)
  rect(x-8,0,16,248,cream,0,3)
  for(let k=0;k<12;k++)shape([x-7,k*21,x+7,k*21+7,x+7,k*21+17,x-7,k*21+10],red,0)
 }
 rect(0,0,2880,260,'#17274e40')
 pen=ctx
 return wall
}
const wall=shop()
function aisle(){
 ctx.drawImage(wall,Math.round(-clamp((g.camera-160)*2.4,0,1920)),0)
 rect(0,246,960,12,ink)
 for(let j=0;j<6;j++){
  const y=258+j*40+j*j*2,h=42+4*j
  const at=(i,v)=>480+(i*40-g.camera)*3*(.8+(v-278)/495)
  for(let i=-5;i<30;i++){
   if(at(i+1,y)<0||at(i,y)>960)continue
   shape([at(i,y),y,at(i+1,y),y,at(i+1,y+h),y+h,at(i,y+h),y+h],
    (i+j)%2?'#a4d2d1':'#f5e9cd',0)
  }
 }
}
function person(p,t,focus){
 if(p.out&&p.out<2.6)return
 const {x,y,scale}=project(p,g.camera)
 const hero=p===g
 const skin=['#ffb076','#a95839','#ffcf94','#d98452'][p.id%4]
 const hair=['#69333d','#33223c','#ffe058','#b7452d','#d0cde2'][p.id%5]
 const coat=palette[p.id%6]
 const stride=p.walk?Math.sin(t*.016):0
 const attacking=hero&&g.swing>0
 const flip=hero?(attacking?Math.cos(g.angle)<0:g.left):p.angry?p.x>g.x:p.left
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale)
 oval(0,0,46,11,'#17173755',0)
 if(hero&&g.dash>0){
  for(let i=0;i<4;i++){
   const dx=Math.cos(g.heading),dy=Math.sin(g.heading)
   line(-22*dx,-30-i*20,-100*dx,-30-i*20-55*dy,mint,5)
  }
 }
 if(hero||focus===p){
  oval(0,0,49,13,'transparent',7)
  ctx.strokeStyle=hero?mint:p.angry?yellow:red;ctx.lineWidth=4;ctx.stroke()
 }
 if(p.out){
  const u=(3-p.out)/.4
  const landing=project({x:p.x+p.flight*Math.cos(p.launch),y:p.y+p.flight*Math.sin(p.launch)},g.camera)
  ctx.translate(u*(landing.x-x)/scale,u*(landing.y-y)/scale-108*Math.sin(u*Math.PI))
  ctx.rotate(u*Math.PI*2)
 }
 if(flip)ctx.scale(-1,1)
 for(const s of [-1,1]){
  const foot=s*(15+stride*13),lift=-Math.max(0,s*stride)*15
  line(9*s,-46,foot,lift-9,ink,19)
  rect(foot-10,lift-16,27,15,hero?red:coat,6,4)
  line(foot-7,lift-5,foot+13,lift-5,cream,3)
 }
 ctx.translate(0,-Math.abs(stride)*5+Math.sin(t*.004+p.id)*1.6)
 const reach=attacking?Math.min(1,(.32-g.swing)/.06,g.swing/.23):0
 const handX=35+reach*46+stride*8
 const handY=-50-reach*48
 line(15,-67,handX,handY,ink,21)
 line(15,-67,handX,handY,coat,13)
 oval(handX,handY,12,13,hero?yellow:skin,4)
 rect(-26,-84,52,49,coat,15,5)
 rect(-21,-50,44,10,ink,3)
 rect(-1,-51,13,12,yellow,2,2)
 word(hero?'★':['!','♥','%'][p.id%3],6,-65,20,cream,2)
 line(-22,-68,-31-stride*9,-48,ink,20)
 line(-22,-68,-31-stride*9,-48,coat,12)
 oval(-31-stride*9,-46,11,12,hero?yellow:skin,4)
 if(!hero&&p.id%2){
  rect(-49,-59,21,31,ink,4,2);rect(-46,-56,15,23,mint,2)
 }
 ctx.translate(reach*8,0)
 ctx.rotate(p.angry?Math.sin(t*.022)*.055:0)
 oval(-5,-112,43,39,hair,5)
 if(!hero&&p.id%2)oval(-25,-147,22,21,hair,4)
 rect(-32,-139,72,62,skin,24,5)
 oval(-32,-102,9,10,skin,3)
 shape([-39,-111,-43,-136,-20,-156,12,-154,41,-137,32,-126,22,-131,-11,-119,-6,-130,-26,-111],hair,4)
 for(const a of [-6,22]){
  if(p.out){
   line(a-7,-116,a+7,-102,ink,4)
   line(a+7,-116,a-7,-102,ink,4)
   continue
  }
  if(p.angry&&tier(p)===2)oval(a,-105,17,16,'#ff334488',0)
  oval(a,-109,10,12,'white',2.5)
  oval(a+3,-108,4,7,ink,0)
  const f=p.angry||hero?(a<0?4:-4):0
  line(a-9,-123-f,a+8,-123+f,ink,5)
  if(!hero&&p.id%2===0)rect(a-13,-120,26,22,'#62d8ff33',7,3)
 }
 if(p.angry||p.out){
  oval(10,-88,12,8,ink,1)
  rect(2,-94,16,4,cream,2)
  oval(11,-84,6,2,red,0)
 }else shape([0,-91,21,-94,16,-86,7,-86],cream,2)
 if(hero){
  shape([-38,-139,-27,-168,6,-184,43,-150,20,-139],red,5)
  oval(-35,-165,13,13,cream,4)
  rect(-42,-149,83,20,cream,9,4)
 }else if(p.id%3===0){
  rect(-43,-152,80,22,coat,10,4)
  rect(4,-137,48,8,coat,4,3)
 }
 ctx.restore()
}
const shoppersLines=[
 ['QUEUE?!','MOVE IT!','FIRST!!'],
 ['NO TAX!','50% OFF!','FREE!!'],
 ['LIVE NOW','GO VIRAL','VIEWS!!'],
 ['LATE!','REFUND!','BOSS!!']
]
function banner(p,used){
 const {x,y,scale}=project(p,g.camera)
 const hero=p===g
 const level=tier(p)
 const color=hero?mint:[yellow,'#ff754d','#f593ff'][level]
 const text=hero?'YOU':shoppersLines[p.id%4][level]+'  '+reward(p)
 const w=hero?79:185
 const cx=clamp(x,w/2+5,955-w/2)
 let cy=y-181*scale-18
 while(used.some(q=>Math.abs(cx-q.x)<(w+q.w)/2&&Math.abs(cy-q.y)<51))cy-=51
 cy=Math.max(26,cy)
 used.push({x:cx,y:cy,w})
 shape([cx-13,cy+12,x,y-161*scale,cx+12,cy+10],color,4)
 rect(cx-w/2,cy-22,w,43,color,12,5)
 word(text,cx,cy-1,hero?23:20,ink)
 if(!hero)rect(cx-w/2+10,cy+12,(w-20)*(1-p.age%4/4),4,ink,2)
}
function gift(s){
 if(s.broken)return
 const {x,y,scale}=project(s,g.camera)
 if(x<-55||x>1015)return
 ctx.save();ctx.translate(x,y);ctx.scale(scale,scale)
 oval(0,0,44,9,'#16103055',0)
 for(const [a,b,c] of [[-36,-35,red],[1,-35,'#008b72'],[-17,-70,'#9146ef']]){
  rect(a,b,35,35,c,4,3)
  rect(a+14,b,7,35,yellow)
  rect(a-2,b,39,10,c,2,3)
  oval(a+11,b-4,7,5,yellow,2)
  oval(a+23,b-4,7,5,yellow,2)
 }
 word('+150',0,-16,18,cream,4)
 ctx.restore()
}
function debris(f){
 const {x,y}=project(f.stack,g.camera)
 const u=1-f.t
 ctx.save()
 ctx.globalAlpha=Math.min(1,3*f.t)
 for(let i=0;i<16;i++){
  const a=i*2.4
  const dx=Math.cos(a)*135*u,dy=240*u*u-(145+90*Math.sin(a))*u
  rect(x+dx,y-30+dy,12,9,palette[i%6],2,2)
 }
 word('CRASH!',x,y-75-u*80,24,yellow,5)
 ctx.restore()
}
function effects(){
 if(g.swing>0){
  const {x,y,scale}=project(g,g.camera)
  ctx.save();ctx.translate(x,y-97*scale)
  ctx.scale(Math.cos(g.angle)<0?-scale:scale,scale)
  const u=Math.min(1,(.32-g.swing)/.06,g.swing/.23)
  ctx.rotate((.23-g.swing)*3)
  ctx.translate(30+u*58,0)
  rect(-17,-19,32,40,yellow,10,4)
  for(let i=0;i<4;i++)rect(3,-21+i*10,[23,30,28,22][i],11,cream,5,3)
  rect(-16,-31,13,23,cream,5,3)
  rect(-24,-17,13,33,red,5,4)
  ctx.restore()
 }
 for(const f of fx){
  if(f.stack)debris(f)
  const {x,y,scale}=project(f,g.camera)
  ctx.save();ctx.translate(clamp(x,93,867),y-105*scale)
  ctx.rotate(-.13)
  if(f.t>.71){
   const pts=[]
   for(let i=0;i<30;i++){
    const a=i*Math.PI/15,r=i%2?45:86
    pts.push(Math.cos(a)*r,Math.sin(a)*r*.76)
   }
   shape(pts,f.finisher?mint:yellow,6)
   word(f.finisher?'KAPOW!':'SMACK!',0,0,38,red,7)
  }
  word(f.str,0,-70-(1-f.t)*40,34,cream,7)
  ctx.restore()
 }
}
function patrolArt(p,t){
 const {x,y,scale}=project(p,g.camera)
 if(x<-55||x>1015)return
 ctx.save()
 ctx.translate(x,y);ctx.scale(scale,scale)
 const color=g.ice?mint:p.chasing?red:'#4966bd'
 oval(0,0,38,10,'#17173766',0)
 const step=g.ice?0:Math.sin(t*.015)*7
 for(const side of [-1,1])rect(side*(15+step)-10,-39,20,39,ink,6)
 rect(-31,-83,62,59,'#304886',13,5)
 rect(-32,-42,64,9,ink)
 word('GUARD',0,-59,15,cream)
 rect(-28,-125,56,48,'#d89262',17,5)
 rect(-30,-112,60,14,ink,6)
 line(-10,-90,10,-90,ink,4)
 rect(-33,-142,66,25,color,9,5)
 rect(-37,-124,74,8,ink,4)
 word('★',0,-131,21,yellow)
 if(g.ice||p.chasing)word(g.ice?'❄':'!',0,-166,34,color,6)
 ctx.restore()
}
function pickupArt(p,t){
 if(p.wait)return
 const {x,y}=project(p,g.camera)
 if(x<-35||x>995)return
 oval(x,y,22,6,'#19132f55',0)
 const ice=p.type==='ice'
 const h=y-32+5*Math.sin(t*.005)
 oval(x,h,25,25,ice?mint:yellow,4)
 word(ice?'ICE':'2×',x,h,21,ink)
}
function statusArt(){
 const state=g.caught?'CAUGHT −100':g.ice?'ICE '+Math.ceil(g.ice)+'s':g.alarm?'ALERT '+Math.ceil(g.alarm)+'s':''
 if(state)word(state,121,32,25,g.ice?mint:cream,7)
 if(g.double)word('2× PTS '+Math.ceil(g.double)+'s',838,32,25,yellow,7)
}
function render(t){
 ctx.lineJoin='round';ctx.lineCap='round'
 ctx.save()
 const special=fx.find(f=>f.finisher&&f.t>.56)
 if(special){
  const {x,y}=project(special,g.camera)
  const zoom=1+.11*Math.sin((1-special.t)*Math.PI/.44)
  ctx.translate(x,y);ctx.scale(zoom,zoom);ctx.translate(-x,-y)
 }
 aisle()
 for(const s of g.stacks)gift(s)
 const focus=target(g)
 for(const p of g.pickups)pickupArt(p,t)
 const visible=[...g.people,...g.guards,g].filter(p=>Math.abs(project(p,g.camera).x-480)<570)
 for(const p of visible.sort((a,b)=>a.y-b.y)){
  const pos=project(p,g.camera)
  const player=project(g,g.camera)
  if(p!==g&&pos.y>=player.y&&Math.abs(pos.x-player.x)<62&&pos.y-player.y<150)ctx.globalAlpha=.58
  if(g.guards.includes(p))patrolArt(p,t)
  else person(p,t,focus)
  ctx.globalAlpha=1
 }
 const used=[]
 if(!g.started)banner(g,used)
 for(const p of g.people.filter(p=>p.angry&&!p.out)){
  const {x}=project(p,g.camera)
  if(x<20||x>940){
   const dir=x<20?-1:1
   const edge=480+dir*450
   shape([edge-dir*11,220,edge+dir*13,238,edge-dir*11,256],yellow,5)
  }else banner(p,used)
 }
 effects()
 ctx.restore()
 statusArt()
 if(g.chain>0&&g.combo>1)word('COMBO ×'+g.combo,480,33,32,yellow,7)
 $('dash').classList.toggle('cooling',g.recharge>0)
 $("dashLabel").textContent=g.recharge>0?'Dash '+(Math.ceil(g.recharge*10)/10)+'s':'Dash'
 $('dash').textContent=g.recharge>0?g.recharge.toFixed(1)+'s':'DASH'
 $('score').value=String(g.score).padStart(g.score<0?0:5,'0')
 const s=Math.ceil(g.time)
 $('clock').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
}
onkeydown=e=>{
 if(e.key===' '||e.key.startsWith('Arrow'))e.preventDefault()
 if(!e.repeat)press(e.key.toLowerCase())
}
onkeyup=e=>keys.delete(e.key.toLowerCase())
document.addEventListener("visibilitychange",()=>{if(document.hidden&&!paused)pause()})
onblur=()=>{if(!paused)pause()}
$('pause').onclick=pause
$('restart').onclick=()=>paused?pause():reset()
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'×':'♫';tone(460)}
const pad=$('pad'), directions=new Set()
let thumb=null
function steer(e){
 if(e.pointerId!==thumb)return
 const r=pad.getBoundingClientRect()
 const x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5
 const mag=Math.hypot(x,y)
 directions.clear()
 if(mag>.09){
  if(Math.abs(x)>mag*.38)directions.add(x<0?'arrowleft':'arrowright')
  if(Math.abs(y)>mag*.38)directions.add(y<0?'arrowup':'arrowdown')
 }
 for(const b of pad.children)b.classList.toggle('active',directions.has(b.dataset.key))
 if(directions.size&&!g.started)press('touch')
}
function release(){
 thumb=null
 directions.clear()
 for(const b of pad.children)b.classList.remove('active')
}
pad.onpointerdown=e=>{
 if(thumb!==null||paused||!g.time)return
 thumb=e.pointerId
 pad.setPointerCapture(thumb)
 steer(e)
}
pad.onpointermove=steer
pad.onpointercancel=pad.onpointerup=pad.onlostpointercapture=e=>{
 if(e.pointerId===thumb)release()
}
$('dash').onpointerdown=()=>press('shift')
$('smack').onpointerdown=()=>press(' ')
$('touch').oncontextmenu=e=>e.preventDefault()
reset()
let last=performance.now()
function frame(t){
 let elapsed=paused||!g.started?0:clamp((t-last)/1000,0,g.time)
 last=t
 while(elapsed>0){
  const dt=Math.min(elapsed,1/120)
  step(dt)
  elapsed-=dt
 }
 render(t);requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
