import { ArticleBlock } from '../types';

/**
 * Validates URLs used inside article body links and embedded images.
 * Rejects javascript:, data:, vbscript:, and protocol-relative // links.
 */
export function sanitizeInlineUrl(raw: string | undefined | null): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    // Reject invalid URLs
  }
  return '';
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function inlineTokensToSafeHtml(text: string): string {
  // Convert inline markdown-style tokens (**bold**, *italic*, [label](url)) into safe HTML tags
  let out = escapeHtml(text);

  // Links: [label](url)
  out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_m, label: string, rawUrl: string) => {
    const cleanUrl = sanitizeInlineUrl(rawUrl);
    if (!cleanUrl) return label;
    return `<a href="${escapeHtml(cleanUrl)}">${label}</a>`;
  });

  // Bold: **text**
  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  // Italic: *text*
  out = out.replace(/\*([^*]+)\*/g, '<em>$1</em>');

  return out;
}

/**
 * Converts structured ArticleBlock[] into clean canonical HTML for the rich-text editor.
 */
export function blocksToCleanHtml(blocks: ArticleBlock[]): string {
  if (!blocks || blocks.length === 0) return '<p></p>';
  return blocks
    .map((block) => {
      switch (block.type) {
        case 'subheading':
          return `<h2>${inlineTokensToSafeHtml(block.text)}</h2>`;
        case 'subheading_h3':
          return `<h3>${inlineTokensToSafeHtml(block.text)}</h3>`;
        case 'quote': {
          const quoteBody = inlineTokensToSafeHtml(block.text);
          const attr = block.attribution?.trim()
            ? `<cite>${escapeHtml(block.attribution.trim())}</cite>`
            : '';
          return `<blockquote><p>${quoteBody}</p>${attr}</blockquote>`;
        }
        case 'bullet_list': {
          const items = block.items
            .filter((item) => item.trim())
            .map((item) => `<li>${inlineTokensToSafeHtml(item)}</li>`)
            .join('');
          return items ? `<ul>${items}</ul>` : '';
        }
        case 'ordered_list': {
          const items = block.items
            .filter((item) => item.trim())
            .map((item) => `<li>${inlineTokensToSafeHtml(item)}</li>`)
            .join('');
          return items ? `<ol>${items}</ol>` : '';
        }
        case 'image': {
          const safeSrc = sanitizeInlineUrl(block.url);
          if (!safeSrc) return '';
          const caption = block.caption?.trim() || '';
          return `<figure><img src="${escapeHtml(safeSrc)}" alt="${escapeHtml(caption || 'Article image')}" />${
            caption ? `<figcaption>${escapeHtml(caption)}</figcaption>` : ''
          }</figure>`;
        }
        case 'youtube': {
          const safeUrl = sanitizeInlineUrl(block.url);
          if (!safeUrl) return '';
          const caption = block.caption?.trim() || 'Watch video';
          return `<p><a href="${escapeHtml(safeUrl)}">${escapeHtml(caption)}</a></p>`;
        }
        case 'paragraph':
        default:
          return `<p>${inlineTokensToSafeHtml(block.text)}</p>`;
      }
    })
    .filter(Boolean)
    .join('\n');
}

function serializeInlineChildrenToRichText(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent ?? '';
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return '';
  }

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  if (tag === 'br') return ' ';

  const inner = Array.from(el.childNodes).map(serializeInlineChildrenToRichText).join('');

  if (tag === 'strong' || tag === 'b') {
    const clean = inner.trim();
    return clean ? `**${clean}**` : '';
  }
  if (tag === 'em' || tag === 'i') {
    const clean = inner.trim();
    return clean ? `*${clean}*` : '';
  }
  if (tag === 'a') {
    const safeHref = sanitizeInlineUrl(el.getAttribute('href'));
    const label = inner.trim() || safeHref;
    if (!safeHref) return label;
    return `[${label}](${safeHref})`;
  }

  return inner;
}

/**
 * Sanitizes DOM or HTML string into a strict allowlist of semantic tags with safe attributes only.
 */
