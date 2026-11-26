// Original identities for Continuum's fictional partner directory.
// The artwork uses currentColor and has no external resources or SVG scripts.
export const PARTNER_IDENTITIES = Object.freeze([
  Object.freeze({ name: 'Morrowfield', slug: 'morrowfield', description: 'An engraved field signet with a literary serif wordmark.' }),
  Object.freeze({ name: 'Kitewell', slug: 'kitewell', description: 'An asymmetric folded kite with an open, rounded lowercase wordmark.' }),
  Object.freeze({ name: 'Orynth', slug: 'orynth', description: 'A split architectural portal with a widely spaced technical wordmark.' }),
  Object.freeze({ name: 'Formhaven', slug: 'formhaven', description: 'A modular frame signet beside a compact, stacked geometric wordmark.' }),
  Object.freeze({ name: 'Serein Works', slug: 'serein-works', description: 'Three fine rain arcs with an italic serif name and small atelier lettering.' }),
  Object.freeze({ name: 'Northfold', slug: 'northfold', description: 'A directional folded N beside a strong condensed uppercase wordmark.' }),
]);

const artwork = Object.freeze({
  morrowfield: `<g fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"><path d="M8 40V22c8-9 20-9 28 0v18"/><path d="M8 31c8-9 20-9 28 0M8 37c8-9 20-9 28 0M8 43c8-9 20-9 28 0"/><path d="M22 14v12"/></g><text x="48" y="39" fill="currentColor" font-family="Georgia, 'Times New Roman', serif" font-size="25" letter-spacing="-.9">Morrowfield</text>`,
  kitewell: `<g fill="currentColor"><path d="M8 22 28 10 23 31Z"/><path d="m31 10 13 20-18 1Z"/><path d="m26 35 17-2-15 21Z"/><path d="m8 25 13 9 3 17Z"/></g><text x="55" y="41" fill="currentColor" font-family="'Trebuchet MS', Arial, sans-serif" font-size="31" font-weight="600" letter-spacing="-1.5">kitewell</text>`,
  orynth: `<g fill="none" stroke="currentColor" stroke-width="4"><path d="M11 45V23l10-10h7v32M35 13h7l10 10v22H35"/><path d="M13 34h13M37 24h13" stroke-width="2"/></g><text x="67" y="39" fill="currentColor" font-family="'Courier New', monospace" font-size="23" font-weight="700" letter-spacing="3">ORYNTH</text>`,
  formhaven: `<g fill="currentColor"><path d="M9 12h31v8H17v31H9Z"/><path d="M22 25h27v27H22v-8h19V33H22Z"/></g><g fill="currentColor" font-family="Arial, Helvetica, sans-serif" font-size="25" font-weight="800" letter-spacing="-.6"><text x="62" y="29">form</text><text x="62" y="51">haven</text></g>`,
  'serein-works': `<g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M8 35c0-15 25-15 25 0M12 40c0-14 25-14 25 0M16 45c0-13 25-13 25 0"/><path d="m17 13-2 5m12-7-2 5m12-2-2 5"/></g><text x="54" y="36" fill="currentColor" font-family="Georgia, 'Times New Roman', serif" font-size="30" font-style="italic" letter-spacing="-.7">Serein</text><text x="57" y="51" fill="currentColor" font-family="Arial, Helvetica, sans-serif" font-size="8.5" font-weight="600" letter-spacing="4.7">WORKS</text>`,
  northfold: `<g fill="currentColor"><path d="M9 49V13h9l24 36H31L18 29v20Z"/><path d="M32 13h10v29L32 27Z"/><path d="m20 13 8 12 4-12Z"/></g><text x="54" y="40" fill="currentColor" font-family="'Arial Narrow', 'Liberation Sans Narrow', Arial, sans-serif" font-size="25" font-weight="800" letter-spacing="-.7">NORTHFOLD</text>`,
});

/**
 * Return an original, accessible SVG wordmark for a fictional partner.
 * Names are case-insensitive; stable slugs (such as "serein-works") also work.
 * Unknown names return an empty string. All artwork follows CSS currentColor.
 * @param {string} name
 * @returns {string}
 */
export function partnerLogo(name) {
  const value = String(name ?? '').trim().toLowerCase();
  const identity = PARTNER_IDENTITIES.find((partner) => partner.slug === value || partner.name.toLowerCase() === value);
  if (!identity) return '';
  return `<svg xmlns="http://www.w3.org/2000/svg" class="partner-logo partner-logo--${identity.slug}" viewBox="0 0 224 64" width="224" height="64" role="img" aria-label="${identity.name}" focusable="false"><title>${identity.name}</title>${artwork[identity.slug]}</svg>`;
}
