/**
 * Data Parser Utility
 * 
 * Parses Google Sheets data to extract:
 * - Contenders from header row
 * - Scores and comments from data rows
 * - Calculates average scores
 * - Judge accuracy data
 */

/**
 * Parses sheet data and extracts leaderboard information
 * @param {Array<Array<string>>} sheetData - Raw sheet data (rows)
 * @returns {Object} - Parsed data with contenders, scores, comments, and judge data
 */
export function parseSheetData(sheetData) {
  if (!sheetData || sheetData.length === 0) {
    return {
      contenders: [],
      leaderboard: [],
      allComments: [],
      judgeData: []
    };
  }

  // First row is headers
  const headers = sheetData[0];
  const dataRows = sheetData.slice(1);

  // Check if last column is a judge/rater name column (case insensitive)
  // Default to looking for "judge" but can be customized via env var
  const JUDGE_COLUMN_NAME = import.meta.env.VITE_JUDGE_COLUMN_NAME || 'judge';
  const lastHeader = headers[headers.length - 1] ? headers[headers.length - 1].trim().toLowerCase() : '';
  const hasJudgeColumn = lastHeader.includes(JUDGE_COLUMN_NAME.toLowerCase()) || lastHeader.includes('name');
  const judgeColumnIndex = hasJudgeColumn ? headers.length - 1 : -1;

  // Extract contenders and their comment columns
  // Pattern: Column A (index 0) = timestamp
  //          Column B (index 1) = contender 1, Column C (index 2) = comment 1
  //          Column D (index 3) = contender 2, Column E (index 4) = comment 2
  //          etc.
  //          Last column (optional) = Judge Name
  const contenders = [];
  
  // Column A (index 0) is always timestamp
  const timestampIndex = 0;
  
  // Determine where contender columns end
  const columnsEnd = hasJudgeColumn ? headers.length - 1 : headers.length;
  
  // Process columns in pairs starting from index 1
  let i = 1; // Start after timestamp column
  while (i < columnsEnd) {
    // This should be a contender column
    const contenderName = headers[i] ? headers[i].trim() : '';
    
    // The comment column is always the next column (i + 1)
    const commentColIndex = i + 1 < columnsEnd ? i + 1 : -1;
    
    // Skip columns that contain "email" (case insensitive)
    const isEmailColumn = contenderName.toLowerCase().includes('email');
    
    // Only add contender if name exists, it's not the judge column, and not an email column
    if (contenderName && i !== judgeColumnIndex && !isEmailColumn) {
      contenders.push({
        name: contenderName,
        scoreColumn: i,
        commentColumn: commentColIndex
      });
    }
    
    // Move to next pair (skip both contender and comment columns)
    i += 2;
  }

  // Process data rows to collect scores and comments
  const scoresByContender = new Map();
  const allComments = [];
  
  // Judge data: Map of judge name -> Map of contender name -> score
  const judgeScores = new Map();

  dataRows.forEach((row, rowIndex) => {
    // Get judge name for this row (if exists)
    const judgeName = judgeColumnIndex >= 0 && row[judgeColumnIndex] 
      ? row[judgeColumnIndex].trim() 
      : null;
    
    contenders.forEach(contender => {
      // Collect scores - only include non-blank, valid numeric scores
      if (contender.scoreColumn >= 0) {
        const cellValue = row[contender.scoreColumn];
        // Check if cell exists and is not empty/whitespace
        if (cellValue !== undefined && cellValue !== null && String(cellValue).trim() !== '') {
          const score = parseFloat(String(cellValue).trim());
          // Only add if it's a valid number (not NaN)
          if (!isNaN(score) && isFinite(score)) {
            if (!scoresByContender.has(contender.name)) {
              scoresByContender.set(contender.name, []);
            }
            scoresByContender.get(contender.name).push(score);
            
            // Track judge-specific scores
            if (judgeName) {
              if (!judgeScores.has(judgeName)) {
                judgeScores.set(judgeName, new Map());
              }
              judgeScores.get(judgeName).set(contender.name, score);
            }
          }
        }
      }

      // Collect comments
      if (contender.commentColumn >= 0 && row[contender.commentColumn]) {
        const comment = row[contender.commentColumn].trim();
        if (comment) {
          allComments.push({
            contender: contender.name,
            comment: comment,
            timestamp: row[0] || '', // First column is timestamp
            rowIndex: rowIndex + 2 // +2 because row 1 is header, and we're 0-indexed
          });
        }
      }
    });
  });

  // Calculate averages and create leaderboard
  const leaderboard = contenders
    .map(contender => {
      const scores = scoresByContender.get(contender.name) || [];
      const average = scores.length > 0
        ? scores.reduce((sum, score) => sum + score, 0) / scores.length
        : 0;

      return {
        name: contender.name,
        average: average,
        count: scores.length
      };
    })
    .sort((a, b) => {
      if (a.count === 0 && b.count === 0) return 0;
      if (a.count === 0) return 1;
      if (b.count === 0) return -1;
      return b.average - a.average;
    });

  // Calculate judge accuracy data
  const judgeData = calculateJudgeAccuracy(judgeScores, leaderboard, contenders);

  return {
    contenders: contenders.map(c => c.name),
    leaderboard,
    allComments,
    judgeData
  };
}

