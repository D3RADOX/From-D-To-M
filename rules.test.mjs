import test from 'node:test'
import assert from 'node:assert/strict'
import {move,hit} from './rules.mjs'
const round=()=>({x:10,y:100,score:0,time:90,people:[{x:42,y:100,angry:true}]})
test('wall and lane collision allow sliding',()=>{
 const g=round()
 move(g,-1,0);assert.equal(g.x,10)
 move(g,6,-6);assert.deepEqual([g.x,g.y],[16,100])
})
test('reach, single hit and closing time',()=>{
 const g=round()
 g.people[0].x++
 assert.equal(hit(g),undefined)
 g.x++
 assert.equal(hit(g).points,100)
 assert.equal(hit(g),undefined)
 g.people[0].out=0;g.time=0
 assert.equal(hit(g),undefined)
})
test('combo caps and expires',()=>{
 const g=round()
 for(const n of [1,2,3,4,5,5]){
  g.people[0].out=0
  assert.equal(hit(g).points,n*100)
 }
 g.people[0].out=0;g.chain=0
 assert.equal(hit(g).points,100)
})
test('closest shopper takes the hit and a mistake resets combo',()=>{
 const g=round()
 g.people.push({x:12,y:100})
 assert.equal(hit(g).points,-200)
 assert.equal(hit(g).points,100)
 assert.equal(g.score,-100)
})

import {shoppers,updateShoppers,reward,target} from './rules.mjs'

test('four seconds per tier, then the complaint passes to a different shopper',()=>{
 const people=shoppers(), p=people[3]
 const advance=n=>{for(let i=0;i<n;i++)updateShoppers(people,0.1,()=>0.5)}
 advance(39)
 assert.equal(reward(p),100)
 advance(1)
 assert.equal(reward(p),200)
 advance(40)
 assert.equal(reward(p),400)
 advance(40)
 assert.equal(p.angry,false)
 assert.equal(people.filter(q=>q.angry).length,4)
})
test('late complaint multiplies, then the shopper returns calm',()=>{
 const g=round()
 g.people=shoppers()
 const p=g.people[3]
 Object.assign(g,{x:p.x,y:p.y,combo:2,chain:2})
 p.age=9
 assert.equal(target(g),p)
 assert.equal(hit(g).points,1200)
 for(let i=0;i<31;i++)updateShoppers(g.people,.1,()=>.5)
 assert.equal(p.out,0)
 assert.equal(p.angry,false)
})
test('each shopper crosses the shop on player-accessible tiles',()=>{
 const people=shoppers()
 const shadows=people.map(({x,y})=>({x,y}))
 const crossed=new Set(), start=people.map(p=>p.y)
 for(let i=0;i<900;i++){
  updateShoppers(people,.1,()=>.4)
  people.forEach((p,j)=>{
   const s=shadows[j]
   const dx=p.x-s.x,dy=p.y-s.y
   assert.ok(Math.hypot(dx,dy)<=3.81)
   move(s,dx,dy)
   assert.equal(s.x,p.x)
   assert.equal(s.y,p.y)
   if((p.y-160)*(start[j]-160)<0)crossed.add(j)
  })
 }
 assert.equal(crossed.size,12)
})

import {project} from './rules.mjs'

test('lane separation limits strikes even at the same horizontal position',()=>{
 const g=round()
 Object.assign(g.people[0],{x:10,y:123})
 assert.equal(target(g),undefined)
 g.people[0].y=122
 assert.equal(target(g),g.people[0])
})
test('perspective grows toward the camera and the player fits at both ends',()=>{
 for(const [x,camera] of [[10,120],[950,840]]){
  const near=project({x,y:220},camera)
  const far=project({x,y:100},camera)
  assert.ok(near.scale>far.scale&&near.y>far.y)
  assert.ok(near.x>=60&&near.x<=900)
 }
})

import {displays} from './rules.mjs'
test('gift bonus only once per stack and never on a quiet shopper',()=>{
 const g=round()
 g.stacks=displays()
 const p=g.people[0]
 Object.assign(g,{x:24,y:202})
 Object.assign(p,{x:52,y:202,angry:false})
 assert.equal(hit(g).points,-200)
 assert.equal(g.stacks[0].broken,false)
 Object.assign(p,{out:0,angry:true})
 assert.equal(hit(g).points,250)
 assert.equal(g.stacks[0].broken,true)
 p.out=0
 assert.equal(hit(g).points,200)
 assert.equal(displays()[0].broken,false)
})
test('third hit reaches a distant stack, expired chain cannot',()=>{
 for(const chain of [0,2]){
  const g=round()
  Object.assign(g,{combo:2,chain,stacks:displays(),y:202})
  Object.assign(g.people[0],{x:20,y:202})
  const result=hit(g)
  assert.equal(result.finisher,chain>0)
  assert.equal(result.points,chain?450:100)
 }
})

import {security,patrol} from './rules.mjs'
test('only alert guards catch, dash protects and a catch resets the combo once',()=>{
 const g={...round(),...security(),combo:3,chain:2}
 Object.assign(g.guards[0],{x:g.x,y:g.y})
 patrol(g,.01)
 assert.equal(g.score,0)
 g.alarm=3;g.dash=.1
 patrol(g,.01)
 assert.equal(g.score,0)
 g.dash=0
 patrol(g,.01)
 assert.equal(g.combo,0)
 assert.equal(g.score,-100)
 g.alarm=3
 patrol(g,.01)
 assert.equal(g.score,-100)
})
test('ice stops pursuit and cannot be collected again until respawn',()=>{
 const g={...round(),...security(),alarm:3}
 g.x=g.pickups[0].x;g.y=g.pickups[0].y
 const x=g.guards[0].x
 patrol(g,.01)
 patrol(g,1)
 assert.equal(g.guards[0].x,x)
 assert.equal(g.ice,5)
 patrol(g,6)
 assert.equal(g.ice,0)
 patrol(g,12)
 assert.equal(g.ice,6)
})
test('double points expire and never double penalties',()=>{
 const g={...round(),...security()}
 g.x=g.pickups[1].x;g.y=g.pickups[1].y
 patrol(g,.01)
 const p=g.people[0]
 Object.assign(p,{x:g.x,y:g.y})
 assert.equal(hit(g).points,200)
 assert.equal(g.alarm,3)
 p.out=0;p.angry=false
 assert.equal(hit(g).points,-200)
 patrol(g,7)
 assert.equal(g.double,0)
})
