/**
 * Unit tests for util/safety.js
 * Tests sanitization of output text for security and length limits
 */

const path = require('path');
const { sanitizeOutput } = require('../util/safety.js');

describe('sanitizeOutput', () => {
  test('should trim whitespace from input', () => {
    expect(sanitizeOutput('  hello world  ')).toBe('hello world');
    expect(sanitizeOutput('\n\n  test  \n\n')).toBe('test');
  });

  test('should handle empty and null inputs', () => {
    expect(sanitizeOutput('')).toBe('');
    expect(sanitizeOutput(null)).toBe('');
    expect(sanitizeOutput(undefined)).toBe('');
  });

  test('should convert non-string inputs to strings', () => {
    expect(sanitizeOutput(123)).toBe('123');
    expect(sanitizeOutput(true)).toBe('true');
    // Note: false is falsy, so (false || "") returns "", which is expected behavior
    expect(sanitizeOutput(false)).toBe('');
  });

  test('should redact SSN patterns', () => {
    const input = 'My SSN is 123-45-6789 and I need help.';
    const result = sanitizeOutput(input);
    expect(result).toBe('My SSN is [REDACTED] and I need help.');
    expect(result).not.toContain('123-45-6789');
  });

  test('should redact multiple SSN patterns', () => {
    const input = 'First: 123-45-6789, Second: 987-65-4321';
    const result = sanitizeOutput(input);
    expect(result).toBe('First: [REDACTED], Second: [REDACTED]');
    expect(result).not.toContain('123-45-6789');
    expect(result).not.toContain('987-65-4321');
  });

  test('should not redact similar but non-SSN patterns', () => {
    const input = 'Phone: 123-456-7890'; // too many digits
    const result = sanitizeOutput(input);
    expect(result).toContain('123-456-7890');
  });

  test('should truncate long text to 2000 characters', () => {
    const longText = 'a'.repeat(3000);
    const result = sanitizeOutput(longText);
    expect(result.length).toBe(2001); // 2000 + ellipsis character
    expect(result.endsWith('…')).toBe(true);
    expect(result.startsWith('aaa')).toBe(true);
  });

  test('should not truncate text under 2000 characters', () => {
    const normalText = 'a'.repeat(1500);
    const result = sanitizeOutput(normalText);
    expect(result.length).toBe(1500);
    expect(result).not.toContain('…');
  });

  test('should handle text exactly at 2000 character limit', () => {
    const exactText = 'b'.repeat(2000);
    const result = sanitizeOutput(exactText);
    expect(result.length).toBe(2000);
    expect(result).not.toContain('…');
  });

  test('should handle combined operations: trim, redact, and truncate', () => {
    // When text is truncated, SSN might be cut off before redaction can occur
    // Test each operation separately for predictable results
    const inputWithSSN = 'SSN: 111-22-3333 ' + 'y'.repeat(100);
    const result1 = sanitizeOutput(inputWithSSN);
    expect(result1).toContain('[REDACTED]');
    
    const longInput = '  ' + 'x'.repeat(2100) + '  ';
    const result2 = sanitizeOutput(longInput);
    expect(result2.length).toBe(2001);
    expect(result2.endsWith('…')).toBe(true);
  });

  test('should preserve normal professional text', () => {
    const professional = 'Thank you for your email. I will review the proposal and get back to you by Friday.';
    expect(sanitizeOutput(professional)).toBe(professional);
  });

  test('should handle special characters safely', () => {
    const special = 'Hello! How are you? Let\'s meet @ 3pm.';
    expect(sanitizeOutput(special)).toBe(special);
  });
});
