# Portfolio — Performance Optimization Implementation Brief

**Target repository:** `piyushmaurya04/Portfolio`  
**Reference branch:** `main`  
**Inspected revision:** `db6897d935f033c0bb49ee3ec12c18fd498293f3`  
**Live site:** https://piyushmaurya-portfolio.netlify.app/  
**Audience:** Antigravity coding agent  
**Goal:** Improve initial loading, scrolling, animation responsiveness, memory consumption and battery efficiency across desktop, tablet and mobile devices while preserving the existing visual quality. Preserve the current visual fidelity and animation quality of every feature, including the 3D laptop. Optimize the implementation, not the appearance.

---

## 1. Instructions to the implementation agent

Inspect the latest repository before changing anything. The findings below are based on static inspection of the reference revision; confirm that each issue still exists in the current branch. Establish a reproducible baseline, make changes incrementally, and validate each change against the baseline. Do not assume that an optimization improves performance merely because it sounds beneficial.

### Non-negotiable design constraints

- Preserve the existing cinematic, editorial black-and-gold design, typography (Poppins and Libre Baskerville), colors, spacing, content, layouts, responsiveness and overall visual composition.
- Preserve the paper-tearing intro, atmospheric particles, architectural grid, perspective floor, grain, vignette, glow, parallax, glass cards, project carousel, project modal, reveal animations, skills presentation, navigation and contact form.
- Keep animation choreography, timing and visual appearance as close to the current experience as possible. Do not silently shorten or remove non-3D animations, flatten the design, reduce particle density, remove grain, replace genuine glass with visibly different opaque cards, or introduce a new design system. Existing accessibility behavior for `prefers-reduced-motion` must remain intact.
- The 3D laptop is equally protected: retain the existing desktop DPR configuration, antialiasing, geometry, texture resolution, materials, lighting, reflections, environment resolution, bloom, vignette, noise, camera movement, floating/swaying animation and scroll/pointer synchronization. Never lower quality, cap visible frame rate, substitute a static image, simplify the model or hide it as a performance strategy. Preserve the existing mobile breakpoint and existing unsupported-WebGL/error behavior; do not introduce new device exclusions. Existing mobile omission is a baseline layout constraint, not permission to remove the laptop from desktop.
- Prefer equivalent rendering techniques over visible quality reductions. If maintaining any effect, including the 3D laptop, at its current fidelity on a weak device is not feasible, document the trade-off and obtain owner approval before shipping a visually degraded alternative. Do not make universal zero-lag guarantees.
- Preserve all existing functional behavior: keyboard navigation, scrolling, active section tracking, deep links, project version selector, project details, contact delivery, accessibility, SEO and Netlify deployment.
- Do not introduce a new framework, backend, database, expensive paid service or unnecessary dependency. Retain React, TypeScript, Vite, Tailwind, GSAP, Lenis and the existing deployment architecture unless a measured blocker justifies a narrowly scoped change.
- Do not expose secrets, alter production credentials, weaken security headers, or deploy automatically without the owner's authorization. Never submit a real contact email as part of a performance benchmark without explicit permission.
- Prefer small, reviewable commits; keep a rollback path. Do not edit unrelated portfolio content or restructure the entire application solely for this task.

### Scope and evidence

Static inspection identified potential bottlenecks, not confirmed runtime regressions. The agent must measure before and after. Asset sizes quoted below are repository file sizes, not compressed network transfer sizes. Browser support and dependency APIs must be verified against installed versions and target devices.

---

## 2. Current architecture and relevant files

```text
Portfolio/
├── index.html
├── package.json
├── vite.config.ts
├── netlify.toml
├── public/
│   ├── models/developer.glb
│   ├── projects/*.webp
│   ├── favicon/
│   └── logo.png
├── netlify/functions/contact.mjs
└── src/
    ├── App.tsx
    ├── main.tsx
    ├── animation/
    │   ├── sceneConfig.ts
    │   └── scrollStore.ts
    ├── components/
    │   ├── layout/GlobalBackground.tsx
    │   ├── layout/BackgroundGlow.tsx
    │   ├── layout/SceneSection.tsx
    │   ├── navigation/
    │   ├── projects/ProjectCard.tsx
    │   ├── projects/ProjectModal.tsx
    │   ├── typography/Reveal.tsx
    │   ├── ui/PageTearIntro.tsx
    │   ├── ui/ScrollProgress.tsx
    │   ├── ui/ContactForm.tsx
    │   └── SceneErrorBoundary.tsx
    ├── hooks/useSmoothScroll.ts
    ├── hooks/useKeyboardNav.ts
    ├── hooks/useMediaQuery.ts
    ├── lib/deviceTier.ts
    ├── scenes/
    │   ├── HeroScene.tsx
    │   ├── AboutScene.tsx
    │   ├── ProjectsScene.tsx
    │   ├── ExperienceScene.tsx
    │   ├── SkillsScene.tsx
    │   ├── ActivityScene.tsx
    │   └── ContactScene.tsx
    ├── styles/globals.css
    └── three/
        ├── WebGLScene.tsx
        ├── DeveloperModel.tsx
        ├── CameraRig.tsx
        ├── Lighting.tsx
        └── PostFX.tsx
```

The application uses a single persistent desktop WebGL canvas with section-specific camera/model/lighting keyframes. The HTML sections scroll over that canvas. `scrollStore` is a mutable, non-reactive bridge between DOM scrolling, the background and the 3D render loop. Retain this architecture and its avoidance of React state updates on every scroll tick.

---

## 3. Prioritized issue register

| ID | Priority | Issue / potential bottleneck | Recommended approach | Visual impact allowed |
|---|---|---|---|---|
| PERF-01 | P0 | Startup work overlaps | Progressive initialization and stable hero shell | None |
| PERF-02 | P0 | Desktop WebGL startup and redundant frame work | Optimize initialization, asset pipeline, scene updates and hidden work | None |
| PERF-03 | P0 | Startup capability hints cannot identify runtime bottlenecks | Runtime diagnostics and adaptive scheduling without quality changes | None |
| PERF-04 | P0 | Large paper-intro canvas and temporary buffers | Preserve animation; improve caching, pixel budgeting and cleanup | No perceptible change |
| PERF-05 | P0 | Several large composited background layers | Bake static artwork; reduce layer and texture overhead | None perceptible |
| PERF-06 | P1 | Live backdrop blur over moving layers | Retain glass; reduce paint/compositing overhead | None perceptible |
| PERF-07 | P1 | GSAP triggers, Lenis ticker, layout reads and refreshes | Batch, defer, pause and clean up work | None |
| PERF-08 | P1 | Scroll-pinned skills section and section-anchor synchronization | Profile and optimize pinning without changing choreography | None |
| PERF-09 | P1 | JavaScript bundles and eager component initialization | Analyze chunks; lazy-load optional interactive code | None |
| PERF-10 | P1 | Font loading and first paint | Self-host subset WOFF2; optimize critical font loading | None |
| PERF-11 | P2 | Image/model payloads and caching | Right-size assets; version immutable resources | None |
| PERF-12 | P1 | Mobile compositor pressure and viewport edge cases | Retain mobile design; test real devices and viewport changes | None |
| PERF-13 | P1 | Lifecycle, memory and hidden-tab work | Explicit pause/resume and cleanup | None |
| PERF-14 | P1 | Lack of measured regression guardrails | Baselines, CI budgets, visual/functional tests | None |

