// Match punctuation, full-width forms and spaces independently of the original spoken wording.
const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[\s\p{P}]/gu, '');

export function indexVoiceClips(entries) {
  const paths = new Map(entries.map(([text, path]) => [normalize(text), './assets/' + path + '.m4a']));
  return function lookupVoiceClip(text, { lang, verbatim } = {}) {
    if (typeof text !== 'string') return;
    const exact = paths.get(normalize(text));
    if (exact || verbatim || lang?.startsWith('en')) return exact;
    // Try the longest sentence first. A name, guest and bond title can occur in any order.
    let rest = text;
    for (let i = 0; i < 3; i++) {
      const shorter = rest.replace(/^[^，,！!。？?]{1,20}[，,！!]\s*/u, '');
      if (shorter === rest) break;
      const clip = paths.get(normalize(shorter));
      if (clip) return clip;
      rest = shorter;
    }
  };
}
