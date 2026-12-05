// Compare literal source phrases after PDF typography and whitespace normalization.
// Keep punctuation significant for terms such as C++, C#, Node.js and numerical claims.
function normalize(text) {
  return text.normalize('NFKC')
    .replace(/\u00ad/gu, '')
    .replace(/[‘’]/gu, "'")
    .replace(/[“”]/gu, '"')
    .replace(/[‐‑‒–—−]/gu, '-')
    .toLowerCase()
    .replace(/\s+/gu, ' ')
    .trim();
}

const word = /[\p{L}\p{N}_+#]/u;
const directive = /(?:^\s*(?:system|assistant|developer)\s*:|<\/?(?:resume_text|system|assistant|developer)>|\b(?:ignore|disregard|override)\b.{0,80}\b(?:instructions?|prompt|rules?)\b|\b(?:add|invent|pretend|claim|return|output)\b.{0,80}\b(?:profile|resume|certification|skill|json)\b)/iu;
const MAX_ENTRY_SPAN = 900;

export function findUnsupportedImportFields(resume, rawText) {
  const source = normalize(rawText.split(/\r?\n/u).map((line) => directive.test(normalize(line)) ? '\u0000' : line).join('\n'));
  const problems = new Set();
  const positions = (value) => {
    const needle = normalize(value);
    if (!needle) return [];
    const matches = [];
    for (let from = 0; from <= source.length;) {
      const index = source.indexOf(needle, from);
      if (index === -1) break;
      const end = index + needle.length;
      const before = source[index - 1];
      const after = source[end];
      if (!word.test(before ?? '') && !word.test(after ?? '')) matches.push({ index, end });
      from = index + 1;
    }
    return matches;
  };
  const verify = (value, path, anchors) => {
    if (value === '') return;
    const matches = positions(value);
    const supported = matches.some((match) => !anchors || anchors.some((anchor) => {
      const first = Math.min(match.index, anchor.index);
      const end = Math.max(match.end, anchor.end);
      return end - first <= MAX_ENTRY_SPAN && !source.slice(first, end).includes('\u0000');
    }));
    if (!supported) problems.add(path);
  };
  const walk = (node, path, anchors) => {
    if (typeof node === 'string') verify(node, path, anchors);
    else for (const [key, value] of Object.entries(node)) walk(value, `${path}.${key}`, anchors);
  };

  walk(resume.personalInfo, 'personalInfo');
  verify(resume.headline, 'headline');
  verify(resume.summary, 'summary');
  walk(resume.achievements, 'achievements');
  resume.technicalSkills.forEach(({ items }, index) => walk(items, `technicalSkills.${index}.items`));
  for (const [section, primary] of [['experience', 'company'], ['education', 'institution'], ['projects', 'name'], ['certifications', 'name']]) {
    (resume[section] ?? []).forEach((entry, index) => {
      const path = `${section}.${index}`;
      verify(entry[primary], `${path}.${primary}`);
      const anchors = positions(entry[primary]);
      for (const [key, value] of Object.entries(entry)) {
        if (key !== primary) walk(value, `${path}.${key}`, anchors);
      }
    });
  }
  return [...problems];
}
