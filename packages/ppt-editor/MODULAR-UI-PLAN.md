# Modular PPT editor implementation plan

Goal: preserve current editing behavior while exposing independently composable Vue editor regions and standalone imports.
Architecture: one PptEditorProvider owns controller and transient editing state. PptEditor is the default layout of exported PptHeader, PptToolbar, PptSlideNavigator, PptCanvas, PptInspector, PptStatusbar and PptEditorOverlays. usePptEditor exposes reactive state and editing actions through injection. Provider default slot allows arbitrary layouts; default editor region slots allow replacing individual areas. Import helpers are callable without any Vue UI.
Spec: user's current request: extract left previews, center canvas, right inspector, top; all imports into standalone methods; atomic components and extensive customization. Preserve prior background/alignment fixes.
Global constraints: element-ai-vue-ppt standalone npm package, OOXML source of truth, existing PptEditor/ElAPpt compatibility, one controller per provider, no duplicate document/history, streaming readonly, SSR-safe imports, no commits/push/publish.

- [x] Finish inline style regression: keep shape paint/geometry and original text-container padding, alignment and line metrics while editing. Test and retain draft/IME behaviors.
- [x] Import helpers: generic presentation source plus URL/file/binary stream/events, slide import, image insert/resource replace; no hidden file-input dependency, input validation/errors preserved.
- [x] Extract workspace state/actions, context and provider; explicit error outside provider. Correct controller ownership and provider cleanup.
- [x] Extract render regions into separate components. Expose region slots, toolbar extension slot and scoped context. PptEditor builds default layout; users can omit/reorder regions under provider.
- [x] Default editor and component wrapper compatibility; imports and public types exported from npm entry. Independent consumer build and documented custom-layout example.
- [x] Regression: default editor interaction suite, provider custom composition, shared selection/navigation/readonly/history, import helpers, shape background/table alignment. Build/typecheck/lint. Browser if tooling becomes available; do not bypass failed approval.

Verification (2026-11-12): 230 tests passed, zero failures/skips, including original sample, WebSocket and actual LibreOffice. Main/standalone builds, package/web/example types, source/tests lint and 945-output compatibility pass. Independent offline-installed tarball consumer passes strict NodeNext ESM/CJS types and runtime. Browser sample table header content bounds/padding/font/centering are identical before/after dblclick; rectangle path and fill #4472C4 retained, editor background transparent.
