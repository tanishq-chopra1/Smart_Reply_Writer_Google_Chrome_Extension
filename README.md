# Smart Reply Writer for Gmail & LinkedIn

A Chrome extension that generates smart reply suggestions using Google's Gemini API.

## Setup Instructions

### 1. Install the Extension

1. Open Chrome or Edge browser
2. Navigate to `chrome://extensions/` (or `edge://extensions/`)
3. Enable **Developer Mode** (toggle in top right)
4. Click **Load unpacked**
5. Select this folder

### 2. Get Your Gemini API Key

1. Visit: https://aistudio.google.com/app/apikey
2. Sign in with your Google account
3. Click **Create API Key**
4. Copy the key (starts with `AIza...`)

### 3. Configure the Extension

1. Click the extension icon in your browser toolbar
2. Click **Set API Key** at the bottom
3. Paste your Gemini API key
4. Click **Save**

## How to Use

### On Gmail:

1. Open any email thread on Gmail
2. Click the **Reply** or **Compose** button
3. Look for the **✦ Smart Reply** button in the compose area
4. Click it to open the Smart Reply overlay
5. The extension will **automatically read the email content** (you'll see "✓ Email content auto-loaded")
6. Select your preferred **Tone** and **Length**
7. Click **Generate 3 Replies**
8. Click **Insert** to automatically place the reply in the compose box, or **Copy** to copy it

### On LinkedIn:

1. Open any conversation
2. Click in the message compose area
3. Look for the **✦ Smart Reply** button
4. Follow the same steps as Gmail

### Using the Popup:

1. Click the extension icon in the toolbar
2. Paste any message text manually and Add any extra context you want to give it
3. Select tone and length
4. Generate and copy replies

### Using Context Menu:

1. Select any text on Gmail or LinkedIn
2. Right-click and choose **Smart Reply Writer → Generate Replies**
3. The overlay will appear with the selected text

## Features

- ✨ **3 Reply Options**: Get 3 different reply suggestions
- 🎯 **Tone Selection**: Formal, Friendly, Concise, Enthusiastic, or Assertive
- 📏 **Length Control**: Short (1-3 sentences), Medium (3-5), or Long (up to 7)
- 🔄 **Auto-Read Messages**: Automatically detects and reads Gmail messages
- 📋 **Quick Actions**: Insert directly or copy to clipboard
- 🔒 **Privacy**: Your API key is stored securely in Chrome Sync

## Troubleshooting

### Extension doesn't show up
- Make sure Developer Mode is enabled
- Check that the extension is loaded in `chrome://extensions/`
- Look for the extension icon in the browser toolbar

### Stuck on "Generating..."
- **Old API Key**: If you entered an OpenAI key, you need to enter a Gemini API key instead
- Go to Options page and enter your Gemini API key
- Make sure the key starts with `AIza...`
- Verify your API key is active at https://aistudio.google.com/app/apikey

### Button doesn't appear on Gmail
- Refresh the Gmail page after installing
- Click Reply or Compose to open the editor
- The button should appear in the bottom-right of the compose area

### Can't read email content
- The extension auto-reads the email you're replying to
- If it doesn't work, you can manually paste or select text
- Make sure you're on an open email thread, not the inbox list

## Technical Details

- **API**: Google Gemini 1.5 Flash
- **Platforms**: Gmail, LinkedIn
- **Browser**: Chrome, Edge (any Chromium-based browser)
- **Manifest Version**: 3

## Privacy & Security

- Your API key is stored locally in Chrome Sync storage
- Messages are sent directly to Google's Gemini API
- No data is stored on any third-party servers
- The extension only has access to Gmail and LinkedIn pages

---

**Need help?** Make sure you've:
1. ✅ Loaded the extension in Developer Mode
2. ✅ Entered your **Gemini** API key (not OpenAI)
3. ✅ Refreshed Gmail/LinkedIn after installation
4. ✅ Opened an email and clicked Reply
