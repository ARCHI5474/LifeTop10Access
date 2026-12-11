# Pasidea DesignSystem 4.0 (PDS4)

- **Version**: 4.0.0
- **Specification**: PDS4
- **Design Concept**: 迷わない UI。 (`Clarity. Consistency. Comfort. Expression.`)
- **Developed by**: PasideaSpace

## 第1部: Foundation — 基本理念

### 1.1 デザインコンセプト：迷わない UI。
Google Material 3 の整理された階層構造と色設計をベースに、Pasidea 独自の弾性表現（Gummy Tactility）と流光（Lumina）アニメーションを統合し、ユーザー・設計者・実装者のいずれも迷わない一貫した体験を実現する。

### 1.2 設計判断の優先順位
1. **安全性**（誤操作・二重送信・データ消失・不適切な表示の防止）
2. **アクセシビリティ**（WCAG 2.2 AA 準拠、キーボード操作、文字拡大、省モーション対応）
3. **理解しやすさ**（具体的な日本語ラベル、明確な情報階層、視線誘導）
4. **操作性**（最小操作領域 48×48px、隣接間隔 8px 以上）
5. **予測可能性・一貫性**（同義同形・同操作同反応・配置予測性の維持）
6. **快適性・応答性**（100ms 以内の初期反応、60fps 目標、刺激を抑えた落ち着き）
7. **視覚的美しさ・表現力**（Material 3 準拠の面構成、弾性、流光演出）

> 美しさや独自演出を理由に、安全性・アクセシビリティ・操作性を犠牲にしてはならない。

### 1.3 規格の強制レベルと ID
- `MUST`: 必須。例外承認がない限り遵守する。
- `SHOULD`: 推奨。合理的な理由がある場合のみ変更できる。
- `MAY`: 任意。用途に応じて採用できる。
- `MUST NOT`: 禁止。

### 1.4 統一レベル
- **Core（全プロダクト固定）**：操作の意味、標準コンポーネント構造、アクセシビリティ、フォーカス・無効状態の挙動、モーションの意味、基本寸法。
- **Adaptive（規定範囲で可変）**：テーマ（Light / Dark）、カラーコンビ（5種）、情報密度（Spacious / Comfortable / Compact / Focus）、モーション強度（Reduced / Standard / Expressive）、快適性（Calm / Standard）。
- **Identity（プロダクト固有）**：ロゴ、ブランドイラスト、固有の演出（共通の操作体系は変更しない）。

## 第2部: Color & Surface System — 配色と面階層

### 2.1 Material 3 準拠の Surface 階層（5段階）

| レベル | トークン | 用途 |
| --- | --- | --- |
| Lowest | `--pasidea-surface-container-lowest` | 入力欄、強調したいフラット面 |
| Base | `--pasidea-surface` | 画面全体のベース背景 |
| Low | `--pasidea-surface-container-low` | 標準カード、開閉パネル |
| Mid | `--pasidea-surface-container` | セグメント背景、チップ、スケルトン |
| High | `--pasidea-surface-container-high` | 固定ナビゲーション、ヘッダー、ホバー面 |
| Highest | `--pasidea-surface-container-highest` | ダイアログ、ボトムシート、メニュー |

### 2.2 カラーコンビ（厳選5種・完全登録）
Light / Dark 両テーマで WCAG 2.2 AA を満たす厳選5種のみを正式登録する。

| `data-combo` 属性値 | 名称 | 特性・推奨用途 |
| --- | --- | --- |
| `blue-breeze`（既定） | Blue Breeze | 標準・誠実・迷わない基本配色 |
| `forest-calm` | Forest Calm | 穏やか・自然・長時間の閲覧や記録 |
| `sand-milk` | Sand Milk | 温かみ・カフェのような落ち着き |
| `lavender-mist` | Lavender Mist | 柔らかさ・創作・AI 対話画面 |
| `slate-modern` | Slate Modern | 集中・業務・管理ワークスペース |

### 2.3 カラー使用規則
- `PDS4-COL-001 (MUST)`：すべての色は `--pasidea-*` トークンで指定し、16進数カラーコードや `rgb()` の直書きを禁止する。
- `PDS4-COL-002 (MUST)`：色だけで状態や選択を伝えてはならない。文字・アイコン・チェック・境界線を併用する。
- `PDS4-COL-003 (MUST)`：ステータスカラー（Success / Warning / Error）の意味はカラーコンビを変更しても固定する。

## 第3部: Typography, Shape & Spacing — 文字・形状・余白

### 3.1 タイポグラフィ
- 標準 UI・本文：`"Inter", "Noto Sans JP", system-ui, sans-serif`
- コード・等幅数値：`"JetBrains Mono", monospace`
- ブランド見出し：`"Outfit", "Noto Sans JP", sans-serif`

| スケール名 | トークン | サイズ |
| --- | --- | --- |
| Display | `--pasidea-text-display` | 36px (`2.25rem`) |
| Headline | `--pasidea-text-headline` | 28px (`1.75rem`) |
| Title | `--pasidea-text-title` | 22px (`1.375rem`) |
| Heading | `--pasidea-text-heading` | 17px (`1.0625rem`) |
| Body Large | `--pasidea-text-body-large` | 18px (`1.125rem`) |
| Body | `--pasidea-text-body` | 15px (`0.9375rem`) |
| Label | `--pasidea-text-label` | 14px (`0.875rem`) |
| Caption | `--pasidea-text-caption` | 12px (`0.75rem`) |

### 3.2 形状と角丸の統一
- バッジ：`--pasidea-radius-sm` (`8px`)
- 入力欄・スケルトン：`--pasidea-radius-md` (`16px`)
- 標準カード・開閉パネル・トースト：`--pasidea-radius-lg` (`24px`)
- ダイアログ・ボトムシート上部・選択済 Choice Card：`--pasidea-radius-xl` (`32px`)
- ボタン・アイコンボタン・ナビ項目・セグメント：`--pasidea-radius-full` (`9999px`)

### 3.3 余白と操作領域
- 余白グリッド：`4px / 8px / 12px / 16px / 24px / 32px / 48px / 64px`
- 操作領域（`PDS4-DIM-001 / MUST`）：すべての操作部品は最小 `48×48px`（大型部品・FAB は `56px`）を確保し、隣接部品との間隔は `8px` 以上空ける。

## 第4部: Motion & Lumina System — 動きと流光

- **弾性モーション（Gummy Tactility）**：外枠を縮小させず内部の `.pasidea-button-face` を `scale(0.96)` で縮小し、`220ms` の `--pasidea-ease-bounce-soft` で復帰。700ms 超の通常操作アニメーションは禁止。
- **流光（Lumina）アニメーション**：
  - `.pasidea-lumina-shimmer`：スケルトン読み込み・データ取得待機
  - `.pasidea-lumina-aura`：処理中・重要選択カード
  - `.pasidea-lumina-sweep`：保存成功・タスク完了時の達成演出（500ms・1回）
  - `.pasidea-lumina-guide`：処理中プログレスバー
- **Calm Mode・省モーション連動**：`<html data-comfort="calm">` で光沢・流光・バウンスを抑制。`<html data-motion="reduced">` または `prefers-reduced-motion: reduce` で全アニメーション停止。

## 第5部・第6部: 標準コンポーネントと完全版ベース CSS
- 完全版ベース CSS は `css/pasidea-4.0.css` を唯一の正本とする。
- 未装飾のネイティブ UI および `alert()` / `confirm()` / `prompt()` の使用は禁止し、すべて `.pasidea-dialog` または `.pasidea-toast-region` を使用する。
