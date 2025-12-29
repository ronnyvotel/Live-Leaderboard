/**
 * Application Configuration
 * 
 * Customize these values to adapt the app for your specific use case.
 * You can also override these with environment variables.
 */

export const appConfig = {
  // App title displayed in the header
  appTitle: import.meta.env.VITE_APP_TITLE || 'Live Leaderboard',
  
  // Reveal mode title
  revealModeTitle: import.meta.env.VITE_REVEAL_MODE_TITLE || '🎉 The Big Reveal 🎉',
  
  // Reveal mode subtitle/instructions
  revealModeSubtitle: import.meta.env.VITE_REVEAL_MODE_SUBTITLE || 'Click each entry to reveal the item!',
  
  // QR Code label (shown below QR code image)
  qrCodeLabel: import.meta.env.VITE_QR_CODE_LABEL || 'Scan to access\nsubmission form',
  
  // QR Code alt text
  qrCodeAltText: import.meta.env.VITE_QR_CODE_ALT || 'Submission Form QR Code',
  
  // Comments section title in reveal mode
  commentsTitleRevealMode: import.meta.env.VITE_COMMENTS_TITLE_REVEAL || 'Notes',
  
  // Comments section title in normal mode
  commentsTitleNormal: import.meta.env.VITE_COMMENTS_TITLE_NORMAL || 'Comments',
  
  // Message shown when no contender is selected in reveal mode
  revealModeNoSelectionMessage: import.meta.env.VITE_REVEAL_NO_SELECTION || 'Click a contender to see their notes',
  
  // Judge/rater column name (case-insensitive matching)
  judgeColumnName: import.meta.env.VITE_JUDGE_COLUMN_NAME || 'judge',
  
  // Sheet names
  mainSheetName: import.meta.env.VITE_MAIN_SHEET_NAME || 'Sheet1',
  revealSheetName: import.meta.env.VITE_REVEAL_SHEET_NAME || 'Reveal',
  
  // Judge accuracy feature labels
  judgeAccuracyTitle: import.meta.env.VITE_JUDGE_ACCURACY_TITLE || '🎯 Rater Accuracy Rankings',
  judgeAccuracyDescription: import.meta.env.VITE_JUDGE_ACCURACY_DESC || 
    'Raters are ranked by how closely their scores aligned with the group average. A higher score means the rater agreed with the crowd more often.',
  
  // Reveal info labels
  revealBroughtByLabel: import.meta.env.VITE_REVEAL_BROUGHT_BY || 'Brought by:',
};

