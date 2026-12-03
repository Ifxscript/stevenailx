import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { CONFIG } from '../config';
import './LegalPage.css';

const LAST_UPDATED = 'December 2026';

const LEGAL_TABS = [
  { key: 'privacy', label: 'Privacy Policy', path: '/privacy-policy' },
  { key: 'service', label: 'Terms of Service', path: '/terms-of-service' },
  { key: 'use', label: 'Terms of Use', path: '/terms-of-use' },
];

const CONTENT = {
  privacy: {
    eyebrow: 'Legal',
    title: 'Privacy Policy',
    intro:
      'SteveNailX respects your privacy and is committed to protecting your personal data in accordance with the Nigeria Data Protection Act (NDPA) 2023. This policy explains what information we collect when you visit stevenailx.com or book an appointment, how we use it, and your rights.',
    sections: [
      {
        heading: '1. Information We Collect',
        body: [
          'When you sign in or book an appointment with SteveNailX, we collect only the information needed to deliver and manage your service:',
        ],
        bullets: [
          'Account & Identity: Your name, email address, and profile photo provided through Google Sign-In.',
          'Contact Details: Your phone number so SteveNailX can reach you about your appointment or via WhatsApp.',
          'Booking Details: Selected services, guests, appointment date and time, special requests, and deposit/payment status.',
          'Home Service Address: If you choose Home Service, the residential or event address in Abuja where you want us to deliver the service.',
          'Reviews: Ratings and written reviews you choose to submit after a completed appointment.',
        ],
      },
      {
        heading: '2. How We Use Your Information',
        bullets: [
          'To schedule, confirm, reschedule, and deliver your in-studio or home service appointments.',
          'To verify your deposit or full payment and prevent double bookings.',
          'To send booking confirmations, payment receipts, and appointment updates via email or WhatsApp.',
          'To display your appointment history in your client dashboard and allow you to leave verified reviews.',
        ],
      },
      {
        heading: '3. Third-Party Service Providers',
        body: [
          'We do not sell or rent your personal data. To operate our booking platform securely, we share only the necessary data with trusted providers:',
        ],
        bullets: [
          'Google Firebase: Authentication (Google Sign-In) and secure cloud database storage.',
          'Paystack: Payment processing for deposits and full payments. SteveNailX never sees or stores your card number, CVV, or banking credentials.',
          'Resend: Transactional booking confirmation and status emails.',
        ],
      },
      {
        heading: '4. Data Retention & Security',
        body: [
          'We retain booking records as long as needed to provide your appointment history, resolve disputes, and comply with accounting obligations. Access to client bookings and contact details is restricted to authorized SteveNailX staff.',
        ],
      },
      {
        heading: '5. Your Rights',
        body: [
          'Under the NDPA 2023, you have the right to request access to the personal data we hold about you, ask for corrections, or request deletion of your account and personal details (subject to legal record-keeping requirements).',
          'To make a privacy request, email us at hello@stevenailx.com or message us on WhatsApp at +234 703 487 2747.',
        ],
      },
    ],
  },

  service: {
    eyebrow: 'Legal',
    title: 'Terms of Service',
    intro:
      'These Terms of Service govern all nail artistry, beauty salon, and home service appointments booked through stevenailx.com or directly with SteveNailX in Abuja.',
    sections: [
      {
        heading: '1. Bookings & Deposits',
        bullets: [
          'All online appointments require either a 30% deposit or 100% full payment via Paystack to lock in your time slot.',
          'Unpaid reservations ("awaiting payment") are held temporarily and automatically released after 1 hour if payment is not completed.',
          'A standard Paystack payment processing fee is added at checkout and shown transparently before you pay.',
          'If you paid a 30% deposit, the remaining 70% balance is due on the day of your appointment.',
        ],
      },
      {
        heading: '2. Cancellations, Rescheduling & Late Arrivals',
        bullets: [
          'Please notify us at least 24 hours before your appointment via WhatsApp (+234 703 487 2747) if you need to reschedule.',
          'Deposits are generally non-refundable, but may be transferred once to a new date/time when at least 24 hours’ notice is given.',
          'Arriving more than 20 minutes late without prior notice may result in a shortened session or cancellation to avoid delaying other clients.',
          'If SteveNailX ever has to cancel an appointment on our side, you will receive a full refund of your deposit or priority rescheduling.',
        ],
      },
      {
        heading: '3. Home Services (2× Studio Rate)',
        bullets: [
          'Home Service is available across Abuja for both Nail Studio and Beauty Salon services at 2× the standard in-studio price.',
          'Clients must provide a complete, accurate Abuja address (house/flat number, street, estate, and area) and ensure safe, timely access for our technician.',
          'Delays caused by restricted gate access or inaccurate address details count toward your booked appointment time.',
        ],
      },
      {
        heading: '4. Service Pricing & Custom Designs',
        body: [
          'Listed prices cover standard lengths and finishes. Intricate custom nail art, extra-long extensions, rhinestones/charms, or soak-off removals not selected during booking may incur an additional charge confirmed with you before work begins.',
        ],
      },
      {
        heading: '5. Health, Hygiene & Aftercare',
        body: [
          'Please let your technician know before your appointment about any allergies, nail infections, or skin sensitivities. SteveNailX reserves the right to decline or modify a service if a condition makes treatment unsafe.',
        ],
      },
    ],
  },

  use: {
    eyebrow: 'Legal',
    title: 'Terms of Use',
    intro:
      'By accessing or using stevenailx.com, you agree to these Terms of Use. If you do not agree, please discontinue using the website.',
    sections: [
      {
        heading: '1. Permitted Use',
        body: [
          'You may use this website to browse SteveNailX services, view our portfolio and blog, manage your bookings, and submit honest reviews of completed appointments. You agree not to misuse the site, attempt unauthorized access to admin areas, interfere with booking availability, or submit false bookings.',
        ],
      },
      {
        heading: '2. Accounts & Security',
        body: [
          'Client accounts use Google Sign-In. You are responsible for keeping your Google account secure and for ensuring the phone number and address you provide for bookings are accurate and up to date.',
        ],
      },
      {
        heading: '3. Intellectual Property',
        body: [
          'All photographs, videos, nail design imagery, branding, logos, blog articles, and website design elements on stevenailx.com belong to SteveNailX or are used with permission. You may not copy, republish, or use our portfolio images for commercial purposes without written permission.',
        ],
      },
      {
        heading: '4. Client Reviews & Content',
        body: [
          'When you submit a review on stevenailx.com, you confirm it reflects your genuine experience and grant SteveNailX permission to display it on our website and social channels. We reserve the right to moderate or remove spam, abusive language, or unrelated content.',
        ],
      },
      {
        heading: '5. Availability & Changes',
        body: [
          'We strive to keep stevenailx.com accurate and available at all times, but we do not guarantee uninterrupted access. We may update prices, services, studio hours, or these Terms from time to time; the latest version will always be published on this page.',
        ],
      },
      {
        heading: '6. Governing Law',
        body: [
          'These Terms are governed by the laws of the Federal Republic of Nigeria.',
        ],
      },
    ],
  },
};

