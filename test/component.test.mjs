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
const script = name => Function(load('connectors/scripts/'+name+'.js')+';return main')()
test('Due queue takes its day from the host and fails on a denied read',()=>{
  const main=script('due')
  const context={today:'2028-02-29'}
  const result=main({},{context,operations:{read(op,input){
    assert.equal(op,'list')
    assert.equal(input.where[0].value,context.today)
    assert.equal(input.where[0].op,'lte')
    assert.equal(input.limit,25)
    return {...sample.rows,total:2,partial:false}
  }}})
  assert.deepEqual(result,sample.due)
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

test('Selection saves only a new card, without recreating a source or requiring a document',()=>{
  const action=view.actions.find(a=>a.id==='selection-save')
  assert.equal(action.operation,'save')
  assert.deepEqual(action.input,{
    revision:'$data.rows.revision',
    records:[{id:'$new.id',question:'$state.selection-question',answer:'$state.selection-answer',interval:1,nextDate:'$state.selection-date'}]
  })
  const sheet=view.layout.find(c=>c.type==='sheet'&&c.children.some(child=>child.action===action.id))
  assert.deepEqual(sheet.children.filter(c=>c.required).map(c=>c.id),['selection-question','selection-answer','selection-date'])
  assert.equal(view.state.query,'')
  const save=connector.operations.find(o=>o.id===action.operation)
  assert.deepEqual(save.execution,{adapter:'storage',action:'commit',slot:'flashcards',collection:'flashcards'})
  assert.deepEqual(save.availability,['view','agent'])
  assert.deepEqual(save.effects,['create','update'])
})

test('Editing and grading preserve the exact metadata of both card types',()=>{
  const edit=script('previewedit')
  const grade=script('grade')
  const preview=view.actions.find(a=>a.id==='edit')
  assert.equal(preview.operation,'previewedit')
  assert.deepEqual(mutation('edit-save'),{revision:'$result.revision',records:'$result.edits'})
  assert.deepEqual(Object.keys(preview.input.records[0]),['id','version','question','answer','nextDate'])
  const {revision,items}=sample.rows
  for(const card of items) {
    const sdk={context:{today:'2028-02-29'},operations:{read(op,args){
      assert.equal(op,'list')
      assert.deepEqual(args.ids,[card.id])
      assert.equal(args.limit,1)
      return {revision,items:[card]}
    }}}
    const fields={id:card.id,version:card.version,question:'下一站？',answer:'北',nextDate:'2028-03-02'}
    const input={revision,records:[fields]}
    const output=edit(input,sdk)
    assert.deepEqual(output,{revision,edits:[{...card,...fields}]})
    assert.deepEqual(grade({id:card.id,version:card.version,grade:'good'},sdk),
      {revision,records:[{...card,interval:2,nextDate:'2028-03-02'}]})
    assert.throws(()=>edit({...input,revision:revision-1},sdk),/changed/)
    for(const change of [{version:0},{question:'  '},{answer:'\n'}]){
      assert.throws(()=>edit({revision,records:[{...fields,...change}]},sdk))
    }
  }
})

test('Lost access, offline and removed records cannot produce a save preview',()=>{
  const fields={id:'study',version:1,question:'Q',answer:'A',nextDate:'2028-02-29'}
  for(const read of [()=>{throw Error('Revoked')},()=>{throw Error('Offline')},()=>({revision:1,items:[]})]) {
    const sdk={context:{today:'2028-02-29'},operations:{read}}
    assert.throws(()=>script('previewedit')({revision:1,records:[fields]},sdk))
    assert.throws(()=>script('grade')({id:fields.id,version:1,grade:'good'},sdk))
    assert.throws(()=>script('prepare')({id:'new',question:'Q',version:1,document:'doc',location:'1',revision:1},sdk))
  }
})

test('Chat reuses the Flashcards View for one read-only summary and has no action',()=>{
  assert.equal(manifest.minAidesVersion,'0.8.6')
  assert.equal(manifest.views[0].id,'flashcards')
  assert.deepEqual(manifest.views[0].requires,['connector:flashcards'])
  assert.deepEqual(view.chat,[{mode:'summary',connector:'flashcards',operation:'due',
    layout:'list',fields:['total','items.question','items.nextDate']}])
  const due=connector.operations.find(o=>o.id==='due')
  assert.deepEqual(due.effects,['read'])
  assert.deepEqual(due.execution.reads,['list'])
  assert.deepEqual(due.availability,['widget','agent','view'])
  assert.deepEqual(connector.operations.find(o=>o.id==='grade').availability,['view'])
  const widget=JSON.parse(load(manifest.widgets[0].entry))
  assert.equal(widget.chat,undefined)
  assert.equal(widget.target,'flashcards')
  const rows=due.output.properties.items
  assert.equal(rows.maxItems,25)
  assert.equal(rows.items.additionalProperties,false)
  assert.deepEqual(Object.keys(rows.items.properties).sort(),['id','nextDate','question','version'])
  for (const lang of [en,zh]) {
    for (const key of ['connector.flashcards.name','field.total','field.question','field.nextDate','empty','due.empty','action.reveal'])
      assert.ok(lang[key]?.trim(),key)
  }
})

test('Queue excludes answer and source data, distinguishes totals from a partial page and handles no matches',()=>{
  const run=output=>script('due')({},{
    context:{today:'2028-02-29'},operations:{read:()=>output}
  })
  const empty={items:[],total:0,partial:false,revision:5}
  assert.deepEqual(run(empty),empty)
  const rows=Array.from({length:25},(_,index)=>({
    ...sample.rows.items[0], id:'card-'+index, question:'Question '+index,
    answer:'Hidden answer',internalNote:'Other data',nextDate:index===0?'2028-02-28':'2028-02-29'
  }))
  const result=run({...empty,items:rows,total:27,partial:true,unexpected:'Secret'})
  assert.deepEqual(result,{total:27,partial:true,revision:5,
    items:rows.map(({id,version,question,nextDate})=>({id,version,question,nextDate}))})
  const limited={question:'Selected fields only',nextDate:'2028-02-29'}
  assert.deepEqual(run({...empty,items:[limited],total:1}).items,[limited])
  for (const bad of [
    {items:rows,total:24},{items:[...rows,rows[0]],total:26},
    {items:[{...limited,question:undefined}],total:1},
    {items:[{...limited,nextDate:'2028-03-01'}],total:1},
    {total:undefined},{revision:undefined}
  ]) assert.throws(()=>run({...empty,...bad}),/unavailable/)
})

test('A due answer needs an explicit View read of the selected version at the same revision',()=>{
  const queue=view.layout.find(node=>node.type==='list' && node.source==='due')
  assert.deepEqual(queue.fields,['question','nextDate'])
  const reveal=view.actions.find(a=>a.id==='reveal')
  assert.equal(reveal.operation,'list')
  assert.deepEqual(reveal.input,{ids:['$row.id'],filter:{version:'$row.version'},
    revision:'$data.due.revision',limit:1})
  const controls=queue.children.filter(c=>c.action==='reveal')
  assert.deepEqual(controls.map(c=>c.type),['button','result'])
  assert.deepEqual(controls[1].fields,['answer'])
  assert.equal(mutation('grade').version,'$row.version')
  assert.deepEqual(mutation('grade-save'),{revision:'$result.revision',records:'$result.records'})
})

test('Failed due reads never return cached questions or silently retry',()=>{
  for (const reason of ['Expired','Revoked','Offline','Denied']) {
    let attempts=0
    const sdk={context:{today:'2028-02-29'},operations:{read(){
      attempts++
      throw Error(reason)
    }}}
    assert.throws(()=>script('due')({},sdk),{message:reason})
    assert.equal(attempts,1)
  }
})

test('Due widget previews localized questions and dates without changing the live queue',()=>{
  const widget=JSON.parse(load(manifest.widgets[0].entry))
  assert.equal(widget.size,'medium')
  assert.deepEqual(widget.dataSources,[{id:'due',operation:'due'}])
  assert.deepEqual(widget.layout[0].fields,['question','nextDate'])
  const {version,variants,sample}=widget.widgetPresentation
  assert.equal(version,1)
  assert.deepEqual(variants,{small:{maxRows:1},medium:{maxRows:3},large:{maxRows:6}})
  assert.equal(sample.rows.length,4)
  for(const locale of [en,zh]){
    const questions=new Set()
    for(const row of sample.rows){
      assert.deepEqual(Object.keys(row).sort(),['title','value'])
      for(const ref of Object.values(row)){
        assert.match(ref,/^@l10n:widget\.due\.sample\./)
        assert.ok(locale[ref.slice(6)]?.trim())
      }
      questions.add(locale[row.title.slice(6)])
    }
    assert.equal(questions.size,sample.rows.length)
    assert.deepEqual(sample.rows.map(row=>locale[row.value.slice(6)]),
      locale===en ? ['2 days ago','Yesterday','Today','Today'] : ['前天','昨天','今天','今天'])
  }
})
