import React, { useState } from 'react';
import { CheckCircle2, Mail } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';

export const NewsletterBand: React.FC = () => {
  const { subscribeNewsletter } = usePublication();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    const result = subscribeNewsletter(trimmed, name);
    if (result.alreadySubscribed) {
      setStatusMessage('This email address is already subscribed to Gospel News House dispatches.');
    } else {
      setStatusMessage(
        'Thank you for subscribing. Your address has been added to our reader dispatch list.',
      );
      setEmail('');
      setName('');
    }
  };

  return (
    <section
      id="newsletter"
      aria-labelledby="newsletter-heading"
      className="bg-[#161513] text-[#FAF8F4] border-y border-[#161513]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6">
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#D7B36A]">
              Weekly Editorial Dispatch
            </p>
            <h2
              id="newsletter-heading"
              className="mt-2 font-editorial text-3xl sm:text-4xl font-bold tracking-tight headline-balance"
            >
              STAY CONNECTED TO THE GOSPEL.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-white/75 max-w-xl leading-relaxed">
              Receive curated coverage of African and international gospel releases, worship choir
              features, ministry interviews, and upcoming concerts directly in your inbox.
            </p>
          </div>

          <div className="lg:col-span-6">
            {statusMessage ? (
              <div className="bg-white/5 border border-white/20 p-5 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#D7B36A] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-[#FAF8F4]">{statusMessage}</p>
                  <button
                    type="button"
                    onClick={() => setStatusMessage(null)}
                    className="mt-3 text-xs font-mono uppercase tracking-[0.14em] text-[#D7B36A] hover:underline"
                  >
                    Subscribe another address
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="newsletter-name" className="sr-only">
                      Your Name (optional)
                    </label>
                    <input
                      id="newsletter-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name (optional)"
                      className="w-full bg-white/10 border border-white/20 px-4 py-3 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-[#D7B36A]"
                    />
                  </div>
                  <div>
                    <label htmlFor="newsletter-email" className="sr-only">
                      Email Address
                    </label>
                    <input
                      id="newsletter-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email address"
                      className="w-full bg-white text-[#161513] border border-white px-4 py-3 text-sm placeholder:text-[#5C5852] focus:outline-none focus:ring-2 focus:ring-[#D7B36A]"
                    />
                  </div>
                </div>
                {errorMessage && <p className="text-xs text-[#F2B8B5]">{errorMessage}</p>}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <p className="text-[11px] text-white/60">
                    No spam. Published twice weekly by the GNH editorial desk.
                  </p>
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 bg-[#8B1E2D] hover:bg-[#A62537] text-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition-colors shrink-0"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Subscribe Now</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
