function main(input, sdk) {
  const today = sdk.context.today
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) throw Error('Calendar day unavailable')
  const {items,total,revision,partial} = sdk.operations.read('list',{
    filter: {}, where:[{field:'nextDate',op:'lte',value:today}],sort:'nextDate',limit:25
  })
  // The shared queue never carries answers or document metadata. The View
  // uses its own read grant to reveal one answer at the observed revision.
  if (!Number.isSafeInteger(total) || total < items.length || items.length > 25 ||
      !Number.isSafeInteger(revision) || revision < 0 || typeof partial !== 'boolean')
    throw Error('Review queue unavailable')
  const questions = items.map(({id,version,question,nextDate}) => {
    if (typeof question !== 'string' || !question.trim() ||
        typeof nextDate !== 'string' || nextDate > today) throw Error('Review question unavailable')
    const result = {question,nextDate}
    if (id !== undefined && version !== undefined) Object.assign(result,{id,version})
    return result
  })
  return {items:questions,total,revision,partial:partial || total > questions.length}
}
