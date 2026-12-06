import React from 'react';
import { Link } from 'react-router-dom';
import { usePublication } from '../context/PublicationContext';
import { NewsletterBand } from '../components/NewsletterBand';

export type EditorialInfoVariant =
  | 'about'
  | 'contact'
  | 'editorial'
  | 'privacy'
  | 'terms';

export const EditorialInfoPage: React.FC<{ variant: EditorialInfoVariant }> = ({ variant }) => {
  const { data } = usePublication();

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
