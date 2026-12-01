/**
 * FAQ data for FootJersey.
 * Used on the /faq page and as FAQ preview on the homepage.
 * Bilingual: English + Hebrew.
 */

export interface FaqEntry {
  id: string;
  question: { en: string; he: string };
  answer: { en: string; he: string };
  category: 'ordering' | 'shipping' | 'payment' | 'product' | 'returns' | 'trust';
}

export const FAQS: FaqEntry[] = [
  // ── Trust / Legitimacy ──────────────────────────────────────────────────
  {
    id: 'is-footjersey-legit',
    category: 'trust',
    question: {
      en: 'Is FootJersey a legitimate store? Can I trust it?',
      he: 'האם FootJersey חנות אמיתית? האם אפשר לסמוך עליה?',
    },
    answer: {
      en: 'Yes. FootJersey is an online store that ships across Israel. You pay with Bit or by card, and a faulty item is replaced free. You can message us on WhatsApp and see our products on Instagram (@foot_jersey4) and TikTok (@foot.jerseys4).',
      he: 'כן. FootJersey היא חנות אינטרנטית שמשלוחיה מגיעים לכל הארץ. משלמים ב-Bit או בכרטיס, ומוצר פגום מוחלף בחינם. אפשר לכתוב לנו בוואטסאפ ולראות את המוצרים באינסטגרם (@foot_jersey4) ובטיקטוק (@foot.jerseys4).',
    },
  },
  {
    id: 'is-safe-to-pay',
    category: 'trust',
    question: {
      en: 'Is it safe to pay on FootJersey?',
      he: 'האם בטוח לשלם ב-FootJersey?',
    },
    answer: {
      en: 'Yes. You pay with Bit or by card on a secure payment page. We never see or store your card details.',
      he: 'כן. משלמים ב-Bit או בכרטיס בעמוד תשלום מאובטח. אנחנו לא רואים ולא שומרים את פרטי הכרטיס.',
    },
  },

  // ── Ordering ────────────────────────────────────────────────────────────
  {
    id: 'how-to-order',
    category: 'ordering',
    question: {
      en: 'How do I place an order?',
      he: 'איך מבצעים הזמנה?',
    },
    answer: {
      en: 'Simply browse our collection, choose your jersey and size, add it to your cart, and proceed to checkout. Enter your shipping details, choose BIT or card as your payment method, and complete the payment. A confirmation email follows.',
      he: 'פשוט עיין בקולקציה שלנו, בחר את החולצה והמידה, הוסף לעגלת הקניות, ועבור לתשלום. הכנס את פרטי המשלוח שלך, בחר BIT או כרטיס אשראי כאמצעי תשלום, והשלם את התשלום. אחרי זה מגיע מייל אישור.',
    },
  },
  {
    id: 'customization',
    category: 'ordering',
    question: {
      en: 'Can I get my name and number printed on the jersey?',
      he: 'האם אפשר להדפיס שם ומספר על החולצה?',
    },
    answer: {
      en: 'Yes! We offer jersey customization. You can add your name and number for +₪10, add a patch for +₪10, or upgrade to player version quality for +₪10. Select these options when adding the jersey to your cart.',
      he: 'כן! אנחנו מציעים התאמה אישית לחולצות. תוכל להוסיף שם ומספר ב-+₪10, להוסיף טלאי ב-+₪10, או לשדרג לאיכות גרסת שחקן ב-+₪10. בחר את האפשרויות האלה כשאתה מוסיף את החולצה לעגלת הקניות.',
    },
  },
  {
    id: 'sizes-available',
    category: 'ordering',
    question: {
      en: 'What sizes are available?',
      he: 'אילו מידות זמינות?',
    },
    answer: {
      en: 'Adult jerseys are available in S, M, L, XL, and XXL. Kids jerseys are available in ages 4–14 (sizes 16, 18, 20, 22, 24, 26, 28). Check our Size Guide page for a detailed measurement chart to find your perfect fit.',
      he: 'חולצות מבוגרים זמינות במידות S, M, L, XL ו-XXL. חולצות ילדים זמינות לגילאים 4-14 (מידות 16, 18, 20, 22, 24, 26, 28). בדוק את דף מדריך המידות שלנו לתרשים מדידה מפורט כדי למצוא את ההתאמה המושלמת שלך.',
    },
  },

  // ── Shipping ────────────────────────────────────────────────────────────
  {
    id: 'shipping-time',
    category: 'shipping',
    question: {
      en: 'How long does delivery take?',
      he: 'כמה זמן לוקח המשלוח?',
    },
    answer: {
      en: 'Delivery typically takes 2–3 weeks from the time of your order. Every jersey is made to order and sourced specifically for you, then shipped to your door in Israel. You\'ll receive tracking information once your order ships.',
      he: 'המשלוח בדרך כלל לוקח 2-3 שבועות מרגע ביצוע ההזמנה. כל חולצה מיוצרת בהזמנה ונאספת במיוחד עבורך, ואז נשלחת לדלת שלך בישראל. תקבל מידע מעקב ברגע שההזמנה שלך תישלח.',
    },
  },
  {
    id: 'shipping-cost',
    category: 'shipping',
    question: {
      en: 'How much does shipping cost? Is there free shipping?',
      he: 'כמה עולה המשלוח? האם יש משלוח חינם?',
    },
    answer: {
      en: 'Shipping costs ₪15 for 1–2 jerseys. Order 3 or more jerseys in one order and shipping is completely FREE. This is a great way to save if you\'re ordering for multiple people or want to stock up.',
      he: 'המשלוח עולה ₪15 עבור 1-2 חולצות. הזמן 3 חולצות או יותר בהזמנה אחת והמשלוח יהיה חינם לחלוטין. זו דרך מצוינת לחסוך אם אתה מזמין עבור מספר אנשים או רוצה להצטייד.',
    },
  },
  {
    id: 'do-you-ship-israel',
    category: 'shipping',
    question: {
      en: 'Do you ship to Israel? What cities?',
      he: 'האם אתם שולחים לישראל? לאילו ערים?',
    },
    answer: {
      en: 'Yes! We ship to all cities and towns across Israel — Tel Aviv, Jerusalem, Haifa, Beer Sheva, Rishon LeZion, Petah Tikva, Ashdod, Netanya, and everywhere else. If you have an Israeli address, we ship to you.',
      he: 'כן! אנחנו שולחים לכל הערים והעיירות ברחבי ישראל — תל אביב, ירושלים, חיפה, באר שבע, ראשון לציון, פתח תקווה, אשדוד, נתניה, וכל מקום אחר. אם יש לך כתובת ישראלית, אנחנו שולחים אליך.',
    },
  },

  // ── Payment ─────────────────────────────────────────────────────────────
  {
    id: 'payment-methods',
    category: 'payment',
    question: {
      en: 'What payment methods do you accept?',
      he: 'אילו אמצעי תשלום אתם מקבלים?',
    },
    answer: {
      en: 'We accept credit/debit cards and BIT — Israel\'s popular instant payment app. Card is great for international cards. BIT is the easiest option for Israeli bank accounts.',
      he: 'אנחנו מקבלים כרטיסי אשראי/חיוב ו-BIT — אפליקציית התשלום המיידי הפופולרית של ישראל. כרטיס אשראי מצוין לכרטיסים בינלאומיים. BIT הוא האפשרות הקלה ביותר לחשבונות בנק ישראליים.',
    },
  },
  {
    id: 'bit-payment',
    category: 'payment',
    question: {
      en: 'How does BIT payment work?',
      he: 'איך עובד תשלום ב-BIT?',
    },
    answer: {
      en: 'After placing your order, you\'ll see a QR code and our Bit number. Send the payment in your Bit app, then enter your name and phone number to confirm. We check each Bit payment by hand and then confirm your order by email.',
      he: 'אחרי ההזמנה מופיעים קוד QR ומספר ה-Bit שלנו. מעבירים את התשלום באפליקציית Bit, ואז כותבים שם ומספר טלפון לאישור. אנחנו בודקים כל תשלום Bit ידנית ומאשרים את ההזמנה במייל.',
    },
  },

  // ── Product ─────────────────────────────────────────────────────────────
  {
    id: 'jersey-quality',
    category: 'product',
    question: {
      en: 'What is the quality of the jerseys?',
      he: 'מה איכות החולצות?',
    },
    answer: {
      en: 'They are fan-version replicas in polyester, with the team badge and colours printed or stitched on. They are not official club merchandise. The player-version option (+₪10) has a tighter fit.',
      he: 'אלה רפליקות בגרסת אוהד מפוליאסטר, עם סמל הקבוצה והצבעים. הן לא מוצר רשמי של המועדון. בתוספת גרסת שחקן (+₪10) הגזרה צמודה יותר.',
    },
  },
  {
    id: 'retro-jerseys',
    category: 'product',
    question: {
      en: 'What are Retro Classic jerseys?',
      he: 'מה הן חולצות רטרו קלאסיק?',
    },
    answer: {
      en: 'Replicas of shirts from earlier seasons, before 24/25. For example a Barcelona shirt from 2005/06 or a Liverpool shirt from 2004/05.',
      he: 'רפליקות של חולצות מעונות קודמות, לפני 24/25. למשל חולצת ברצלונה מ-2005/06 או חולצת ליברפול מ-2004/05.',
    },
  },
  {
    id: 'mystery-box',
    category: 'product',
    question: {
      en: 'What is a Mystery Box?',
      he: 'מה זה קופסת מסתורין (Mystery Box)?',
    },
    answer: {
      en: 'A Mystery Box is a surprise jersey chosen for you from a specific category. You choose the type (Retro, 25/26 Season, World Cup, Mixed, or Special Edition) and receive a random jersey from that collection. Great value — often the best deal on the site. Mystery Boxes start from ₪100.',
      he: 'קופסת מסתורין היא חולצת הפתעה שנבחרה עבורך מקטגוריה מסוימת. אתה בוחר את הסוג (רטרו, עונה 25/26, מונדיאל, מעורב, או מהדורה מיוחדת) ומקבל חולצה אקראית מאותה קולקציה. ערך מצוין — לרוב העסקה הטובה ביותר באתר. קופסאות מסתורין מתחילות מ-₪100.',
    },
  },

  // ── Returns ─────────────────────────────────────────────────────────────
  {
    id: 'return-policy',
    category: 'returns',
    question: {
      en: 'What is your replacement policy?',
      he: 'מה מדיניות ההחלפה שלכם?',
    },
    answer: {
      en: 'We do not offer general returns. If your item arrives damaged, defective or incorrect, we replace it free. Send us a photo on WhatsApp with your order number.',
      he: 'אין החזרות כלליות. אם הפריט הגיע פגום, לקוי או שגוי, נחליף אותו בחינם. שלחו לנו תמונה בוואטסאפ עם מספר ההזמנה.',
    },
  },
  {
    id: 'damaged-jersey',
    category: 'returns',
    question: {
      en: 'What if my jersey arrives damaged?',
      he: 'מה אם החולצה שלי מגיעה פגומה?',
    },
    answer: {
      en: 'If your shirt arrives damaged, defective or incorrect, we replace it free. Send us a photo on WhatsApp.',
      he: 'אם החולצה מגיעה פגומה, לקויה או שגויה, נחליף אותה בחינם. שלחו לנו תמונה בוואטסאפ.',
    },
  },

  // ── Additional trust / common questions ─────────────────────────────────
  {
    id: 'how-to-contact',
    category: 'trust',
    question: {
      en: 'How can I contact FootJersey?',
      he: 'איך אפשר ליצור קשר עם FootJersey?',
    },
    answer: {
      en: 'Message us on WhatsApp, or on Instagram (@foot_jersey4). We answer in Hebrew and English.',
      he: 'כתבו לנו בוואטסאפ או באינסטגרם (@foot_jersey4). אנחנו עונים בעברית ובאנגלית.',
    },
  },
  {
    id: 'world-cup-2026',
    category: 'product',
    question: {
      en: 'Do you have World Cup 2026 jerseys?',
      he: 'האם יש לכם חולצות מונדיאל 2026?',
    },
    answer: {
      en: 'Yes! We carry a dedicated World Cup 2026 collection with jerseys for all major national teams — Brazil, Argentina, France, Germany, Spain, England, Morocco, Portugal, and more. World Cup jerseys are priced at ₪100 each.',
      he: 'כן! יש לנו קולקציה ייעודית למונדיאל 2026 עם חולצות לכל הנבחרות הלאומיות העיקריות — ברזיל, ארגנטינה, צרפת, גרמניה, ספרד, אנגליה, מרוקו, פורטוגל ועוד. חולצות מונדיאל עולות ₪100 כל אחת.',
    },
  },
  {
    id: 'kids-jerseys',
    category: 'product',
    question: {
      en: 'Do you have jerseys for children?',
      he: 'האם יש לכם חולצות לילדים?',
    },
    answer: {
      en: 'Yes! We carry a full kids collection with jerseys for ages 4–14 in sizes 16 through 28. Kids jerseys are available in all major leagues and cost ₪100 each. Perfect gift for young football fans.',
      he: 'כן! יש לנו קולקציה מלאה לילדים עם חולצות לגילאים 4-14 במידות 16 עד 28. חולצות ילדים זמינות בכל הליגות הגדולות ועולות ₪100 כל אחת. מתנה מושלמת לאוהדי כדורגל צעירים.',
    },
  },

  // ── More ordering / product questions ───────────────────────────────────
  {
    id: 'jersey-price',
    category: 'ordering',
    question: {
      en: 'How much do jerseys cost at FootJersey?',
      he: 'כמה עולות חולצות ב-FootJersey?',
    },
    answer: {
      en: 'Most jerseys are priced at ₪100–₪125. Standard jerseys start at ₪100. Customization options (name/number, patch, player version) are available for +₪10 each. Mystery Boxes start from ₪100. Free shipping when you order 3 or more jerseys.',
      he: 'רוב החולצות מתומחרות ב-₪100–₪125. חולצות סטנדרטיות מתחילות מ-₪100. אפשרויות התאמה אישית (שם/מספר, טלאי, גרסת שחקן) זמינות ב-+₪10 כל אחת. קופסאות מסתורין מתחילות מ-₪100. משלוח חינם בהזמנה של 3 חולצות ומעלה.',
    },
  },
  {
    id: 'israeli-league',
    category: 'product',
    question: {
      en: 'Do you carry Israeli Premier League jerseys?',
      he: 'האם יש לכם חולצות ליגת העל הישראלית?',
    },
    answer: {
      en: 'Yes! We carry jerseys from Israeli Premier League clubs including Maccabi Tel Aviv, Hapoel Tel Aviv, Maccabi Haifa, Beitar Jerusalem, and more. Israeli league jerseys are very popular and are available in the "Israeli League" category on our site.',
      he: 'כן! יש לנו חולצות ממועדוני ליגת העל הישראלית כולל מכבי תל אביב, הפועל תל אביב, מכבי חיפה, בית"ר ירושלים ועוד. חולצות ליגת העל ישראלית פופולריות מאוד וזמינות בקטגוריה "ליגת העל" באתר שלנו.',
    },
  },
  {
    id: 'track-order',
    category: 'shipping',
    question: {
      en: 'Can I track my order?',
      he: 'האם אפשר לעקוב אחרי ההזמנה שלי?',
    },
    answer: {
      en: 'Yes. Once your jersey ships, you\'ll receive a tracking number via email. You can use it to follow your package on the carrier\'s website. If you don\'t receive tracking information within 5 business days of ordering, message us on WhatsApp.',
      he: 'כן. ברגע שהחולצה שלך נשלחת, תקבל מספר מעקב באימייל. תוכל להשתמש בו כדי לעקוב אחרי החבילה שלך באתר חברת השילוח. אם לא קיבלת מידע מעקב תוך 5 ימי עסקים מההזמנה, שלח לנו הודעה ב-WhatsApp.',
    },
  },
  {
    id: 'cancel-order',
    category: 'ordering',
    question: {
      en: 'Can I cancel or change my order?',
      he: 'האם אפשר לבטל או לשנות את ההזמנה שלי?',
    },
    answer: {
      en: 'You can cancel or modify your order within 24 hours of placing it. Contact us immediately via WhatsApp with your order reference number. After 24 hours, the order may have already been processed for shipping and cannot be changed.',
      he: 'ניתן לבטל או לשנות את ההזמנה תוך 24 שעות מביצועה. צור איתנו קשר מיידית ב-WhatsApp עם מספר ההזמנה שלך. לאחר 24 שעות, ייתכן שההזמנה כבר עובדה למשלוח ולא ניתן לשנותה.',
    },
  },
  {
    id: 'best-jersey-store-israel',
    category: 'trust',
    question: {
      en: 'Where can I buy football jerseys in Israel?',
      he: 'איפה אפשר לקנות חולצות כדורגל בישראל?',
    },
    answer: {
      en: 'FootJersey (shopfootjersey.com) is Israel\'s dedicated online football jersey store. We ship to all cities across Israel with 2–3 week delivery. You\'ll find jerseys from all major leagues — Premier League, La Liga, Serie A, Bundesliga, Israeli Premier League, World Cup 2026, Retro Classics, and more. BIT and card accepted.',
      he: 'FootJersey (shopfootjersey.com) היא חנות חולצות הכדורגל הייעודית של ישראל. אנחנו שולחים לכל הערים ברחבי ישראל עם משלוח של 2-3 שבועות. תמצא חולצות מכל הליגות הגדולות — פרמייר ליג, לה ליגה, סרייה A, בונדסליגה, ליגת העל הישראלית, מונדיאל 2026, רטרו קלאסיק ועוד. מקבלים BIT וכרטיס אשראי.',
    },
  },
  {
    id: 'stussy-jerseys',
    category: 'product',
    question: {
      en: 'What are Stussy football jerseys?',
      he: 'מה הן חולצות כדורגל Stussy?',
    },
    answer: {
      en: 'Our Stussy collection features football jerseys with the iconic Stussy streetwear aesthetic — bold graphics, unique colourways, and a fashion-forward take on the classic football kit. These limited-edition pieces combine football culture with streetwear style and are a favourite among collectors and fashion-conscious fans.',
      he: 'הקולקציה שלנו של Stussy כוללת חולצות כדורגל עם האסתטיקה האייקונית של הסטריטוור של Stussy — גרפיקות נועזות, צבעים ייחודיים, ופרשנות מתקדמת לחולצת הכדורגל הקלאסית. פריטים מוגבלים אלה משלבים תרבות כדורגל עם סגנון רחוב ומועדפים על ידי אספנים ואוהדים מודעים לאופנה.',
    },
  },
  {
    id: 'group-order',
    category: 'ordering',
    question: {
      en: 'Can I place a bulk or group order?',
      he: 'האם אפשר לבצע הזמנה קבוצתית?',
    },
    answer: {
      en: 'Absolutely! Order 3 or more jerseys and shipping is free. For large group orders (10+ jerseys), message us on WhatsApp and we\'ll make sure everything goes smoothly.',
      he: 'בהחלט! הזמן 3 חולצות או יותר והמשלוח חינם. להזמנות קבוצתיות גדולות (10+ חולצות), שלח לנו הודעה ב-WhatsApp ונוודא שהכל מסתדר בצורה חלקה.',
    },
  },
  {
    id: 'drip-jerseys',
    category: 'product',
    question: {
      en: 'What is the Drip collection?',
      he: 'מה זו קולקציית ה-Drip?',
    },
    answer: {
      en: 'The Drip collection features the boldest, most stylish jerseys — limited-run editions, mashups, fashion-forward designs, and rare finds that go beyond the standard replica kit. If you want to stand out from the crowd and express your individual style through football fashion, the Drip collection is for you.',
      he: 'קולקציית הDrip מציגה את החולצות הנועזות והאופנתיות ביותר — מהדורות מוגבלות, מיקסים, עיצובים מתקדמים ומציאות נדירות שחורגות מחולצת הרפליקה הסטנדרטית. אם אתה רוצה לבלוט ולהביע את הסגנון האישי שלך דרך אופנת כדורגל, קולקציית ה-Drip היא בשבילך.',
    },
  },
];

/**
 * Returns FAQ items for a given locale in a schema-ready format.
 */
export function getFaqsForSchema(locale: 'en' | 'he' = 'en') {
  return FAQS.map((faq) => ({
    question: faq.question[locale],
    answer: faq.answer[locale],
  }));
}

/**
 * Returns only the first N FAQs (for homepage preview).
 */
export function getHomepageFaqs(locale: 'en' | 'he' = 'en', count = 5) {
  const priority = ['is-footjersey-legit', 'shipping-time', 'payment-methods', 'jersey-quality', 'return-policy'];
  const ordered = [
    ...priority.map((id) => FAQS.find((f) => f.id === id)!).filter(Boolean),
    ...FAQS.filter((f) => !priority.includes(f.id)),
  ];
  return ordered.slice(0, count).map((faq) => ({
    id: faq.id,
    question: faq.question[locale],
    answer: faq.answer[locale],
  }));
}