function LegalPage({ type = 'privacy' }) {
  const page = CONTENT[type] || CONTENT.privacy;

  return (
    <div className="legal-page">
      <Navbar />

      <main className="legal-container">
        <div className="legal-header">
          <span className="legal-eyebrow">{page.eyebrow}</span>
          <h1 className="legal-title">{page.title}</h1>
          <p className="legal-updated">Last updated: {LAST_UPDATED}</p>

          <nav className="legal-tabs" aria-label="Legal documents">
            {LEGAL_TABS.map((tab) => (
              <Link
                key={tab.key}
                to={tab.path}
                className={`legal-tab ${type === tab.key ? 'active' : ''}`}
              >
                {tab.label}
              </Link>
            ))}
          </nav>
        </div>

        <article className="legal-article">
          <p className="legal-intro">{page.intro}</p>

          {page.sections.map((section) => (
            <section key={section.heading} className="legal-section">
              <h2>{section.heading}</h2>
              {section.body?.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
              {section.bullets && (
                <ul>
                  {section.bullets.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          <div className="legal-contact-box">
            <h3>Questions?</h3>
            <p>
              Reach out to SteveNailX at <strong>Saham Plaza, behind New Banex, Shop A20 Upstairs, Abuja</strong>,
              email <a href="mailto:hello@stevenailx.com">hello@stevenailx.com</a>, or chat with us on{' '}
              <a href={CONFIG.whatsappBaseUrl} target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>
              .
            </p>
          </div>
        </article>
      </main>

      <Footer />
    </div>
  );
}

export default LegalPage;
