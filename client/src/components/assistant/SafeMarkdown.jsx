/**
 * Lightweight, XSS-safe Markdown renderer built strictly with React elements.
 * Supports **bold**, bullet lists (- or *), and paragraphs / line breaks.
 * Never uses dangerouslySetInnerHTML.
 */
function renderInline(text, keyPrefix) {
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={`${keyPrefix}-b-${idx}`} className="font-bold text-stone-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={`${keyPrefix}-t-${idx}`}>{part}</span>;
  });
}

export function SafeMarkdown({ content = '' }) {
  const lines = String(content).split(/\r?\n/);
  const blocks = [];
  let listBuffer = [];

  const flushList = (keyIdx) => {
    if (listBuffer.length === 0) return;
    blocks.push(
      <ul key={`ul-${keyIdx}`} className="my-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed">
        {listBuffer.map((item, idx) => (
          <li key={`li-${keyIdx}-${idx}`} className="marker:text-forest-600">
            {renderInline(item, `li-${keyIdx}-${idx}`)}
          </li>
        ))}
      </ul>
    );
    listBuffer = [];
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList(idx);
      return;
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      listBuffer.push(trimmed.replace(/^[-*•]\s+/, ''));
    } else {
      flushList(idx);
      blocks.push(
        <p key={`p-${idx}`} className="text-sm leading-relaxed my-1.5 first:mt-0 last:mb-0">
          {renderInline(trimmed, `p-${idx}`)}
        </p>
      );
    }
  });

  flushList(lines.length);

  return <div className="space-y-0.5 text-stone-700">{blocks}</div>;
}
