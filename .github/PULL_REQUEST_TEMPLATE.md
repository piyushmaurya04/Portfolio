## ✨ Summary

<!-- Briefly describe what this PR changes and why. -->

- **Related issue / context:** <!-- Closes #123 or N/A -->

---

## 🏷️ Type of Change

- [ ] 🚀 Feature (`feat:`) — new section, animation, or capability
- [ ] 🐛 Bug fix (`fix:`) — resolves a UI, scroll, WebGL, or functional issue
- [ ] 🎨 UI / Motion / 3D (`style:` / `feat:`) — styling, GSAP, Lenis, or Three.js updates
- [ ] 🔍 SEO / Metadata — updates to `index.html`, Schema.org JSON-LD, `robots.txt`, `sitemap.xml`, or `llms.txt`
- [ ] 🧹 Refactor / Chore (`refactor:` / `chore:`) — cleanup, build, or config changes
- [ ] 📝 Documentation (`docs:`) — `README.md` or comments

---

## 📂 Key Changes

- <!-- File / component updated and what changed -->
- <!-- File / component updated and what changed -->

---

## 🧪 Build & Verification Checks

- [ ] `npm run lint` (`tsc --noEmit`) passes with zero TypeScript errors
- [ ] `npm run build` (`tsc --noEmit -p tsconfig.json && vite build`) succeeds cleanly
- [ ] Checked locally with `npm run dev` or `npm run preview`

---

## 📱 Responsive, Motion & 3D Checkpoints

- [ ] 🖥️ **Desktop (`>= 1024px`)**: Verified layout, `WebGLScene` rendering, scroll sync, and interactive modals
- [ ] 📲 **Mobile (`< 1024px`)**: Verified touch scrolling (including modals/drawers), responsive typography, and no horizontal overflow
- [ ] 🎞️ **Motion & Accessibility**: `prefers-reduced-motion: reduce`, keyboard navigation, focus states, and contrast remain intact
- [ ] 🚫 **Console Clean**: No uncaught runtime errors or WebGL warnings in DevTools

---

## 🔐 Security, Assets & Deployment Checkpoints

- [ ] 🔑 No API keys, tokens, or `.env` secrets included in the diff
- [ ] ⚡ Netlify serverless function (`netlify/functions/contact.mjs`) & dev middleware tested if contact flow changed
- [ ] 🌐 Static SEO/public assets (`public/robots.txt`, `public/sitemap.xml`, `public/llms.txt`, `index.html` JSON-LD) stay accurate if metadata changed
- [ ] 🗑️ No unused files, debug logs, or temporary artifacts left behind

---

## 📸 Screenshots / Screen Recordings *(if UI changed)*

| Before | After |
|---|---|
| <!-- Paste before screenshot or N/A --> | <!-- Paste after screenshot or N/A --> |

---

## 👀 Notes for Reviewers

<!-- Highlight any specific edge cases, trade-offs, or follow-ups. -->
