/**
 * Google Sheets Service
 * 
 * This service fetches data from a Google Sheet.
 * 
 * To use this with a Google Sheet:
 * 1. Publish your Google Sheet to the web (File > Share > Publish to web)
 * 2. Get the Sheet ID from the URL: https://docs.google.com/spreadsheets/d/{SHEET_ID}/edit
 * 3. Set the SHEET_ID in your environment or config
 * 
 * For public sheets, you can use the Sheets API v4 with a public endpoint,
 * or use the CSV export method shown here.
 */

const SHEET_ID = import.meta.env.VITE_GOOGLE_SHEET_ID || '';
const API_KEY = import.meta.env.VITE_GOOGLE_API_KEY || '';
const MAIN_SHEET_NAME = import.meta.env.VITE_MAIN_SHEET_NAME || 'Sheet1';

/**
 * Fetches data from Google Sheets using the Sheets API v4
 * @param {string} range - The range to fetch (e.g., 'Sheet1!A1:Z1000')
 * @returns {Promise<Array<Array>>} - Array of rows
 */
export async function fetchSheetData(range = null) {
  // Use default range if not provided
  if (!range) {
    range = `${MAIN_SHEET_NAME}!A1:Z1000`;
  }
  if (!SHEET_ID) {
    throw new Error('Google Sheet ID is not configured. Please set VITE_GOOGLE_SHEET_ID');
  }

  try {
    // Method 1: Using Google Sheets API v4 (requires API key)
    if (API_KEY) {
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${range}?key=${API_KEY}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`Failed to fetch sheet data: ${response.statusText}`);
      }
      
      const data = await response.json();
      return data.values || [];
    }
    
    // Method 2: Using CSV export (works for public sheets without API key)
    const csvUrl = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${MAIN_SHEET_NAME}`;
    const response = await fetch(csvUrl);
    
    if (!response.ok) {
      throw new Error(`Failed to fetch sheet data: ${response.statusText}`);
    }
    
    const csvText = await response.text();
    return parseCSV(csvText);
  } catch (error) {
    console.error('Error fetching sheet data:', error);
    throw error;
  }
}

/**
 * Parses CSV text into a 2D array
 * @param {string} csvText - CSV content
 * @returns {Array<Array<string>>} - Array of rows
 */
function parseCSV(csvText) {
  const rows = [];
  const lines = csvText.split('\n');
  
  for (const line of lines) {
    if (line.trim()) {
      // Simple CSV parsing (handles quoted fields)
      const row = [];
      let current = '';
      let inQuotes = false;
      
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        
        if (char === '"') {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          row.push(current.trim());
          current = '';
        } else {
          current += char;
        }
      }
      row.push(current.trim());
      rows.push(row);
    }
  }
  
  return rows;
}

/**
 * Fetches reveal mapping data from the reveal sheet tab
 * Expected columns: code_name, actual_name, brought_by
 * @returns {Promise<Map<string, {actualName: string, broughtBy: string}>>} - Map of code name to reveal info
 */
export async function fetchRevealData() {
  if (!SHEET_ID) {
    throw new Error('Google Sheet ID is not configured');
  }

  const REVEAL_SHEET_NAME = import.meta.env.VITE_REVEAL_SHEET_NAME || 'Reveal';

  try {
    let rows = [];
    
    if (API_KEY) {
      const url = `https://sheets.googleapis.com/v4/spreadsheets/${SHEET_ID}/values/${REVEAL_SHEET_NAME}!A1:C100?key=${API_KEY}`;
      const response = await fetch(url);
      
      if (!response.ok) {
        console.warn('Reveal tab not found or error fetching');
        return new Map();
      }
      
      const data = await response.json();
      rows = data.values || [];
    } else {
      const csvUrl = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${REVEAL_SHEET_NAME}`;
      const response = await fetch(csvUrl);
      
      if (!response.ok) {
        console.warn('Reveal tab not found or error fetching');
        return new Map();
      }
      
      const csvText = await response.text();
      rows = parseCSV(csvText);
    }

    // Parse the reveal data into a map
    // Skip header row, expect: code_name, actual_name, brought_by
    const revealMap = new Map();
    
    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      if (row[0] && row[0].trim()) {
        const codeName = row[0].trim();
        const actualName = row[1] ? row[1].trim() : '';
        const broughtBy = row[2] ? row[2].trim() : '';
        
        revealMap.set(codeName, { actualName, broughtBy });
      }
    }
    
    return revealMap;
  } catch (error) {
    console.error('Error fetching reveal data:', error);
    return new Map();
  }
}

