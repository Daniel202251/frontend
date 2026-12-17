# Appearance

The current palette is black `#000000`, red `#EB4134` and grey `#DEDEDE`. Light uses grey surfaces and black text; Dark uses black surfaces and grey text. Both use red accents. Red panels use black text, and interactive boundaries/focus remain visible. Red is not small text on grey because that pair does not meet AA text contrast.

`src/style.css` owns semantic roles and fixed accent/inverted surfaces. The palette also applies to the active wordmarks, marks, SVG/PNG favicon, touch icon, share preview, browser theme color and review surfaces. Original supplied artwork is preserved for provenance; derived SVGs change colors without changing geometry. Generate public assets with `pnpm exec node scripts/assets.mjs`.

`src/liquid.css` composes the interface around flowing section edges, a shared path through the withdrawal illustration, overlapping explanation surfaces and a connected vault selection/editor. Responsive spacing and type keep that hierarchy across the workspace, tools, reviews and receipts. Navigation uses a visible current-page marker; transaction filters wrap at narrow widths. Surface tones derive from the original palette, while fixed coral and inverted surfaces retain their readable text and focus colours.

Motion connects real document navigation with short view transitions in supporting browsers. Section reveals follow viewport entry once, including newly mounted tools/reviews; keyboard focus cancels a moving surface immediately. The illustrated currents run only while visible in the active tab. Native condition details expand and collapse smoothly where intrinsic-size transitions are available, with ordinary native details as the fallback. Menus, the wallet dialog and hover/press feedback share the same easing. Financial amounts retain their actual values throughout.

Reduced motion disables document transitions, decorative currents, CSS animation and smooth scrolling, and cancels active section reveals. Motion is progressive enhancement: content and navigation remain available when its APIs are absent.

The global network/ledger strip and circular minimum-return hero badge have been removed. Contextual network labels remain where a user reviews actual testnet activity. Live values still come from the service and ledger. Theme selection and reduced-motion behavior are retained.

## Supported accessibility checks

### Manual verification matrix

| Surface | High contrast (`forced-colors` / OS contrast) | Browser zoom (200% / narrow mobile) | Reduced motion (`prefers-reduced-motion: reduce`) |
| --- | --- | --- | --- |
| **Theme controls** | Verify light/dark toggle button borders, active state, and focus ring remain visible when system colors override backgrounds. | Verify theme toggle remains reachable without horizontal overflow in the header at 200% zoom and 375px width. | Verify theme switching updates `data-theme` immediately without animated transitions. |
| **Financial panels** | Verify vault selection cards, amount inputs, fee/minimum-output rows, and coral/inverted action surfaces keep readable text and visible focus boundaries. | Verify share/target inputs, percentage presets, and review breakdown rows wrap cleanly without clipping numeric values. | Verify section reveals and decorative currents are cancelled; financial amounts remain static and legible. |
| **Navigation** | Verify current-page marker, header links, and wallet dialog/menu borders remain distinguishable under forced colors. | Verify navigation links and transaction filters wrap at narrow widths and keyboard focus stays visible. | Verify document view transitions and smooth scrolling are disabled while navigation remains functional. |

### Automated coverage

- **Theme switching & persistence**: Covered in [`tests/workspace.spec.ts`](../tests/workspace.spec.ts) (toggles between light and dark themes and checks `data-theme` / surface rendering) and [`tests/ci-smoke.spec.ts`](../tests/ci-smoke.spec.ts) (checks navigation and focus in Chromium).
- **Reduced motion**: CSS rules in [`src/style.css`](../src/style.css) and [`src/liquid.css`](../src/liquid.css) disable document transitions, decorative currents, CSS animations, and smooth scrolling under `@media (prefers-reduced-motion: reduce)`. Automated coverage exists in [`tests/ci-smoke.spec.ts`](../tests/ci-smoke.spec.ts) (`emulateMedia({ reducedMotion: "reduce" })`) and [`tests/workspace.spec.ts`](../tests/workspace.spec.ts) (toggling between `"no-preference"` and `"reduce"` to verify section reveals and motion stop).
- **Browser zoom & narrow widths**: Responsive layout is exercised at mobile widths in [`tests/workspace.spec.ts`](../tests/workspace.spec.ts). *200% desktop zoom is manual-only.*
- **High contrast (`forced-colors`)**: *Manual-only; no automated `forcedColors: 'active'` browser check is currently checked in.*