P0 = first investigation/implementation phase; P1 = next; P2 = opportunistic after profiling. Reorder based on measured bottlenecks rather than treating this table as proof of severity.

---

## 4. Detailed implementation requirements

### PERF-01 — Progressive startup and first paint

**Files:** `src/App.tsx`, `src/main.tsx`, `index.html`, `src/components/ui/PageTearIntro.tsx`, `vite.config.ts`

**Current issue:** Most scenes and animation infrastructure are imported eagerly. Desktop WebGL is lazy-loaded via `React.lazy`, but its render condition becomes true immediately on capable desktops. The paper-tear animation, background initialization, GSAP setup, fonts, WebGL download/initialization and initial React commit can compete for the same main thread, network and GPU resources. The hero is client-rendered; the existing `noscript` fallback is not equivalent to prerendered content for normal JS-enabled users.

**Recommended fix:**

1. Prioritize a stable hero, navigation and essential styling. Keep above-the-fold content and primary actions available as early as practical.
2. Introduce explicit startup phases (`shell-ready`, `intro-running`, `intro-complete`, `interactive`, optional `three-ready`) or an equivalent minimal state machine. Add an `onComplete` callback to the intro if needed; also signal completion when reduced motion is enabled, canvas initialization fails, or the intro is otherwise bypassed.
3. Profile and schedule WebGL download, decoding, shader compilation and initialization to reduce overlap with the intro. Start prefetching or preparing the scene in advance where needed so the full-quality laptop is ready at its original reveal moment. Never delay mounting past the reveal if that makes the laptop visibly absent or causes a pop-in. Avoid unnecessary capability probes on mobile where the canvas is never mounted.
4. Defer noncritical animation setup and optional modules until after the first paint or shortly before they are needed. Use a feature-detected idle scheduler with a bounded timeout or a simple equivalent, and cancel scheduled work on unmount. Do not postpone essential interaction handlers.
5. Consider build-time static prerendering of the hero or full static content if measured LCP is still dominated by React startup. If prerendering is used, ensure deterministic markup, correct hydration (`hydrateRoot` only for matching prerendered React markup), SEO compatibility and no duplicate content. Do not add a second hero DOM tree that is replaced with a visible jump.
6. Audit the `Reveal` component's initial inline `opacity: 0`: ensure critical hero text is not held invisible by delayed JS initialization, font loading or an interrupted animation. Keep the intro visually identical and make its intentional duration explicit in the performance report.
7. Do not introduce new loading spinners, skeletons, or visible flicker. Preserve the paper-tear entrance and its current timing unless the owner approves a change.

**Acceptance:** Hero renders predictably, no startup layout jump, no blank screen on slow devices, buttons work immediately after the intro, the full-quality laptop is present at its intended reveal moment, and the 3D module/model are not requested on mobile. Measure time until the hero is actually visible as well as LCP; the intro may delay perceived readiness even if the browser reports a good LCP.

### PERF-02 — Optimize the 3D laptop without any quality reduction

**Files:** `src/three/WebGLScene.tsx`, `DeveloperModel.tsx`, `CameraRig.tsx`, `Lighting.tsx`, `PostFX.tsx`, `src/App.tsx`, `src/animation/scrollStore.ts`

**Current issue:** The persistent desktop canvas uses `dpr={[1, 1.6]}`, antialiasing, high-performance GPU preference and bloom/vignette/noise. Model, camera and lighting callbacks execute within the render loop, including continuous floating/swaying motion. Model decoding, shader compilation, material setup and environment generation may overlap startup. Expensive per-frame work and redundant scene updates must be measured separately. These are hypotheses, not confirmed bottlenecks.

**Locked visual settings (use the current repository as the source of truth):**

| Feature | Required behavior |
|---|---|
| DPR / framebuffer | Keep existing effective DPR at matched viewport/device settings; no new lower cap or dynamic resolution scaling |
| Antialiasing | Keep existing configuration and edge quality |
| Geometry and textures | Same mesh detail, texture dimensions, UVs, normals and visible sharpness; no decimation, downsampling or lossy substitutions |
| Materials and lighting | Same material properties, colors, reflections, light positions and intensities |
| Environment | Preserve current 256 resolution and appearance, or a verified equivalent representation at the same fidelity |
| Post-processing | Preserve bloom, vignette, noise and all current effect parameters and precision; no disabled passes or reduced effect resolution |
| Motion | Preserve floating, sway, camera damping, pointer/scroll transitions, timing and smoothness; no intentional visible FPS cap or idle-motion removal |
| Availability | Keep the laptop on all desktop layouts where the current implementation displays it; keep the existing mobile breakpoint and unsupported-WebGL handling |

**Recommended fix:**

