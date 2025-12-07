# Test Suite

## Quick Start

```bash
# Install dependencies (first time only)
npm install

# Run tests
npm test

# Run with coverage
npm run test:coverage
```

## Test Results

✅ **53 tests passing**
✅ **97% code coverage**
✅ **3 test suites** (safety, promptTemplates, background)

See [TESTING.md](./TESTING.md) for detailed documentation.

## What's Tested

- Input sanitization and security (SSN redaction)
- Prompt building with different tones/lengths
- Reply parsing from various formats
- Edge cases and error handling

## Compatibility

These tests use Jest and run in Node.js. The Chrome extension continues to work normally in the browser - no functionality was changed, only exports were added for test compatibility.
