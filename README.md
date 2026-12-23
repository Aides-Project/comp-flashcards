# Flashcards

Select text in an Aides view and choose **Add to Flashcards** when an eligible destination is available. Review the question, answer, first review date and target collection before approving the write. You can also choose **New flashcard** in the Flashcards view. These cards need no document access. Only the reviewed question, answer, review date, interval and a fresh card ID are saved. A dictionary term or selected translation does not connect the two components.

To quote a document, grant separate list, read, search and reference access to a source collection. Search for a passage, expand the exact match, enter a question and preview the quoted answer. After approval the excerpt belongs to the card dataset. The versioned source pointer grants no continuing access.

Expand a question to reveal the answer. Again resets the interval to one day. Good doubles it and Easy triples it, capped at 365 days. Review the resulting date before saving. The widget shows up to 25 due questions. Enable the due rule separately in Aides and choose its local time, zone and destination. Empty queues need no notification.

## Access and upgrades

Flashcards 1.1 requires Aides 0.8.1 or later, schema 1 and presentation 4. Production installations use the signed official catalog. Select a dedicated dataset in one Area and grant only the operations you need. Reading and creating use list and save. Editing uses previewedit, list and save. Reviews use grade and list before save. Due questions use due and list. Deletion requires delete. Agent access needs a separate grant.

Before upgrading a version 1 collection, keep an independent backup. Review the migration preview and confirm the change to dataset version 2 in Aides. Only the four source fields become optional. Existing card IDs, values, record versions and document references remain unchanged. After migration, recheck bindings and permissions. The previous component cannot manage a version 2 collection. To roll back, keep the version 2 dataset and reconnect a separate version 1 backup to the compatible component. The workspace retains the dataset on removal.

Read the current list revision and card version before changing a row. On conflict, reload and review the differences. If the host goes offline or a grant expires, reconnect to the original workspace, verify its binding and check the receipt before another attempt.

## 中文使用说明

在 Aides 中选中文字后，选择添加到复习卡，确认目标卡集、问题、答案与日期。也可以在复习卡页面选择「新建复习卡」。这两种方式都无需授权资料库。若要从原文摘录制卡，请单独授权来源集合并核对段落。编辑已有卡片时，先预览修改再保存，原有来源与复习间隔会保留。

更新前请保留旧卡集的独立备份。预览并确认升级至第 2 版卡集后，重新核查绑定与权限。四个资料来源字段改为可选，原卡内容与记录版本保持不变。旧组件无法管理新版卡集。若需回退，请保留新版卡集，另将旧版备份绑定到兼容组件。遇到断线或授权失效时，先检查原工作区的回执和卡集，避免重复保存。

## Test offline

With Node 24.12+ and the reviewed components tools checkout under .aides-tools, run

~~~sh
node .aides-tools/cli/index.mts inspect
node .aides-tools/cli/index.mts validate
node .aides-tools/cli/index.mts test component test/fixtures/contracts.json
node --test test/*.test.mjs
node .aides-tools/cli/index.mts package
node .aides-tools/cli/index.mts verify dist/flashcards-1.1.0.zip dist/flashcards-1.1.0.zip.sha256
node .aides-tools/cli/index.mts preview component views/flashcards.json normal test/preview.json en
~~~

Set AIDES_DESKTOP to an isolated debug build for previews. Repeat with zh-Hans and the empty, denied and error states. Test only synthetic records in a disposable workspace. Both reusable workflows must pin the same reviewed upstream commit supporting presentation 4 before release. See [the public specification](https://github.com/Aides-Project/components/tree/main/specifications/v1).


## Reproduce the development checks

~~~sh
git clone https://github.com/Aides-Project/components.git .aides-tools
git -C .aides-tools checkout --detach "$(awk -F@ '/uses: Aides-Project/{print $2}' .github/workflows/check.yml)"
node .aides-tools/cli/index.mts validate
node .aides-tools/cli/index.mts locales
node .aides-tools/cli/index.mts test
node --test test/*.test.mjs
node .aides-tools/cli/index.mts package
node .aides-tools/cli/index.mts verify dist/*.zip dist/*.sha256
~~~

Use a disposable debug AidesServer and the [isolated developer flow](https://github.com/Aides-Project/components/blob/1148f26b28a698cbe842ac3bab62f0c66e4125aa/docs/development.md#reproduce-an-isolated-installation) for ZIP checks. Production uses only the official signed catalog.

Set AIDES_DEBUG_SERVER to the absolute debug executable path. To exercise an isolated installation, bind the Flashcards view, read the list and verify dataset retention after removal, run the command below. An optional third argument points to a previously verified ZIP for a package upgrade check. A separate migration rehearsal with existing records is still needed.

~~~sh
node .aides-tools/cli/isolated.mts dist/flashcards-1.1.0.zip test/host.json
~~~
