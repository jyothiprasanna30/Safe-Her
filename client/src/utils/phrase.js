export const normalizePhrase = (s) =>
  String(s || '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();

// True when the transcript contains the saved phrase as a run of whole words.
export function phraseMatches(transcript, phrase) {
  const t = ` ${normalizePhrase(transcript)} `;
  const p = normalizePhrase(phrase);
  return p.length > 0 && t.includes(` ${p} `);
}

export const LANGUAGES = [
  { code: 'en-IN', label: 'English (India)' },
  { code: 'te-IN', label: 'Telugu (తెలుగు)' },
  { code: 'hi-IN', label: 'Hindi (हिन्दी)' },
  { code: 'ta-IN', label: 'Tamil (தமிழ்)' },
  { code: 'en-US', label: 'English (US)' },
  { code: 'en-GB', label: 'English (UK)' }
];
