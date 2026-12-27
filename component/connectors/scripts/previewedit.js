function main(input, sdk) {
  const {id, version, question, answer, nextDate} = input.records[0]
  if (!question.trim() || !answer.trim()) throw Error('Question and answer required')
  // Missing source fields must stay absent. Never request a document to edit a card.
  const {revision, items} = sdk.operations.read('list', {ids:[id], limit:1, revision:input.revision})
  const card = items[0]
  if (revision !== input.revision || items.length !== 1 || card.id !== id || card.version !== version)
    throw Error('Card changed')
  return {revision, edits:[{...card, question, answer, nextDate}]}
}
