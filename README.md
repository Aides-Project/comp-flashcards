# Flashcards

## Overview

Flashcards helps you study passages from a document collection in Aides.
Write a question, check the quoted answer, then schedule the next review
based on how well you remembered it.

## Features

- Review the exact excerpt, source and location before saving a card.
- Expand a due question and choose **Show answer**. Edit the question, answer or next
  review date in the card table.
- Choose **Edit widgets** to preview **Due today or overdue** with sample
  questions and review dates. Small shows one question, medium (the default)
  up to three and large up to six. Open Flashcards to review the queue.
- For reminders,
  enable the due rule separately in Aides and choose a local time, time zone
  and destination. An empty queue needs no notification.
- Ask “What should I review today?” in chat to see the total due and up to
  25 questions with review dates. Open Flashcards to check an answer or
  rate your recall. The count includes overdue cards.
- Use the native view and widget in English or Simplified Chinese.

## Getting started

1. Install Flashcards from the signed official catalog in Aides. Add it to an
   Area and select a dedicated card dataset.
2. Choose a source collection and grant access to the passages you want to study.
3. Open Flashcards, use **Search passages** and expand the matching excerpt.
   Enter a question and choose **Preview card**.
4. Check the quotation and source, choose **Save reviewed card** and approve
   the write. A new passage card is due today.
5. Try answering before choosing **Show answer**. Rate your recall, select
   **Preview schedule**, check the next review date and save.

## Examples

Suppose your notes contain “A leap year has 366 days.” Search for “leap year”
and enter “How many days are in a leap year?” Check that the answer quotes
the right sentence before saving it.

If a card's current interval is two days, **Again** schedules it for tomorrow,
**Good** doubles the interval to four days and **Easy** triples it to six.
The interval is capped at 365 days.

## Requirements

This development build requires Aides 0.8.6 or later. A source collection is only
needed to quote passages. No external service or separate account is required.

## Permissions

- Grant `list` to read cards and `save` to create or update them. Scheduling
  uses `grade` and `list` to preview a change before saving. The widget uses
  `due` and `list`. Grant `delete` only if you want to remove individual cards.
- To quote a passage, grant list, read, search and reference access separately
  for the source collection. The `search`, `prepare` and `passage` operations
  locate and verify the excerpt. A saved card keeps a copy of the text.
  Its versioned reference grants no ongoing access to the document.
- A chat summary needs an authorized Agent read of `due` and its `list` dependency.
  Only questions, dates and the total appear on the card. Opening Flashcards
  needs a View bound to the same connector. **Show answer** reads the selected
  card under that View grant and checks the card version and dataset revision.
  The same connector may also allow direct Agent calls to `list`. Those
  calls can include answers and source information. Review the dataset
  fields before granting access.
- Removing Flashcards leaves the dataset in your workspace.

Reload and compare changes after a conflict. If the host disconnects or a
grant expires, reconnect to the same workspace, verify the binding and check
the receipt before retrying.

## Development

### Unreleased

This checkout targets Aides 0.8.6 or later, schema 1 and presentation 4.
Chat requires the host capability `chatSummary:1`. The widget uses
`widgetPresentation:1`. Its preview works offline without reading the deck.
With an eligible destination, select text in an Aides view and choose
**Add to Flashcards**, or use **New flashcard** in Flashcards. Check the
destination, question, answer and first review date before approving.
These paths use `list` and `save` without document access. They store the
reviewed fields, a fresh card ID and an initial one-day interval. Selecting
a dictionary term or translation creates no link between components.

For edits, use `previewedit` and `list` before `save`. Read the current list
revision and card version before changing a record. Previewing an edit
preserves the source fields and review interval.

Back up any version 1 dataset separately. Review the migration preview and
confirm the upgrade to dataset version 2 in Aides. Only the four source
fields become optional. Existing IDs, values, record versions and document
references stay intact. Recheck bindings and permissions after migration.
The previous component cannot use a version 2 dataset. To roll back, keep
the upgraded dataset and reconnect a separate version 1 backup to a
compatible component.

### 中文使用说明

