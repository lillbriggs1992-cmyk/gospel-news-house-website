import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { usePublication } from '../context/PublicationContext';
import { NewsletterBand } from '../components/NewsletterBand';
import { submitContactMessageInSupabase } from '../services/supabaseContactService';

export type EditorialInfoVariant =
  | 'about'
  | 'contact'
  | 'editorial'
  | 'privacy'
  | 'terms';

export const EditorialInfoPage: React.FC<{ variant: EditorialInfoVariant }> = ({ variant }) => {
  const { data } = usePublication();

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactSubject, setContactSubject] = useState('General Enquiry');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSent, setContactSent] = useState(false);
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactMessage.trim()) return;
    setContactSubmitting(true);
    setContactError(null);

    const res = await submitContactMessageInSupabase({
      fullName: contactName.trim(),
      email: contactEmail.trim().toLowerCase(),
      phone: contactPhone.trim() || undefined,
      subject: contactSubject.trim(),
      message: contactMessage.trim(),
    });

    setContactSubmitting(false);
    if (!res.ok) {
      setContactError(res.error || 'Failed to submit contact message to Supabase.');
      return;
    }

    setContactSent(true);
    setContactName('');
    setContactEmail('');
    setContactPhone('');
    setContactMessage('');
  };

  const content: Record<
    EditorialInfoVariant,
    { eyebrow: string; title: string; lead: string; sections: { heading: string; body: string }[] }
  > = {
    about: {
      eyebrow: 'About the Publication',
      title: 'Gospel News House (GNH)',
      lead: 'An independent digital media publication chronicling gospel music, ministry leadership, worship gatherings, and Christian culture across Africa and the global diaspora.',
      sections: [
        {
          heading: 'Editorial Mission',
          body: 'Gospel News House serves gospel music listeners, artists, record labels, pastors, choir directors, and producers across Nigeria, Ghana, South Africa, Kenya, the United Kingdom, the United States, and beyond with verified reporting and thoughtful music criticism.',
        },
        {
          heading: 'Regional Coverage',
          body: 'Our coverage bridges West African highlife and Afro-gospel live rooms, Southern African choral ensembles, East African acoustic sanctuaries, and diaspora church networks in Europe and North America.',
        },
      ],
    },
    contact: {
      eyebrow: 'Newsroom Directory',
      title: 'Contact Gospel News House',
      lead: 'Reach our editorial desks, artist discovery team, or commercial advertising office directly.',
      sections: [
        {
          heading: 'Editorial & News Tips',
          body: `Send corrections, verified ministry updates, and interview requests to ${data.settings.editorialEmail} or use our online Story Submission desk.`,
        },
        {
          heading: 'General & Commercial Enquiries',
          body: `General Desk: ${data.settings.contactEmail} · Commercial & Sponsorships: ${data.settings.advertisingEmail}`,
        },
      ],
    },
    editorial: {
      eyebrow: 'Publishing Standards',
      title: 'Editorial Policy',
      lead: 'GNH pairs reverence for Christian ministry with clear journalistic verification and transparent separation between news and commercial sponsorships.',
      sections: [
        {
          heading: 'Verification & Corrections',
          body: 'Press announcements, concert dates, and album credits are checked directly with event organisers or artist representatives prior to publication. Confirmed errors are corrected promptly with updated timestamps.',
        },
        {
          heading: 'Sponsored Placements',
          body: 'Paid advertisements and promotional banners are always labeled clearly as "Advertisement" and never dictate our independent album reviews or reporting.',
        },
      ],
    },
    privacy: {
      eyebrow: 'Reader Trust',
      title: 'Privacy Policy',
      lead: 'How Gospel News House handles reader newsletter addresses, story submissions, and commercial enquiry details.',
      sections: [
        {
          heading: 'Newsletter & Submission Data',
          body: 'Email addresses provided via the newsletter form or story submission page are used strictly to deliver requested dispatches or respond to editorial pitches. In this frontend preview, entries remain locally inside your browser session until connected to a live backend.',
        },
      ],
    },
    terms: {
      eyebrow: 'Publication Terms',
      title: 'Terms & Conditions',
      lead: 'Guidelines for reading, sharing, and submitting materials to Gospel News House.',
      sections: [
        {
          heading: 'Editorial Content & Submissions',
          body: 'Contributors submitting press photographs, audio links, or event materials affirm that they hold permission to share those assets for editorial publication. Links to external streaming platforms are provided for reader convenience.',
        },
      ],
    },
  };

  const page = content[variant];

  return (
    <div>
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <header className="pb-6 border-b-2 border-[#161513]">
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#8B1E2D]">
            {page.eyebrow}
          </p>
          <h1 className="mt-2 font-editorial text-3xl sm:text-5xl font-bold text-[#161513]">
            {page.title}
          </h1>
          <p className="mt-3 text-lg text-[#5C5852] leading-relaxed">{page.lead}</p>
        </header>

        <div className="mt-8 space-y-8">
          {page.sections.map((sec) => (
            <div key={sec.heading} className="bg-white border border-[#E4E0D8] p-6">
              <h2 className="font-editorial text-2xl font-bold text-[#161513]">
                {sec.heading}
              </h2>
              <p className="mt-2.5 text-base text-[#43403B] leading-relaxed">{sec.body}</p>
            </div>
          ))}
        </div>

        {variant === 'contact' && (
          <div className="mt-10 bg-white border border-[#E4E0D8] p-6 sm:p-8">
            <h3 className="font-editorial text-2xl font-bold text-[#161513] pb-3 border-b border-[#E4E0D8]">
              Send a Message to the Editorial Desk
            </h3>

            {contactError && (
              <div role="alert" className="mt-4 p-4 bg-[#FFF5F5] border border-[#8B1E2D] text-xs text-[#8B1E2D]">
                <strong>Error:</strong> {contactError}
              </div>
            )}

            {contactSent ? (
              <div className="mt-6 bg-[#FAF8F4] border border-[#8B1E2D] p-6 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#8B1E2D] shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-editorial text-xl font-bold text-[#161513]">
                    Message Sent Successfully
                  </h4>
                  <p className="mt-1 text-xs text-[#5C5852]">
                    Your message has been delivered to the GNH contact inbox. Our editorial team will review and respond promptly.
                  </p>
                  <button
                    type="button"
                    onClick={() => setContactSent(false)}
                    className="mt-3 text-xs font-mono uppercase tracking-[0.12em] text-[#8B1E2D] underline"
                  >
                    Send another message
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="mt-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#161513] mb-1.5">
                      Your Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder="e.g., Minister David Adeleke"
                      className="w-full border border-[#E4E0D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8B1E2D]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#161513] mb-1.5">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="david@gospelministries.org"
                      className="w-full border border-[#E4E0D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8B1E2D]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#161513] mb-1.5">
                      Phone Number (Optional)
                    </label>
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="+234..."
                      className="w-full border border-[#E4E0D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8B1E2D]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#161513] mb-1.5">
                      Subject
                    </label>
                    <select
                      value={contactSubject}
                      onChange={(e) => setContactSubject(e.target.value)}
                      className="w-full border border-[#E4E0D8] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8B1E2D]"
                    >
                      <option value="General Enquiry">General Enquiry</option>
                      <option value="News Correction">News Correction</option>
                      <option value="Interview Request">Interview Request</option>
                      <option value="Copyright / Permissions">Copyright / Permissions</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#161513] mb-1.5">
                    Your Message *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    placeholder="Write your message or inquiry here..."
                    className="w-full border border-[#E4E0D8] px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#8B1E2D]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={contactSubmitting}
                  className="bg-[#161513] text-white px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] hover:bg-[#8B1E2D] transition-colors disabled:opacity-50"
                >
                  {contactSubmitting ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/submit"
            className="bg-[#161513] text-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#8B1E2D]"
          >
            Submit a Story
          </Link>
          <Link
            to="/advertise"
            className="border border-[#161513] bg-white px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#161513] hover:text-white"
          >
            Advertise With Us
          </Link>
        </div>
      </section>

      <NewsletterBand />
    </div>
  );
};
