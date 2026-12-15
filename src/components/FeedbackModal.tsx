import React, { useState } from 'react';
import { CheckCircle2, Send, Upload, X } from 'lucide-react';
import { FeedbackType, OwnerUser } from '../types';
import { TranslationBundle } from '../lib/i18n';
import { ALL_CATEGORIES } from '../lib/newsEngine';
import { submitFeedbackTip, uploadNewsMediaFile } from '../services/firestoreService';

interface FeedbackModalProps {
  open: boolean;
  initialSubject?: string;
  owner: OwnerUser | null;
  t: TranslationBundle;
  onClose: () => void;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  open,
  initialSubject = '',
  owner,
  t,
  onClose,
}) => {
  const [type, setType] = useState<FeedbackType>('news_tip');
  const [subject, setSubject] = useState(initialSubject);
  const [category, setCategory] = useState('sri_lanka');
  const [message, setMessage] = useState('');
  const [contactName, setContactName] = useState(owner?.displayName || '');
  const [contactEmail, setContactEmail] = useState(owner?.email || '');
  const [mediaUrl, setMediaUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (!open) return null;

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const url = await uploadNewsMediaFile(file, owner?.uid || 'visitor', 'tip-attachments');
      setMediaUrl(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Media upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (subject.trim().length < 3) {
      setError('Please enter a subject of at least 3 characters.');
      return;
    }
    if (message.trim().length < 10) {
      setError('Please provide details of at least 10 characters.');
      return;
    }
    if (contactName.trim().length < 1) {
      setError('Please enter your name or alias.');
      return;
    }

    setSubmitting(true);
    try {
      const id = `tip_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      await submitFeedbackTip({
        id,
        type,
        subject: subject.trim(),
        message: message.trim(),
        category,
        mediaUrl: mediaUrl.trim(),
        contactName: contactName.trim(),
        contactEmail: contactEmail.trim(),
      });
      setSubmitted(true);
      setSubject('');
      setMessage('');
      setMediaUrl('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tip-modal-title"
    >
      <div className="w-full max-w-lg rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xl">
        <div className="bg-[#0B132B] text-white px-6 py-4 flex items-start justify-between gap-4 border-b-2 border-red-700">
          <div>
            <h2 id="tip-modal-title" className="text-lg font-bold">
              {t.submitTipTitle}
            </h2>
            <p className="mt-1 text-xs text-slate-300">{t.submitTipSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              onClose();
            }}
            aria-label="Close submission modal"
            className="p-1.5 rounded-md text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {submitted ? (
            <div className="py-6 text-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-3" aria-hidden="true" />
              <h3 className="text-lg font-bold text-stone-900 dark:text-stone-100">
                Received by AM PM NEWS MEDIA
              </h3>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                Thank you. Your submission has been delivered securely to the newsroom owner.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  onClose();
                }}
                className="mt-5 px-5 py-2 rounded-md bg-red-700 text-white text-sm font-semibold hover:bg-red-800"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              {error && (
                <div className="p-3 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-800 dark:text-red-300">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="tip-type" className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Type
                  </label>
                  <select
                    id="tip-type"
                    value={type}
                    onChange={(e) => setType(e.target.value as FeedbackType)}
                    className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-stone-900 dark:text-stone-100"
                  >
                    <option value="news_tip">Breaking News Tip</option>
                    <option value="feedback">Reader Feedback</option>
                    <option value="correction">Editorial Correction</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="tip-category" className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Category
                  </label>
                  <select
                    id="tip-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-stone-900 dark:text-stone-100"
                  >
                    {ALL_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {t.categories[cat]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="tip-subject" className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                  Subject / Headline
                </label>
                <input
                  id="tip-subject"
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary"
                  className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-stone-900 dark:text-stone-100"
                />
              </div>

              <div>
                <label htmlFor="tip-message" className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                  Details
                </label>
                <textarea
                  id="tip-message"
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share news details, location, or feedback..."
                  className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-stone-900 dark:text-stone-100"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="tip-name" className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Your Name
                  </label>
                  <input
                    id="tip-name"
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Name or alias"
                    className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-stone-900 dark:text-stone-100"
                  />
                </div>
                <div>
                  <label htmlFor="tip-email" className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                    Email (Optional)
                  </label>
                  <input
                    id="tip-email"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="For follow-up"
                    className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-stone-900 dark:text-stone-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 dark:text-stone-300 mb-1">
                  Optional Photo / Video Evidence
                </label>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-stone-300 dark:border-slate-700 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-slate-800 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{uploading ? 'Uploading...' : 'Attach File'}</span>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleFileUpload(file);
                      }}
                    />
                  </label>
                  {mediaUrl && (
                    <span className="text-xs text-emerald-700 dark:text-emerald-400">
                      Attached successfully
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-md border border-stone-300 dark:border-slate-700 text-xs font-medium text-stone-700 dark:text-stone-200 hover:bg-stone-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-red-700 text-white text-xs font-semibold hover:bg-red-800 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{submitting ? 'Submitting...' : 'Submit'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
