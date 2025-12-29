# Live Leaderboard Web App

A real-time leaderboard web application that connects to Google Sheets to display live competition results with rotating user comments. Perfect for contests, competitions, voting, ratings, and any scenario where you need to display live rankings and feedback.

## Features

- 📊 **Live Leaderboard**: Automatically updates every 5 seconds with average scores
- 💬 **Rotating Comments**: Displays user comments that rotate every 15 seconds
- 🎯 **Dynamic Contenders**: Automatically detects contenders from sheet headers
- 📱 **Responsive Design**: Beautiful, modern UI that works on all devices
- 🔄 **Real-time Updates**: Polls Google Sheets for the latest data
- 🎉 **Reveal Mode**: Dramatic reveal feature for competitions with hidden identities
- 📈 **Rater Accuracy**: Track how closely individual raters align with group averages

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Google Sheets

1. Create a Google Sheet with the following structure:
   - **Row 1 (Headers)**: `timestamp`, `<contender_1>`, `user_comment_1`, `<contender_2>`, `user_comment_2`, etc.
   - **Row 2+**: User responses with scores (numbers) and comments (text)
   - **Optional last column**: Rater/Judge name (for accuracy tracking)

   Example:
   ```
   timestamp          | Item A | user_comment_1 | Item B | user_comment_2 | Judge Name
   2024-01-01 10:00  | 8.5    | Great!         | 7.0    | Too sweet      | John
   2024-01-01 10:05  | 9.0    | Excellent!     | 8.5    | Perfect        | Jane
   ```

2. **Publish the Sheet**:
   - Go to File → Share → Publish to web
   - Select "Entire document" and "Web page"
   - Click "Publish"

3. **Get the Sheet ID**:
   - From the URL: `https://docs.google.com/spreadsheets/d/[SHEET_ID]/edit`
   - Copy the `SHEET_ID` part

4. **Optional: Create Reveal Sheet** (for reveal mode):
   - Create a new sheet tab named "Reveal" (or customize the name)
   - Add columns: `code_name`, `actual_name`, `brought_by`
   - Map code names (used in main sheet) to actual names and who brought them

### 3. Configure Environment Variables

Create a `.env` file in the root directory:

```env
# Required: Google Sheet ID
VITE_GOOGLE_SHEET_ID=your_sheet_id_here

# Optional: Google API Key (for private sheets or better rate limits)
VITE_GOOGLE_API_KEY=your_google_api_key_here

# Optional: Sheet names (defaults shown)
VITE_MAIN_SHEET_NAME=Sheet1
VITE_REVEAL_SHEET_NAME=Reveal

# Optional: App customization
VITE_APP_TITLE=Live Leaderboard
VITE_REVEAL_MODE_TITLE=🎉 The Big Reveal 🎉
VITE_REVEAL_MODE_SUBTITLE=Click each entry to reveal the item!
VITE_QR_CODE_LABEL=Scan to access\nsubmission form
VITE_QR_CODE_ALT=Submission Form QR Code
VITE_COMMENTS_TITLE_REVEAL=Notes
VITE_COMMENTS_TITLE_NORMAL=Comments
VITE_REVEAL_NO_SELECTION=Click a contender to see their notes
VITE_JUDGE_COLUMN_NAME=judge
VITE_JUDGE_ACCURACY_TITLE=🎯 Rater Accuracy Rankings
VITE_JUDGE_ACCURACY_DESC=Raters are ranked by how closely their scores aligned with the group average. A higher score means the rater agreed with the crowd more often.
VITE_REVEAL_BROUGHT_BY=Brought by:
```

**To get a Google API Key** (optional but recommended):
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable "Google Sheets API"
4. Create credentials → API Key
5. (Recommended) Restrict the API key to Google Sheets API only

### 4. Add QR Code Image

Place a QR code image at `public/qr-code.png` that links to your submission form. This will be displayed in the top-right corner of the app.

### 5. Run the Application

```bash
npm run dev
```

The app will open at `http://localhost:3000`

## Customization

### App Text and Labels

All customizable text can be set via environment variables (see `.env` example above). The app supports:

- **App Title**: Main header text
- **Reveal Mode**: Title and subtitle for reveal mode
- **QR Code**: Label and alt text for the QR code
- **Comments**: Section titles for normal and reveal modes
- **Rater/Judge Labels**: Column name detection and feature labels

### Sheet Structure

The app expects a specific column structure:

- **Column A**: `timestamp` (when the response was submitted)
- **Columns B, D, F, ...**: Contender/item names (score columns)
- **Columns C, E, G, ...**: Comment columns (`user_comment_1`, `user_comment_2`, etc.)
- **Last Column (optional)**: Rater/Judge name column

The parser automatically:
- Identifies contenders from non-timestamp, non-comment columns
- Matches comment columns to contenders
- Calculates averages from numeric scores
- Detects email columns and skips them
- Recognizes rater/judge columns by name

### Polling Intervals

You can customize update intervals by editing the constants in `src/App.jsx`:

- `POLL_INTERVAL`: Leaderboard update frequency (default: 5000ms)
- `COMMENTS_POLL_INTERVAL`: Comments update frequency (default: 15000ms)

### Comment Rotation

Customize in `src/components/RotatingComments.jsx`:

- `COMMENTS_PER_PAGE`: Number of comments shown at once (default: 3)
- `ROTATION_INTERVAL`: How often comments rotate (default: 15000ms)

### Reveal Mode

Reveal mode allows you to hide the actual identity of items during voting and reveal them dramatically at the end. To use:

1. Use code names in your main sheet (e.g., "Contender A", "Item 1")
2. Create a "Reveal" sheet with mappings:
   - `code_name`: The code name used in main sheet
   - `actual_name`: The real name to reveal
   - `brought_by`: Who brought/submitted this item
3. Click "Enter Reveal Mode" to start revealing items one by one

### Styling

The app uses CSS variables defined in `src/index.css`. You can customize:

- Colors (neon yellow theme by default)
- Fonts (Space Grotesk by default)
- Spacing and layout

## How It Works

1. **Data Fetching**: The app polls Google Sheets every 5 seconds for updates
2. **Data Parsing**: 
   - Reads the first row to identify contenders
   - Extracts scores and comments from subsequent rows
   - Calculates average scores for each contender
   - Tracks individual rater scores (if rater column exists)
3. **Display**:
   - Shows leaderboard sorted by average score
   - Rotates through user comments every 15 seconds
   - Updates automatically when new data is available
   - Shows position changes with up/down arrows

## Build for Production

```bash
npm run build
```

The built files will be in the `dist` directory.

## Use Cases

This app is perfect for:

- **Competitions**: Food contests, talent shows, art competitions
- **Voting**: Product rankings, feature prioritization, team decisions
- **Ratings**: Movie reviews, restaurant ratings, service feedback
- **Blind Tastings**: Wine, beer, coffee, or any blind comparison
- **Awards**: Employee recognition, student competitions, community events

## License

MIT
