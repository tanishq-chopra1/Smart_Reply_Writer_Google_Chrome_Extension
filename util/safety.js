
const BAD_PATTERNS = [
  /\b(kill|suicide|self-harm)\b/i,
  /\b(racial slur|hate)\b/i,
  /\b(password|ssn|social security)\b/i
];

function sanitizeOutput(s) {
  let out = (s || "").toString().trim();
  if (out.length > 2000) out = out.slice(0,2000) + "…";
  out = out.replace(/\b\d{3}-\d{2}-\d{4}\b/g, "[REDACTED]");
  return out;
}

// Export for both browser (self) and Node.js (global/module.exports)
if (typeof self !== 'undefined') {
  self.sanitizeOutput = sanitizeOutput;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { sanitizeOutput };
}
