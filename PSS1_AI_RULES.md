# Pasidea SimpleSystem 1.0 (PSS1) AI実装ルール

1. 基本理念：引くことで明確にし、触覚で記憶に残す。意味のない装飾・グラデーション・常時アニメーション・二重カード構造を禁止。
2. 優先順位：安全性 ＞ アクセシビリティ(WCAG 2.2 AA) ＞ 構造の明確さ ＞ 操作の容易さ ＞ 視覚的静けさと独自性。
3. 複雑性の上限：1画面1目的。Primaryボタンは1グループ原則1つ。ナビ・タブの選択肢は最大5個。強調手段は1要素最大2つまで。
4. トークン徹底：色・余白・角丸・Z-indexの直書き禁止。必ず `--pss-*` 変数を使う。画面の90%はニュートラル色で構成し、Accent色は操作・選択のみに使う。
5. 面と影：3段階の面（`bg` / `surface` / `surface-alt`）＋ `1px` 境界線で構造を作る。影（`--pss-shadow-float`）は Dialog / Popover / Toast のみに許可。
6. 独自触感（Tactile Morphing）：ボタン押下時は `scale(0.97)`＋角丸 `full→md` へ引き締める。タブ／チップは未選択 `8px` → 選択中 `full`、Choice Card は未選択 `14px` → 選択中 `24px` へ変形させる（`--pss-ease-tactile` 使用）。`prefers-reduced-motion` に完全対応。
7. 独自アイコン（Soft Duotone）：`24×24px` グリッド、線幅 `1.75px`、`round`、`currentColor` 固定、最大4要素。象徴的な閉領域1箇所のみ `.pss-ico-tone`（`opacity: 0.16`、選択時 `0.30`）で淡く塗る。
8. 空間・文字・状態：余白は「要素内 ＜ 要素間 ＜ セクション間」。長文幅最大 `680px`、基本左揃え、変化する数値は `.pss-tabular`。操作領域最小 `48×48px`・間隔 `8px` 以上。レイアウトシフト禁止。`:focus-visible` 必須。無効時 `opacity: 0.4`。
9. エッジケースと文言：`alert()` / `confirm()` / `prompt()` 禁止。ボタンは「動詞＋対象」。空状態は「現状説明＋次アクション1つ」。エラーは「原因＋解決策」を1行で明記。Switchは即時反映、Checkboxは保存確定。
