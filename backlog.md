# AI Page Copier - Backlog

## Priority 1 - Setup

- [ ] **Create Git repository**
  - Initialize git repo
  - Create .gitignore for node_modules, .DS_Store, etc.
  - Initial commit with all current files

- [ ] **Publish extension to Chrome Web Store**
  - Create developer account ($5 one-time fee)
  - Prepare store listing (description, screenshots)
  - Create proper icons (16x16, 48x48, 128x128)
  - Submit for review

---

## Priority 2 - Improvements

- [ ] **Better code browser support**
  - Test on GitHub, GitLab, Bitbucket
  - Add specific selectors for common code browsers
  - Handle virtualized/lazy-loaded content

- [ ] **Keyboard shortcut**
  - Add configurable keyboard shortcut (e.g., Ctrl+Shift+C)
  - Update manifest.json with commands

- [ ] **Options page**
  - Allow users to customize filtering rules
  - Toggle markdown vs plain text output
  - Adjust delay for dynamic content

---

## Priority 3 - Future Ideas

- [ ] **Context menu integration**
  - Right-click → "Copy for AI" on selected text

- [ ] **Multiple output formats**
  - Plain text option
  - HTML option
  - JSON structured output

- [ ] **Page summary mode**
  - Use AI to generate summary instead of full content

---

## Completed

- [x] Initial extension implementation
- [x] Markdown output with tables, code blocks, headings
- [x] Noise filtering (nav, footer, ads, form UI)
- [x] Dynamic content retry for code browsers
- [x] Diff detection by visual color (green/red)
