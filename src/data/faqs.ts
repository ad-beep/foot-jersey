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
      en: 'Yes. FootJersey (shopfootjersey.com) is an Israeli online shop for football shirts, with about 850 shirts on the site. Card and PayPal payments go through PayPal\'s secure checkout, so we never see your card details; you can also pay with Bit. A faulty item is replaced free. You can talk to a real person on WhatsApp before you buy, and see customers\' orders on our Instagram (@foot_jersey4) and TikTok (@foot.jerseys4).',
      he: 'כן. FootJersey (shopfootjersey.com) היא חנות אונליין ישראלית לחולצות כדורגל, עם כ-850 חולצות באתר. תשלום בכרטיס וב-PayPal עובר בעמוד התשלום המאובטח של PayPal, כך שאנחנו לא רואים את פרטי הכרטיס; אפשר גם לשלם ב-Bit. מוצר פגום מוחלף בחינם. אפשר לדבר עם בן אדם אמיתי בוואטסאפ לפני שקונים, ולראות הזמנות של לקוחות באינסטגרם (@foot_jersey4) ובטיקטוק (@foot.jerseys4).',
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
      en: 'Yes. Card and PayPal payments run on PayPal\'s secure checkout page, and we never see or store your card details. Bit payments go through your own Bit app. Your name and address are used only to ship your order.',
      he: 'כן. תשלום בכרטיס וב-PayPal עובר בעמוד התשלום המאובטח של PayPal, ואנחנו לא רואים ולא שומרים את פרטי הכרטיס. תשלום ב-Bit עובר באפליקציית Bit שלכם. השם והכתובת משמשים רק למשלוח ההזמנה.',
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
      en: 'Simply browse our collection, choose your jersey and size, add it to your cart, and proceed to checkout. Enter your shipping details, choose BIT, PayPal or card as your payment method, and complete the payment. A confirmation email follows.',
      he: 'פשוט עיין בקולקציה שלנו, בחר את החולצה והמידה, הוסף לעגלת הקניות, ועבור לתשלום. הכנס את פרטי המשלוח שלך, בחר BIT, PayPal או כרטיס אשראי כאמצעי תשלום, והשלם את התשלום. אחרי זה מגיע מייל אישור.',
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
      en: 'Adult shirts come in S, M, L, XL and XXL. Kids sets have their own sizes. Each product page shows the sizes available for that shirt, and the Size Guide has a measurement chart.',
      he: 'חולצות מבוגרים במידות S, M, L, XL ו-XXL. לסטים לילדים יש מידות משלהם. בכל דף מוצר מופיעות המידות הזמינות לאותה חולצה, ובמדריך המידות יש טבלת מידות.',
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
      en: 'Delivery typically takes 2–4 weeks from the time of your order. Every jersey is made to order and sourced specifically for you, then shipped to your door in Israel. You\'ll receive tracking information once your order ships.',
      he: 'המשלוח בדרך כלל לוקח 2–4 שבועות מרגע ביצוע ההזמנה. כל חולצה מיוצרת בהזמנה ונאספת במיוחד עבורך, ואז נשלחת לדלת שלך בישראל. תקבל מידע מעקב ברגע שההזמנה שלך תישלח.',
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
      en: 'We accept credit/debit cards, PayPal and BIT — Israel\'s popular instant payment app. Card is great for international cards. BIT is the easiest option for Israeli bank accounts.',
      he: 'אנחנו מקבלים כרטיסי אשראי/חיוב, PayPal ו-BIT — אפליקציית התשלום המיידי הפופולרית של ישראל. כרטיס אשראי מצוין לכרטיסים בינלאומיים. BIT הוא האפשרות הקלה ביותר לחשבונות בנק ישראליים.',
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
      en: 'High-quality fan-version shirts in polyester, with the team badge and colours printed or stitched on. The player-version option (+₪10) has a tighter fit.',
      he: 'חולצות באיכות גבוהה בגרסת אוהד מפוליאסטר, עם סמל הקבוצה והצבעים. בתוספת גרסת שחקן (+₪10) הגזרה צמודה יותר.',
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
      en: 'Shirts from earlier seasons, before 24/25. For example a Barcelona shirt from 2005/06 or a Liverpool shirt from 2004/05.',
      he: 'חולצות מעונות קודמות, לפני 24/25. למשל חולצת ברצלונה מ-2005/06 או חולצת ליברפול מ-2004/05.',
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
      en: 'A Mystery Box is a surprise shirt from a category you choose (Retro, 25/26 season, World Cup, Mixed or Special Edition). You pick the type and size, we pick the shirt. Mystery Boxes start from ₪90.',
      he: 'קופסת הפתעה היא חולצה מפתיעה מקטגוריה שאתם בוחרים (רטרו, עונת 25/26, מונדיאל, מעורב או מהדורה מיוחדת). אתם בוחרים סוג ומידה, אנחנו בוחרים את החולצה. קופסאות הפתעה מתחילות מ-₪90.',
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
      en: 'Yes. There is a World Cup 2026 section with national-team shirts for Brazil, Argentina, France, Germany, Spain, England, Morocco, Portugal and more. Most World Cup shirts cost ₪100.',
      he: 'כן. יש מדור מונדיאל 2026 עם חולצות נבחרות של ברזיל, ארגנטינה, צרפת, גרמניה, ספרד, אנגליה, מרוקו, פורטוגל ועוד. רוב חולצות המונדיאל עולות ₪100.',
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
      en: 'Yes. There is a kids section with sets from the big clubs and national teams, at ₪120 each. Check the sizes on each product page or in the Size Guide.',
      he: 'כן. יש מדור ילדים עם סטים של הקבוצות והנבחרות הגדולות, ב-₪120 לסט. את המידות רואים בכל דף מוצר או במדריך המידות.',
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
      en: 'Club, World Cup and special-edition shirts cost ₪100. Retro shirts are ₪110, kids sets ₪120, and tracksuits and jackets ₪150–₪170. Mystery Boxes start at ₪90. Name and number, a patch or the player version are +₪10 each. Shipping is ₪15 and free from 3 shirts, and bigger orders get a quantity discount automatically.',
      he: 'חולצות מועדונים, מונדיאל ומהדורות מיוחדות עולות ₪100. חולצות רטרו ₪110, סטים לילדים ₪120, וחליפות ומעילים ₪150–₪170. קופסאות הפתעה מתחילות מ-₪90. שם ומספר, פאץ\' או גרסת שחקן הם +₪10 כל אחד. משלוח ₪15 וחינם מ-3 חולצות, ובהזמנות גדולות יש הנחת כמות אוטומטית.',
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
      en: 'Yes. Israeli league shirts are in the "Israeli League" section of the site.',
      he: 'כן. חולצות ליגת העל נמצאות במדור "ליגת העל" באתר.',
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
      en: 'Yes. Use the "Track an order" page on the site with your order details, or message us on WhatsApp and we\'ll tell you where it is.',
      he: 'כן. היכנסו לעמוד "מעקב הזמנה" באתר עם פרטי ההזמנה, או כתבו לנו בוואטסאפ ונגיד לכם איפה היא.',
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
      he: 'איפה כדאי לקנות חולצות כדורגל בישראל?',
    },
    answer: {
      en: 'FootJersey (shopfootjersey.com) is an Israeli online shop for football shirts with a Hebrew and English site. It has about 850 shirts: Premier League, La Liga, Serie A, Bundesliga, Ligue 1, the Israeli league, national teams and World Cup 2026, retro shirts, kids sets and mystery boxes. Most shirts cost ₪100, name and number printing is ₪10, and shipping is free from 3 shirts. Delivery anywhere in Israel takes 2–4 weeks. Pay by card or PayPal through PayPal\'s secure checkout, or with Bit, and talk to a person on WhatsApp.',
      he: 'FootJersey (shopfootjersey.com) היא חנות אונליין ישראלית לחולצות כדורגל, עם אתר בעברית ובאנגלית. יש בה כ-850 חולצות: פרמייר ליג, לה ליגה, סרייה A, בונדסליגה, ליגה 1, ליגת העל, נבחרות ומונדיאל 2026, חולצות רטרו, סטים לילדים וקופסאות הפתעה. רוב החולצות עולות ₪100, הדפסת שם ומספר ₪10, והמשלוח חינם מ-3 חולצות. משלוח לכל הארץ תוך 2–4 שבועות. משלמים בכרטיס או ב-PayPal דרך עמוד התשלום המאובטח של PayPal, או ב-Bit, ומדברים עם בן אדם בוואטסאפ.',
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
  const priority = ['is-footjersey-legit', 'best-jersey-store-israel', 'shipping-time', 'is-safe-to-pay', 'jersey-price', 'return-policy'];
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
