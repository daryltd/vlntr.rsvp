/**
 * Crockford's Base32 encoding/decoding.
 * Alphabet: 0123456789ABCDEFGHJKMNPQRSTVWXYZ (no I, L, O, U)
 */

const ENCODE_CHARS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const DECODE_MAP = {};
for (let i = 0; i < ENCODE_CHARS.length; i++) {
  DECODE_MAP[ENCODE_CHARS[i]] = i;
}
// Accept lowercase and common misreadings
for (let i = 0; i < ENCODE_CHARS.length; i++) {
  DECODE_MAP[ENCODE_CHARS[i].toLowerCase()] = i;
}
DECODE_MAP["O"] = 0; DECODE_MAP["o"] = 0; // O → 0
DECODE_MAP["I"] = 1; DECODE_MAP["i"] = 1; // I → 1
DECODE_MAP["L"] = 1; DECODE_MAP["l"] = 1; // L → 1

/**
 * Encode a UTF-8 string to Crockford Base32
 * @param {string} str
 * @returns {string}
 */
export function encode(str) {
  const bytes = new TextEncoder().encode(str);
  let bits = 0;
  let value = 0;
  let result = "";

  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      result += ENCODE_CHARS[(value >>> bits) & 0x1f];
    }
  }
  if (bits > 0) {
    result += ENCODE_CHARS[(value << (5 - bits)) & 0x1f];
  }
  return result;
}

/**
 * Decode a Crockford Base32 string to UTF-8
 * @param {string} encoded
 * @returns {string}
 */
export function decode(encoded) {
  // Strip hyphens (optional readability separators)
  const clean = encoded.replace(/-/g, "");
  let bits = 0;
  let value = 0;
  const bytes = [];

  for (const char of clean) {
    const v = DECODE_MAP[char];
    if (v === undefined) continue; // skip unknown chars
    value = (value << 5) | v;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((value >>> bits) & 0xff);
    }
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}