1. Profile the production build with DevTools frame traces and renderer diagnostics (draw calls, triangles, textures, shader programs, framebuffer passes). Separate CPU submission time, model decode, shader compilation, environment preparation and GPU/compositing costs. Use GPU timer queries only when supported, avoiding synchronous stalls; do not treat CPU timings as GPU timings.
2. Preserve one persistent WebGL canvas. Schedule download and preparation around the paper-tear intro so the laptop is fully ready when originally expected to be visible. Benchmark early fetch versus deferred decode/compile. Avoid loading desktop Three.js chunks or GLB on existing mobile layouts. Do not introduce a loading spinner, absent laptop or late pop-in.
3. Reuse model, textures, geometry and materials where ownership permits. Avoid repeated scene cloning, unnecessary material recreation, per-frame object allocation, shader recompilation and redundant texture uploads. Move constant calculations out of frame callbacks. Cache interpolated scene state when inputs have not changed. Skip identical property writes without skipping necessary animation updates.
4. Verify the GLB already has valid normals and tangents before recomputing them at runtime. Bake equivalent derived data offline only when it matches the original result. Evaluate lossless asset packaging or geometry compression only with exact decoded-attribute comparisons and visual regression checks. Do not use quantization, texture downsampling, lossy transcoding, geometry simplification or LODs that reduce quality. Benchmark total transfer, decode and dependency overhead; the ~978 KB asset may already be efficient.
5. Inspect mesh/material grouping, draw calls and transparent rendering. Merge compatible static geometry or use equivalent batching only when materials, transforms, UVs, transparency ordering, animation and resulting appearance are unchanged. Avoid changes that trade visible detail for fewer draw calls.
6. Audit environment/lightformer generation and post-processing setup. Reuse immutable render resources and targets rather than recreating them. Avoid redundant shader compilation or setup on resize or section changes. Test precompilation and equivalent offline-baked environment data where supported, without reducing resolution, precision or visual effects. Do not disable or simplify effect passes just to increase FPS.
7. Keep normal visible rendering at the device's sustainable refresh cadence, with the existing idle floating and sway. Use React Three Fiber demand rendering only for genuinely static or fully invisible states; while the laptop is visibly moving, continue rendering every necessary frame. If using `invalidate()`, ensure asset completion, scrolling, pointer motion, resize and damping are covered. Do not freeze a visible laptop or slow its motion.
8. Pause rendering when the document is hidden or when the canvas is provably completely occluded. A translucent modal is not necessarily complete occlusion. Resume with the correct scroll state and time delta so motion does not jump. Preserve existing reduced-motion accessibility behavior.
9. Preserve correct resource ownership, dispose only owned and unused resources, avoid context churn, and handle context loss or load failure using existing graceful error behavior. Do not replace the laptop with a static picture, hide it on additional hardware, or use a reduced-quality preset as a routine performance optimization.
10. If the laptop remains GPU-bound at identical fidelity after eliminating redundant work, report measured hardware limits and the remaining bottleneck. Do not automatically reduce settings or claim all devices can sustain 60 FPS.

**Acceptance:** Same laptop geometry, textures, render resolution, antialiasing, materials, lighting, reflections, effects, animation speed and visible choreography at matched test settings. No new desktop exclusions or static replacement; no mobile WebGL requests under the existing responsive design. Demonstrate measured startup, frame-time or resource-use improvements without a visual regression. Compare synchronized screenshots and animation recordings; retain original settings and revert unsuccessful changes.

### PERF-03 — Runtime performance diagnostics and non-visual scheduling

**Files:** `src/lib/deviceTier.ts`, `src/App.tsx`, `src/animation/scrollStore.ts`; optionally `src/lib/performanceController.ts` or `src/hooks/usePerformanceMonitor.ts`.

**Current issue:** Startup device detection uses hardware and browser hints, which cannot establish actual frame delivery or identify bottlenecks. Existing device-tier behavior is part of the baseline. Adding a new adaptive quality downgrade system would conflict with the owner's requirement.

**Recommended fix:**

- Preserve the current device-tier and accessibility behavior. Do not add runtime visual-tier switching, lower DPR, fewer particles, reduced blur, disabled post-processing, static laptop replacement or new device exclusions.
- Measure frame intervals during actual animation and scrolling windows with `requestAnimationFrame` timestamps. Avoid a permanent monitoring loop while truly idle. Feature-detect long-task and other performance APIs; use local development diagnostics rather than external telemetry.
- Account for 60/90/120 Hz and variable refresh rates. Use rolling windows and sustained frame-budget overruns to identify bottlenecks. Exclude hidden-tab periods and measure startup separately. A dropped frame is diagnostic evidence, not authorization to reduce fidelity.
- If useful after profiling, adapt only the scheduling of nonessential work: asset prefetch, background preparation, batching layout reads, deferred optional initialization, cleanup and noncritical tasks. Use bounded delays so functionality and visible choreography are unchanged. Never postpone critical animation updates or user interactions to conceal overload.
- Use hysteresis and cooldowns for scheduling decisions if needed; avoid frequent React updates from frame sampling. Keep diagnostic logic testable, lightweight and optional when it provides no benefit.
- Respect existing reduced-motion, visibility and browser support behavior. If the device cannot sustain full baseline quality, report the measured limitation rather than changing visual settings.

**Acceptance:** Diagnostics reveal sustained bottlenecks without adding significant overhead. Scheduling changes measurably reduce contention while preserving every visible effect, including laptop motion and rendering settings. No new quality degradation policy, no persistent idle monitoring loop, and no fabricated performance guarantee.

### PERF-04 — Paper-tearing intro optimization

**File:** `src/components/ui/PageTearIntro.tsx`

**Current issue:** The intro already includes preallocated typed seam buffers, a cached static paper sheet, a generated paper pattern and quality-dependent DPR. However, a full-screen canvas, oversized offscreen sheet cache, texture generation, particle updates and repeated drawing can create significant startup CPU/GPU work and memory peaks. A `useLayoutEffect` performs initialization before paint. It also competes with desktop WebGL startup.

**Recommended fix:**

- Preserve the diagonal tear, monogram, paper texture, tear shadow, fibers, sheet peel-away, easing and existing timing. Keep reduced-motion behavior unchanged.
- Defer WebGL until the intro is done. Measure whether moving any expensive noncritical initialization out of `useLayoutEffect` improves startup without revealing an unpainted/flickering overlay.
- Pre-generate deterministic paper texture assets at build time (or reuse a cached small texture) if this reduces startup cost. Match the existing texture scale, colors, density and grain. Do not replace the intro with a visually different generic transition.
- Keep typed arrays and reusable geometry. Evaluate a small fiber-particle pool if allocation profiling shows churn; remove or recycle expired particles efficiently.
- Preserve the existing intro backing-store resolution and DPR policy. Reduce redundant buffer allocations, excessive offscreen cache dimensions and unused transparent regions instead. Consider tiling/caching only where measurement supports it, without reducing effective visible resolution.
- Cache static paths, textures and sheet artwork; avoid recomputing them on every animation tick. Batch canvas state changes and eliminate unnecessary clears/draws, but preserve correct clipping and compositing.
- Avoid rebuilding oversized caches for insignificant mobile browser-toolbar resize events; keep orientation changes correct. Ensure font-dependent monogram rendering is stable and uses the intended font or an approved matching fallback.
- On completion/unmount disconnect observers, revert GSAP context, cancel outstanding work and explicitly release large temporary backing stores where safe (e.g. reset detached cache canvas dimensions and clear retained references). Ensure cleanup works after interrupted/failed startup and React StrictMode development remounts.
- Optional only with owner approval: a shorter replay or session-only intro. This changes visible behavior and is not part of the default optimization. Do not remove the full intro for repeat visits without approval.

**Acceptance:** Same visible tear choreography, no added blank frame, no visible loss of paper detail, lower startup contention and memory peak where measurable, no remaining intro animation or retained canvas after completion.

### PERF-05 — Optimize cinematic background rendering