/**
 * Calculate Pearson correlation coefficient between two arrays
 * @param {number[]} x - First array
 * @param {number[]} y - Second array
 * @returns {number} - Correlation coefficient (-1 to 1), or 0 if can't calculate
 */
function pearsonCorrelation(x, y) {
  const n = x.length;
  if (n === 0 || n !== y.length || n < 2) return 0;

  const sumX = x.reduce((a, b) => a + b, 0);
  const sumY = y.reduce((a, b) => a + b, 0);
  const sumXY = x.reduce((acc, xi, i) => acc + xi * y[i], 0);
  const sumX2 = x.reduce((acc, xi) => acc + xi * xi, 0);
  const sumY2 = y.reduce((acc, yi) => acc + yi * yi, 0);

  const numerator = n * sumXY - sumX * sumY;
  const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));

  if (denominator === 0) return 0;
  
  return numerator / denominator;
}

/**
 * Calculate accuracy for each judge based on correlation with group averages
 * @param {Map} judgeScores - Map of judge name -> Map of contender name -> score
 * @param {Array} leaderboard - Leaderboard with averages
 * @param {Array} contenders - List of contenders
 * @returns {Array} - Array of judge accuracy objects, sorted by correlation
 */
function calculateJudgeAccuracy(judgeScores, leaderboard, contenders) {
  if (judgeScores.size === 0) return [];

  // Create a map of contender -> average score
  const averageByContender = new Map();
  leaderboard.forEach(item => {
    averageByContender.set(item.name, item.average);
  });

  const judgeData = [];

  judgeScores.forEach((scores, judgeName) => {
    // Build arrays of judge scores and corresponding averages
    const judgeScoreArray = [];
    const avgScoreArray = [];

    contenders.forEach(contender => {
      const judgeScore = scores.get(contender.name);
      const avgScore = averageByContender.get(contender.name);
      
      // Only include if judge has a score for this contender
      if (judgeScore !== undefined && avgScore !== undefined && avgScore > 0) {
        judgeScoreArray.push(judgeScore);
        avgScoreArray.push(avgScore);
      }
    });

    // Calculate correlation
    const correlation = pearsonCorrelation(judgeScoreArray, avgScoreArray);
    const scoresCount = judgeScoreArray.length;

    if (scoresCount > 0) {
      judgeData.push({
        name: judgeName,
        correlation: correlation,
        correlationPercent: Math.round((correlation + 1) * 50), // Convert -1 to 1 into 0% to 100%
        scoresCount: scoresCount,
        // Calculate average difference from group average
        avgDifference: judgeScoreArray.reduce((sum, score, i) => 
          sum + Math.abs(score - avgScoreArray[i]), 0) / scoresCount
      });
    }
  });

  // Sort by correlation (highest first = most aligned with group)
  return judgeData.sort((a, b) => b.correlation - a.correlation);
}
