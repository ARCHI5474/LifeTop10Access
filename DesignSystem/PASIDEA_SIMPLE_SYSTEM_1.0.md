# Pasidea SimpleSystem 1.0（PSS1）内部技術仕様書

* **バージョン**: 1.0.0（Pasidea DesignSystem 5.0 からの設計思想刷新）
* **適用範囲**: PasideaSpace 公式Webサイト、LifeTop、Kinlove AI、GameBox Fumi、管理・設定画面、PWA、実験的プロダクトを含む全プロダクト
* **基本理念**: **「引くことで明確にし、触覚で記憶に残す（Clarity by Reduction, Identity by Touch）」**
* **目的**: 視覚的なノイズ・過剰な装飾・曖昧な選択肢を徹底的に排除した「迷わないシンプルUI」を土台としつつ、**Pasidea固有の「触感（角丸モーフィング＋微細な弾性）」と「ソフト・デュオトーン独自アイコン」**を厳密に定義することで、人間・AIのどちらが実装しても高い再現性と独自性を両立させる。

---

## 第1部：シンプルさを維持するための判断基準と制約

### 1.1 設計判断の優先順位
1. **安全性と正確性**: 誤操作・二重送信・データ消失の防止。破壊的操作に対する明確な確認手順。
2. **アクセシビリティ**: WCAG 2.2 AA準拠、キーボード完結、フォーカス可視化、省モーション対応。
3. **構造の明確さ**: 「今どこにいるか」「何ができるか」「次に何をすべきか」が1秒以内に分かること。
4. **操作の容易さ**: 最小 `48×48px` の操作領域、部品間 `8px` 以上の余白、レイアウトシフトの禁止。
5. **視覚的静けさと独自性**: 装飾の排除、色数と階層の制限。規定された「触感」と「独自アイコン」のみで個性を表現。

### 1.2 複雑化を防ぐ4つの上限ルール（複雑性バジェット）
* **`PSS1-CON-001` [MUST] 1画面1目的の原則**: 主アクションボタン（Primary）は1画面または1操作グループにつき原則1つまで。
* **`PSS1-CON-002` [MUST] 同時提示する選択肢の上限**: ナビゲーション項目やタブ、セグメントの選択肢は最大5個まで。6個以上になる場合は階層化または検索・フィルタへ逃がす。
* **`PSS1-CON-003` [MUST] 視覚的強調の制限**: 強調手段は1要素につき最大2つまでに抑える。
* **`PSS1-CON-004` [MUST NOT] 意味のない装飾の禁止**: 意味を持たないグラデーション、常時動き続ける流光・呼吸アニメーション、装飾目的だけのドロップシャドウは使用禁止。

---

## 第2部：視覚設計システム（色・面・タイポグラフィ・空間）

### 2.1 Surface（面）と境界線（3段階）
* **Canvas (`--pss-bg`)**: `#F8F9FB` (Light) / `#111317` (Dark)
* **Surface (`--pss-surface`)**: `#FFFFFF` (Light) / `#191C22` (Dark)
* **Subtle (`--pss-surface-alt`)**: `#EEF1F5` (Light) / `#232730` (Dark)
* **`PSS1-SUR-001` [MUST]**: 通常のカードやナビゲーションには `box-shadow` を使用せず、`1px solid var(--pss-border)` で境界を示す。影（`--pss-shadow-float`）は Dialog / Popover / Toast の3種のみに限定。
* **`PSS1-SUR-002` [MUST]**: 二重カード構造は原則禁止。内部の区切りは余白または水平線（`1px solid var(--pss-border)`）で行う。

### 2.2 カラーシステム
* `--pss-border`: `#DDE2EA` / `#2E3440`
* `--pss-border-strong`: `#B8C1CE` / `#464E5E`
* `--pss-text`: `#16191F` / `#F2F4F8`
* `--pss-text-muted`: `#525B6B` / `#9CA4B4`
* `--pss-accent`: `#2558B5` / `#99BEFA`
* `--pss-on-accent`: `#FFFFFF` / `#0B1A33`
* `--pss-success`: `#207447` / `#74D19B`
* `--pss-warning`: `#9A5B00` / `#F2B84B`
* `--pss-error`: `#C62828` / `#F28B82`
* `PSS1-COL-001` / `PSS1-COL-002` / `PSS1-COL-003` 準拠。