export function sanitizeArticleHtml(rawHtml: string): string {
  const input = (rawHtml ?? '').trim();
  if (!input) return '<p></p>';

  if (typeof DOMParser === 'undefined') {
    return `<p>${escapeHtml(input.replace(/<[^>]*>/g, ' ').trim())}</p>`;
  }

  const doc = new DOMParser().parseFromString(input, 'text/html');

  const cleanInlineNode = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return escapeHtml(node.textContent ?? '');
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return '';

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === 'script' || tag === 'style' || tag === 'iframe' || tag === 'object') {
      return '';
    }
    if (tag === 'br') return '<br />';

    const inner = Array.from(el.childNodes).map(cleanInlineNode).join('');

    if (tag === 'strong' || tag === 'b') {
      return inner.trim() ? `<strong>${inner}</strong>` : '';
    }
    if (tag === 'em' || tag === 'i') {
      return inner.trim() ? `<em>${inner}</em>` : '';
    }
    if (tag === 'a') {
      const safeHref = sanitizeInlineUrl(el.getAttribute('href'));
      if (!safeHref) return inner;
      return `<a href="${escapeHtml(safeHref)}">${inner || escapeHtml(safeHref)}</a>`;
    }

    return inner;
  };

  const parts: string[] = [];

  const processBlockNode = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const txt = (node.textContent ?? '').trim();
      if (txt) parts.push(`<p>${escapeHtml(txt)}</p>`);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;

    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();

    if (tag === 'script' || tag === 'style' || tag === 'iframe' || tag === 'object') {
      return;
    }

    if (tag === 'h1' || tag === 'h2') {
      const inner = Array.from(el.childNodes).map(cleanInlineNode).join('').trim();
      if (inner) parts.push(`<h2>${inner}</h2>`);
      return;
    }
    if (tag === 'h3' || tag === 'h4') {
      const inner = Array.from(el.childNodes).map(cleanInlineNode).join('').trim();
      if (inner) parts.push(`<h3>${inner}</h3>`);
      return;
    }
    if (tag === 'blockquote') {
      const citeEl = el.querySelector('cite');
      const citeText = citeEl?.textContent?.trim() ?? '';
      const clone = el.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('cite').forEach((c) => c.remove());
      const inner = Array.from(clone.childNodes).map(cleanInlineNode).join('').trim();
      if (inner) {
        parts.push(
          `<blockquote><p>${inner}</p>${citeText ? `<cite>${escapeHtml(citeText)}</cite>` : ''}</blockquote>`,
        );
      }
      return;
    }
    if (tag === 'ul' || tag === 'ol') {
      const items = Array.from(el.querySelectorAll(':scope > li'))
        .map((li) => Array.from(li.childNodes).map(cleanInlineNode).join('').trim())
        .filter(Boolean)
        .map((item) => `<li>${item}</li>`)
        .join('');
      if (items) parts.push(`<${tag}>${items}</${tag}>`);
      return;
    }
    if (tag === 'figure') {
      const img = el.querySelector('img');
      const src = sanitizeInlineUrl(img?.getAttribute('src'));
      if (!src) return;
      const cap =
        el.querySelector('figcaption')?.textContent?.trim() ||
        img?.getAttribute('alt')?.trim() ||
        '';
      parts.push(
        `<figure><img src="${escapeHtml(src)}" alt="${escapeHtml(cap || 'Article image')}" />${
          cap ? `<figcaption>${escapeHtml(cap)}</figcaption>` : ''
        }</figure>`,
      );
      return;
    }
    if (tag === 'img') {
      const src = sanitizeInlineUrl(el.getAttribute('src'));
      if (!src) return;
      const alt = el.getAttribute('alt')?.trim() || '';
      parts.push(
        `<figure><img src="${escapeHtml(src)}" alt="${escapeHtml(alt || 'Article image')}" />${
          alt ? `<figcaption>${escapeHtml(alt)}</figcaption>` : ''
        }</figure>`,
      );
      return;
    }
    if (tag === 'p' || tag === 'div') {
      const nestedImg = el.querySelector(':scope > img');
      if (nestedImg && (el.textContent ?? '').trim().length === 0) {
        processBlockNode(nestedImg);
        return;
      }
      const hasBlockChildren = Array.from(el.children).some((child) =>
        ['p', 'div', 'h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'blockquote', 'figure'].includes(
          child.tagName.toLowerCase(),
        ),
      );
      if (hasBlockChildren) {
        Array.from(el.childNodes).forEach(processBlockNode);
        return;
      }
      const inner = Array.from(el.childNodes).map(cleanInlineNode).join('').trim();
      if (inner && inner !== '<br />') {
        parts.push(`<p>${inner}</p>`);
      }
      return;
    }

    const fallback = cleanInlineNode(el).trim();
    if (fallback) parts.push(`<p>${fallback}</p>`);
  };

  Array.from(doc.body.childNodes).forEach(processBlockNode);
  return parts.length > 0 ? parts.join('\n') : '<p></p>';
}

