import { useState } from 'react';
import { DocItem } from '../types';

interface DocsViewProps {
  docs: DocItem[];
}

export function DocsView({ docs }: DocsViewProps) {
  const [activeId, setActiveId] = useState<string>(docs[0]?.id ?? 'readme');
  const active = docs.find((d) => d.id === activeId) ?? docs[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Documentation &amp; Safety Notes
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Source documentation loaded directly from the TouchTune repository.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {docs.map((doc) => (
            <button
              key={doc.id}
              type="button"
              onClick={() => setActiveId(doc.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active?.id === doc.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {doc.filename}
            </button>
          ))}
        </div>
      </div>

      <article className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">{active?.title ?? 'Loading...'}</h2>
          <span className="font-mono text-xs text-slate-500">{active?.filename}</span>
        </div>
        <pre className="p-6 text-sm text-slate-700 font-sans whitespace-pre-wrap leading-relaxed overflow-x-auto max-w-4xl">
          {active?.content ?? 'Loading documentation...'}
        </pre>
      </article>
    </div>
  );
}
