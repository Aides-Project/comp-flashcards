function main(input, sdk) {
  const today = sdk.context.today
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) throw Error('Calendar day unavailable')
  return sdk.operations.read('list',{
    filter: {}, where:[{field:'nextDate',op:'lte',value:today}],sort:'nextDate',limit:25
  })
}
