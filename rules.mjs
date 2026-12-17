export const shelves=[24,144,264,384]
export function move(p,dx,dy){
 for(const [x,y] of [[dx,0],[0,dy]]){
  const a=p.x+x,b=p.y+y
  if(a>=10&&a<=470&&b>=65&&b<=250&&
   !shelves.some(s=>a>s-9&&a<s+81&&b>104&&b<189)){
    p.x=a;p.y=b
  }
 }
}
export function target(g){
 const nearest=g.people.filter(p=>!p.out).sort((a,b)=>distance(a)-distance(b))[0]
 function distance(p){return Math.hypot(p.x-g.x,p.y-g.y)}
 if(nearest&&distance(nearest)<=32&&g.time>0)return nearest
}
export function hit(g){
 const nearest=target(g)
 if(!nearest)return
 g.combo=nearest.angry?Math.min(5,g.chain>0?g.combo+1:1):0
 g.chain=4
 const points=nearest.angry?reward(nearest)*g.combo:-200
 g.score+=points
 nearest.out=3
 return {nearest,points}
}

export function tier(p){
 return Math.min(2,Math.floor(((p.age??0)+1e-8)/4))
}
export function reward(p){
 return [100,200,400][tier(p)]
}

export function shoppers(){
 return Array.from({length:12},(_,i)=>({
  id:i+1,x:40+i%6*80,y:i<6?76:220,
  angry:[0,4,6,9].includes(i), age:({0:3,4:2,6:1})[i]??0,
  out:0,wait:0
 }))
}

// Move horizontally between shelf ends, then cross through a free aisle.
function walk(p,dt,random,people){
 p.walk=false
 if(p.wait>0){p.wait-=dt;return}
 if(!p.goal){
  if(p.cross){
   p.goal={x:p.x,y:p.y===76?220:76}
  }else{
   // Opposite directions use different sides of each aisle.
   const lanes=[120,240,360].filter(x=>Math.abs(x-p.x)>15)
   const load=x=>people.filter(q=>q.goal&&Math.abs(q.goal.x-x)<15).length
   const min=Math.min(...lanes.map(load))
   const open=lanes.filter(x=>load(x)===min)
   const lane=open[Math.floor(random()*open.length)]
   p.goal={x:lane+(p.y===76?-10:10),y:p.y}
  }
  p.cross=!p.cross
 }
 const speed=(16+p.id%4*2)+(p.angry?8*tier(p):0)
 const step=speed*dt
 const dx=p.goal.x-p.x,dy=p.goal.y-p.y
 const limit=d=>Math.max(-step,Math.min(step,d))
 move(p,limit(dx),limit(dy))
 p.walk=true
 if(p.x===p.goal.x&&p.y===p.goal.y){
  p.goal=null
  p.wait=p.angry?0.15:1+random()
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
