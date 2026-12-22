function main(input, sdk) {
  const {revision,items} = sdk.operations.read('list',{ids:[input.id],limit:1})
  const card = items[0]
  if (!card || card.id !== input.id || card.version !== input.version) throw Error('Card changed')
  const factor = {again:0,good:2,easy:3}[input.grade]
  if (factor === undefined) throw Error('Grade unavailable')
  const interval = Math.max(1,Math.min(365,card.interval * factor))
  const calendar = new Date(sdk.context.today + 'T00:00:00Z')
  calendar.setUTCDate(calendar.getUTCDate()+interval)
  return {revision,records:[{...card,interval,nextDate:calendar.toISOString().slice(0,10)}]}
}
