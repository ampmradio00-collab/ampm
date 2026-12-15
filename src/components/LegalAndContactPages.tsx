import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { TranslationBundle } from '../lib/i18n';
import { submitFeedbackTip } from '../services/firestoreService';

interface LegalAndContactProps {
  page: 'privacy' | 'terms' | 'contact';
  t: TranslationBundle;
  onBack: () => void;
}

export const LegalAndContactPages: React.FC<LegalAndContactProps> = ({ page, t, onBack }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 1 || subject.trim().length < 3 || message.trim().length < 10) {
      setError('Please complete your name, a subject (3+ chars), and your message (10+ chars).');
      return;
    }
    setSending(true);
    try {
      const id = `contact_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await submitFeedbackTip({
        id,
        type: 'contact',
        subject: subject.trim(),
        message: message.trim(),
        category: 'general',
        contactName: name.trim(),
        contactEmail: email.trim(),
      });
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 dark:text-stone-300 hover:text-red-700 dark:hover:text-red-400"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>{t.backToFeed}</span>
      </button>

      {page === 'privacy' && (
        <article className="mt-6 rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 space-y-5">
          <h1 className="text-3xl font-bold text-stone-900 dark:text-stone-100">{t.privacyPolicy}</h1>
          <p className="text-xs text-stone-500">Effective Date: December 2026 · AM PM NEWS MEDIA</p>
          <section className="space-y-2 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
            <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">1. Information We Collect</h2>
            <p>
              AM PM NEWS MEDIA operates as an independent public news portal. Reading articles, watching Live TV,
              and listening to Live Radio do not require account registration. We store your selected display
              language (Tamil, English, or Sinhala) and theme preference locally in your browser.
            </p>
            <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100 pt-2">2. Contact & News Tip Submissions</h2>
            <p>
              When you voluntarily submit a contact inquiry or news tip, your name, optional email address, and
              message are stored securely in Cloud Firestore and accessible strictly to the verified AM PM NEWS MEDIA
              owner for editorial review.
            </p>
            <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100 pt-2">3. Authentication & Security</h2>
            <p>
              Administrative access uses Google Sign-In via Firebase Authentication and enforces server-side token
              verification alongside Firestore and Storage security rules.
            </p>
          </section>
        </article>
      )}

      {page === 'terms' && (
        <article className="mt-6 rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 space-y-5">
          <h1 className="text-3xl font-bold text-stone-900 dark:text-stone-100">{t.termsConditions}</h1>
          <p className="text-xs text-stone-500">AM PM NEWS MEDIA · Editorial & Broadcast Terms</p>
          <section className="space-y-2 text-sm leading-relaxed text-stone-700 dark:text-stone-300">
            <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100">1. Editorial Content & Copyright</h2>
            <p>
              All original articles, live television broadcasts, radio programming, and photography published on
              AM PM NEWS MEDIA are protected under applicable copyright law. Readers may share article links via
              social channels with proper attribution.
            </p>
            <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100 pt-2">2. Live Broadcast Availability</h2>
            <p>
              Live TV (HLS) and Live Radio streams are provided subject to studio broadcast schedules and network
              connectivity. Broadcasts display an offline notice whenever an active signal is unavailable.
            </p>
            <h2 className="text-lg font-bold text-stone-900 dark:text-stone-100 pt-2">3. User Submissions</h2>
            <p>
              By submitting a news tip or feedback message, you confirm the information is accurate to the best
              of your knowledge and grant AM PM NEWS MEDIA permission to review it for journalistic verification.
            </p>
          </section>
        </article>
      )}

      {page === 'contact' && (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 rounded-lg border border-stone-200 dark:border-slate-800 bg-[#0B132B] text-white p-7 space-y-5">
            <h1 className="text-2xl font-bold">{t.contactUs}</h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Reach the AM PM NEWS MEDIA editorial desk for press releases, news tips, advertising inquiries, or technical broadcast support.
            </p>
            <div className="space-y-3 text-sm text-slate-200 pt-2">
              <p className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-red-400 shrink-0" aria-hidden="true" />
                <span>ampmradio00@gmail.com</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-red-400 shrink-0" aria-hidden="true" />
                <span>+94 11 200 4500 (Newsroom Desk)</span>
              </p>
              <p className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-red-400 shrink-0" aria-hidden="true" />
                <span>Colombo · Jaffna · International Digital Desk</span>
              </p>
            </div>
          </div>

          <div className="md:col-span-7 rounded-lg border border-stone-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7">
            {sent ? (
              <div className="py-10 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" aria-hidden="true" />
                <h2 className="text-xl font-bold">Message Sent</h2>
                <p className="text-sm text-stone-600 dark:text-stone-400">
                  Thank you for contacting AM PM NEWS MEDIA. Your message has been delivered to the newsroom owner.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="mt-2 px-4 py-2 rounded-md bg-red-700 text-white text-xs font-semibold"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => void handleContactSubmit(e)} className="space-y-4">
                <h2 className="text-xl font-bold text-stone-900 dark:text-stone-100">Direct Newsroom Inquiry</h2>
                {error && (
                  <p className="p-3 rounded bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900">
                    {error}
                  </p>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-medium mb-1">Your Name</label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-medium mb-1">Email Address</label>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="contact-subject" className="block text-xs font-medium mb-1">Subject</label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div>
                  <label htmlFor="contact-msg" className="block text-xs font-medium mb-1">Message</label>
                  <textarea
                    id="contact-msg"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-3 py-2 text-sm rounded-md border border-stone-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-red-700 text-white text-xs font-semibold hover:bg-red-800 disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{sending ? 'Sending...' : 'Send Message'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