**Files:** `src/components/layout/GlobalBackground.tsx`, `BackgroundGlow.tsx`, `src/styles/globals.css`

**Current issue:** The background contains separate gradients, three depth-particle layers, architectural grid, perspective floor, vignette, SVG turbulence grain and glowing rings. High tier renders two copies of each particle tile (18 + 12 + 8 particles × 2 = 76 elements). Several layers are oversized and permanently use `will-change: transform`. Some animations continue through CSS independently of the demand-driven JS background loop. These may increase layer memory, rasterization and blending cost on weaker GPUs.

**Recommended fix:**

1. Preserve the existing demand-driven single-RAF background loop, smoothing, pointer/scroll parallax and scene synchronization. It already sleeps when motion settles and honors hidden-tab/modal state; do not replace it with a continuously running loop.
2. Evaluate baking each particle-depth plane into a transparent repeating texture or equivalent low-node-count representation. Preserve particle locations, sizes, colors, density, glow and two-tile seamless wrapping. Keep separate depth layers where parallax differs. Compare texture decode/upload cost and memory against the original DOM implementation; 76 nodes alone are not proof of a bottleneck.
3. Replace procedural SVG `feTurbulence` grain with a pre-generated seamless noise tile if profiling confirms raster/compositing overhead. Preserve opacity, blend mode, scale and apparent texture. Prefer a suitable lossless asset for subtle grain; avoid compression artifacts or visible seams.
4. `BackgroundGlow` already pre-bakes its halo into a 480×320 canvas at mount. Consider moving this static artwork to a build-generated transparent asset to eliminate startup canvas work, but only if it matches the original appearance and remains sharp at target sizes.
5. Profile the large perspective floor (`width: 320%` desktop / `240%` mobile), masks and continuously animated pseudo-element. Explore a smaller repeating texture or equivalent composited plane; preserve the vanishing point, grid spacing, glow, scroll motion and seamless looping. Do not replace the moving floor with a static floor without approval.
6. Combine static layers only if they share the same coordinate space, blending and motion. Do not flatten layers that must move independently. Prefer CSS transforms and opacity for animation; do not animate expensive layout properties or dynamic blur radii unnecessarily.
7. Inspect compositor layer sizes in DevTools. Reduce overscan only to the minimum required to prevent gaps at maximum parallax displacement. Remove permanent `will-change` only where it reduces memory without creating promotion churn or new paint costs. Keep it on genuinely active layers when measurements support it.
8. Pause decorative CSS animations (`glow-float`, `grid-flow`) when the document is hidden or the effects are completely occluded; preserve visible motion through translucent overlays and resume without a jump. Avoid background work behind the intro if it is fully occluded, but resume before reveal so the composition is correct.
9. Avoid unnecessary React re-renders on active section changes by memoizing stable visual subtrees only where the React Profiler demonstrates meaningful repeated work.

**Acceptance:** Before/after screenshot comparisons at all sections and viewport sizes show equivalent gradients, grid perspective, particle distribution, grain, glow and vignette. Scroll and pointer parallax remain equivalent. Confirm reduced or non-regressing raster/compositing cost and memory on target devices.

### PERF-06 — Glassmorphism and compositor optimization

**Files:** `src/styles/globals.css`, `src/components/projects/ProjectCard.tsx`, navigation and glass-card components.

**Current issue:** `.glass-card` uses `backdrop-filter: blur(16px)`, `.glass-nav` uses 12–16px, and `.glass-pill` uses 12px at high quality. Moving backgrounds behind blurred cards may increase rendering cost. The project carousel also uses perspective, masks, transforms and hover effects. Existing balanced/low tiers already reduce or remove blur.

**Recommended fix:**

- Preserve current glass appearance at every existing device tier and retain baseline device-tier behavior; introduce no additional reductions. Profile cards in the skills/achievements sections, project carousel and fixed navigation while scrolling.
- Reduce redundant nested backdrop filters, unnecessary oversized blur regions, overlapping shadows and layer duplication if present. Keep exact visible boundaries and perceived depth.
- Where viable, use equivalent cached/translucent artwork or a pre-blurred static background for a surface whose backdrop does not actually change. Do not claim a static gradient is pixel-equivalent to live blur over moving content; validate visually.
- Do not add global `transform: translateZ(0)` or `will-change` indiscriminately. Avoid accidentally changing stacking contexts, fixed-position behavior, modal z-index or carousel perspective.
- If a simulated glass alternative would visibly change the design, leave it as an opt-in proposal requiring owner approval. Do not automatically downgrade any visual effects through the runtime performance controller.

**Acceptance:** Same card/nav appearance and hover behavior, correct overlays and stacking, lower measured paint/composite cost if modified, no visual degradation on mobile or desktop.

### PERF-07 — Optimize GSAP, Lenis, reveal animations and scroll coordination

**Files:** `src/hooks/useSmoothScroll.ts`, `src/components/typography/Reveal.tsx`, `src/animation/scrollStore.ts`, `src/components/ui/ScrollProgress.tsx`, `src/App.tsx`, `src/hooks/useKeyboardNav.ts`, all animated scenes.

**Current issue:** Lenis is driven by the GSAP ticker on eligible devices. Native scroll updates read document height; anchor updates read layout for all sections; ScrollTrigger refreshes can be expensive when repeated. Many reveal triggers initialize at mount. Active section state changes rerender `App`. These are candidates for profiling, not necessarily defects. Native touch/reduced-motion fallback, passive listeners, cached scene interpolation and cleanup are already present.

**Recommended fix:**

- Preserve Lenis on capable pointer devices and native scrolling on touch/low-tier/reduced-motion devices. Do not introduce a second smooth-scroll engine or hijack mobile touch scrolling.
- Keep scroll updates imperative through `scrollStore`; do not set React state for every pixel or frame. Keep React active-section updates restricted to actual section changes.
- Cache scroll limits/section anchors where safe and invalidate on real size/content/font/pin changes. Coalesce resize, observer and tab-change refresh requests into a single scheduled read/refresh; avoid cascading layout writes followed by reads in the same frame.
- Keep the existing `ResizeObserver` and `IntersectionObserver` logic; check whether additional observers or subscriptions would duplicate work. Preserve active-section selection and keyboard navigation.
- Profile `ScrollTrigger.update()` and `refresh()` separately. Refresh only when geometry changes, not every scroll tick. Keep Lenis/ScrollTrigger synchronization correct.
- Initialize noncritical reveal animations as sections approach the viewport if this meaningfully reduces startup work. Ensure content cannot remain hidden if the user jumps directly to a later section, resizes, uses keyboard navigation or opens an anchor link. Preserve existing delays, distances, easing and direction choreography.
- For one-time reveal animations, ensure finished triggers/tweens do not keep unnecessary resources. Use GSAP contexts and cleanup on unmount/breakpoint changes; avoid killing global triggers owned by another component.
- Inspect ticker ownership. Do not globally stop GSAP if the intro, modal or another legitimate animation still needs it. Pause only relevant animation work, and resume correctly when visibility or modal state changes.
- Profile `gsap.ticker.lagSmoothing(0)` behavior and retain/change only with evidence; avoid global settings that break the integration.
- Preserve scroll position and animation synchronization during responsive changes, tab switches, font loading, modal open/close and window resize.

