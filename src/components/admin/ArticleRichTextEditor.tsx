import React, { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Pilcrow,
  Quote,
  Redo2,
  RemoveFormatting,
  Undo2,
  X,
} from 'lucide-react';
import {
  estimateReadTimeMinutes,
  sanitizeArticleHtml,
  sanitizeInlineUrl,
  stripHtmlToPlainText,
} from '../../utils/articleContent';
import { MediaImageUpload } from './MediaImageUpload';

interface ArticleRichTextEditorProps {
  editorKey: string;
  value: string;
  onChange: (cleanHtml: string) => void;
}

export const ArticleRichTextEditor: React.FC<ArticleRichTextEditorProps> = ({
  editorKey,
  value,
  onChange,
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);

  const [showLinkPanel, setShowLinkPanel] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkLabel, setLinkLabel] = useState('');
  const [linkError, setLinkError] = useState<string | null>(null);

  const [showImagePanel, setShowImagePanel] = useState(false);
  const [inlineImageUrl, setInlineImageUrl] = useState('');
  const [inlineImageCaption, setInlineImageCaption] = useState('');

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    el.innerHTML = sanitizeArticleHtml(value);
    // Initialize editor DOM only when switching article/composer key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editorKey]);

  const emitChange = () => {
    const el = editorRef.current;
    if (!el) return;
    onChange(sanitizeArticleHtml(el.innerHTML));
  };

  const saveSelection = () => {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (editorRef.current?.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  };

  const restoreSelection = () => {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    const sel = window.getSelection();
    if (!sel || !savedRangeRef.current) return;
    sel.removeAllRanges();
    sel.addRange(savedRangeRef.current);
  };

  const runCommand = (command: string, arg?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, arg);
    emitChange();
  };

  const formatBlock = (tag: 'p' | 'h2' | 'h3' | 'blockquote') => {
    editorRef.current?.focus();
    document.execCommand('formatBlock', false, `<${tag}>`);
    emitChange();
  };

  const openLinkPopover = () => {
    saveSelection();
    const selectedText = savedRangeRef.current?.toString() ?? '';
    setLinkLabel(selectedText);
    setLinkUrl('');
    setLinkError(null);
    setShowImagePanel(false);
    setShowLinkPanel((prev) => !prev);
  };

  const applyLink = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = sanitizeInlineUrl(linkUrl);
    if (!cleanUrl) {
      setLinkError('Enter a valid https:// URL or internal /route path.');
      return;
    }

    restoreSelection();
    const sel = window.getSelection();
    const hasSelectedText = Boolean(sel && sel.toString().trim().length > 0);
    const labelText = linkLabel.trim() || cleanUrl;

    if (hasSelectedText && !linkLabel.trim()) {
      document.execCommand('createLink', false, cleanUrl);
    } else if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      const anchor = document.createElement('a');
      anchor.setAttribute('href', cleanUrl);
      anchor.textContent = labelText;
      range.insertNode(anchor);
      range.setStartAfter(anchor);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    }

    emitChange();
    setShowLinkPanel(false);
    setLinkUrl('');
    setLinkLabel('');
    setLinkError(null);
  };

  const openImagePopover = () => {
    saveSelection();
    setInlineImageUrl('');
    setInlineImageCaption('');
    setShowLinkPanel(false);
    setShowImagePanel((prev) => !prev);
  };

  const insertUploadedImage = () => {
    const cleanSrc = sanitizeInlineUrl(inlineImageUrl);
    if (!cleanSrc || !editorRef.current) return;

    restoreSelection();

    const figure = document.createElement('figure');
    const img = document.createElement('img');
    img.setAttribute('src', cleanSrc);
    img.setAttribute('alt', inlineImageCaption.trim() || 'Article image');
    figure.appendChild(img);

    if (inlineImageCaption.trim()) {
      const caption = document.createElement('figcaption');
      caption.textContent = inlineImageCaption.trim();
      figure.appendChild(caption);
    }

    const trailingPara = document.createElement('p');
    trailingPara.innerHTML = '<br />';

    const sel = window.getSelection();
    if (
      sel &&
      sel.rangeCount > 0 &&
      editorRef.current.contains(sel.getRangeAt(0).commonAncestorContainer)
    ) {
      const range = sel.getRangeAt(0);
      range.deleteContents();
      const frag = document.createDocumentFragment();
      frag.appendChild(figure);
      frag.appendChild(trailingPara);
      range.insertNode(frag);
    } else {
      editorRef.current.appendChild(figure);
      editorRef.current.appendChild(trailingPara);
    }

    emitChange();
    setShowImagePanel(false);
    setInlineImageUrl('');
    setInlineImageCaption('');
  };

  const plainText = stripHtmlToPlainText(value);
  const wordCount = plainText ? plainText.split(/\s+/).length : 0;
  const estReadMins = estimateReadTimeMinutes(value);

  const toolButtonClass =
    'inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#E4E0D8] bg-white text-[#161513] hover:border-[#8B1E2D] hover:text-[#8B1E2D] transition-colors';

  return (
    <div className="border border-[#E4E0D8] bg-white">
      {/* Toolbar */}
      <div className="bg-[#FAF8F4] border-b border-[#E4E0D8] p-2.5 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => formatBlock('p')}
          className={toolButtonClass}
          title="Paragraph"
        >
          <Pilcrow className="w-3.5 h-3.5" />
          <span>Body</span>
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => formatBlock('h2')}
          className={toolButtonClass}
          title="Section Heading (H2)"
        >
          <Heading2 className="w-3.5 h-3.5" />
          <span>H2</span>
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => formatBlock('h3')}
          className={toolButtonClass}
          title="Subsection Heading (H3)"
        >
          <Heading3 className="w-3.5 h-3.5" />
          <span>H3</span>
        </button>

        <span className="h-5 w-px bg-[#E4E0D8] mx-0.5" aria-hidden="true" />

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand('bold')}
          className={toolButtonClass}
          title="Bold"
          aria-label="Bold"
        >
          <Bold className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand('italic')}
          className={toolButtonClass}
          title="Italic"
          aria-label="Italic"
        >
          <Italic className="w-3.5 h-3.5" />
        </button>

        <span className="h-5 w-px bg-[#E4E0D8] mx-0.5" aria-hidden="true" />

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand('insertUnorderedList')}
          className={toolButtonClass}
          title="Bullet List"
          aria-label="Bullet list"
        >
          <List className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand('insertOrderedList')}
          className={toolButtonClass}
          title="Numbered List"
          aria-label="Numbered list"
        >
          <ListOrdered className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => formatBlock('blockquote')}
          className={toolButtonClass}
          title="Blockquote"
          aria-label="Blockquote"
        >
          <Quote className="w-3.5 h-3.5" />
          <span>Quote</span>
        </button>

        <span className="h-5 w-px bg-[#E4E0D8] mx-0.5" aria-hidden="true" />

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={openLinkPopover}
          className={toolButtonClass}
          title="Insert Link"
        >
          <Link2 className="w-3.5 h-3.5" />
          <span>Link</span>
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={openImagePopover}
          className={toolButtonClass}
          title="Insert Image into Article"
        >
          <ImagePlus className="w-3.5 h-3.5 text-[#8B1E2D]" />
          <span>Insert Photo</span>
        </button>

        <span className="h-5 w-px bg-[#E4E0D8] mx-0.5" aria-hidden="true" />

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand('removeFormat')}
          className={toolButtonClass}
          title="Clear Formatting"
          aria-label="Clear formatting"
        >
          <RemoveFormatting className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand('undo')}
          className={toolButtonClass}
          title="Undo"
          aria-label="Undo"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => runCommand('redo')}
          className={toolButtonClass}
          title="Redo"
          aria-label="Redo"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Inline Link Insertion Drawer */}
      {showLinkPanel && (
        <div className="border-b border-[#E4E0D8] bg-[#FAF8F4] p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.12em] text-[#161513]">
            <span>Insert Editorial Link</span>
            <button
              type="button"
              onClick={() => setShowLinkPanel(false)}
              className="text-[#5C5852] hover:text-[#161513]"
              aria-label="Close link panel"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={linkLabel}
              onChange={(e) => setLinkLabel(e.target.value)}
              placeholder="Link label (optional if text selected)"
              className="sm:col-span-5 border border-[#E4E0D8] bg-white px-3 py-1.5 text-xs"
            />
            <input
              type="text"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://... or /artists/adaeze-nwachukwu"
              className="sm:col-span-5 border border-[#E4E0D8] bg-white px-3 py-1.5 text-xs font-mono"
            />
            <button
              type="button"
              onClick={applyLink}
              className="sm:col-span-2 bg-[#8B1E2D] text-white px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.1em] hover:bg-[#6E1522]"
            >
              Apply
            </button>
          </div>
          {linkError && <p className="text-xs text-[#8B1E2D]">{linkError}</p>}
        </div>
      )}

      {/* Inline Photo Upload & Insertion Drawer */}
      {showImagePanel && (
        <div className="border-b border-[#E4E0D8] bg-[#FAF8F4] p-4 space-y-3">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-[0.12em] text-[#161513]">
            <span>Upload &amp; Insert Photo Into Article</span>
            <button
              type="button"
              onClick={() => setShowImagePanel(false)}
              className="text-[#5C5852] hover:text-[#161513]"
              aria-label="Close photo insertion panel"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <MediaImageUpload
            label="In-Article Photo"
            folder="articles"
            value={inlineImageUrl}
            onChange={setInlineImageUrl}
            allowRemove
            previewAspectClass="aspect-[16/9] max-h-56"
          />
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={inlineImageCaption}
              onChange={(e) => setInlineImageCaption(e.target.value)}
              placeholder="Photo caption or credit (optional)"
              className="flex-1 border border-[#E4E0D8] bg-white px-3 py-2 text-xs"
            />
            <button
              type="button"
              disabled={!inlineImageUrl}
              onClick={insertUploadedImage}
              className="bg-[#161513] text-white px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#8B1E2D] disabled:opacity-40"
            >
              Insert Photo Into Body
            </button>
          </div>
        </div>
      )}

      {/* Rich-Text Editable Canvas */}
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={emitChange}
        onBlur={() => {
          saveSelection();
          emitChange();
        }}
        role="textbox"
        aria-multiline="true"
        aria-label="Article content editor"
        className="min-h-[340px] max-h-[640px] overflow-y-auto px-5 py-4 text-[16px] leading-[1.75] text-[#22201D] focus:outline-none [&>h2]:font-editorial [&>h2]:text-2xl [&>h2]:font-bold [&>h2]:text-[#161513] [&>h2]:mt-5 [&>h2]:mb-2 [&>h3]:font-editorial [&>h3]:text-xl [&>h3]:font-bold [&>h3]:text-[#161513] [&>h3]:mt-4 [&>h3]:mb-1.5 [&>p]:my-2.5 [&>ul]:list-disc [&>ul]:pl-6 [&>ul]:my-3 [&>ol]:list-decimal [&>ol]:pl-6 [&>ol]:my-3 [&>blockquote]:border-l-4 [&>blockquote]:border-[#8B1E2D] [&>blockquote]:bg-[#FAF8F4] [&>blockquote]:px-4 [&>blockquote]:py-3 [&>blockquote]:my-4 [&>blockquote]:italic [&>figure]:my-4 [&>figure]:border [&>figure]:border-[#E4E0D8] [&>figure]:bg-[#FAF8F4] [&>figure]:p-2 [&>figure_img]:max-h-72 [&>figure_img]:w-full [&>figure_img]:object-cover [&>figure_figcaption]:text-xs [&>figure_figcaption]:text-[#5C5852] [&>figure_figcaption]:mt-1.5 [&>a]:text-[#8B1E2D] [&>a]:underline"
      />

      {/* Footer Stats Bar */}
      <div className="bg-[#FAF8F4] border-t border-[#E4E0D8] px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#5C5852]">
        <span>
          Supports headings (H2/H3), bold, italic, links, bullet &amp; numbered lists, blockquotes,
          and uploaded photos.
        </span>
        <span>
          {wordCount} words · ~{estReadMins} min read
        </span>
      </div>
    </div>
  );
};
