// AI Page Copier - Content Script
// Extracts main page content in Markdown format, filtering irrelevant elements

(() => {
  // Selectors for elements to skip entirely
  const SKIP_SELECTORS = [
    'nav', 'footer', 'aside',
    '[role="navigation"]', '[role="contentinfo"]', '[role="complementary"]',
    '.nav', '.navbar', '.navigation', '.menu', '.sidebar',
    '.footer', '.site-footer',
    '.ad', '.ads', '.advertisement',
    '.social', '.share', '.social-share',
    '.cookie', '.cookie-banner', '.consent',
    '.popup', '.modal', '.overlay',
    '.related-posts', '.recommended',
    '.breadcrumb', '.breadcrumbs',
    '.newsletter', '.subscribe',
    'iframe', 'script', 'style', 'noscript', 'svg', 'canvas',
    '[hidden]', '[aria-hidden="true"]',
    '.sr-only', '.visually-hidden'
  ];

  // Selectors for main content areas (priority order)
  const MAIN_CONTENT_SELECTORS = [
    'article',
    'main',
    '[role="main"]',
    '.post-content',
    '.article-content',
    '.entry-content',
    '.content',
    '.main-content',
    '#content',
    '#main',
    '.post',
    '.article'
  ];

  // Selectors for code-specific content (diff views, source code, etc.)
  const CODE_CONTENT_SELECTORS = [
    // Generic
    '.diff',
    '.diff-view',
    '.code-view',
    '.source-code',
    '.file-content',
    '.blob-code',
    '.highlight',
    '.code-container',
    '.commit-diff',
    '.file-diff',
    '.unified-diff',
    '.split-diff',
    '[data-code]',
    '.CodeMirror',
    '.monaco-editor',
    '.ace_editor',
    // GitHub
    '.blob-wrapper',
    '.js-file-content',
    '.diff-table',
    // Amazon Code Browser
    '.code-tree-content',
    '.file-viewer',
    '.diff-content',
    '.change-content',
    '[class*="diff"]',
    '[class*="code-"]',
    // Tables that might contain code/diff
    'table.diff',
    'table.code'
  ];

  // Check if element is visible
  function isVisible(element) {
    if (!element) return false;
    const style = window.getComputedStyle(element);
    return style.display !== 'none' &&
           style.visibility !== 'hidden' &&
           style.opacity !== '0' &&
           element.offsetWidth > 0 &&
           element.offsetHeight > 0;
  }

  // Check if element should be skipped
  function shouldSkip(element) {
    if (!element || element.nodeType !== Node.ELEMENT_NODE) return false;

    // Check against skip selectors
    for (const selector of SKIP_SELECTORS) {
      try {
        if (element.matches(selector)) return true;
      } catch (e) {
        // Invalid selector, skip
      }
    }

    // Skip if not visible
    if (!isVisible(element)) return true;

    return false;
  }

  // Find the main content container
  function findMainContent() {
    for (const selector of MAIN_CONTENT_SELECTORS) {
      const element = document.querySelector(selector);
      if (element && isVisible(element)) {
        return element;
      }
    }
    return document.body;
  }

  // Convert element to Markdown
  function elementToMarkdown(element, depth = 0) {
    if (!element || shouldSkip(element)) return '';

    const results = [];
    const tagName = element.tagName?.toLowerCase();

    // Handle specific elements
    switch (tagName) {
      case 'h1':
        results.push(`\n# ${getTextContent(element)}\n`);
        break;
      case 'h2':
        results.push(`\n## ${getTextContent(element)}\n`);
        break;
      case 'h3':
        results.push(`\n### ${getTextContent(element)}\n`);
        break;
      case 'h4':
        results.push(`\n#### ${getTextContent(element)}\n`);
        break;
      case 'h5':
        results.push(`\n##### ${getTextContent(element)}\n`);
        break;
      case 'h6':
        results.push(`\n###### ${getTextContent(element)}\n`);
        break;
      case 'p':
        const pText = getTextContent(element);
        if (pText.trim()) {
          results.push(`\n${pText}\n`);
        }
        break;
      case 'ul':
        results.push('\n' + processListItems(element, '-') + '\n');
        break;
      case 'ol':
        results.push('\n' + processListItems(element, '1.') + '\n');
        break;
      case 'li':
        // Handled by parent list
        break;
      case 'pre':
        const codeElement = element.querySelector('code');
        const codeText = codeElement ? codeElement.textContent : element.textContent;
        const lang = codeElement?.className?.match(/language-(\w+)/)?.[1] || '';
        results.push(`\n\`\`\`${lang}\n${codeText.trim()}\n\`\`\`\n`);
        break;
      case 'code':
        // Only handle inline code (pre > code handled above)
        if (element.parentElement?.tagName?.toLowerCase() !== 'pre') {
          results.push(`\`${element.textContent}\``);
        }
        break;
      case 'blockquote':
        const quoteText = getTextContent(element);
        if (quoteText.trim()) {
          results.push(`\n> ${quoteText.split('\n').join('\n> ')}\n`);
        }
        break;
      case 'a':
        const href = element.getAttribute('href');
        const linkText = getTextContent(element);
        if (linkText.trim() && href && !href.startsWith('#') && !href.startsWith('javascript:')) {
          results.push(`[${linkText}](${href})`);
        } else if (linkText.trim()) {
          results.push(linkText);
        }
        break;
      case 'strong':
      case 'b':
        const boldText = getTextContent(element);
        if (boldText.trim()) {
          results.push(`**${boldText}**`);
        }
        break;
      case 'em':
      case 'i':
        const italicText = getTextContent(element);
        if (italicText.trim()) {
          results.push(`*${italicText}*`);
        }
        break;
      case 'br':
        results.push('\n');
        break;
      case 'hr':
        results.push('\n---\n');
        break;
      case 'table':
        results.push('\n' + processTable(element) + '\n');
        break;
      case 'img':
        const alt = element.getAttribute('alt');
        const src = element.getAttribute('src');
        if (alt && src) {
          results.push(`![${alt}](${src})`);
        }
        break;
      default:
        // For container elements, process children
        if (element.children && element.children.length > 0) {
          for (const child of element.children) {
            results.push(elementToMarkdown(child, depth + 1));
          }
        } else {
          // Leaf element with text
          const text = getTextContent(element);
          if (text.trim() && text.length > 2) {
            results.push(text);
          }
        }
    }

    return results.join('');
  }

  // Get clean text content
  function getTextContent(element) {
    // Clone to avoid modifying original
    const clone = element.cloneNode(true);

    // Remove elements we want to skip
    SKIP_SELECTORS.forEach(selector => {
      try {
        clone.querySelectorAll(selector).forEach(el => el.remove());
      } catch (e) {
        // Invalid selector
      }
    });

    return clone.textContent?.trim() || '';
  }

  // Process list items
  function processListItems(listElement, marker) {
    const items = [];
    const listItems = listElement.querySelectorAll(':scope > li');

    listItems.forEach((li, index) => {
      const text = getTextContent(li);
      if (text.trim()) {
        const prefix = marker === '1.' ? `${index + 1}.` : marker;
        items.push(`${prefix} ${text}`);
      }
    });

    return items.join('\n');
  }

  // Process table to Markdown
  function processTable(table) {
    const rows = [];
    const headerRow = table.querySelector('thead tr') || table.querySelector('tr');

    if (headerRow) {
      const headers = Array.from(headerRow.querySelectorAll('th, td'))
        .map(cell => getTextContent(cell).trim());

      if (headers.length > 0 && headers.some(h => h)) {
        rows.push('| ' + headers.join(' | ') + ' |');
        rows.push('| ' + headers.map(() => '---').join(' | ') + ' |');
      }
    }

    const bodyRows = table.querySelectorAll('tbody tr, tr:not(:first-child)');
    bodyRows.forEach(row => {
      const cells = Array.from(row.querySelectorAll('td, th'))
        .map(cell => getTextContent(cell).trim());

      if (cells.length > 0 && cells.some(c => c)) {
        rows.push('| ' + cells.join(' | ') + ' |');
      }
    });

    return rows.join('\n');
  }

  // Lines to remove entirely (exact or pattern match)
  const JUNK_LINE_PATTERNS = [
    /^Reply$/i,
    /^Edit$/i,
    /^Comment$/i,
    /^Save$/i,
    /^Cancel$/i,
    /^Close$/i,
    /^Share$/i,
    /^Copy$/i,
    /^Delete$/i,
    /^-\s*(Comments?|Attachments?|Related items?|Audit trail|Task hierarchy)(\s*\(\d+\))?$/i,
    /^MarkdownPreview.*characters\.?/i,
    /^Format guide.*$/i,
    /^\d+\s*total\s*rollup/i,
    /^Estimated progress.*estimate\.?/i,
    /^Completed percentage.*$/i,
    /^Enter a tag to add$/i,
    /^None$/,
    /^Unassign$/i,
    /^## Planning\s*-?\s*optional\s*$/i,
    /^## Additional details\s*$/i,
  ];

  // Check if a line is junk metadata (concatenated words without spaces)
  function isJunkMetadataLine(line) {
    // Lines like "Jamie LiUnassignInfoTaskWorkflow stepCommentNone..."
    // Detect by looking for camelCase-like patterns with many capitalized words
    const stripped = line.replace(/[#*\-_|>\s]/g, '');
    if (stripped.length < 20) return false;

    // Count capital letters that start "words" mid-string
    const midCaps = (stripped.match(/[a-z][A-Z]/g) || []).length;
    const totalLen = stripped.length;

    // If many mid-string capitals relative to length, likely concatenated UI text
    return midCaps > 5 && midCaps / totalLen > 0.05;
  }

  // Clean up the final markdown
  function cleanMarkdown(text) {
    return text
      // Remove *- optional* pattern (common in form UIs)
      .replace(/\*-\s*optional\s*\*\s*/gi, '')
      // Remove "Reply" concatenated at start of text
      .replace(/^Reply([a-z\[])/gm, '$1')
      .replace(/\nReply([a-z\[])/g, '\n$1')
      // Remove Empty... placeholders
      .replace(/Empty(Estimate|Info|Creator|Date|Value)\w*/gi, '')
      // Remove "Close task" prefix on title lines
      .replace(/^Close task\[/gm, '[')
      // Remove concatenated timestamps like "2 days ago2 hours ago"
      .replace(/(\d+\s*(days?|hours?|minutes?|seconds?)\s*ago){2,}/gi, '')
      // Remove "View on SIM/JIRA/etc" links
      .replace(/\[View on \w+\]\([^)]+\)/gi, '')
      // Remove excessive newlines
      .replace(/\n{4,}/g, '\n\n\n')
      // Clean up spaces
      .replace(/[ \t]+/g, ' ')
      // Process lines
      .split('\n')
      .map(line => line.trim())
      // Filter out junk lines
      .filter(line => {
        // Keep empty lines for spacing
        if (!line) return true;
        // Check against junk patterns
        for (const pattern of JUNK_LINE_PATTERNS) {
          if (pattern.test(line)) return false;
        }
        // Check for concatenated metadata
        if (isJunkMetadataLine(line)) return false;
        return true;
      })
      .join('\n')
      // Remove duplicate blank lines
      .replace(/(\n\s*\n)+/g, '\n\n')
      .trim();
  }

  // Remove duplicate content (same paragraph appearing multiple times)
  function removeDuplicates(text) {
    const paragraphs = text.split(/\n\n+/);
    const seen = new Set();
    const unique = [];

    for (const para of paragraphs) {
      const normalized = para.trim().toLowerCase();
      if (normalized && normalized.length > 10 && !seen.has(normalized)) {
        seen.add(normalized);
        unique.push(para);
      } else if (normalized && normalized.length <= 10) {
        // Keep short paragraphs (likely headers) even if "duplicate"
        unique.push(para);
      }
    }

    return unique.join('\n\n');
  }

  // Check if text looks like code
  function looksLikeCode(text) {
    if (!text || text.length < 50) return false;
    // Code patterns: curly braces, semicolons, function calls, arrows, imports
    const codePatterns = [
      /\{[\s\S]*\}/,           // curly braces
      /;\s*$/m,                // semicolons at end of lines
      /\w+\s*\([^)]*\)/,       // function calls
      /=>/,                    // arrow functions
      /const |let |var |function |class |import |export |return /,
      /if\s*\(|for\s*\(|while\s*\(/,
      /\.\w+\(/,               // method calls
    ];
    const matches = codePatterns.filter(p => p.test(text)).length;
    return matches >= 2;
  }

  // Parse RGB color string to values
  function parseColor(colorStr) {
    const match = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (match) {
      return { r: parseInt(match[1]), g: parseInt(match[2]), b: parseInt(match[3]) };
    }
    return null;
  }

  // Check if color is greenish (added)
  function isGreenish(color) {
    if (!color) return false;
    // Green has high G relative to R and B
    return color.g > 100 && color.g > color.r * 1.2 && color.g > color.b * 1.2;
  }

  // Check if color is reddish (removed)
  function isReddish(color) {
    if (!color) return false;
    // Red has high R relative to G and B
    return color.r > 100 && color.r > color.g * 1.2 && color.r > color.b * 1.2;
  }

  // Get diff status of an element by checking its visual styling
  function getDiffStatus(element) {
    try {
      const style = window.getComputedStyle(element);
      const bgColor = parseColor(style.backgroundColor);
      const textColor = parseColor(style.color);

      // Check background color first (more reliable)
      if (isGreenish(bgColor)) return 'added';
      if (isReddish(bgColor)) return 'removed';

      // Check text color as fallback
      if (isGreenish(textColor)) return 'added';
      if (isReddish(textColor)) return 'removed';

      // Check class names as last resort
      const className = element.className?.toLowerCase() || '';
      if (className.includes('add') || className.includes('insert') || className.includes('new')) return 'added';
      if (className.includes('delet') || className.includes('remov') || className.includes('old')) return 'removed';

    } catch (e) {}
    return 'unchanged';
  }

  // Extract diff content by scanning all elements for code with color indicators
  function extractDiffContent() {
    const lines = [];
    const seenTexts = new Set();

    // Get all potential code-containing elements
    const allElements = document.querySelectorAll('*');

    allElements.forEach(el => {
      // Skip elements with children (we want leaf nodes or near-leaf)
      if (el.children.length > 3) return;

      const text = el.textContent?.trim();
      if (!text || text.length < 5 || text.length > 500) return;
      if (seenTexts.has(text)) return;

      // Check if this looks like a line of code
      const hasCodeChars = /[{};()=><]/.test(text) || /^\s*(const|let|var|if|for|return|import|export|function|class)\s/.test(text);
      if (!hasCodeChars && text.length < 20) return;

      // Check element and its parents for diff status
      let status = getDiffStatus(el);
      if (status === 'unchanged' && el.parentElement) {
        status = getDiffStatus(el.parentElement);
      }
      if (status === 'unchanged' && el.parentElement?.parentElement) {
        status = getDiffStatus(el.parentElement.parentElement);
      }

      // Only include if it's part of a diff (added or removed) or looks like code
      if (status !== 'unchanged' || looksLikeCode(text)) {
        seenTexts.add(text);
        const prefix = status === 'added' ? '+ ' : status === 'removed' ? '- ' : '  ';
        lines.push(prefix + text);
      }
    });

    if (lines.length > 5) {
      return '```diff\n' + lines.join('\n') + '\n```';
    }
    return '';
  }

  // Extract code blocks directly from page (for code browsers)
  function extractCodeContent() {
    const results = [];

    // Try diff extraction first (preserves +/- markers)
    const diffContent = extractDiffContent();
    if (diffContent) {
      return diffContent;
    }

    // Try code-specific containers
    for (const selector of CODE_CONTENT_SELECTORS) {
      try {
        const elements = document.querySelectorAll(selector);
        elements.forEach(el => {
          if (isVisible(el)) {
            const text = el.textContent?.trim();
            if (text && text.length > 20) {
              results.push('```\n' + text + '\n```');
            }
          }
        });
      } catch (e) {}
    }

    // If no code containers found, get all pre elements
    if (results.length === 0) {
      const preElements = document.querySelectorAll('pre');
      preElements.forEach(pre => {
        if (isVisible(pre)) {
          const codeEl = pre.querySelector('code');
          const text = codeEl ? codeEl.textContent : pre.textContent;
          const lang = codeEl?.className?.match(/language-(\w+)/)?.[1] || '';
          if (text?.trim()) {
            results.push('```' + lang + '\n' + text.trim() + '\n```');
          }
        }
      });
    }

    // Also get any standalone code elements not in pre
    if (results.length === 0) {
      const codeElements = document.querySelectorAll('code:not(pre code)');
      const codeTexts = [];
      codeElements.forEach(code => {
        const text = code.textContent?.trim();
        if (text && text.length > 50) {
          codeTexts.push(text);
        }
      });
      if (codeTexts.length > 0) {
        results.push('```\n' + codeTexts.join('\n') + '\n```');
      }
    }

    // Last resort: scan ALL elements for code-like text
    if (results.length === 0) {
      const allElements = document.querySelectorAll('div, span, td, tr, section');
      const seenTexts = new Set();

      allElements.forEach(el => {
        // Skip if this is a parent of something we already processed
        if (el.querySelector('div, span')) return;

        const text = el.textContent?.trim();
        if (text && text.length > 100 && text.length < 50000 && !seenTexts.has(text)) {
          if (looksLikeCode(text)) {
            seenTexts.add(text);
            results.push('```\n' + text + '\n```');
          }
        }
      });
    }

    return results.join('\n\n');
  }

  // Simple text extraction (fallback - minimal filtering)
  function extractSimpleText() {
    // Get text from body but skip obvious non-content
    const body = document.body.cloneNode(true);

    // Remove only the most essential non-content (very minimal)
    const removeSelectors = ['script', 'style', 'noscript', 'svg'];

    removeSelectors.forEach(selector => {
      try {
        body.querySelectorAll(selector).forEach(el => el.remove());
      } catch (e) {}
    });

    // Get all text
    let text = body.textContent || '';

    // Basic cleanup
    text = text
      .replace(/[\t ]+/g, ' ')
      .replace(/\n\s*\n/g, '\n\n')
      .trim();

    return text;
  }

  // Noise-tolerant extraction for code browsers - capture everything visible
  function extractAllVisibleText() {
    const body = document.body.cloneNode(true);

    // Remove only scripts and styles
    ['script', 'style', 'noscript'].forEach(tag => {
      body.querySelectorAll(tag).forEach(el => el.remove());
    });

    // Get all text content
    let text = body.innerText || body.textContent || '';

    // Minimal cleanup - preserve structure
    text = text
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .join('\n');

    return text;
  }

  // Check if this is a code browser page
  function isCodeBrowserPage() {
    const hostname = window.location.hostname;
    const codeHosts = ['code.amazon.com', 'github.com', 'gitlab.com', 'bitbucket.org', 'codebrowser'];
    return codeHosts.some(h => hostname.includes(h)) ||
           document.querySelector('.diff, .commit, .blob-code, .file-content, [class*="diff"], [class*="code-view"]');
  }

  // Main extraction function
  function extractContent() {
    // Get page title
    const title = document.title || '';
    const url = window.location.href;

    let markdown;

    // For code browser pages, use noise-tolerant extraction directly
    if (isCodeBrowserPage()) {
      // Try diff extraction first (with +/- markers)
      markdown = extractDiffContent();

      // If diff extraction didn't get much, use noise-tolerant full text
      if (!markdown || markdown.length < 500) {
        markdown = extractAllVisibleText();
      }
    } else {
      // Standard extraction for regular pages
      const mainContent = findMainContent();
      markdown = elementToMarkdown(mainContent);
      markdown = cleanMarkdown(markdown);
      markdown = removeDuplicates(markdown);

      // Check if content is too short (likely missed the real content)
      const textLength = markdown.replace(/[#*\-_|>\s`\[\]()]/g, '').length;

      if (textLength < 200) {
        // Try code-specific extraction
        const codeContent = extractCodeContent();
        if (codeContent.length > markdown.length) {
          markdown = codeContent;
        }
      }

      // If still too short, use simple extraction
      const finalTextLength = markdown.replace(/[#*\-_|>\s`\[\]()]/g, '').length;
      if (finalTextLength < 100) {
        const simpleText = extractSimpleText();
        if (simpleText.length > finalTextLength * 2) {
          markdown = simpleText;
        }
      }
    }

    // Add header with page info
    const header = `# ${title}\n\nSource: ${url}\n\n---\n\n`;

    return header + markdown;
  }

  // Wait for dynamic content with retries
  function waitForContent(maxAttempts = 5, delay = 500) {
    return new Promise(resolve => {
      let attempts = 0;

      function tryExtract() {
        attempts++;
        const content = extractContent();
        const textLength = content.replace(/[#*\-_|>\s`\[\]():\/\.]/g, '').length;

        // If we have substantial content (> 300 chars) or max attempts reached
        if (textLength > 300 || attempts >= maxAttempts) {
          resolve(content);
        } else {
          // Try again after delay
          setTimeout(tryExtract, delay);
        }
      }

      tryExtract();
    });
  }

  // Execute and return result - with optional delay for dynamic content
  if (isCodeBrowserPage()) {
    // Use retry logic for code pages (wait for content to load)
    return waitForContent(3, 1000);
  }

  return extractContent();
})();
