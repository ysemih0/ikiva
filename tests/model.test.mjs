import test from 'node:test'
import assert from 'node:assert/strict'
import {match,profile,age} from '../core/model.mjs'
import {big,blank,sections} from '../core/tr.mjs'
const person=()=>structuredClone({...blank,birth:'1999-01-01'})
test('IPIP 24 ters, tam puan, eksik',()=>{
let a=person()
assert.equal(big.filter(b=>b.reverse).length,24)
big.forEach((b,i)=>a.answers['0-'+i]={x:b.reverse?1:5})
assert.deepEqual(profile(a).scores,[5,5,5,5,5])
delete a.answers['0-0'];assert.equal(profile(a).scores[0],null)
})
test('yaş sınırı ve karşılıklı koşullar',()=>{
assert.equal(age('2008-12-14',new Date('2026-12-13')),17)
let a=person(),b=person()
assert.equal(match(a,b).score,null)
a.min=50;assert.equal(match(b,a),null)
a.ageWeight=1;assert.ok(match(b,a))
a.answers['2-1']={want:1,w:3};assert.equal(match(a,b),null)
b.answers['2-1']={x:1};assert.ok(match(b,a))
})
test('500 sentetik çift, simetri ve aralık',()=>{
let seed=17,r=()=>1+((seed=seed*16807%2147483647)%5)
for(let i=0;i<500;i++){
let a=person(),b=person()
for(let p of [a,b])for(let g of [1,3,4,5])sections[g].forEach((_,k)=>{if(r()>1)p.answers[g+'-'+k]={x:r(),want:r(),tol:r()%3,w:r()%3}})
let x=match(a,b),y=match(b,a)
assert.equal(x.score,y.score);assert.deepEqual(x.directions,y.directions?.reverse()??null)
for(let n of [x.score,x.coverage,...x.parts.map(t=>t.score)])assert.ok(n==null||n>=0&&n<=100)
}
})
