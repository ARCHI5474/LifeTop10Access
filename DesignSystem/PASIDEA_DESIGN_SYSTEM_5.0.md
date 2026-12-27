# Pasidea DesignSystem 5.0 (PDS5)

PasideaSpace プロダクト向け統合デザイン規格・内部技術仕様書  
Version: 5.0.0 (Complete Edition)  
Specification: PDS5  
Design Concept: **迷わない、透き通るUI。**  
Developed by PasideaSpace

---

## 1. Foundation ― 基本理念

- **Clarity. Consistency. Comfort. Expression.**（明確さ、一貫性、快適性、表現力）
- Google Material 3 の5段階サーフェス構造を土台とし、光学的奥行きを持つ **Liquid Glass（流体ガラス）**、触覚的な **Gummy Tactility（弾性モーション）**、機能的な **Lumina（流光）** を統合。
- **優先順位**：1. 安全性 → 2. アクセシビリティ (WCAG 2.2 AA) → 3. 理解しやすさ → 4. 操作性 (最小 48×48px / 間隔 8px以上) → 5. 予測可能性・一貫性 → 6. 快適性・応答性 → 7. 視覚的美しさ・表現力。

## 2. Color, Surface & Liquid Glass System

### 2.1 Material 3準拠のSurface階層（5段階）
- `Lowest`: `--pasidea-surface-container-lowest`（入力欄、強調フラット面）
- `Base`: `--pasidea-surface`（画面全体のベース背景）
- `Low`: `--pasidea-surface-container-low`（標準カード、開閉パネル）
- `Mid`: `--pasidea-surface-container`（セグメント背景、チップ、スケルトン）
- `High`: `--pasidea-surface-container-high`（固定ナビゲーション、ヘッダー、ホバー面）
- `Highest`: `--pasidea-surface-container-highest`（ダイアログ、ボトムシート、メニュー）

### 2.2 刷新カラーコンビ（PDS5 新5種）
1. `aether-blue`（既定）：**Aether Blue** — 透明感・誠実・迷わない標準配色 (`#1D5CD6` / `#8FB8FF`)
2. `verbena-sage`：**Verbena Sage** — 静謐・自然・長時間の閲覧や記録 (`#246B52` / `#7AD9B3`)
3. `terracotta-warm`：**Terracotta Warm** — 温もり・知性・ライフスタイルや日記 (`#9A4B2C` / `#F5AC8B`)
4. `iris-prism`：**Iris Prism** — 創造性・洗練・AI対話や創作ツール (`#5E46B8` / `#BEB0FF`)
5. `obsidian-slate`：**Obsidian Slate** — 高集中・無彩色寄り・管理や業務画面 (`#3D526B` / `#A5BCD6`)

### 2.3 Liquid Glass 仕様
- `.pasidea-glass`：ぼかし (24px) + カーソル追従光沢 + エッジ反射
- `.pasidea-glass-pill`：強調ぼかし (28px) + 高光沢ピル形状（下部カプセルメニューバー、トースト、チップ）
- `.pasidea-glass-primary`：Primaryベースの透過グラデーション + 上部光沢
- `PDS5-COL-001` / `PDS5-COL-002` / `PDS5-COL-003` / `PDS5-GLS-001..003` 準拠。

## 3. Typography, Shape & Spacing
- 標準UI：`"Inter", "Noto Sans JP", system-ui, sans-serif`
- 等幅数値：`"JetBrains Mono", monospace`
- ブランド見出し：`"Outfit", "Noto Sans JP", sans-serif`
- 角丸（7段階）：`none(0)`, `xs(4px)`, `sm(8px)`, `md(16px)`, `lg(24px)`, `xl(32px)`, `full(9999px)`
- 余白（4px/8px グリッド）：`--pasidea-space-4` 〜 `--pasidea-space-64`
- 情報密度（`data-density`）：`spacious` / `comfortable`（既定）/ `compact` / `focus`
- 操作領域：`PDS5-DIM-001` 最小 48×48px（大型・FABは 56×56px）、隣接間隔 8px 以上。

## 4. Motion, Optics & Lumina System
- `PDS5-MOT-001..007`：通常 500ms 以内、シグネチャー演出含め 700ms 以内。GPUコンポジット（`transform`, `opacity`）優先。
- Gummy Tactility：`.pasidea-button-face` のみ縮小（B1: `0.98`, B2: `0.96`, B3: `0.94`）。
- Lumina：`.pasidea-lumina-shimmer`, `.pasidea-lumina-aura`, `.pasidea-lumina-sweep`, `.pasidea-lumina-guide`。
