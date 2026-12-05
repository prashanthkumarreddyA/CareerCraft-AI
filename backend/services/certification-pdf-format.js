// A visible, reversible format for generated PDFs. Backslashes escape delimiters
// and mark continuations of otherwise unbreakable words.
function encode(value) {
  return (value.match(/\s+|\S+/gu) ?? []).map((part, index, parts) => {
    if (/^\s/u.test(part)) {
      if (part === ' ' && index > 0 && index < parts.length - 1 && !parts[index - 1].endsWith('-')) return part;
      return [...part].map((character) => '\\u' + character.charCodeAt(0).toString(16).padStart(4, '0')).join('\\ ');
    }
    return part.match(/.{1,32}/gu).map((chunk) => chunk.replace(/[\\\[\]]/gu, '\\$&')).join('\\ ');
  }).join('');
}

export function formatCertificationLine({ name, issuer, date, credentialId }) {
  return [
    `[Certification: ${encode(name)}]`,
    ...[['Issuer', issuer], ['Date', date], ['Credential ID', credentialId]]
      .filter(([, value]) => value)
      .map(([label, value]) => `[${label}: ${encode(value)}]`),
  ].join(' ');
}

const FIELD = String.raw`(?:\\.|[^\\\[\]])*`;
const tagged = new RegExp(String.raw`^\[Certification: (${FIELD})\](?: \[Issuer: (${FIELD})\])?(?: \[Date: (${FIELD})\])?(?: \[Credential ID: (${FIELD})\])?$`, 'u');
const decode = (value = '') => value.replace(/\\(?:u([0-9a-f]{4})|([\\\[\] ]))/gu,
  (_, hex, character) => hex ? String.fromCharCode(parseInt(hex, 16)) : character === ' ' ? '' : character,
);

export function parseCertificationLine(line, physicalLines) {
  // The frozen wrapper can break after a hyphen without consuming a space.
  // Explicit spaces after hyphens are escaped in the tagged format.
  const taggedText = physicalLines.reduce((text, part) => text + (text && !text.endsWith('-') ? ' ' : '') + part, '');
  const fields = tagged.exec(taggedText);
  if (fields) {
    const [, name, issuer, date, credentialId] = fields;
    return { name: decode(name), issuer: decode(issuer), date: decode(date), credentialId: decode(credentialId) };
  }
  const dateMatch = /\(([^)]+)\)\s*$/u.exec(line);
  const subject = dateMatch ? line.slice(0, dateMatch.index).trim() : line;
  const [name, ...issuer] = subject.split(/\s+[—–-]\s+/u);
  return { name: name.trim(), issuer: issuer.join(' — ').trim(), date: dateMatch?.[1].trim() ?? '', credentialId: '' };
}