### 2.3 タイポグラフィ・空間・角丸
* 書体：`--pss-font-sans` / `--pss-font-mono`
* 文字サイズ（5段階）：`--pss-text-xl` (`1.625rem`), `--pss-text-lg` (`1.1875rem`), `--pss-text-md` (`1rem`), `--pss-text-base` (`0.9375rem`), `--pss-text-sm` (`0.8125rem`)
* 余白：`--pss-space-1` (`4px`), `--pss-space-2` (`8px`), `--pss-space-3` (`16px`), `--pss-space-4` (`24px`), `--pss-space-5` (`40px`), `--pss-space-6` (`64px`)
* 角丸：`--pss-radius-sm` (`8px`), `--pss-radius-md` (`14px`), `--pss-radius-lg` (`24px`), `--pss-radius-full` (`9999px`)
* `PSS1-TYP-001..003` / `PSS1-SPC-001..002` 準拠。

---

## 第3部：独自シグネチャー①「触感（Tactile Morphing）」
* ボタン押下時（`:active`）：`scale(0.97)` ＋ `border-radius: var(--pss-radius-full) → var(--pss-radius-md)`
* タブ／チップ選択時：`--pss-radius-sm` (`8px`) → `--pss-radius-full` (`9999px`)
* Choice Card選択時：`--pss-radius-md` (`14px`) → `--pss-radius-lg` (`24px`) ＋ `box-shadow: inset 0 0 0 1px var(--pss-accent)`
* イージング2種限定：`--pss-ease-base` (`180ms cubic-bezier(0.2, 0, 0, 1)`) / `--pss-ease-tactile` (`240ms cubic-bezier(0.34, 1.45, 0.64, 1)`)
* `PSS1-TAC-001` / `PSS1-TAC-002` 準拠。

---

## 第4部：独自シグネチャー②「ソフト・デュオトーン独自アイコン」
* `PSS1-ICO-001`: `viewBox="0 0 24 24"`、`stroke-width="1.75"`、`stroke-linecap="round"`、`stroke-linejoin="round"`、`currentColor` 固定、1アイコン最大4要素。
* 象徴的な閉じた領域1箇所のみ `class="pss-ico-tone"` (`fill="currentColor" stroke="none"`, `opacity: 0.16`、選択時 `0.30`)。
* コアアイコン30種：`home`, `search`, `menu`, `settings`, `user`, `grid`, `list`, `external-link`, `plus`, `edit`, `trash`, `save`, `copy`, `check`, `close`, `arrow-left`, `chevron-down`, `more-horizontal`, `info`, `check-circle`, `alert-triangle`, `alert-circle`, `bell`, `loader`, `sparkles`, `file`, `folder`, `calendar`, `sun`, `moon`。

---

## 第5部・第6部：レイアウト・状態・標準コンポーネント
* ブレイクポイント2区分：Mobile (`<= 767px`, 余白 `16px`) / Desktop (`>= 768px`, 余白 `24px`, 最大幅 `1120px` / 狭幅 `680px`)。
* Z-index 4層限定：`--pss-z-base: 0` / `--pss-z-sticky: 100` / `--pss-z-modal: 200` / `--pss-z-toast: 300` (`PSS1-LAY-002`)。
* 操作領域最小 `48×48px`・間隔 `8px` 以上 (`PSS1-STA-001`)、レイアウトシフト禁止 (`PSS1-STA-002`)、`:focus-visible` 必須 (`PSS1-STA-003`)、無効時 `opacity: 0.4` (`PSS1-STA-004`)。
* ボタン文言は「動詞＋対象」 (`PSS1-TXT-001`)、`alert()`/`confirm()`/`prompt()` 禁止 (`PSS1-CMP-001`)。
