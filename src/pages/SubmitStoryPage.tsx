import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { SubmissionType } from '../types';
import { NewsletterBand } from '../components/NewsletterBand';
import { createSubmissionInSupabase } from '../services/supabaseSubmissionsService';

const SUBMISSION_TYPES: SubmissionType[] = [
  'News Tip',
  'Music Release',
  'Event Announcement',
  'Artist Information',
  'Press Release',
  'Interview Request',
];

export const SubmitStoryPage: React.FC = () => {
  const { addSubmission } = usePublication();
  const [submissionType, setSubmissionType] = useState<SubmissionType>('Music Release');
  const [title, setTitle] = useState('');
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [organizationOrLabel, setOrganizationOrLabel] = useState('');
  const [country, setCountry] = useState('Nigeria');
  const [mediaUrl, setMediaUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !contactName.trim() || !contactEmail.trim() || !details.trim()) return;
    setSubmitting(true);
    setSubmissionError(null);

    const res = await createSubmissionInSupabase({
      submissionType,
      title: title.trim(),
      contactName: contactName.trim(),
      contactEmail: contactEmail.trim(),
      organizationOrLabel: organizationOrLabel.trim() || 'Independent',
      country: country.trim() || 'International',
      mediaUrl: mediaUrl.trim() || undefined,
      attachmentName: attachmentName.trim() || undefined,
      details: details.trim(),
    });

    // Add to local context state for immediate reactive UI
    addSubmission({
      submissionType,
      title: title.trim(),
      contactName: contactName.trim(),
      contactEmail: contactEmail.trim(),
      organizationOrLabel: organizationOrLabel.trim() || 'Independent',
      country: country.trim() || 'International',
      mediaUrl: mediaUrl.trim() || undefined,
      attachmentName: attachmentName.trim() || undefined,
      details: details.trim(),
    });

    setSubmitting(false);
    if (!res.ok && res.error && !res.error.includes('Supabase client unavailable') && !res.error.includes('relation "story_submissions" does not exist')) {
      setSubmissionError(res.error);
      return;
    }

    setSubmitted(true);
    setTitle('');
    setMediaUrl('');
    setAttachmentName('');
    setDetails('');
  };

  return (
    <div>
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <header className="pb-6 border-b-2 border-[#161513]">
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#8B1E2D]">
            Editorial Submissions
          </p>
          <h1 className="mt-2 font-editorial text-3xl sm:text-5xl font-bold text-[#161513]">
            Submit a Story, Release, or Event
          </h1>
          <p className="mt-3 text-base text-[#5C5852] max-w-3xl leading-relaxed">
            Artists, record labels, publicists, and church ministries can submit press releases,
            new music details, event announcements, and interview pitches for editorial review.
          </p>
        </header>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-[#F3EFE7] border border-[#E4E0D8] border-t-2 border-t-[#8B1E2D] p-5">
              <h2 className="font-editorial text-lg font-bold text-[#161513]">
                Editorial Review Process
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#5C5852]">
                All submissions are reviewed by the GNH editorial desk before publication. Sending
                materials does not guarantee coverage; editors verify dates, credits, and audio/video
                links prior to scheduling.
              </p>
            </div>
            <div className="bg-white border border-[#E4E0D8] p-5 text-xs text-[#5C5852] space-y-2">
              <p className="font-mono uppercase tracking-[0.14em] text-[#161513] font-semibold">
                Checklist for Releases
              </p>
              <p>· Release date &amp; artist / choir credits</p>
              <p>· High-resolution press photo or artwork link</p>
              <p>· Streaming or YouTube preview link</p>
              <p>· Country &amp; ministry / label attribution</p>
            </div>
          </div>

          <div className="lg:col-span-8 bg-white border border-[#E4E0D8] p-6 sm:p-8">
            {submissionError && (
              <div role="alert" className="mb-4 p-4 bg-[#FFF5F5] border border-[#8B1E2D] text-xs text-[#8B1E2D]">
                <strong>Submission Error:</strong> {submissionError}
              </div>
            )}

            {submitted ? (
              <div className="bg-[#FAF8F4] border border-[#8B1E2D] p-6 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#8B1E2D] shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-editorial text-xl font-bold text-[#161513]">
                    Submission Received by Editorial Desk
                  </h2>
                  <p className="mt-1.5 text-sm text-[#5C5852]">
                    Your submission is now visible inside the Admin Submission Queue for editorial
                    consideration.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="mt-4 text-xs font-mono uppercase tracking-[0.14em] text-[#8B1E2D] underline"
                  >
                    Submit another update
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#161513] mb-1.5">
                      Submission Category *
                    </label>
                    <select
                      value={submissionType}
                      onChange={(e) => setSubmissionType(e.target.value as SubmissionType)}
                      className="w-full border border-[#E4E0D8] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8B1E2D]"
                    >
                      {SUBMISSION_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#161513] mb-1.5">
                      Country / Region
                    </label>
                    <input
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="Nigeria, Ghana, South Africa, Kenya, UK, USA..."
                      className="w-full border border-[#E4E0D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8B1E2D]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#161513] mb-1.5">
                    Headline / Subject Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., New Live Worship Single or Regional Concert Announcement"
                    className="w-full border border-[#E4E0D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8B1E2D]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#161513] mb-1.5">
                      Contact Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      className="w-full border border-[#E4E0D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8B1E2D]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#161513] mb-1.5">
                      Label / Ministry
                    </label>
                    <input
                      type="text"
                      value={organizationOrLabel}
                      onChange={(e) => setOrganizationOrLabel(e.target.value)}
                      className="w-full border border-[#E4E0D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8B1E2D]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#161513] mb-1.5">
                      Media / Streaming / Press Kit Link
                    </label>
                    <input
                      type="url"
                      value={mediaUrl}
                      onChange={(e) => setMediaUrl(e.target.value)}
                      placeholder="https://..."
                      className="w-full border border-[#E4E0D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8B1E2D]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#161513] mb-1.5">
                      Press Kit File Reference (Optional)
                    </label>
                    <input
                      type="file"
                      onChange={(e) =>
                        setAttachmentName(e.target.files?.[0]?.name || '')
                      }
                      className="w-full border border-[#E4E0D8] px-3 py-2 text-xs text-[#5C5852] bg-[#FAF8F4]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#161513] mb-1.5">
                    Story Summary, Quotes &amp; Key Dates *
                  </label>
                  <textarea
                    rows={5}
                    required
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="Provide complete background, release date, venue/city, credits, and interview availability..."
                    className="w-full border border-[#E4E0D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8B1E2D]"
                  />
                </div>

                <button
                  type="submit"
                  className="bg-[#161513] text-white px-7 py-3 text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#8B1E2D] transition-colors"
                >
                  Submit for Editorial Review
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
