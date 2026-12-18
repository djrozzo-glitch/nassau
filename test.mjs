import {views,clear,move} from './walk.mjs'
import assert from 'node:assert/strict'
const q=[[400,608]],seen=new Set()
for(let i=0;i<q.length;i++){
 let [x,z]=q[i]
 for(let [a,b] of [[5,0],[-5,0],[0,5],[0,-5]]){
  let k=(x+a)*1000+z+b
  if(!seen.has(k)&&clear(x+a,z+b)){seen.add(k);q.push([x+a,z+b])}
 }
}
for(let [n,x,z] of views){
 console.log(n,clear(x,z),q.some(([a,b])=>Math.hypot(a-x,b-z)<6))
 assert(clear(x,z)&&q.some(([a,b])=>Math.hypot(a-x,b-z)<6))
}
let p={x:850,z:510};move(p,-500,0);assert(p.x>=757)
