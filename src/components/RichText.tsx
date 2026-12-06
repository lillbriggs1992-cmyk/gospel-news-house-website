import React from 'react';
import { Link } from 'react-router-dom';

/**
 * Renders plain text with safe inline [link text](url) parsing.
 * Supports internal routes (/...) and external https:// URLs without HTML injection.
 */
export const RichText: React.FC<{ text: string }> = ({ text }) => {
  const regex = /\[([^\]]+)\]\(([^)]+)\)/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const label = match[1];
    const url = match[2];
    if (url.startsWith('/')) {
      parts.push(
        <Link
          key={`${match.index}-${url}`}
          to={url}
          className="text-[#8B1E2D] underline underline-offset-4 decoration-[#8B1E2D]/40 hover:decoration-[#8B1E2D] font-medium"
        >
          {label}
        </Link>,
      );
    } else if (/^https?:\/\//i.test(url)) {
      parts.push(
        <a
          key={`${match.index}-${url}`}
          href={url}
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
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return <>{parts}</>;
};
