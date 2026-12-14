---
title: "Jetons"
type: "reference"
description: "Chaque propriété --aui-* et sa valeur neutre par défaut. Un thème (galaxy, alta) ou ta propre CSS change les valeurs ; les composants ne lisent que ces noms."
---

# Jetons

Chaque propriété `--aui-*` et sa valeur neutre par défaut. Un thème (`galaxy`, `alta`) ou ta propre CSS change les valeurs ; les composants ne lisent que ces noms.

## Couleurs

| Jeton | Défaut |
|---|---|
| `--aui-color-ink` | `#111214` |
| `--aui-color-ink-soft` | `#3d4046` |
| `--aui-color-muted` | `#61656d` |
| `--aui-color-canvas` | `#f6f6f4` |
| `--aui-color-surface` | `#ffffff` |
| `--aui-color-surface-2` | `#f0f0ed` |
| `--aui-color-raised` | `#ffffff` |
| `--aui-color-line` | `#e3e3df` |
| `--aui-color-line-strong` | `#8a8d93` |
| `--aui-color-accent` | `#1d4ed8` |
| `--aui-color-accent-ink` | `#ffffff` |
| `--aui-color-ok` | `#1f7a3a` |
| `--aui-color-warn` | `#8a5a00` |
| `--aui-color-bad` | `#b42318` |
| `--aui-color-info` | `#1d4ed8` |
| `--aui-color-focus` | `#1d4ed8` |
| `--aui-color-scrim` | `rgba(17, 18, 20, .4)` |
| `--aui-condition-unknown` | `var(--aui-color-muted)` |
| `--aui-condition-unsupported` | `var(--aui-color-muted)` |
| `--aui-condition-blocked` | `var(--aui-color-muted)` |
| `--aui-condition-needs-input` | `var(--aui-color-accent)` |
| `--aui-condition-planned` | `var(--aui-color-accent)` |
| `--aui-condition-running` | `var(--aui-color-accent)` |
| `--aui-condition-ready` | `var(--aui-color-ok)` |
| `--aui-condition-drifted` | `var(--aui-color-warn)` |
| `--aui-condition-repairing` | `var(--aui-color-warn)` |
| `--aui-condition-failed` | `var(--aui-color-bad)` |

## Typographie

| Jeton | Défaut |
|---|---|
| `--aui-font-body` | `system-ui, -apple-system, "Segoe UI", sans-serif` |
| `--aui-font-display` | `var(--aui-font-body)` |
| `--aui-font-voice` | `var(--aui-font-body)` |
| `--aui-font-mono` | `ui-monospace, "SF Mono", Menlo, Consolas, monospace` |

## Tailles de texte

| Jeton | Défaut |
|---|---|
| `--aui-text-2xs` | `11px` |
| `--aui-text-xs` | `12px` |
| `--aui-text-sm` | `14px` |
| `--aui-text-md` | `15px` |
| `--aui-text-lg` | `18px` |
| `--aui-text-xl` | `24px` |
| `--aui-text-2xl` | `32px` |
| `--aui-text-code` | `13px` |

## Espacements

| Jeton | Défaut |
|---|---|
| `--aui-space-1` | `4px` |
| `--aui-space-2` | `8px` |
| `--aui-space-3` | `12px` |
| `--aui-space-4` | `16px` |
| `--aui-space-5` | `24px` |
| `--aui-space-6` | `32px` |
| `--aui-space-7` | `48px` |
| `--aui-space-8` | `64px` |

## Coins

| Jeton | Défaut |
|---|---|
| `--aui-radius-none` | `0px` |
| `--aui-radius-sm` | `4px` |
| `--aui-radius-md` | `8px` |
| `--aui-radius-lg` | `12px` |
| `--aui-radius-pill` | `999px` |

## Ombres

| Jeton | Défaut |
|---|---|
| `--aui-shadow-1` | `0 1px 2px rgba(17, 18, 20, .06)` |
| `--aui-shadow-2` | `0 12px 32px rgba(17, 18, 20, .14)` |

## Durées

| Jeton | Défaut |
|---|---|
| `--aui-dur-instant` | `80ms` |
| `--aui-dur-fast` | `140ms` |
| `--aui-dur-base` | `220ms` |
| `--aui-dur-mark` | `240ms` |
| `--aui-dur-pick` | `260ms` |
| `--aui-dur-slow` | `360ms` |
| `--aui-dur-progress` | `600ms` |
| `--aui-dur-sweep` | `1600ms` |
| `--aui-dur-pulse` | `1800ms` |

