import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { NewsletterBand } from '../components/NewsletterBand';
import { submitAdEnquiryInSupabase } from '../services/supabaseAdEnquiriesService';

export const AdvertisePage: React.FC = () => {
  const { data } = usePublication();
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [placementInterest, setPlacementInterest] = useState('Header Banner & Homepage Editorial');
  const [budgetRange, setBudgetRange] = useState('Single Campaign Run');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyName.trim() || !contactName.trim() || !email.trim() || !message.trim()) return;
    setSubmitting(true);
    setSubmissionError(null);

    const res = await submitAdEnquiryInSupabase({
      companyName: companyName.trim(),
      contactName: contactName.trim(),
      email: email.trim().toLowerCase(),
      placementInterest,
      budgetRange,
      message: message.trim(),
    });

    setSubmitting(false);
    if (!res.ok) {
      setSubmissionError(res.error || 'Failed to submit advertising enquiry to Supabase.');
      return;
    }

    setSubmitted(true);
    setCompanyName('');
    setContactName('');
    setEmail('');
    setMessage('');
  };

  return (
    <div>
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <header className="pb-6 border-b-2 border-[#161513]">
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#8B1E2D]">
            Commercial Partnerships
          </p>
          <h1 className="mt-2 font-editorial text-3xl sm:text-5xl font-bold text-[#161513]">
            Advertise With Gospel News House
          </h1>
          <p className="mt-3 text-base text-[#5C5852] max-w-3xl leading-relaxed">
            Reach gospel music listeners, record labels, pastors, choir directors, and Christian
            event attendees across Nigeria, Ghana, South Africa, Kenya, the United Kingdom, and the
            United States.
          </p>
        </header>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Placements & Audience Positioning */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-white border border-[#E4E0D8] p-6">
              <h2 className="font-editorial text-2xl font-bold text-[#161513] pb-2 border-b border-[#E4E0D8]">
                Available Ad Placements
              </h2>
              <ul className="mt-4 space-y-3 text-sm text-[#43403B]">
                <li>
                  <strong className="text-[#161513]">Header Banner Slot:</strong> High-visibility
                  horizontal placement positioned beneath the sticky navigation masthead.
                </li>
                <li>
                  <strong className="text-[#161513]">Homepage Editorial Sponsor Strip:</strong>{' '}
                  Clean typographic placement between Top Stories and the Latest Gospel News feed.
                </li>
                <li>
                  <strong className="text-[#161513]">Sidebar Units:</strong> Persistent right-rail
                  display unit across homepage, news archive, and full article pages.
                </li>
                <li>
                  <strong className="text-[#161513]">In-Article Placement:</strong> Contextual unit
                  positioned mid-story inside feature journalism and interviews.
                </li>
                <li>
                  <strong className="text-[#161513]">Footer Campaign Slot:</strong> Full-width
                  closing placement above the global publication footer.
                </li>
              </ul>
            </div>

            <div className="bg-[#F3EFE7] border border-[#E4E0D8] p-6">
              <h2 className="font-editorial text-xl font-bold text-[#161513]">
                Who Reads Gospel News House
              </h2>
              <p className="mt-2 text-sm text-[#5C5852] leading-relaxed">
                Our readership spans worship leaders, independent gospel labels, parish music
                departments, live audio engineers, and Christian culture audiences across West, East,
                and Southern Africa as well as diaspora communities in London, Toronto, and Atlanta.
              </p>
              <p className="mt-3 text-xs font-mono text-[#5C5852]">
                Direct Commercial Desk: {data.settings.advertisingEmail}
              </p>
            </div>
          </div>

          {/* Enquiry Form */}
          <div className="lg:col-span-6 bg-white border border-[#E4E0D8] p-6 sm:p-8">
            <h2 className="font-editorial text-2xl font-bold text-[#161513]">
              Request Placement Availability
            </h2>
            <p className="mt-1 text-xs text-[#5C5852]">
              Enquiries submitted here are logged directly into the GNH Admin Commercial Desk for
              preview and response.
            </p>

            {submissionError && (
              <div role="alert" className="mt-4 p-4 bg-[#FFF5F5] border border-[#8B1E2D] text-xs text-[#8B1E2D]">
                <strong>Error:</strong> {submissionError}
              </div>
            )}

            {submitted ? (
              <div className="mt-6 bg-[#FAF8F4] border border-[#8B1E2D] p-5 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#8B1E2D] shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold text-sm text-[#161513]">
                    Advertising enquiry received.
                  </p>
                  <p className="mt-1 text-xs text-[#5C5852]">
                    Our commercial team will review your requested slot and campaign window.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="mt-3 text-xs font-mono uppercase tracking-[0.12em] text-[#8B1E2D] underline"
                  >
                    Submit another enquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#161513] mb-1.5">
                      Company / Ministry *
                    </label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full border border-[#E4E0D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8B1E2D]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#161513] mb-1.5">
                      Contact Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      className="w-full border border-[#E4E0D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8B1E2D]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#161513] mb-1.5">
                    Business Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full border border-[#E4E0D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8B1E2D]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#161513] mb-1.5">
                      Placement Interest
                    </label>
                    <select
                      value={placementInterest}
                      onChange={(e) => setPlacementInterest(e.target.value)}
                      className="w-full border border-[#E4E0D8] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8B1E2D]"
                    >
                      <option>Header Banner & Homepage Editorial</option>
                      <option>Sidebar Unit</option>
                      <option>In-Article Sponsorship</option>
                      <option>Event / Album Release Package</option>
                      <option>Programmatic / AdSense Integration</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#161513] mb-1.5">
                      Campaign Scope
                    </label>
                    <select
                      value={budgetRange}
                      onChange={(e) => setBudgetRange(e.target.value)}
                      className="w-full border border-[#E4E0D8] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8B1E2D]"
                    >
                      <option>Single Campaign Run</option>
                      <option>Monthly Sponsorship</option>
                      <option>Quarterly Ministry Partnership</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#161513] mb-1.5">
                    Campaign Details *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share target dates, regions, release or event information..."
                    className="w-full border border-[#E4E0D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8B1E2D]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-[#8B1E2D] text-white py-3 text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#6E1522] transition-colors disabled:opacity-50"
                >
                  {submitting ? 'Submitting Enquiry...' : 'Send Commercial Enquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      <NewsletterBand />
    </div>
  );
};
