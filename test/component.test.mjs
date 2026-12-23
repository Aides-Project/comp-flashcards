import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import manifest from '../component/component.json' with {type:'json'}
import en from '../component/locales/en.json' with {type:'json'}
import zh from '../component/locales/zh-Hans.json' with {type:'json'}
import sample from './preview.json' with {type:'json'}

const load = path => readFileSync(new URL('../component/'+path,import.meta.url),'utf8')
const connector = JSON.parse(load(manifest.connectors[0].entry))
const view = JSON.parse(load(manifest.views[0].entry))
const mutation = name => view.actions.find(op=>op.id===name).input

test('Both locales cover the native page and its controls',()=>{
  assert.equal(view.presentationVersion,4)
  assert.deepEqual(Object.keys(en).sort(),Object.keys(zh).sort())
  for (const [,key] of JSON.stringify(view).matchAll(/@l10n:([.a-zA-Z0-9_-]+)/g)) assert.ok(en[key] && zh[key])
})
test('Only user actions change records and preserve observed versions',()=>{
  assert.equal(mutation('edit').revision,'$data.rows.revision')
  assert.equal(mutation('edit').records[0].version,'$row.version')
  assert.equal(mutation('delete').version,'$row.version')
  for (const ref of view.dataSources) assert.deepEqual(connector.operations.find(op=>op.id===ref.operation).effects,['read'])
})
const script = name => Function(load('connector/scripts/'+name+'.js')+';return main')()
test('Due queue takes its day from the host and fails on a denied read',()=>{
  const main=script('due')
  const context={today:'2028-02-29'}
  const result=main({},{context,operations:{read(op,input){
    assert.equal(op,'list')
    assert.equal(input.where[0].value,context.today)
    assert.equal(input.where[0].op,'lte')
    assert.equal(input.limit,25)
    return sample.rows
  }}})
  assert.equal(result.items.length,1)
  assert.throws(()=>main({},{context,operations:{read(){throw Error('Denied')}}}),/Denied/)
})
test('Preparing the card requires the exact source version and paragraph',()=>{
  const main=script('prepare')
  const input={question:'Q',document:'doc',location:'section',version:2,revision:8,id:'card'}
  const row={id:'doc',version:2,location:'section',name:'Course',text:'A'}
  const sdk={context:{today:'2028-02-29'},operations:{read:()=>({items:[row]})}}
  assert.equal(main(input,sdk).records[0].answer,'A')
  for(const change of [{version:3},{document:'other'},{location:'other'}]) assert.throws(()=>main({...input,...change},sdk))
})
test('Review uses civil days, caps the interval and rejects stale cards',()=>{
  const grade = script('grade')
  const row={...sample.rows.items[0],interval:2}
  const sdk={context:{today:'2028-02-29'},operations:{read:()=>({items:[row],revision:7})}}
  const run=(grade,version=1)=>scriptGrade({grade,id:row.id,version},sdk).records[0]
  const scriptGrade=grade
  assert.equal(run('again').nextDate,'2028-03-01')
  assert.equal(run('good').nextDate,'2028-03-04')
  assert.equal(run('easy').nextDate,'2028-03-06')
  assert.throws(()=>run('easy',0))
  row.interval=200
  assert.equal(run('easy').interval,365)
  assert.equal(connector.notices[0].dateField,'nextDate')
})

test('The migration changes only the four source requirements and keeps unique card ids',()=>{
  const [dataset] = connector.datasets
  const [cards] = dataset.collections
  const optional = ['document','versionOfDocument','location','sourceName']
  const required = ['id','question','answer','nextDate','interval']
  assert.equal(dataset.version,2)
  assert.deepEqual(dataset.migration,{from:1,changes:[{collection:cards.id,optional}]})
  assert.deepEqual(cards.schema.required,required)
  assert.deepEqual(cards.unique,['id'])
  assert.deepEqual(Object.keys(cards.schema.properties).sort(),[...required,...optional].sort())
  const save = connector.operations.find(op=>op.id==='save')
  assert.deepEqual(save.input.required,['records','revision'])
  const {items,maxItems} = save.input.properties.records
  assert.equal(maxItems,1)
  assert.deepEqual(items.required,required)
  assert.deepEqual(items.properties,{...cards.schema.properties,version:items.properties.version})
  assert.equal(items.properties.version.type,'integer')
  assert.equal(items.additionalProperties,false)
  assert.equal(cards.schema.additionalProperties,false)
})