## Courbes

| Jeton | Défaut |
|---|---|
| `--aui-ease-standard` | `cubic-bezier(.2, 0, 0, 1)` |
| `--aui-ease-enter` | `cubic-bezier(0, 0, 0, 1)` |
| `--aui-ease-exit` | `cubic-bezier(.3, 0, 1, 1)` |
| `--aui-ease-emphasis` | `cubic-bezier(.34, 1.56, .64, 1)` |
| `--aui-ease-linear` | `linear` |

## Sémantiques

| Jeton | Défaut |
|---|---|
| `--aui-leading` | `1.5` |
| `--aui-leading-tight` | `1.2` |
| `--aui-weight-light` | `300` |
| `--aui-weight-normal` | `400` |
| `--aui-weight-medium` | `500` |
| `--aui-weight-strong` | `600` |
| `--aui-tracking-eyebrow` | `.14em` |
| `--aui-tracking-title` | `-.02em` |
| `--aui-title-weight` | `var(--aui-weight-light)` |
| `--aui-border` | `1px` |
| `--aui-focus-width` | `2px` |
| `--aui-glow` | `none` |
| `--aui-blur` | `0px` |
| `--aui-target` | `44px` |
| `--aui-action-bg` | `var(--aui-color-ink)` |
| `--aui-action-ink` | `var(--aui-color-surface)` |
| `--aui-action-line` | `transparent` |
| `--aui-action-radius` | `var(--aui-radius-md)` |
| `--aui-action-height` | `var(--aui-target)` |
| `--aui-action-quiet-bg` | `transparent` |
| `--aui-action-quiet-ink` | `var(--aui-color-ink)` |
| `--aui-action-quiet-line` | `var(--aui-color-line-strong)` |
| `--aui-field-bg` | `var(--aui-color-surface)` |
| `--aui-field-ink` | `var(--aui-color-ink)` |
| `--aui-field-line` | `var(--aui-color-line-strong)` |
| `--aui-field-radius` | `var(--aui-radius-md)` |
| `--aui-card-bg` | `var(--aui-color-surface)` |
| `--aui-card-line` | `var(--aui-color-line)` |
| `--aui-card-radius` | `var(--aui-radius-lg)` |
| `--aui-card-shadow` | `var(--aui-shadow-1)` |
| `--aui-chip-bg` | `var(--aui-color-surface-2)` |
| `--aui-chip-ink` | `var(--aui-color-ink-soft)` |
| `--aui-chip-radius` | `var(--aui-radius-pill)` |
| `--aui-step-mark-size` | `10px` |
| `--aui-step-mark-radius` | `2px` |
| `--aui-rail-bg` | `var(--aui-color-surface)` |
| `--aui-rail-ink` | `var(--aui-color-ink)` |
| `--aui-rail-line` | `var(--aui-color-line)` |
| `--aui-rail-width` | `400px` |
| `--aui-rail-width-wide` | `min(720px, 50vw)` |
| `--aui-rail-pad` | `var(--aui-space-6)` |
| `--aui-terminal-bg` | `var(--aui-color-surface-2)` |
| `--aui-terminal-ink` | `var(--aui-color-ink)` |
| `--aui-terminal-soft` | `var(--aui-color-ink-soft)` |
| `--aui-terminal-line` | `var(--aui-color-line)` |
| `--aui-terminal-prompt` | `var(--aui-color-muted)` |
| `--aui-qr-bg` | `#ffffff` |
| `--aui-qr-ink` | `#000000` |
| `--aui-seal-bg` | `var(--aui-color-ok)` |
| `--aui-seal-ink` | `var(--aui-color-surface)` |
| `--aui-choice-radius` | `var(--aui-radius-lg)` |
| `--aui-setup-card-radius` | `var(--aui-radius-lg)` |
| `--aui-setup-icon-radius` | `var(--aui-radius-lg)` |
| `--aui-setup-tile-radius` | `var(--aui-radius-md)` |
| `--aui-setup-pill-radius` | `var(--aui-radius-pill)` |
| `--aui-choice-icon-radius` | `var(--aui-radius-lg)` |
| `--aui-bubble-radius` | `var(--aui-radius-lg)` |
| `--aui-seal-ms` | `2500ms` |