**Acceptance:** No scroll jump, duplicate animation or missing reveal; navigation and deep links work; section transitions remain synchronized with model keyframes; fewer long tasks/layout calculations where confirmed by traces.

### PERF-08 — Skills scroll pinning and section keyframe correctness

**Files:** `src/scenes/SkillsScene.tsx`, `src/hooks/useSmoothScroll.ts`, `src/animation/sceneConfig.ts`, `src/animation/scrollStore.ts`, `src/scenes/ExperienceScene.tsx`.

**Current issue:** The skills section uses a GSAP pinned, scrubbed timeline on desktop and mobile. Its pin distance depends on viewport height and card count. Dynamic mobile browser chrome, orientation changes and layout refreshes can increase cost or cause scroll/keyframe drift. Experience-tab changes also trigger a refresh. The scroll store exposes `skillsPin`; confirm whether it is still needed because current model progress is mapped using measured section anchors, including pin spacers.

**Recommended fix:**

- Preserve skills sequential reveal and existing scroll presentation. Do not remove pinning or substitute an ordinary static grid solely for performance unless the owner approves a change in behavior.
- Profile pinning on short and tall mobile screens, Safari and Android Chrome. Batch refreshes and avoid recalculating pin geometry on insignificant toolbar changes; use stable viewport measurements where appropriate.
- Ensure every skill card is reachable, including on short screens and at enlarged text sizes. Respect existing reduced-motion behavior.
- Verify section anchor mapping against actual pinned spacers. Do not subtract pin duration twice. Remove unused `skillsPin` state/comment only after confirming no current consumer depends on it.
- Ensure experience-tab changes refresh anchors once, without causing a refresh loop or incorrectly moving the laptop to another section.

**Acceptance:** Correct scroll distance, no clipped cards or unexpected jumps, exact sequence of reveals, correct model synchronization at all seven sections, no excessive refresh loops.

### PERF-09 — JavaScript bundle and module-loading optimization

**Files:** `vite.config.ts`, `package.json`, `src/App.tsx`, `src/scenes/ProjectsScene.tsx`, `src/scenes/ContactScene.tsx`, `src/components/projects/ProjectModal.tsx`, `src/components/ui/ContactForm.tsx`.

**Current issue:** Vite already splits Three.js, React Three Fiber/Drei, post-processing and GSAP into manual chunks. However, manual splitting alone does not ensure that optional chunks stay off the initial request waterfall; static import relationships, module preloads and eager components may still load unnecessary code. The application currently imports all scene components eagerly.

**Recommended fix:**

- Run a production build and inspect the emitted chunk graph, compressed sizes, import relationships and actual browser network waterfall. Use a temporary bundle analyzer if necessary. Do not judge initial load by total `dist` size alone.
- Verify that mobile never requests `three`, R3F/Drei, post-processing, GLTF loader or laptop assets. Inspect emitted HTML/modulepreload links and transitive shared dependencies. If a shared chunk accidentally brings these dependencies into the initial path, adjust the import boundary or manual chunk configuration.
- Lazy-load optional interaction code such as the project detail modal on intent or near the projects section. Preload on hover/focus when appropriate and maintain fast first tap on touch devices. Avoid an empty modal or a visible loading flash.
- Evaluate deferring contact form logic until near the contact section while preserving static contact content, layout, accessibility and deep links. Reserve geometry where necessary; do not lazy-mount an entire section in a way that breaks scroll anchors or creates CLS.
- Keep critical React and hero code small. Lazy-load below-the-fold animation controllers rather than hiding essential static content behind Suspense. Avoid excessive micro-chunks or waterfall chains.
- Verify tree-shaking of GSAP plugins, Drei utilities, Three.js modules and icons. Avoid broad barrel imports when they demonstrably inflate the build. Preserve installed dependency versions unless an upgrade is justified and regression-tested.
- Audit unused packages (e.g. `nodemailer` appears unused in the inspected Resend contact flow); remove only after searching the complete repository and confirming builds and serverless functions remain valid. Removing an unused dependency may reduce install/deploy overhead without changing browser transfer size; report the distinction.
- Keep TypeScript type-checking in the build. Do not hide large-bundle warnings by raising `chunkSizeWarningLimit` as a substitute for optimization.

**Acceptance:** Reduced initial critical JS transfer/parse/evaluation time where possible; no unexpected desktop-only chunks on mobile; no broken modals, links, forms or layout; no new chunk-loading errors on repeat visits/deployments.

### PERF-10 — Font loading and typography stability

**Files:** `index.html`, `src/styles/globals.css`, `tailwind.config.js`, optionally `public/fonts/` or imported font assets under `src/`.

**Current issue:** The site requests Google Fonts for Poppins (300/400/500/600) and Libre Baskerville (400/700/italic 400). Existing non-blocking stylesheet loading and preconnects are useful, but external connections and multiple font files can delay final typography and cause layout shifts. The intro canvas also draws a font-dependent monogram.

**Recommended fix:**

- Measure font waterfalls and identify precisely which weights/styles are used above the fold and across the site. Preserve the exact family, weights, style and letter spacing.
- Consider self-hosted WOFF2 files, using appropriate licensing and preserving required notices. Subset only to character ranges actually needed, including any non-ASCII characters displayed in the portfolio. Do not cut glyphs required for existing or expected content.
- Preload only genuinely critical font faces; verify preload attributes, URLs and CORS behavior to prevent duplicate fetches. Avoid preloading every weight/style.
- Choose an appropriate `font-display` strategy and use metric-compatible fallback settings (`size-adjust`, ascent/descent/line-gap overrides) where supported and necessary. Derive metrics from the real fonts rather than guessing. Avoid noticeable shifts or incorrect font appearance.
- Preserve the monogram and intro timing; if the canvas caches fallback font glyphs, handle font readiness deliberately without blocking the entire site indefinitely.
- Remove obsolete external font requests/preconnects only if migration is complete. Verify offline/repeat-cache behavior.

**Acceptance:** Same typography and wrapping once fonts load; no meaningful font-induced CLS; faster or non-regressing cold-load typography; no missing characters or duplicate requests.

### PERF-11 — Asset payloads, image quality and caching

