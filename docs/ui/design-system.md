# CareerCraft AI design system proposal

Use a quiet slate canvas, white work surfaces and one blue action color. The product should feel like a focused workspace for job searches. Keep system fonts, Tailwind CSS 4, Lucide and react-hot-toast. Introduce semantic tokens in [index.css](../../frontend/src/index.css) and reusable React primitives as pages adopt them. This proposal changes UI presentation only.

## Color and type

| Role | Value | Use |
|---|---|---|
| Canvas / surface | `#F8FAFC` / `#FFFFFF` | Page background and work surfaces |
| Primary / hover | `#1D4ED8` / `#1E40AF` | Main action, link, focus |
| Ink / secondary | `#0F172A` / `#475569` | Headings, body, supporting text |
| Muted | `#64748B` | Secondary metadata on white or canvas only |
| Divider / control outline | `#E2E8F0` / `#64748B` | Subtle separators and visible control boundaries |
| Success | `#166534` on `#DCFCE7` | Ready, direct match, complete |
| Attention | `#92400E` on `#FEF3C7` | Stale, pending review, approaching deadline |
| Danger | `#991B1B` on `#FEE2E2` | Error, destructive actions, critical gaps |
| Info / neutral | `#1E40AF` on `#DBEAFE`, `#334155` on `#E2E8F0` | In progress, informational or secondary status |

Use status names alongside color, with icons when they aid recognition. Keep ATS classifications and application stages distinct from validation errors. White on primary is 6.70:1. Muted on canvas is 4.55:1 and falls to 3.86:1 on neutral tint. Success, attention and danger pairs are 6.49:1, 6.37:1 and 6.80:1. Verify rendered states after implementation, including focus and disabled states.

| Role | Size / line height | Weight |
|---|---|---|
| Page heading | 28/36 desktop, 24/32 mobile | 650–700 |
| Section heading | 20/28 | 600 |
| Card heading | 16/24 | 600 |
| Body and mobile form entry | 16/24 | 400 |
| Controls, labels, table text | 14/20 | 500 for labels |
| Metadata | 12/18 | 400 |

Use the existing system sans stack and tabular numerals for scores and counts. Spacing uses 4, 8, 12, 16, 24, 32 and 48 px. Default to 16 px gaps within groups, 24 px card padding on desktop, and 24–32 px between sections. Use 8 px radius for controls and 12 px for cards and dialogs. Reserve soft elevation for overlays.

## Component specifications

| Component | Specification |
|---|---|
| Buttons | Primary filled blue, secondary white with border, ghost for low-priority actions and destructive red. Standard controls 40 px high desktop and 44 px on touch layouts. Keep labeled buttons for primary actions and accessible names for icon buttons. Show pending state in place. |
| Fields | Extend `FormField` for inputs, selects and textareas. Persistent associated label, optional instruction, error below the field and `aria-describedby`. Keep 16 px inputs on mobile and use logical field groups. |
| Cards and tables | Consistent header, content and optional footer. Use a single surface per group. Tables use semantic headers, 44 px minimum row rhythm, aligned numeric columns and an explicit scroll region when column relationships matter. |
| Navigation | At wide widths use a fixed-width sidebar and a compact header with page context. List existing destinations in the same order. At narrow widths expose them in a labeled Menu drawer with a visible current destination, Escape handling and focus return. |
| Dialogs | Extend the existing native dialog. One heading, consequence text and actions. Focus Cancel for destructive confirmations. Restore focus to the trigger. At narrow widths allow internal scroll with actions reachable by keyboard. |
| Loading and empty states | Use layout-matched skeletons for initial loads and inline progress for actions. Keep accessible status text and respect reduced motion. For empty sections show the reason and one appropriate existing action. |
| Errors and toasts | Use inline field errors and page alerts with retry when recovery exists. Reserve toast for brief feedback, with a named status region and persistent inline detail for errors requiring action. Keep toast out of the navigation and footer action area. |
| PDF preview | Shared preview frame, clear loading/error states and persistent Open/Download affordances. Keep the native viewer and existing PDF stream and signed download behavior. |

## Responsive and accessibility targets

- Below 640 px, use 16 px gutters, one column, stacked controls and readable action labels. Board lanes scroll within a named region, with visible lane context and the existing status controls.
- From 640 to 1023 px, use 24 px gutters and split content when both panes remain usable. Keep navigation in the drawer.
- From 1024 px, introduce a 224 px sidebar and 24–32 px content gutters. Cap reading and form widths separately from dashboard and board widths.
- Test at 320, 390, 768, 1024 and 1440 CSS px. Aim for 44 px touch controls, no viewport overflow, visible focus, logical tab order, a skip link, and useful text at 200% zoom.
- Target 4.5:1 contrast for normal text and 3:1 for large text and meaningful UI boundaries. Use a visible 2 px focus ring with offset. Check names, descriptions, keyboard operation, focus return and reduced-motion behavior in rendered views. Treat these as acceptance criteria, not a completed conformance assessment.
