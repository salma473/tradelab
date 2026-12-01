import React, { useEffect, useState } from 'react';
import { Check, ClipboardCopy, Download, MessageSquarePlus, Trash2 } from 'lucide-react';
import { ExperienceViewMode, TesterFeedbackNote } from '../types';

const FEEDBACK_STORAGE_KEY = 'tradelab_tester_feedback_v1';

const QUICK_TAGS = [
  'Easy to follow',
  'Loved Scenario Drills',
  'Beginner View helped',
  'Need simpler labels',
  'Chart felt busy',
  'Signals & Whales useful',
] as const;

function loadFeedback(): TesterFeedbackNote {
  try {
    const raw = localStorage.getItem(FEEDBACK_STORAGE_KEY);
    if (!raw) {
      return { tags: [], whatFeltEasy: '', whatFeltConfusing: '', updatedAtMs: 0 };
    }
    const parsed = JSON.parse(raw) as Partial<TesterFeedbackNote>;
    return {
      tags: Array.isArray(parsed.tags) ? parsed.tags : [],
      whatFeltEasy: typeof parsed.whatFeltEasy === 'string' ? parsed.whatFeltEasy : '',
      whatFeltConfusing: typeof parsed.whatFeltConfusing === 'string' ? parsed.whatFeltConfusing : '',
      updatedAtMs: typeof parsed.updatedAtMs === 'number' ? parsed.updatedAtMs : 0,
    };
  } catch {
    return { tags: [], whatFeltEasy: '', whatFeltConfusing: '', updatedAtMs: 0 };
  }
}

interface TesterFeedbackCardProps {
  viewMode: ExperienceViewMode;
  activePairId: string;
}

export const TesterFeedbackCard: React.FC<TesterFeedbackCardProps> = ({
  viewMode,
  activePairId,
}) => {
  const [note, setNote] = useState<TesterFeedbackNote>(() => loadFeedback());
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(FEEDBACK_STORAGE_KEY, JSON.stringify(note));
    } catch {
      // Ignore storage error
    }
  }, [note]);

  const toggleTag = (tag: string) => {
    setNote((prev) => {
      const exists = prev.tags.includes(tag);
      return {
        ...prev,
        tags: exists ? prev.tags.filter((t) => t !== tag) : [...prev.tags, tag],
        updatedAtMs: Date.now(),
      };
    });
  };

  const buildSummaryText = () => {
    const lines = [
      `TradeLab Tester Notes (${new Date().toLocaleDateString('en-US')})`,
      `View Mode: ${viewMode === 'beginner' ? 'Beginner' : 'Pro'} | Pair Checked: ${activePairId}`,
      `Quick Tags: ${note.tags.length > 0 ? note.tags.join(', ') : 'None selected'}`,
      '',
      `What felt easy / helpful:`,
      note.whatFeltEasy.trim() || '(no notes entered)',
      '',
      `What felt confusing / can improve:`,
      note.whatFeltConfusing.trim() || '(no notes entered)',
    ];
    return lines.join('\n');
  };

  const handleCopy = async () => {
    const text = buildSummaryText();
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadTxt = () => {
    const text = buildSummaryText();
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tradelab-feedback-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleClear = () => {
    setNote({ tags: [], whatFeltEasy: '', whatFeltConfusing: '', updatedAtMs: 0 });
    try {
      localStorage.removeItem(FEEDBACK_STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
  };

  const hasContent =
    note.tags.length > 0 ||
    note.whatFeltEasy.trim().length > 0 ||
    note.whatFeltConfusing.trim().length > 0;

  return (
    <div className="rounded-xl border border-slate-800/90 bg-[#121A2B] p-5 space-y-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <MessageSquarePlus className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 className="font-display text-sm font-bold text-white">
              Tester Feedback &amp; Notes Helper
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Testing with friends or new learners? Jot down what worked and copy or export notes cleanly.
            </p>
          </div>
        </div>

        {hasContent && (
          <button
            type="button"
            onClick={handleClear}
            title="Clear notes"
            aria-label="Clear tester notes"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-400 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Quick Reaction Tags */}
      <div className="flex flex-wrap gap-1.5">
        {QUICK_TAGS.map((tag) => {
          const active = note.tags.includes(tag);
          return (
            <button
              key={tag}
              type="button"
              onClick={() => toggleTag(tag)}
              className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                active
                  ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                  : 'border-slate-800 bg-[#0E1523] text-slate-400 hover:text-slate-200'
              }`}
            >
              {tag}
            </button>
          );
        })}
      </div>

      <div className="space-y-2.5">
        <div>
          <label
            htmlFor="feedback-easy-input"
            className="block text-[11px] font-medium text-emerald-300 mb-1"
          >
            What felt easy or clear?
          </label>
          <textarea
            id="feedback-easy-input"
            rows={2}
            value={note.whatFeltEasy}
            onChange={(e) =>
              setNote((prev) => ({ ...prev, whatFeltEasy: e.target.value, updatedAtMs: Date.now() }))
            }
            placeholder="e.g., Scenario Drills and Safety Stop-Loss made risk super clear..."
            className="w-full rounded-lg border border-slate-800 bg-[#0B101B] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-emerald-500 focus:outline-none resize-none"
          />
        </div>

        <div>
          <label
            htmlFor="feedback-confusing-input"
            className="block text-[11px] font-medium text-amber-300 mb-1"
          >
            What felt confusing or crowded?
          </label>
          <textarea
            id="feedback-confusing-input"
            rows={2}
            value={note.whatFeltConfusing}
            onChange={(e) =>
              setNote((prev) => ({
                ...prev,
                whatFeltConfusing: e.target.value,
                updatedAtMs: Date.now(),
              }))
            }
            placeholder="e.g., Didn't know what Negative Funding meant until switching to Beginner View..."
            className="w-full rounded-lg border border-slate-800 bg-[#0B101B] px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none resize-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <span className="text-[11px] text-slate-500">Saved locally in browser</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadTxt}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#0E1523] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export .txt
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              copied
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
            }`}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Copied!
              </>
            ) : (
              <>
                <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy Summary
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
