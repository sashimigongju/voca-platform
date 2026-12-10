import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { normalizeName, resolveImportNames, validateImport, importDisplayName } from '../src/exam-import.js'
const load = name => JSON.parse(readFileSync(new URL('../src/data/'+name, import.meta.url)))
const format = value => /^\d+$/.test(String(value)) ? 'Day '+String(value).padStart(2,'0') : String(value).replace(/^day\s*(\d+)$/i,(_,n)=>'Day '+String(Number(n)).padStart(2,'0'))
const categories = rows => [...new Set(rows.filter(x=>String(x.english??'').trim()&&String(x.korean??'').trim()).map(x=>format(x.day??x.category)))]
const catalog = {
 onlyone:Object.entries(load('onlyoneVoca.json').days).filter(([,ws])=>ws.some(w=>String(w.word??w.english??'').trim()&&String(w.meaning??w.korean??'').trim())).map(([d])=>format(d)),
 neunglyul:categories([...load('neunglyul.json'),...load('neunglyulExtra.json')]),
 neunglyulBase:categories(load('neunglyul.base.json')),
 neunglyulLite:load('lite.json').days.filter(d=>d.words.some(w=>String(w.word??'').trim()&&String(w.meaning??'').trim())).map(d=>format(d.day)),
 priorityBeginner:Object.entries(load('beginner.json').days).filter(([,p])=>p.some(([w,m])=>String(w??'').trim()&&String(m??'').trim())).map(([d])=>format(d))
}
test('all 230 source categories resolve uniquely',()=>{
 assert.deepEqual(Object.values(catalog).map(x=>x.length),[40,68,63,35,24])
 for(const [id,names] of Object.entries(catalog)){
  const result=resolveImportNames(id,names,names.map(name=>({name})))
  assert.deepEqual(result.unknown,[])
  assert.deepEqual(result.names,names)
 }
})
test('range normalization, appendix alias and unknown values',()=>{
 const entries=catalog.neunglyulBase.map(name=>({name}))
 assert.equal(normalizeName('ＤＡＹ ００７'),'day7')
 assert.deepEqual(resolveImportNames('neunglyulBase',['DAY 7','접사에 따른 혼동어휘','ly,s가 붙은 혼동어휘'],entries).unknown,[])
 assert.deepEqual(resolveImportNames('neunglyulBase',['Day 999'],entries).unknown,['Day 999'])
 assert.deepEqual(resolveImportNames('onlyone',['Day 1'],[{name:'Day 01'},{name:'DAY1'}]).unknown,['Day 1'])
})
test('validate payload and preserve distinct schools',()=>{
 const item={name:'김예시',school:'가온중',bookId:'onlyone',examDate:'2026-12-10',names:['Day 01']}
 const payload={type:'ONLYONE_VOCA_DATA_V1',nonce:'test',students:[item]}
 assert.ok(validateImport(payload,catalog))
 for(const patch of [{examDate:'2026-02-30'},{bookId:'invalid'},{names:[]},{names:Array(81).fill('Day 1')},{name:' '}])assert.equal(validateImport({...payload,students:[{...item,...patch}]},catalog),false)
 assert.equal(importDisplayName(item,[item,{...item,school:'나래중'}]),'김예시 (가온중)')
 assert.equal(importDisplayName(item,[item]),'김예시')
})