/**
 * Parses sanitized rich-text HTML into typed ArticleBlock[] for safe React rendering
 * without using dangerouslySetInnerHTML.
 */
export function parseCleanHtmlToBlocks(rawContent: string): ArticleBlock[] {
  const input = (rawContent ?? '').trim();
  if (!input) return [];

  // Plain-text fallback when content does not contain HTML tags
  if (!/<[a-z][\s\S]*>/i.test(input)) {
    return input
      .split(/\n{2,}/)
      .map((para) => para.trim())
      .filter(Boolean)
      .map((para) => ({ type: 'paragraph', text: para }));
  }

  if (typeof DOMParser === 'undefined') {
    return [{ type: 'paragraph', text: input.replace(/<[^>]*>/g, ' ').trim() }];
  }

  const cleanHtml = sanitizeArticleHtml(input);
  const doc = new DOMParser().parseFromString(cleanHtml, 'text/html');
  const blocks: ArticleBlock[] = [];

  Array.from(doc.body.children).forEach((el) => {
    const tag = el.tagName.toLowerCase();
    if (tag === 'h2') {
      const text = Array.from(el.childNodes).map(serializeInlineChildrenToRichText).join('').trim();
      if (text) blocks.push({ type: 'subheading', text });
      return;
    }
    if (tag === 'h3') {
      const text = Array.from(el.childNodes).map(serializeInlineChildrenToRichText).join('').trim();
      if (text) blocks.push({ type: 'subheading_h3', text });
      return;
    }
    if (tag === 'blockquote') {
      const cite = el.querySelector('cite')?.textContent?.trim() || undefined;
      const clone = el.cloneNode(true) as HTMLElement;
      clone.querySelectorAll('cite').forEach((c) => c.remove());
      const text = Array.from(clone.childNodes).map(serializeInlineChildrenToRichText).join('').trim();
      if (text) blocks.push({ type: 'quote', text, attribution: cite });
      return;
    }
    if (tag === 'ul') {
      const items = Array.from(el.querySelectorAll(':scope > li'))
        .map((li) => Array.from(li.childNodes).map(serializeInlineChildrenToRichText).join('').trim())
        .filter(Boolean);
      if (items.length > 0) blocks.push({ type: 'bullet_list', items });
      return;
    }
    if (tag === 'ol') {
      const items = Array.from(el.querySelectorAll(':scope > li'))
        .map((li) => Array.from(li.childNodes).map(serializeInlineChildrenToRichText).join('').trim())
        .filter(Boolean);
      if (items.length > 0) blocks.push({ type: 'ordered_list', items });
      return;
    }
    if (tag === 'figure') {
      const img = el.querySelector('img');
      const url = sanitizeInlineUrl(img?.getAttribute('src'));
      if (!url) return;
      const caption =
        el.querySelector('figcaption')?.textContent?.trim() ||
        img?.getAttribute('alt')?.trim() ||
        '';
      blocks.push({ type: 'image', url, caption });
      return;
    }
    const text = Array.from(el.childNodes).map(serializeInlineChildrenToRichText).join('').trim();
    if (text) blocks.push({ type: 'paragraph', text });
  });

  return blocks;
}

export function stripHtmlToPlainText(rawHtml: string): string {
  if (!rawHtml) return '';
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(rawHtml, 'text/html');
    return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
  }
  return rawHtml.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function estimateReadTimeMinutes(rawHtml: string): number {
  const plain = stripHtmlToPlainText(rawHtml);
  const words = plain ? plain.split(/\s+/).length : 0;
  return Math.max(1, Math.min(45, Math.ceil(words / 200)));
}
