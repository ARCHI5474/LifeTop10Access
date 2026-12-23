# Pasidea Loom 1.0 (Gen-6) AI実装ルール

1. 優先順位：安全性・人間の主導権 ＞ アクセシビリティ ＞ 認知の静けさ ＞ 操作性 ＞ 連続性 ＞ 質感。
2. 4空間モデル：画面を Canvas（背景）/ Weave（主作業）/ Float（一時介入）/ Ambient（気配）の4層で設計する。z-index直書き禁止。
3. OKLCHカラー：色の直書き（Hex/RGB）禁止。必ず `--loom-*` トークンを使う。色だけで状態を伝えずテキスト・アイコン・線種を併用する。
4. 操作と部品：全操作部品は最小 `48×48px`・間隔 `8px` 以上。ボタンは `.loom-button` と `.loom-button-face` に分離する。`alert()`/`confirm()`/`prompt()` 禁止。
5. コンテナ駆動：画面幅だけでなく `@container` で部品自身の応答性を保つ。
6. AI共生（Co-Agency）：AIの未承認生成物は必ず `data-agency="drafting"`（破線＋承認ボタン）で実体と区別する。推論中は `thinking`、承認後は `settled`（1回のみ閃光して静止）。AI実行結果には原則「元に戻す（Undo）」を添える。
7. 質感と快適性：`linear()` 物理スプリングと View Transitions を活用し、`data-comfort="focus" | "quiet"` および `prefers-reduced-motion` を必ず尊重する。Luminaの同時稼働は最大2箇所まで。
8. 日本語UI：ボタンは「動詞＋対象」（例：「提案を採用」「下書きを削除」）。変化する数値は `.loom-tabular`。