**Files:** `public/projects/`, `public/models/`, `public/logo.png`, `public/favicon/`, `src/components/projects/ProjectCard.tsx`, `src/components/projects/ProjectModal.tsx`, `index.html`, `netlify.toml`, `vite.config.ts`.

**Current issue:** Project covers are already WebP and small (roughly 14–47 KB in the inspected tree). The model is about 978 KB; `logo.png` is about 1.89 MB and is referenced by social metadata. Assets under `/models/*` and `/assets/*` are configured for one-year immutable caching. The fixed model filename can cause stale cache after replacement. Actual loading behavior must be verified.

**Recommended fix:**

- Keep existing high-quality project images; do not aggressively recompress small assets without evidence. Verify natural dimensions versus rendered dimensions, and use responsive `srcset`/`sizes` where it offers a real benefit. Add intrinsic dimensions or an equivalent stable aspect ratio to prevent layout shifts.
- Use native lazy loading for offscreen project covers where appropriate, and `decoding="async"` where it helps. Do not lazy-load the true LCP image if an above-the-fold image is introduced. Verify horizontal carousel and modal images are available when the user reaches them.
- Compress or right-size `logo.png` losslessly or with visually acceptable encoding, especially for social previews. Preserve Open Graph/Twitter preview compatibility, dimensions and correct metadata URLs. Verify whether it actually transfers during normal page navigation before attributing page-load gains to this change.
- Audit favicon sizes and formats, including the relatively large 512px icon, without breaking PWA/browser icon behavior. Avoid redundant downloads or preloads.
- Version/content-hash the GLB and any generated background/font assets that use immutable caching. Update every reference, preload and fallback consistently. Do not keep a mutable filename with a one-year immutable header. Leave existing assets available during deployment transitions when needed.
- Verify production Netlify response headers for HTML, hashed assets, model and fonts. HTML should revalidate appropriately so users receive new asset URLs; immutable caching is appropriate only for content-versioned assets. Verify Brotli/gzip delivery where available; do not assume compression from configuration alone.
- Keep SEO assets (`robots.txt`, `sitemap.xml`, canonical URL, JSON-LD, social metadata, `llms.txt`, and noscript content) correct. Avoid accidentally caching mutable metadata indefinitely.

**Acceptance:** No reduction in image or 3D model fidelity, no missing resources after deployments, no stale GLB after an update, correct metadata and no image-induced layout shift. Report measured network-byte changes, separating ordinary page loads from social-preview fetches.

### PERF-12 — Mobile and responsive rendering

**Files:** `src/App.tsx`, `src/lib/deviceTier.ts`, `src/styles/globals.css`, `src/components/layout/SceneSection.tsx`, `src/scenes/HeroScene.tsx`, `ProjectsScene.tsx`, `SkillsScene.tsx`, navigation components.

**Current issue:** Mobile omits the WebGL laptop, but still renders a cinematic fixed background, intro canvas, glass effects, animated project cards, pinned skills and section reveals. High-DPR mobile screens can still have significant raster/compositing costs. Browser toolbars, orientation changes and short viewports can trigger layout changes.

**Recommended fix:**

- Retain current mobile layout and absence of WebGL; verify that desktop-only assets are not loaded by mobile, including via speculative preload or a capability probe.
- Preserve all existing mobile visuals and animations. Apply the non-visual optimizations in PERF-04 through PERF-08 to reduce raster work, overscan, redundant refreshes and unnecessary allocations.
- Profile native touch scrolling on actual iOS Safari and Android Chrome; check for scroll jank, sticky/pinned content glitches, accidental horizontal overflow and fixed-layer problems.
- Audit `min-h-screen`, `vh`-based layers, pin distances and viewport observers. Use `svh`/`dvh` or stable viewport dimensions selectively if they solve a measured issue without changing intended layouts; provide compatible fallbacks.
- Ensure responsive switching around 1024px cleanly mounts/unmounts the WebGL layer without restarting the intro or losing scroll state. Verify rotation and split-screen behavior.
- Preserve mobile menu, touch target sizes, scroll-to-section actions, project card ordering, modal access and form usability. Verify browser zoom, accessibility text scaling and reduced-motion mode.
- Do not introduce a new mobile hero illustration or redesign; that is outside the optimization scope.

**Acceptance:** Equivalent mobile appearance and interactions, smooth native touch scrolling, no unexpected 3D downloads, no orientation/toolbar-induced jumps or inaccessible content.

### PERF-13 — Resource lifecycle, background suspension and resilience

**Files:** `src/App.tsx`, `src/animation/scrollStore.ts`, `src/hooks/useSmoothScroll.ts`, `src/components/layout/GlobalBackground.tsx`, `src/components/ui/PageTearIntro.tsx`, `src/components/projects/ProjectModal.tsx`, `src/three/*`.

**Current issue:** The existing background loop already sleeps on hidden tabs or modal state and listeners are generally cleaned up. The desktop WebGL loop and independent CSS animations may continue working unnecessarily. Additional lazy loading, runtime adaptation and visibility subscriptions can create leaks or duplicated work if not implemented carefully.

**Recommended fix:**

- Centralize or reuse existing visibility/modal state notifications. Stop irrelevant decorative work while hidden, fully occluded or unmounted; preserve all visible motion, including through translucent modal surfaces, and allow necessary interaction/modal animations to finish.
- Resume with current scroll/camera state, reset timing deltas and avoid long catch-up animations. Respect browser page lifecycle and back/forward cache; test `pageshow`/`pagehide` if relevant. Avoid `unload` handlers that can prevent bfcache.
- Audit cleanup of RAF callbacks, timeouts, ResizeObserver, IntersectionObserver, pointer/scroll/keyboard listeners, GSAP contexts/tweens, Lenis subscriptions and WebGL resources. Cancel scheduled idle work when unmounted.
- Test React StrictMode mount/unmount/remount in development without removing StrictMode just to conceal lifecycle issues. Measure production builds separately.
- Keep the site functional if WebGL, canvas, optional APIs, fonts or optional chunks fail. Make failures graceful and avoid repeated retry loops. Preserve the existing scene error boundary and user-accessible content.
- Investigate long-running memory growth using repeated scroll cycles, project-modal open/close, orientation changes and desktop/mobile breakpoint switches. Do not rely on immediate garbage collection or Chromium-only memory APIs as universal evidence.

**Acceptance:** No increasing listener/ticker counts, duplicate render loops, persistent detached intro canvas or monotonic memory growth attributable to the app. Hidden-tab and modal work measurably reduced where relevant, with correct resumption.

### PERF-14 — Baseline, performance regression prevention and validation

**Files:** `package.json`, optional test configuration, optional `.github/workflows/` and `docs/` performance notes.

