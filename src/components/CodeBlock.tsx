import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

interface CodeBlockProps {
  title: string;
  language: string;
  code: string;
  maxHeightClass?: string;
}

export function CodeBlock({
  title,
  language,
  code,
  maxHeightClass = 'max-h-96',
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="border border-slate-200 rounded-lg bg-white overflow-hidden">
      <div className="flex items-center justify-between gap-4 px-4 py-2.5 bg-slate-50 border-b border-slate-200">
        <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
          <span className="font-medium text-slate-900 truncate">{title}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-slate-500 uppercase whitespace-nowrap shrink-0">
            {language}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-slate-500" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre
        className={`p-4 text-xs leading-relaxed font-mono text-slate-800 bg-white overflow-auto ${maxHeightClass}`}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}
