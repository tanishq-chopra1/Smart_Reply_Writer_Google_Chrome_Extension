/**
 * Unit tests for background.js utility functions
 * Tests the more complex parsing and building logic from background.js
 */

const fs = require('fs');
const path = require('path');

// Load relevant functions from background.js
const backgroundCode = fs.readFileSync(
  path.join(__dirname, '../background.js'),
  'utf8'
);

// Extract only the utility functions (not Chrome API calls)
const utilityFunctions = backgroundCode
  .split('const GEMINI_URL')[0]; // Get everything before API calls

// Use Function constructor to avoid issues with eval and return values
const createFunctions = new Function(utilityFunctions + '\nreturn { SYSTEM_PROMPT, buildPrompt, parseReplyOptions, sanitizeOutput };');
const { SYSTEM_PROMPT, buildPrompt, parseReplyOptions, sanitizeOutput } = createFunctions();

describe('buildPrompt (background.js)', () => {
  test('should build prompt with user notes', () => {
    const result = buildPrompt({
      message: 'Can we meet?',
      userNotes: 'I am available Monday and Wednesday'
    });
    expect(result).toContain('Can we meet?');
    expect(result).toContain('User notes');
    expect(result).toContain('I am available Monday and Wednesday');
  });

  test('should omit user notes section when empty', () => {
    const result = buildPrompt({ message: 'Test', userNotes: '' });
    expect(result).not.toContain('User notes');
  });

  test('should omit user notes section when whitespace only', () => {
    const result = buildPrompt({ message: 'Test', userNotes: '   ' });
    expect(result).not.toContain('User notes');
  });

  test('should handle userNotes that need toString conversion', () => {
    const result = buildPrompt({ message: 'Test', userNotes: 123 });
    expect(result).toContain('123');
  });
});

describe('parseReplyOptions (background.js advanced)', () => {
  test('should handle numbered list format', () => {
    const text = `1. Thank you for your email. I'll review the document.
2. I appreciate you reaching out. Let me get back to you tomorrow.
3. Thanks for sharing this. I'll coordinate with my team.`;
    const result = parseReplyOptions(text);
    expect(result).toHaveLength(3);
    expect(result[0]).toContain('Thank you for your email');
  });

  test('should handle "Option X:" format', () => {
    const text = `Option 1: Thank you for reaching out.
Option 2: I appreciate your message.
Option 3: Thanks for the update.`;
    const result = parseReplyOptions(text);
    expect(result).toHaveLength(3);
    expect(result[0]).toContain('Thank you');
  });

  test('should skip introductory sentences before numbered lists', () => {
    const intro = 'Here are three professional reply options for you:';
    const text = `${intro}

1. First reply here
2. Second reply here
3. Third reply here`;
    const result = parseReplyOptions(text);
    expect(result).toHaveLength(3);
    expect(result[0]).not.toContain('Here are three');
    expect(result[0]).toContain('First reply');
  });

  test('should handle inline numbered format', () => {
    const text = '1. First option 2. Second option 3. Third option';
    const result = parseReplyOptions(text);
    expect(result).toHaveLength(3);
  });

  test('should handle paragraph-separated replies', () => {
    const text = `Thank you for your email. I'll review this.

I appreciate your patience. Let me get back to you.

Thanks for reaching out. I'll coordinate with the team.`;
    const result = parseReplyOptions(text);
    expect(result).toHaveLength(3);
  });

  test('should filter out very short intro lines when using double-newline split', () => {
    const text = `Below are three options:

Thank you for your email. I'll review the proposal and respond by Friday.

I appreciate your message. Let me coordinate with my team and get back to you shortly.

Thanks for reaching out. I'll look into this and send you an update by end of week.`;
    const result = parseReplyOptions(text);
    expect(result).toHaveLength(3);
    expect(result[0]).not.toContain('Below are');
    expect(result[0]).toContain('Thank you');
  });

  test('should fallback to line-based chunking for unstructured text', () => {
    const text = `First line of reply
Second line continues
Third line here
Fourth line present
Fifth line added
Sixth line included`;
    const result = parseReplyOptions(text);
    expect(result).toHaveLength(3);
    expect(result.every(r => r.length > 0)).toBe(true);
  });

  test('should handle mixed formatting gracefully', () => {
    const text = `Here are your options:
1) First: Thank you for your email.
2) Second: I appreciate your message.
3) Third: Thanks for the update.`;
    const result = parseReplyOptions(text);
    expect(result).toHaveLength(3);
  });

  test('should return only 3 options even with more content', () => {
    const text = `1. First
2. Second
3. Third
4. Fourth
5. Fifth
6. Sixth`;
    const result = parseReplyOptions(text);
    expect(result).toHaveLength(3);
  });

  test('should trim whitespace from each parsed option', () => {
    const text = `1.    First reply with spaces    
2.    Second reply with spaces    
3.    Third reply with spaces    `;
    const result = parseReplyOptions(text);
    expect(result[0]).not.toMatch(/^\s+/);
    expect(result[0]).not.toMatch(/\s+$/);
  });
});

describe('sanitizeOutput (background.js)', () => {
  test('should truncate to 2000 characters', () => {
    const long = 'x'.repeat(3000);
    const result = sanitizeOutput(long);
    expect(result.length).toBe(2001);
    expect(result.endsWith('…')).toBe(true);
  });

  test('should redact SSN patterns', () => {
    const input = 'Contact: 123-45-6789';
    const result = sanitizeOutput(input);
    expect(result).toContain('[REDACTED]');
    expect(result).not.toContain('123-45-6789');
  });

  test('should trim whitespace', () => {
    expect(sanitizeOutput('  test  ')).toBe('test');
  });

  test('should handle null/undefined', () => {
    expect(sanitizeOutput(null)).toBe('');
    expect(sanitizeOutput(undefined)).toBe('');
  });
});

describe('SYSTEM_PROMPT (background.js)', () => {
  test('should contain essential instructions', () => {
    expect(SYSTEM_PROMPT).toContain('assistant');
    expect(SYSTEM_PROMPT).toContain('professional');
    expect(SYSTEM_PROMPT).toContain('Never invent facts');
    expect(SYSTEM_PROMPT).toContain('three');
  });

  test('should mention complete sentences requirement', () => {
    expect(SYSTEM_PROMPT).toContain('complete sentences');
    expect(SYSTEM_PROMPT).toContain('abruptly');
  });
});