**Current issue:** The inspected source tree does not establish a reproducible runtime performance baseline or automated regression budget. Static review cannot determine which potential bottlenecks dominate actual frame time.

**Recommended fix:**

- Build and run the actual production bundle (`npm ci`, `npm run build`, `npm run preview` or an equivalent Netlify preview for serverless-specific behavior). Do not benchmark Vite's development server.
- Capture baseline and final measurements with identical hardware, browser version, viewport, throttling and scripted interactions. Run cold and warm cache tests; collect multiple runs and report median/range rather than the best result. Use at least three runs per representative profile, more for noisy metrics.
- Record Chrome DevTools Performance traces with screenshots, Network waterfall, Main/GPU/compositor observations, Layers/paint flashing as appropriate, and Lighthouse/PageSpeed results. Use React Profiler only for component-specific diagnosis; avoid conflating profiling overhead with production performance.
- Inspect startup, idle, continuous scrolling through all seven sections, pointer movement, project carousel/modal, skills pinning and repeat navigation. For diagnostic profiling only, compare laptop-enabled and temporarily laptop-disabled desktop runs in a local test harness to isolate WebGL impact. Never ship the disabled variant or use it as the final benchmark.
- Add a lightweight performance regression check (e.g. Lighthouse CI or scripted production-build browser tests) if it fits the existing project. Pin tool/browser versions, document throttling and avoid unstable strict FPS gates on shared CI runners. CI should flag regressions without depending on live third-party email delivery.
- Do not publish fabricated metrics or treat a Lighthouse score as proof that every device runs smoothly.

---

## 5. Measurement plan and target budgets

### Core Web Vitals

| Metric | Target | Notes |
|---|---|---|
| LCP | <= 2.5 s | Good field threshold; measure first visible hero separately because the intro may obscure content. |
| INP | <= 200 ms | Good field threshold; lab tests should measure representative interactions, not claim true field INP from Lighthouse alone. |
| CLS | <= 0.1 | Good threshold; specifically check fonts, deferred content, pin spacers and model loading. |
| TBT | Aim <= 200 ms in representative Lighthouse lab runs | Diagnostic lab metric, not a substitute for field INP. |
| Scroll/animation cadence | Aim for sustainable refresh-matched rendering (e.g. 60 FPS / 16.7 ms frame budget on a 60 Hz display) | Track dropped frames and p95 frame duration, not only average FPS. No universal guarantee. |
| Mobile 3D downloads | Zero | Verify JS chunks and GLB network requests on cold mobile loads. |
| Long tasks | Reduce number and total duration during startup and scroll | Tasks >50 ms are useful diagnostics. |
| Idle CPU/GPU work | Reduce unnecessary rendering | Compare equivalent idle periods, with laptop behavior documented. |
| Memory | No leaks; reduce significant avoidable peaks | Compare after warm-up, repeated interactions and cleanup; allow for normal browser caches. |
| Critical JS transfer | Reduce from measured baseline | Define a numeric project-specific budget once the production bundle baseline is available. |

Field Core Web Vitals are assessed at the 75th percentile of real visits where sufficient field data exists. A personal site may have insufficient CrUX data; state that limitation. Do not confuse lab targets with measured field percentiles. Prioritize user-perceived readiness and smoothness rather than gaming a score.

### Required device and browser matrix

| Profile | Required checks |
|---|---|
| Low-end Android phone (real device preferred) | Cold load, touch scroll, intro, project cards, skills pin, contact |
| Mid-range Android phone | Same plus orientation change and long scrolling |
| iPhone / iOS Safari | High-DPR rendering, browser toolbar, touch scroll, modal, reduced motion |
| Tablet / narrow landscape | Breakpoint behavior, viewport resize and navigation |
| Ordinary office laptop with integrated GPU | Desktop 3D adaptation, full scroll, pointer and idle work |
| High-performance desktop/laptop | Full-quality design and animations, high-DPR desktop rendering |
| Desktop with software/disabled WebGL | Preserve existing support and error handling; full content access; document hard capability limits |
| Reduced-motion mode | Existing accessibility behavior on mobile and desktop |
| Slow network and CPU-throttled production build | Critical loading path, intro readiness, no optional assets delaying interactions |

Use DevTools emulation when physical devices are unavailable, but clearly label emulated tests and do not claim to have tested real devices. For each profile record browser, OS, viewport, DPR, refresh rate if known, hardware, connection and throttle settings.

### Standard test sequence

1. Cold load the homepage; record network/CPU trace, first paint, LCP, actual visible hero time and intro completion.
2. Interact with hero CTAs and navigation as early as possible; verify there are no blocked controls or accidental duplicate clicks.
3. Scroll from hero through all seven sections and back; record frame intervals, long tasks, layout/repaint behavior and model synchronization.
4. Move pointer across desktop sections; operate project carousel, hover/focus cards and open/close project details repeatedly.
5. Exercise skills pinning, experience tabs, keyboard shortcuts, direct section links and portfolio-version selector.
6. Verify contact form validation, loading/error states and successful response handling using a local mock or approved test environment; do not send real email during benchmarking.
7. Change viewport size/orientation, cross the 1024px breakpoint, switch tab visibility, open a modal and resume scrolling.
8. Repeat after warm-cache reload, and check long-running idle behavior and memory after repeated interaction cycles.
9. Simulate WebGL failure, slow network, reduced-motion preference and unavailable optional browser APIs.

### Visual regression requirements

Capture baseline screenshots at matching scroll positions and animation phases for hero, about, projects, experience, skills, achievements and contact. Include mobile and desktop, modal, navigation states, hover/focus states, and selected frames of the intro animation. Freeze or synchronize time-dependent motion when comparing screenshots so random frame differences are not misidentified as regressions.

Verify:

- Theme colors, serif/sans typography, spacing, alignment, gradients, borders, shadows and glass appearance.
- Particle density, depth, grain, grid spacing, perspective, glow and vignette.
- Intro tear direction, shape, paper detail, monogram, fibers, timing and easing.
- Project-card perspective, reveal choreography, skills scroll sequence and contact layout.
- Compare the laptop at matched camera/model positions, animation timestamps and DPR: geometry silhouette and detail, texture sharpness, materials, reflections, lighting, antialiasing, bloom, vignette, noise and idle/scroll/pointer motion must be preserved. Check that it appears at the intended reveal moment. No feature may undergo a visible quality reduction; revert regressions and report any infeasible optimization for separate owner review.

Use automated screenshot comparison where practical, but include manual review of intentional animations and platform-specific font rasterization. Do not require impossible pixel identity across different browsers or GPUs.

---

## 6. Implementation phases and commit strategy

### Phase 0 — Verify and baseline