已上架的 1.0.0 需要单独授权来源集合。检索资料段落，展开匹配的原文，输入问题并预览卡片。核对答案与出处后保存。复习时展开问题查看答案，选择掌握程度，预览并确认下次复习日期。

当前开发版需要 Aides 0.8.6 或更高版本。授权到期查询及其卡集读取后，可在聊天中问「今天要复习什么？」。摘要显示待复习总数和最多 25 道题的题目与日期，包含逾期卡片。进入同一绑定的复习卡页面，展开问题并点击「查看答案」。页面会按授权读取单条记录并核对版本与卡集修订。评分和保存仍在页面内完成。同一连接也可能允许 Agent 直接读取卡集，访问答案和资料出处。授权前请核对可读字段。

在「编辑小组件」中预览「今日或逾期」，示例问题和复习日期无需联网，也不会读取卡集。小号显示一道题，中号默认最多显示三道题，大号最多显示六道题。打开复习卡即可开始复习。

此版本还支持选中文字后选择「添加到复习卡」，或在复习卡页面选择「新建复习卡」。核对目标卡集、问题、答案与日期后再保存。这两种方式都无需授权资料库。编辑已有卡片时，先预览修改再保存，原有来源与复习间隔会保留。

升级前请保留旧卡集的独立备份。预览并确认升级至第 2 版卡集后，重新核查绑定与权限。四个来源字段改为可选，原卡内容与记录版本保持不变。旧组件无法管理新版卡集。若需回退，请保留新版卡集，另将旧版备份绑定到兼容组件。遇到断线或授权失效时，先检查原工作区的回执和卡集，避免重复保存。

### Reproduce the checks

Use Node.js 24.12 or later. The [workflow pin](.github/workflows/check.yml)
applies to the previous package format. Until the shared tools are updated,
use a local checkout supporting `connectors/` and `widgetPresentation:1` at `.aides-tools` and skip
the first two commands below. Run the checks from the repository root.

~~~sh
git clone https://github.com/Aides-Project/components.git .aides-tools
git -C .aides-tools checkout --detach "$(awk -F@ '/uses: Aides-Project/{print $2}' .github/workflows/check.yml)"
node .aides-tools/cli/index.mts inspect
node .aides-tools/cli/index.mts validate
node .aides-tools/cli/index.mts locales
node .aides-tools/cli/index.mts test component test/fixtures/contracts.json
node .aides-tools/cli/index.mts test
node --test test/*.test.mjs
node .aides-tools/cli/index.mts package
node .aides-tools/cli/index.mts verify dist/flashcards-1.2.0.zip dist/flashcards-1.2.0.zip.sha256
~~~

Set `AIDES_DESKTOP` to an isolated debug build for previews. Repeat the
preview with `zh-Hans` and the empty, denied and error states. Set
`AIDES_DEBUG_SERVER` to the absolute path of a disposable debug AidesServer
executable. Use only synthetic records.

~~~sh
node .aides-tools/cli/index.mts preview component views/flashcards.json normal test/preview.json en
node .aides-tools/cli/index.mts preview component widgets/due.json normal - en --size medium
node .aides-tools/cli/isolated.mts dist/flashcards-1.2.0.zip test/host.json
node .aides-tools/cli/isolated.mts dist/flashcards-1.2.0.zip test/host-due.json
~~~

The [isolated developer flow](https://github.com/Aides-Project/components/blob/fb38dca1f923a86fb6eb452a2a873de701b58a26/docs/development.md#reproduce-an-isolated-installation)
checks installation, view binding, list access and data retention after
removal. Pass a previously verified ZIP as the optional third argument for
an upgrade check. Rehearse the dataset migration separately with existing
sample records. Production installations use the signed official catalog
exclusively. GitHub Releases provide version notes for subscribers.

## Contributing

Follow the [contribution guide](CONTRIBUTING.md), [development checklist](AGENTS.md)
and [public specification](https://github.com/Aides-Project/components/tree/fb38dca1f923a86fb6eb452a2a873de701b58a26/specifications/v1).
Include a synthetic regression case, document permission or migration changes
and update the [changelog](CHANGELOG.md).

## License

[MIT](LICENSE). Retain the copyright and permission notice in copies.
