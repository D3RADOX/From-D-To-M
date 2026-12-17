export const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
export function move(p,dx,dy){
 p.x=clamp(p.x+dx,10,950)
 p.y=clamp(p.y+dy,100,220)
}
export function project(p,camera){
 const depth=(p.y-100)/120
 const scale=.8+.4*depth
 return {x:480+(p.x-camera)*3*scale,y:278+depth*198,scale}
}
export function target(g){
 const nearest=g.people.filter(p=>!p.out).sort((a,b)=>distance(a)-distance(b))[0]
 function distance(p){return Math.hypot(p.x-g.x,(p.y-g.y)*1.4)}
 if(nearest&&distance(nearest)<=32&&g.time>0)return nearest
}
export function displays(){
 return Array.from({length:6},(_,i)=>({x:80+i*160+(i%2?40:0),y:i%2?126:202,broken:false}))
}

// Sweep the landing path so fast launches cannot skip a gift stack.
function collision(g,p){
 const dx=Math.cos(p.launch)*p.flight,dy=Math.sin(p.launch)*p.flight
 return g.stacks?.find(s=>{
  const x=s.x-p.x,y=s.y-p.y
  const u=clamp((x*dx+y*dy)/(p.flight*p.flight),0,1)
  return !s.broken&&Math.hypot(x-u*dx,y-u*dy)<19
 })
}
export function hit(g){
 const nearest=target(g)
 if(!nearest)return
 g.combo=nearest.angry?Math.min(5,g.chain>0?g.combo+1:1):0
 g.chain=4
 const finisher=g.combo===3||g.combo===5
 nearest.launch=Math.atan2(nearest.y-g.y,nearest.x-g.x)
 nearest.flight=finisher?64:36
 const stack=nearest.angry&&collision(g,nearest)
 if(stack)stack.broken=true
 const points=nearest.angry?reward(nearest)*g.combo*(g.double>0?2:1)+(stack?150:0):-200
 g.score+=points
 g.alarm=3
 nearest.out=3
 return {nearest,points,stack,finisher}
}

export function tier(p){
 return Math.min(2,Math.floor(((p.age??0)+1e-8)/4))
}
export function reward(p){
 return [100,200,400][tier(p)]
}

export function shoppers(){
 return Array.from({length:12},(_,i)=>({
  id:i+1, home:40+i*80, x:40+i*80, y:[124,194,109,190,125,205][i%6],
  angry:[1,3,6,10].includes(i), age:({1:2,6:3,10:1})[i]??0,
  out:0,wait:.5
 }))
}

// Each customer browses a stretch of the promenade, crossing between lanes.
function walk(p,dt,random){
 p.walk=false
 if(p.wait>0){p.wait-=dt;return}
 if(!p.goal){
  p.goal={x:p.home+random()*56-28,y:p.y<160?182+random()*34:106+random()*32}
 }
 const dx=p.goal.x-p.x,dy=p.goal.y-p.y
 const distance=Math.hypot(dx,dy)
 const step=dt*(16+p.id%4*2+(p.angry?8*tier(p):0))
 const fraction=Math.min(1,step/distance)
 move(p,dx*fraction,dy*fraction)
 p.walk=true
 p.left=dx<0
 if(distance<=step){
  p.goal=null
  p.wait=p.angry?.15:1+random()
 }
}

export function updateShoppers(people,dt,random=Math.random){
 for(const p of people){
  if(p.out){
   p.out=Math.max(0,p.out-dt)
   if(p.out)continue
   p.cooldown=4
   p.angry=false
  }
  if(p.angry){
   p.age+=dt
   if(p.age>=12-1e-8){
    p.angry=false
    p.cooldown=4
   }
  }
  p.cooldown=Math.max(0,(p.cooldown||0)-dt)
  walk(p,dt,random,people)
 }
 // Prefer a new complaint away from existing bubbles.
 const active=people.filter(p=>p.angry)
 const pool=people.filter(p=>!p.angry&&!p.out&&!p.cooldown)
 while(active.length<4&&pool.length){
  const spaced=pool.filter(p=>active.every(q=>Math.abs(p.x-q.x)>80||Math.abs(p.y-q.y)>45))
  const choices=spaced.length?spaced:pool
  const p=choices[Math.floor(random()*choices.length)]
  p.age=0
  p.angry=true
  active.push(p)
  pool.splice(pool.indexOf(p),1)
 }
}

export function security(){
 return {
  alarm:0,ice:0,double:0,caught:0,
  guards:[{x:52,y:116,left:false},{x:865,y:200,left:true}],
  pickups:[
   {x:174,y:155,type:'ice',wait:0},{x:412,y:177,type:'double',wait:0},
   {x:590,y:130,type:'ice',wait:0},{x:784,y:210,type:'double',wait:0}
  ]
 }
}

export function patrol(g,dt){
 const distance=p=>Math.hypot(p.x-g.x,p.y-g.y)
 for(const key of ['alarm','ice','double','caught'])g[key]=Math.max(0,g[key]-dt)
 for(const p of g.pickups){
  p.wait=Math.max(0,p.wait-dt)
  if(!p.wait&&distance(p)<17){
   g[p.type]=6
   p.wait=18
  }
 }
 if(g.ice)return
 for(const guard of g.guards){
  guard.chasing=g.alarm>0&&distance(guard)<175
  if(!guard.chasing){
   if(guard.x<=30||guard.x>=930)guard.left=guard.x>=930
   move(guard,(guard.left?-1:1)*37*dt,0)
   continue
  }
  guard.left=guard.x>g.x
  const angle=Math.atan2(g.y-guard.y,g.x-guard.x)
  move(guard,77*dt*Math.cos(angle),77*dt*Math.sin(angle))
  if(distance(guard)<18&&!g.dash&&!g.caught){
   g.score-=100
   g.combo=g.chain=g.alarm=0
   g.caught=2
   for(const officer of g.guards)officer.chasing=false
   return
  }
 }
}
