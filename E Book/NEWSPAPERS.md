# 📰 Automatic Daily Newspaper Configuration Guide

## Current Status
✅ **Newspapers ARE CONFIGURED BUT DISABLED** - No active sources right now.

---

## How to Enable Real Daily Newspapers

The system will **automatically fetch and display a new newspaper every day** if you configure it with real newspaper PDF URLs.

### Step 1: Find Your Newspaper PDF URLs

You need the **URL pattern** of a newspaper's daily PDF edition. Examples:

**The Hindu (ePaper):**
- Pattern: `https://epaper.thehindu.com/pdf/{YYYY}/{MM}/{DD}/{DATE}.pdf`
- Example: `https://epaper.thehindu.com/pdf/2026/03/13/2026-03-13.pdf`

**Times of India (ePaper):**
- Pattern: `https://epaper.timesofindia.com/pdf/{YYYY}/{MM}/{DD}/{DATE}.pdf`  
- Example: `https://epaper.timesofindia.com/pdf/2026/03/13/2026-03-13.pdf`

**Other newspapers:**
- Check your newspaper's ePaper section for the URL pattern
- Look for a daily PDF download link
- Replace the date with placeholders: `{YYYY}`, `{MM}`, `{DD}`, or `{DATE}`

---

### Step 2: Update `.env` File

Edit the `.env` file in your project root:

**Example 1: Single Newspaper**
```env
NEWSPAPERS_CONFIG={"sources":[{"title":"The Hindu","url":"https://epaper.thehindu.com/pdf/{YYYY}/{MM}/{DD}/{DATE}.pdf","edition":"National Edition"}]}
```

**Example 2: Multiple Newspapers**
```env
NEWSPAPERS_CONFIG={"sources":[
  {"title":"The Hindu","url":"https://epaper.thehindu.com/pdf/{YYYY}/{MM}/{DD}/{DATE}.pdf","edition":"National"},
  {"title":"Times of India","url":"https://epaper.timesofindia.com/pdf/{YYYY}/{MM}/{DD}/{DATE}.pdf","edition":"Morning"}
]}
```

---

### Step 3: Restart the Server

```bash
node server.js
```

The system will:
1. **Fetch today's newspaper** immediately on startup
2. **Auto-fetch every next day** at midnight
3. **Display in the widget** at the top of the home page
4. **Show 3 pages** (if available) horizontally

---

## URL Placeholders

Use these placeholders in your URLs:

| Placeholder | Meaning | Example |
|-----------|---------|---------|
| `{YYYY}` | Year (4 digits) | 2026 |
| `{MM}` | Month (2 digits) | 03 |
| `{DD}` | Day (2 digits) | 13 |
| `{DATE}` | Full date | 2026-03-13 |

---

## Troubleshooting

**Widget shows "No newspaper available"**
- Check the `.env` file - is `NEWSPAPERS_CONFIG` configured?
- Verify the URL is correct - test it in your browser
- Check if the newspaper's website is accessible

**Newspaper not fetching**
- The URL might require authentication or be blocked
- Try a different newspaper source
- Check server logs for error messages

**"Newspapers auto-fetch for 0 source(s)" in console**
- Sources are disabled in `.env`
- Add a real newspaper URL and restart

---

## What Happens When Enabled

When you configure real newspaper sources:

1. **On Server Start:** Fetches today's newspaper
2. **Daily at Midnight:** Automatically fetches the next day's edition
3. **Display:** Shows in the widget with up to 3 pages
4. **Archive:** All editions stored and accessible via "Archive" link

---

## Find Your Newspaper's PDF URL

1. Go to **newspaper's ePaper section**
2. **Right-click** on "Download PDF" or similar
3. **Copy link address**
4. Check if the URL has a **date pattern**
5. Replace the date with `{DATE}` or `{YYYY}-{MM}-{DD}`

Example:
- Actual URL: `https://example.com/pdf/20260313.pdf`
- Pattern: `https://example.com/pdf/{YYYY}{MM}{DD}.pdf`

---

## Support

Contact your newspaper's technical support for the correct PDF URL format if unsure.
