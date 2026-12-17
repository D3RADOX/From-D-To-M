import {shelves,move,hit,shoppers,updateShoppers,tier,reward,target} from './rules.mjs'
const $=id=>document.getElementById(id)
const ctx=document.querySelector('canvas').getContext('2d')
const navy='#222443',red='#ed354b',gold='#ffcd45',green='#13856d',white='#fff9de'
const colors=[red,gold,'#499ae2',green,'#ab66c8','#ff854b']
function box(x,y,w,h,c){
 ctx.fillStyle=c
 ctx.fillRect(Math.round(x),Math.round(y),w,h)
}
function label(str,x,y,c,size=9){
 ctx.fillStyle=c
 ctx.font='900 '+size+'px monospace'
 ctx.textAlign='center'
 ctx.fillText(str,Math.round(x),Math.round(y))
}
function store(){
 for(let y=0;y<16;y++)for(let x=0;x<30;x++)
  box(x*16,y*16,16,16,(x+y)%2?'#e3eadc':'#cddfda')
 box(0,0,480,53,'#406078')
 box(0,0,480,49,'#87b3bc')
 for(let x=0;x<480;x+=24)box(x,0,2,48,'#6894a3')
 for(let s of shelves){
  box(s,10,72,39,navy)
  for(let i=0;i<3;i++){
   let x=s+3+23*i
   box(x,13,20,33,'#487796')
   for(let j=0;j<3;j++){
    for(let k=0;k<3;k++)box(x+2+k*6,16+j*10,4,7,colors[(i+j+k)%6])
    box(x,23+j*10,20,2,'#badce0')
   }
   box(x+3,14,3,30,'#ffffff50')
  }
 }
 for(let x=0;x<480;x+=3){
  let y=4+Math.round(5*Math.sin(x*Math.PI/60)**2)
  box(x,y-5,4,8,'#115448')
  box(x,y,3,4,green)
  if(x%12===0)box(x,y+2,3,4,[gold,white,red,'#6dffda'][x/12%4])
 }
 for(let x of [14,120,360,466]){
  box(x-4,39,8,12,'#814739')
  for(let i=0;i<3;i++){
   for(let j=0;j<6;j++){
    let w=3+j+i*2
    box(x-w,14+i*9+j*2,w*2,3,j===5?'#154d4a':j===0?white:green)
   }
   box(x+(i%2?4:-5),21+i*9,3,3,i===1?red:gold)
  }
  label('★',x,18,gold,12)
 }
 box(192,10,96,31,navy)
 box(194,12,92,27,red)
 label('MERRY MART',240,30,white,14)
 shelves.forEach((s,i)=>{
  box(s+3,108,74,81,'#37436045')
  box(s,98,72,85,navy)
  for(let row=0;row<4;row++){
   let y=100+row*20
   box(s+2,y,68,18,'#556179')
   for(let j=0;j<8;j++){
    let x=s+4+j*8,c=colors[(i*2+row+Math.floor(j/3))%6]
    box(x+1,y+2,4,4,white)
    box(x,y+4,6,11,c)
    box(x,y+7,6,4,white)
    box(x+1,y+5,1,9,'#ffffff66')
   }
   box(s+1,y+15,70,3,'#bcc3cf')
   for(let k=0;k<3;k++)box(s+7+k*23,y+15,7,3,gold)
  }
  box(s+8,91,56,16,navy)
  box(s+10,92,52,13,green)
  label(['BAKERY','TOYS','SWEETS','GIFTS'][i],s+36,102,white)
 })
}
function drawPerson(p,t){
 if(p.out>0&&p.out<2.6)return
 ctx.save()
 ctx.translate(Math.round(p.x),Math.round(p.y))
 box(-10,-3,20,5,'#25305b45')
 if(p.out){let u=(3-p.out)*2.5;ctx.translate(33*u*Math.cos(p.launch),24*u*Math.sin(p.launch)-32*Math.sin(u*Math.PI));ctx.rotate(7*u)}
 const player=p===g
 const skin=['#ffbc84','#b56b48','#ffdaaa'][p.id%3]
 const hair=['#773d30','#f4aa32','#493043','#dfdfdb'][p.id%4]
 const shirt=player?red:colors[(p.id+1)%6]
 for(let d of [-1,1]){
  box(d*4-3,-7,6,7-(p.walk&&Math.sin(t/70)*d>0?3:0),navy)
  box(d*8-2,-13,4,7,skin)
 }
 box(-7,-16,14,12,navy)
 box(-6,-15,12,9,shirt)
 box(-5,-10,10,2,white)
 box(-9,-26,18,13,navy)
 box(-8,-26,16,12,skin)
 box(-9,-29,18,6,hair)
 box(-9,-26,3,8,hair)
 box(6,-26,3,8,hair)
 for(let x of [-4,2]){
  box(x,-21,2,3,navy)
  if(p.angry)box(x+(x<0?-1:1),-23,3,2,navy)
 }
 box(-2,-16,4,2,p.angry?red:'#a25a47')
 if(player){
  box(-7,-34,15,8,red);box(-4,-37,13,5,red)
  box(-10,-29,20,4,white);box(7,-35,5,5,white)

 }else if(p.id%2)box(-6,-34,12,7,hair)
 ctx.restore()
}
function bubble(p,str,color,center=p.x){
 const w=str.length*6+10,x=Math.max(w/2+1,Math.min(479-w/2,Math.round(center))),y=Math.round(p.y)-53
 box(x-w/2,y+2,w,15,navy)
 box(x-w/2,y,w,15,color)
 box(p.x-3,y+15,6,3,color)
 label(str,x,y+11,color===gold?navy:white,10)
}
const complaints=[
 ['QUEUE?','PRICE?','WAIT!','HEY!'],
 ['ME FIRST!','HALF OFF!','REFUND!','HURRY!'],
 ['MOVE!!','FREE!!','BOSS!!','NOW!!']
]
const heat=['#bf5108','#dc2343','#8423b4']
function drawComplaints(){
 const occupied=[]
 for(const p of g.people.filter(p=>p.angry&&!p.out).sort((a,b)=>a.y-b.y)){
  const level=tier(p)
  const message=complaints[level][(p.id-1+Math.floor(p.id/5))%4]+' '+reward(p)
  const w=message.length*6+10
  const y=Math.round(p.y)
  let x=Math.round(p.x)
  // Keep labels above faces and connect displaced labels to their shopper.
  for(let offset=0;offset<480;offset++){
   const candidate=[x-offset,x+offset].find(c=>c>w/2&&c<480-w/2&&
    occupied.every(q=>Math.abs(y-q.y)>=21||Math.abs(c-q.x)>(w+q.w)/2))
   if(candidate!==undefined){x=candidate;break}
  }
  occupied.push({x,y,w})
  box(Math.min(x,p.x),y-39,Math.abs(p.x-x)+1,2,heat[level])
  bubble(p,message,heat[level],x)
  box(x-w/2,y-53,w,2,navy)
  box(x-w/2,y-53,Math.ceil(w*(1-(p.age%4)/4)),2,gold)
 }
}
let g,paused,fx,ctxAudio,muted=false,best=0
try{best=Number(localStorage.merryBest)||0}catch{}
const keys=new Set()
function reset(){
 paused=false;fx=[];keys.clear();release()
 g={x:240,y:224,id:0,score:0,time:90,combo:0,chain:0,swing:0,vx:0,vy:0,
 people:shoppers()}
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
function swing(){
 if(g.swing<=0)return
 const age=.32-g.swing
 const reach=age<.06?age/.06:Math.max(0,1-(age-.06)/.22)
 ctx.save()
 ctx.translate(g.x,g.y-17)
 ctx.rotate(g.angle)
 ctx.lineCap='round'
 for(const [c,width] of [[navy,8],[red,5]]){
  ctx.strokeStyle=c;ctx.lineWidth=width
  ctx.beginPath();ctx.moveTo(0,4);ctx.lineTo(7+19*reach,0);ctx.stroke()
 }
 ctx.translate(7+19*reach,0)
 ctx.rotate((age-.06)*6)
 box(-4,-6,10,13,navy)
 box(-3,-5,8,11,gold)
 for(let i=0;i<4;i++){
  const w=[5,8,7,5][i]
  box(3,i*3-6,w,4,navy)
  box(3,i*3-5,w-1,2,white)
 }
 box(-3,-9,7,5,navy);box(-2,-8,5,5,white)
 box(-6,-5,3,11,white)
 ctx.restore()
}
function burst(f){
 const age=1-f.t
 if(age>.23)return
 ctx.save()
 ctx.translate(f.x,f.y-18)
 ctx.scale(1+age,1+age)
 ctx.beginPath()
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12,r=i%2?11:20
  ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r)
 }
 ctx.closePath()
 ctx.fillStyle=gold;ctx.fill()
 ctx.lineWidth=2;ctx.strokeStyle=red;ctx.stroke()
 ctx.rotate(-.15)
 label('SMACK!',0,4,navy,11)
 ctx.restore()
}
function panel(){
 $('overlay').hidden=false
 document.querySelector('h2').textContent=paused?'PAUSED':'CLOSING TIME!'
 document.querySelector('#overlay p').textContent='Score '+g.score+' • Best '+best
 $('restart').textContent=paused?'RESUME':'PLAY AGAIN'
}
function pause(){
 if(!g.started||!g.time)return
 paused=!paused;keys.clear();release()
 if(paused)panel()
 else $('overlay').hidden=true
}
function press(k){
 if(k==='p'||k==='escape')return pause()
 if(!g.time&&k==='enter')return reset()
 if(paused||!g.time||!['touch','a','w','s','d','arrowleft','arrowright','arrowup','arrowdown',' '].includes(k))return
 if(k!=='touch'&&k!==' ')keys.add(k)
 if(!g.started){
  g.started=true;tone(330)
  $('hint').textContent='100 → 200 → 400 → gone! • 4s per stage • Chain hits within 4s for up to ×5'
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
 const {nearest:p,points}=result
 g.angle=Math.atan2(p.y-g.y,p.x-g.x)
 p.launch=g.angle
 g.freeze=.045
 crack()
 tone(points>0?450:65)
 fx.push({x:p.x,y:p.y,t:1,str:points>0?'+'+points:'−200'})
}
function step(dt){
 if(!g.started||paused||!g.time)return
 g.time=Math.max(0,g.time-dt)
 if(g.freeze>0){
  const held=Math.min(dt,g.freeze)
  dt-=held;g.freeze-=held
 }
 g.chain-=dt;g.swing-=dt
 if(g.pending&&g.swing<=.26)impact()
 const held=(a,b)=>Number(keys.has(a)||keys.has(b)||directions.has(b))
 const x=held('d','arrowright')-held('a','arrowleft'),y=held('s','arrowdown')-held('w','arrowup')
 g.walk=x||y
 if(g.walk)g.facing=Math.atan2(y,x)
 const speed=132/(Math.hypot(x,y)||1)
 const blend=1-Math.exp(-dt*32)
 g.vx=g.vx*(1-blend)+x*speed*blend
 g.vy=g.vy*(1-blend)+y*speed*blend
 move(g,g.vx*dt,g.vy*dt)
 updateShoppers(g.people,dt)
 fx=fx.filter(f=>(f.t-=dt)>0)
 if(!g.time){
  best=Math.max(best,g.score);$('best').value=best
  try{localStorage.merryBest=best}catch{}
  panel()
 }
}
// Cache the static shop so tablets only redraw moving sprites.
store()
const background=document.createElement('canvas')
background.width=480
background.height=256
background.getContext('2d').drawImage(ctx.canvas,0,0)
function render(t){
 ctx.drawImage(background,0,0)
 if(g.started){
  ctx.beginPath();ctx.ellipse(g.x,g.y,31,13,0,0,Math.PI*2)
  ctx.strokeStyle='#007e80';ctx.lineWidth=2;ctx.stroke()
 }
 for(const p of [...g.people,g].sort((a,b)=>a.y-b.y))drawPerson(p,t)
 swing()
 drawComplaints()
 for(const f of fx)burst(f)
 const focus=target(g)
 if(focus){
  ctx.strokeStyle=focus.angry?gold:navy
  ctx.strokeRect(Math.round(focus.x)-11,Math.round(focus.y)-34,22,36)
 }
 if(g.chain>0&&g.combo>1)label('×'+g.combo,g.x,g.y-42,navy,13)
 if(!g.started)bubble(g,'YOU',gold)
 for(const f of fx)bubble({x:f.x,y:f.y-22*(1-f.t)},f.str,gold)
 $('score').value=String(g.score).padStart(g.score<0?0:5,'0')
 const s=Math.ceil(g.time)
 $('clock').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
}
onkeydown=e=>{
 if(e.key===' '||e.key.startsWith('Arrow'))e.preventDefault()
 if(!e.repeat)press(e.key.toLowerCase())
}
onkeyup=e=>keys.delete(e.key.toLowerCase())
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
$('smack').onpointerdown=()=>press(' ')
$('touch').oncontextmenu=e=>e.preventDefault()
reset()
let last=performance.now()
function frame(t){
 let elapsed=Math.min(.1,(t-last)/1000)
 last=t
 while(elapsed>0){
  const dt=Math.min(elapsed,1/120)
  step(dt)
  elapsed-=dt
 }
 render(t);requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
