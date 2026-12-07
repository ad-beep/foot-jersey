import Link from 'next/link';
import { getHomepageFaqs } from '@/data/faqs';
import { whatsappUrl } from '@/config/store';
import { faqPageSchema } from '@/lib/schema';
import { SITE_URL } from '@/lib/constants';

// The six questions people ask before buying. Native <details>, so it works
// without JavaScript and keyboard users get it for free.
export function HomeFaq({ locale }: { locale: 'he' | 'en' }) {
  const isHe = locale === 'he';
  const faqs = getHomepageFaqs(locale, 6);

  return (
    <>
    {/* Same questions as structured data, so search engines and AI assistants can quote them. */}
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqPageSchema(faqs.map(({ question, answer }) => ({ question, answer })), `${SITE_URL}/${locale}`)) }} />
    <section className="max-w-[1280px] mx-auto px-4 md:px-6 py-12 md:py-16 grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]" aria-labelledby="faq-heading">
      <div>
        <h2 id="faq-heading" className="t-h1 text-text">{isHe ? 'שאלות שחוזרות' : 'Questions people ask'}</h2>
        <p className="t-body text-text-muted mt-3 max-w-[36ch]">
          {isHe ? 'לא מצאתם תשובה? כתבו לנו בוואטסאפ.' : "Didn't find it? Message us on WhatsApp."}
        </p>
        <div className="mt-4 flex flex-col items-start">
          <Link href={`/${locale}/faq`} className="t-label inline-flex items-center h-11 text-text underline underline-offset-4 hover:no-underline">
            {isHe ? 'לכל השאלות' : 'All questions'}
          </Link>
          <a href={whatsappUrl()} target="_blank" rel="noopener noreferrer" className="t-label inline-flex items-center h-11 text-text underline underline-offset-4 hover:no-underline">
            {isHe ? 'שאלו בוואטסאפ' : 'Ask on WhatsApp'}
          </a>
        </div>
      </div>

      <div className="border-t border-border">
        {faqs.map((f, i) => (
          <details key={f.id} open={i === 0} className="group border-b border-border">
            <summary className="t-title text-text flex items-center justify-between gap-4 min-h-[56px] py-3 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
              <span>{f.question}</span>
              <span aria-hidden="true" className="t-h2 text-text-muted shrink-0 group-open:hidden">+</span>
              <span aria-hidden="true" className="t-h2 text-text-muted shrink-0 hidden group-open:inline">−</span>
            </summary>
            <p className="t-body text-text-muted pb-4 max-w-[62ch]">{f.answer}</p>
          </details>
        ))}
      </div>
    </section>
    </>
  );
}
