/**
 * Unit tests for util/promptTemplates.js
 * Tests prompt building and reply parsing logic
 */

const path = require('path');
const { buildPrompt, parseReplyOptions, SYSTEM_PROMPT } = require('../util/promptTemplates.js');

describe('buildPrompt', () => {
  test('should build basic prompt with default parameters', () => {
    const result = buildPrompt({ message: 'Can we meet tomorrow?' });
    expect(result).toContain('Can we meet tomorrow?');
    expect(result).toContain('Tone: Formal');
    expect(result).toContain('Length: 1-3 sentences');
    expect(result).toContain('Generate exactly three professional reply options');
  });

  test('should respect tone parameter', () => {
    const tones = ['Formal', 'Friendly', 'Concise', 'Enthusiastic', 'Assertive'];
    tones.forEach(tone => {
      const result = buildPrompt({ message: 'Test', tone });
      expect(result).toContain(`Tone: ${tone}`);
    });
  });

  test('should respect length parameter', () => {
    const short = buildPrompt({ message: 'Test', length: 'short' });
    expect(short).toContain('Length: 1-3 sentences');

    const medium = buildPrompt({ message: 'Test', length: 'medium' });
    expect(medium).toContain('Length: 3-5 sentences');

    const long = buildPrompt({ message: 'Test', length: 'long' });
    expect(long).toContain('Length: up to 7 sentences');
  });

  test('should include message in prompt', () => {
    const message = 'Would you like to schedule a call next week?';
    const result = buildPrompt({ message });
    expect(result).toContain(message);
    expect(result).toContain('"""');
  });

  test('should handle empty message', () => {
    const result = buildPrompt({ message: '' });
    expect(result).toContain('Message:');
    expect(result).toContain('"""');
  });

  test('should include all required format instructions', () => {
    const result = buildPrompt({ message: 'Test' });
    expect(result).toContain('1) <first reply>');
    expect(result).toContain('2) <second reply>');
    expect(result).toContain('3) <third reply>');
  });

  test('should include safety constraints', () => {
    const result = buildPrompt({ message: 'Test' });
    expect(result).toContain('No invented facts');
    expect(result).toContain('no sensitive personal data');
  });

  test('should build prompts with special characters in message', () => {
    const message = 'Can we meet @ 3pm? Let\'s discuss the $50k proposal!';
    const result = buildPrompt({ message });
    expect(result).toContain(message);
  });
});

describe('parseReplyOptions', () => {
  test('should parse numbered list with periods', () => {
    const text = `1. First reply here
2. Second reply here
3. Third reply here`;
    const result = parseReplyOptions(text);
    expect(result).toHaveLength(3);
    expect(result[0]).toContain('First reply');
    expect(result[1]).toContain('Second reply');
    expect(result[2]).toContain('Third reply');
  });

  test('should parse numbered list with parentheses', () => {
    const text = `1) First option
2) Second option
3) Third option`;
    const result = parseReplyOptions(text);
    expect(result).toHaveLength(3);
    expect(result[0]).toContain('First option');
    expect(result[1]).toContain('Second option');
    expect(result[2]).toContain('Third option');
  });

  test('should handle text with introductory line before numbered list', () => {
    const text = `Here are three options:
1. First reply
2. Second reply
3. Third reply`;
    const result = parseReplyOptions(text);
    expect(result).toHaveLength(3);
    // The simple parser splits on numbered items, so first item includes intro
    expect(result[1]).toContain('First reply');
    expect(result[2]).toContain('Second reply');
  });

  test('should parse bullet points with dashes', () => {
    const text = `- First option here
- Second option here
- Third option here`;
    const result = parseReplyOptions(text);
    expect(result).toHaveLength(3);
  });

  test('should parse bullet points with asterisks', () => {
    const text = `* First option
* Second option
* Third option`;
    const result = parseReplyOptions(text);
    expect(result).toHaveLength(3);
  });

  test('should handle multi-line replies', () => {
    const text = `1. First reply that spans
multiple lines here
2. Second reply that also
has multiple lines
3. Third reply with
even more lines`;
    const result = parseReplyOptions(text);
    expect(result).toHaveLength(3);
    expect(result[0]).toContain('First reply');
  });

  test('should return empty array for empty input', () => {
    expect(parseReplyOptions('')).toEqual([]);
    expect(parseReplyOptions(null)).toEqual([]);
    expect(parseReplyOptions(undefined)).toEqual([]);
  });

  test('should handle replies with extra whitespace', () => {
    const text = `
    1.   First reply with spaces   
    
    2.   Second reply   
    
    3.   Third reply   
    `;
    const result = parseReplyOptions(text);
    expect(result).toHaveLength(3);
    expect(result[0]).toBe('First reply with spaces');
  });

  test('should limit to exactly 3 options even if more are provided', () => {
    const text = `1. First
2. Second
3. Third
4. Fourth
5. Fifth`;
    const result = parseReplyOptions(text);
    expect(result).toHaveLength(3);
    expect(result).not.toContain('Fourth');
  });

  test('should handle complex professional replies', () => {
    const text = `1. Thank you for reaching out. I'd be happy to schedule a call next week to discuss this further.

2. I appreciate your message. Let me review the details and get back to you by end of day tomorrow.

3. Thanks for the update. I'll coordinate with my team and send you our availability shortly.`;
    const result = parseReplyOptions(text);
    expect(result).toHaveLength(3);
    expect(result[0]).toContain('Thank you for reaching out');
    expect(result[1]).toContain('appreciate your message');
    expect(result[2]).toContain('Thanks for the update');
  });

  test('should handle replies without numbering by splitting paragraphs', () => {
    const text = `Thank you for your email.

I will review this carefully.

Let me get back to you soon.`;
    const result = parseReplyOptions(text);
    expect(result.length).toBeGreaterThan(0);
  });
});

describe('SYSTEM_PROMPT', () => {
  test('should be defined and contain key instructions', () => {
    expect(SYSTEM_PROMPT).toBeDefined();
    expect(typeof SYSTEM_PROMPT).toBe('string');
    expect(SYSTEM_PROMPT).toContain('assistant');
    expect(SYSTEM_PROMPT).toContain('professional');
    expect(SYSTEM_PROMPT).toContain('three');
  });

  test('should include safety guidelines', () => {
    expect(SYSTEM_PROMPT).toContain('Never invent facts');
    expect(SYSTEM_PROMPT).toContain('personal details');
  });
});
