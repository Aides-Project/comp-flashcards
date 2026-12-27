# Changelog

## Unreleased

- Preview the due queue in three sizes with sample questions and review dates in English or Simplified Chinese. The preview never reads your cards.
- 「今日或逾期」小组件支持三种尺寸，可用中英文示例题目与复习日期预览，无需读取卡集。
- The connector and its four scripts now use the `connectors/` directory. This build requires Aides 0.8.6 or later.

## 1.2.0

### Added

- See the number of cards due and up to 25 questions with review dates in chat. Open Flashcards to review them.
- Create cards from selected text or the new card form without granting access to documents.
- Preview edits against the current card version and dataset revision before saving.

### Changed

- The due queue omits answers and document details. Use **Show answer** in Flashcards to read one answer after the current card version and dataset revision are checked.

### Upgrade

- This version requires Aides 0.8.3 or later.
- Back up your card dataset and confirm the upgrade to dataset version 2. Source fields become optional. Existing cards keep their source information and review schedule.
- Recheck bindings and permissions after the upgrade. Keep the version 1 backup if you need to return to the previous component.

## 1.0.0

### Added

- Create flashcards from passages in a selected document collection and review due questions in the native view and widget.
- Use English or Simplified Chinese, select records within the granted scope and save changes against the current record version.
