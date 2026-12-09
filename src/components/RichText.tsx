import React from 'react';
import { Link } from 'react-router-dom';
import { sanitizeInlineUrl } from '../utils/articleContent';

/**
 * Renders inline formatting safely into React elements without HTML injection.
 * Supports **bold**, *italic*, and [link text](url) for internal (/...) and http(s) URLs.
 */
export const RichText: React.FC<{ text: string }> = ({ text }) => {
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const keyBase = `${match.index}-${token.length}`;

    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={keyBase} className="font-semibold text-[#161513]">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={keyBase} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch) {
        const label = linkMatch[1];
        const safeUrl = sanitizeInlineUrl(linkMatch[2]);
        if (safeUrl.startsWith('/')) {
          parts.push(
            <Link
              key={`${keyBase}-${safeUrl}`}
              to={safeUrl}
              className="text-[#8B1E2D] underline underline-offset-4 decoration-[#8B1E2D]/40 hover:decoration-[#8B1E2D] font-medium"
            >
              {label}
            </Link>,
          );
        } else if (safeUrl) {
          parts.push(
            <a
              key={`${keyBase}-${safeUrl}`}
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#8B1E2D] underline underline-offset-4 decoration-[#8B1E2D]/40 hover:decoration-[#8B1E2D] font-medium"
            >
              {label}
            </a>,
          );
        } else {
          parts.push(label);
        }
      }
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return <>{parts}</>;
};
