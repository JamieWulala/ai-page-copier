# AI Page Copier - Chrome Extension

## Project Overview

A Chrome extension that extracts and copies page content in Markdown format, optimized for feeding to AI assistants. Filters out irrelevant UI noise and preserves meaningful content including tables, code blocks, and diff views.

## Key Features

- **One-click copy** - Click extension icon → Copy Page Content → Paste to AI
- **Smart filtering** - Removes navigation, ads, sidebars, form UI noise
- **Markdown output** - Headings, tables, code blocks, lists preserved
- **Code browser support** - Detects diff views with +/- markers based on visual colors (green=added, red=removed)
- **Dynamic content handling** - Retries extraction for JS-heavy pages

## File Structure

```
ai-page-copier/
├── manifest.json      # Extension config (Manifest V3)
├── content.js         # Main extraction logic
├── popup.html         # Extension popup UI
├── popup.js           # Popup button handler
├── icons/             # Extension icons
├── claude.md          # This file
└── backlog.md         # Project backlog
```

## Technical Details

### Content Extraction Strategy

1. **Find main content** - Look for `article`, `main`, `[role="main"]`, etc.
2. **Filter noise** - Skip nav, footer, aside, ads, hidden elements
3. **Convert to Markdown** - Preserve structure with headings, lists, tables, code
4. **Clean up** - Remove duplicate content, junk lines, form placeholders
5. **Fallback for code pages** - Detect by visual colors, retry with delays

### Diff Detection (Code Browsers)

- Scans all elements for code-like text
- Checks computed `backgroundColor` and `color` CSS properties
- Green-ish (G > R, G > B) → `+` added
- Red-ish (R > G, R > B) → `-` removed
- Outputs in ```diff format

## Development

### Load Extension (Development)

1. Open `chrome://extensions/`
2. Enable "Developer mode"
3. Click "Load unpacked"
4. Select this folder

### Testing

- Test on various page types: articles, documentation, task trackers, code browsers
- Verify tables and code blocks are preserved
- Check that navigation/UI noise is filtered

## Known Limitations

- Heavy JS frameworks may need longer delays
- Virtualized content (only visible rows rendered) may not be captured
- Shadow DOM content may not be accessible
