function main(input, sdk) {
  const {document,version,location,question,id,revision} = input
  const rows = sdk.operations.read('passage',{document,version,location}).items
  const part = rows[0]
  if (rows.length !== 1 || part.id !== document || part.version !== version ||
      part.location !== location || !part.text.trim() || !question.trim()) throw Error('Source changed')
  const record = {id,question,answer:part.text,sourceName:part.name,document,
    versionOfDocument:version,location,interval:1,nextDate:sdk.context.today}
  return {records:[record],revision}
}