- [ ] Inspect latest branch, package lock, build config and existing performance work.
- [ ] Create a dedicated optimization branch (e.g. `perf/portfolio-optimization`) if authorized; do not push directly to `main`.
- [ ] Run the production build and capture baseline waterfalls, metrics and traces.
- [ ] Capture visual references for desktop and mobile.
- [ ] Identify the top measured bottlenecks and refine the order of work.

### Phase 1 — Startup and laptop isolation

- [ ] PERF-01: Progressive initialization, hero visibility and intro completion signal.
- [ ] PERF-02: Schedule desktop WebGL initialization without a delayed visible reveal; ensure zero mobile 3D requests; preserve existing WebGL error behavior.
- [ ] PERF-09: Analyze critical JS graph and defer optional code where justified.
- [ ] PERF-10: Improve font loading without changing typography.
- [ ] Re-run cold-load measurements and visual checks.

### Phase 2 — Rendering and runtime performance

- [ ] PERF-03: Implement lightweight, testable runtime diagnostics and non-visual scheduling only if profiling justifies them.
- [ ] PERF-02: Eliminate redundant scene updates, optimize assets and shader initialization, and suspend fully invisible rendering; retain existing DPR, post-processing and visible idle animation.
- [ ] PERF-05: Optimize background layers and pre-generated artwork where measured beneficial.
- [ ] PERF-06: Profile and optimize glass/card compositing without visible degradation.
- [ ] Re-run scroll, pointer, modal and GPU/CPU measurements.

### Phase 3 — Animation, mobile and resource lifecycle

- [ ] PERF-04: Optimize paper-tear initialization, drawing, allocations and cleanup.
- [ ] PERF-07: Batch scroll/layout refreshes and defer noncritical animation setup.
- [ ] PERF-08: Validate skills pinning and keyframe synchronization.
- [ ] PERF-12: Mobile rendering and viewport checks.
- [ ] PERF-13: Pause/resume and cleanup validation.
- [ ] PERF-11: Finalize asset sizing, versioning and caching where justified.

### Phase 4 — Final verification and handoff

- [ ] PERF-14: Complete repeatable benchmarks and regression checks.
- [ ] Run type-check, production build and relevant tests.
- [ ] Compare final versus baseline metrics and visuals across the matrix.
- [ ] Document changes, evidence, limitations and rollback instructions.
- [ ] Prepare a PR or handoff patch; do not deploy or merge without authorization.

**Suggested commit titles:**

```text
perf(startup): schedule noncritical initialization and full-quality WebGL startup
perf(three): optimize full-fidelity rendering and suspend invisible work
perf(background): optimize static textures and compositing layers
perf(intro): reduce paper-tear initialization and canvas overhead
perf(scroll): coalesce refreshes and optimize animation lifecycle
perf(assets): optimize font delivery and version cached resources
test(perf): add reproducible performance and visual regression checks
```

Do not force a commit for an unneeded change. If a proposed optimization causes a visual regression or fails to improve measured performance, revert it and record why.

---

## 7. Out-of-scope observations

The source review also found possible contact endpoint rate-limiting and client-only honeypot concerns, duplicated local/production contact logic, and potentially stale project technology metadata. These are not primary website-rendering optimizations. Do not modify backend behavior, project descriptions or security configuration as part of this performance task without a separate justification and owner approval. Preserve existing contact delivery and validation.

---

## 8. Final deliverables expected from Antigravity

Provide the following in the handoff (in addition to the implemented source changes):

1. **Change summary:** issue IDs addressed, affected files, what changed, and why it improves performance.
2. **Baseline versus final metrics:** actual values with units, environment and run count; clearly identify cold/warm cache, lab/field, and measured/estimated results. Include percentage improvements only when comparable data exists.
3. **Network and bundle report:** initial JS bytes, deferred JS bytes, font/image/model transfer sizes, and proof that mobile does not request 3D assets.
4. **Rendering report:** startup contention, frame timings/dropped frames, long tasks, layout/compositing observations, idle activity and memory behavior.
5. **Visual verification:** matched before/after screenshots and animation recordings for all features, including the full-quality laptop. Confirm unchanged render settings, model assets, materials, lighting, effects and choreography; report any rejected quality-reducing proposals.
6. **Functional validation:** builds, tests, navigation, scrolling, modals, contact form mock, SEO and responsive/accessibility checks.
7. **Limitations:** devices not tested, unavailable field metrics, optimizations rejected, outstanding bottlenecks and any trade-offs requiring owner approval.
8. **Rollback guidance:** commits or configuration flags that allow reversal of risky optimizations independently.

Use this table format for the performance report:

| Device / test | Metric | Baseline | Final | Change | Evidence / notes |
|---|---|---:|---:|---:|---|
| Example: Android cold load | LCP | TBD | TBD | TBD | Production build; median of 3+ runs |
| Example: desktop scroll | p95 frame interval | TBD | TBD | TBD | Same scripted scroll and viewport |
| Example: mobile network | 3D requests | TBD | TBD | TBD | Network waterfall |

`TBD` means unmeasured. Replace it with actual evidence where available, never invented numbers.

### Definition of done

- All applicable issues have been implemented, investigated or explicitly documented as not beneficial/not feasible.
- Production build and type checks pass; relevant functional and regression tests pass.
- Performance improves measurably on representative constrained devices without meaningful regressions on high-end devices.
- Existing design and animation fidelity are preserved everywhere, including the 3D laptop. No lower-resolution rendering, disabled effects, simplified geometry, static replacement or additional device exclusions are introduced.
- No new layout shifts, broken interactions, missing content, accessibility regressions or cache/deployment failures.
- Mobile avoids desktop 3D resource downloads and rendering.
- The agent supplies evidence and clearly states limitations rather than claiming universal lag-free performance.

---

## 9. Reference documentation for implementation

Verify the applicable API behavior against the repository's installed versions before using examples from current documentation.

- [React Three Fiber — Scaling performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance)
- [Vite — Build options](https://vite.dev/config/build-options)
- [GSAP — ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/)
- [MDN — Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API)
- [MDN — requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame)
- [web.dev — Web Vitals](https://web.dev/articles/vitals)
- [web.dev — Optimize LCP](https://web.dev/articles/optimize-lcp)
- [web.dev — High-performance CSS animations](https://web.dev/articles/animations-guide)
- [Chrome DevTools — Performance](https://developer.chrome.com/docs/devtools/performance/)

---

**Final instruction:** Optimize the existing Portfolio, not its appearance. Begin with measurements, eliminate redundant work, preserve every visual and animation including the full-quality 3D laptop, and prove improvement with repeatable tests. If an optimization requires reducing any visual quality or animation fidelity, do not implement it; document the limitation for the owner. No universal lag-free guarantee is possible on hardware unable to sustain the existing effects.
