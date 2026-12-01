// Size tables shown in the PDP size-guide dialog and on /size-guide.
export const ADULT_SIZE_GUIDE = {
  headers: {
    en: ['Size', 'Height (cm)', 'Weight (kg)', 'Chest (cm)'],
    he: ['מידה', 'גובה (ס"מ)', 'משקל (ק"ג)', 'חזה (ס"מ)'],
  },
  rows: [
    { size: 'S', cells: ['165–170', '55–65', '88–94'] },
    { size: 'M', cells: ['170–175', '65–75', '94–100'] },
    { size: 'L', cells: ['175–180', '75–85', '100–106'] },
    { size: 'XL', cells: ['180–186', '85–95', '106–112'] },
    { size: 'XXL', cells: ['186–192', '95–105', '112–120'] },
  ],
};

export const KIDS_SIZE_GUIDE = {
  headers: {
    en: ['Size', 'Age', 'Height (cm)', '½ chest (cm)', 'Length (cm)'],
    he: ['מידה', 'גיל', 'גובה (ס"מ)', '½ חזה (ס"מ)', 'אורך (ס"מ)'],
  },
  rows: [
    { size: '16', cells: ['3–4', '95–105', '35', '44'] },
    { size: '18', cells: ['4–5', '105–115', '37', '47'] },
    { size: '20', cells: ['5–6', '115–125', '39', '50'] },
    { size: '22', cells: ['7–8', '125–135', '41', '53'] },
    { size: '24', cells: ['8–9', '135–145', '43', '56'] },
    { size: '26', cells: ['10–11', '145–155', '45', '59'] },
    { size: '28', cells: ['12–13', '155–165', '47', '62'] },
  ],
};

// TODO(owner): confirm the fit notes.
export const FIT_NOTES = {
  fan: {
    he: 'גרסת אוהד: גזרה רגילה. אם אתם בין שתי מידות, קחו את הגדולה.',
    en: 'Fan version: regular fit. Between two sizes, take the larger one.',
  },
  player: {
    he: 'גרסת שחקן: גזרה צמודה יותר. מומלץ לעלות מידה אחת.',
    en: 'Player version: tighter fit. We suggest one size up.',
  },
  kids: {
    he: 'המידות משוערות. סטייה של 1–2 ס"מ היא רגילה.',
    en: 'Measurements are approximate. 1–2 cm either way is normal.',
  },
};
