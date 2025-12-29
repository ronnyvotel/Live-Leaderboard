import React, { useState, useEffect, useRef } from 'react';
import { fetchSheetData, fetchRevealData } from './services/sheetsService';
import { parseSheetData } from './utils/dataParser';
import Leaderboard from './components/Leaderboard';
import RotatingComments from './components/RotatingComments';
import JudgeAccuracy from './components/JudgeAccuracy';
import { appConfig } from './config/appConfig';
import './App.css';

const POLL_INTERVAL = 5000; // Poll leaderboard every 5 seconds
const COMMENTS_POLL_INTERVAL = 15000; // Poll comments every 15 seconds
const SELECTED_CONTENDER_TIMEOUT = 30000; // Show selected contender's comments for 30 seconds

function App() {
  const [leaderboard, setLeaderboard] = useState([]);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [previousLeaderboard, setPreviousLeaderboard] = useState([]);
  const [selectedContender, setSelectedContender] = useState(null);
  
  // Reveal mode state
  const [revealMode, setRevealMode] = useState(false);
  const [revealData, setRevealData] = useState(new Map()); // Map of code_name -> {actualName, broughtBy}
  const [revealedContenders, setRevealedContenders] = useState(new Set()); // Set of revealed code names
  const [currentlyRevealing, setCurrentlyRevealing] = useState(null); // Contender currently being animated
  
  // Judge accuracy state
  const [judgeData, setJudgeData] = useState([]);
  const [showJudgeAccuracy, setShowJudgeAccuracy] = useState(false);
  
  const commentsIntervalRef = useRef(null);
  const leaderboardIntervalRef = useRef(null);
  const selectedContenderTimeoutRef = useRef(null);

  // Handle contender selection from leaderboard
  const handleSelectContender = (contenderName) => {
    // In reveal mode, handle reveal animation
    if (revealMode) {
      handleRevealContender(contenderName);
      return;
    }

    // Clear any existing timeout
    if (selectedContenderTimeoutRef.current) {
      clearTimeout(selectedContenderTimeoutRef.current);
    }

    // If clicking the same contender, deselect it
    if (selectedContender === contenderName) {
      setSelectedContender(null);
      return;
    }

    // Select the contender
    setSelectedContender(contenderName);

    // Set timeout to clear selection after 30 seconds
    selectedContenderTimeoutRef.current = setTimeout(() => {
      setSelectedContender(null);
      selectedContenderTimeoutRef.current = null;
    }, SELECTED_CONTENDER_TIMEOUT);
  };

  // Handle reveal mode contender click
  const handleRevealContender = (contenderName) => {
    // If already revealed, just select to show comments
    if (revealedContenders.has(contenderName)) {
      setSelectedContender(contenderName);
      return;
    }

    // Start reveal animation
    setCurrentlyRevealing(contenderName);
    setSelectedContender(contenderName);

    // After animation, mark as revealed
    setTimeout(() => {
      setRevealedContenders(prev => new Set([...prev, contenderName]));
      setCurrentlyRevealing(null);
    }, 2000); // 2 second reveal animation
  };

  // Enter reveal mode
  const enterRevealMode = async () => {
    // Stop all polling
    if (leaderboardIntervalRef.current) {
      clearInterval(leaderboardIntervalRef.current);
      leaderboardIntervalRef.current = null;
    }
    if (commentsIntervalRef.current) {
      clearInterval(commentsIntervalRef.current);
      commentsIntervalRef.current = null;
    }
    if (selectedContenderTimeoutRef.current) {
      clearTimeout(selectedContenderTimeoutRef.current);
      selectedContenderTimeoutRef.current = null;
    }

    // Fetch reveal data
    const data = await fetchRevealData();
    setRevealData(data);
    setRevealedContenders(new Set());
    setSelectedContender(null);
    setRevealMode(true);
  };

  // Exit reveal mode
  const exitRevealMode = async () => {
    setRevealMode(false);
    setRevealData(new Map());
    setRevealedContenders(new Set());
    setCurrentlyRevealing(null);
    setSelectedContender(null);
    setShowJudgeAccuracy(false);

    // Immediately fetch fresh data from the sheet
    try {
      const sheetData = await fetchSheetData();
      const parsed = parseSheetData(sheetData);
      
      // Reset leaderboard with fresh data (clear previous to reset position deltas)
      setPreviousLeaderboard([]);
      setLeaderboard(parsed.leaderboard);
      setComments(parsed.allComments);
      setJudgeData(parsed.judgeData);
      setLastUpdate(new Date());
    } catch (err) {
      console.error('Error refreshing data after exiting reveal mode:', err);
    }

    // Restart polling for continuous updates
    leaderboardIntervalRef.current = setInterval(() => {
      loadLeaderboard();
    }, POLL_INTERVAL);
    commentsIntervalRef.current = setInterval(() => {
      loadComments();
    }, COMMENTS_POLL_INTERVAL);
  };

  // Get filtered comments for selected contender, or all comments if none selected
  const displayedComments = selectedContender
    ? comments.filter(c => c.contender === selectedContender)
    : comments;

  // Compare two leaderboards to detect if scores have changed
  const hasLeaderboardChanged = (oldLeaderboard, newLeaderboard) => {
    if (oldLeaderboard.length !== newLeaderboard.length) {
      return true; // Different number of contenders
    }

    // Create maps for easy lookup
    const oldMap = new Map();
    oldLeaderboard.forEach(item => {
      oldMap.set(item.name, { average: item.average, count: item.count });
    });

    // Check if any contender's score or count has changed
    for (const newItem of newLeaderboard) {
      const oldItem = oldMap.get(newItem.name);
      if (!oldItem) {
        return true; // New contender added
      }
      // Compare average (with small tolerance for floating point) and count
      if (Math.abs(oldItem.average - newItem.average) > 0.001 || oldItem.count !== newItem.count) {
        return true; // Score or vote count changed
      }
    }

    return false; // No changes detected
  };

  const loadLeaderboard = async () => {
    try {
      setError(null);
      const sheetData = await fetchSheetData();
      const parsed = parseSheetData(sheetData);
      
      // Update judge data
      setJudgeData(parsed.judgeData);
      
      setLeaderboard(prevLeaderboard => {
        // Check if scores have actually changed
        if (hasLeaderboardChanged(prevLeaderboard, parsed.leaderboard)) {
          // Scores changed - update previous leaderboard and return new one
          if (prevLeaderboard.length > 0) {
            setPreviousLeaderboard(prevLeaderboard);
          }
          setLastUpdate(new Date());
          return parsed.leaderboard;
        } else {
          // No changes - keep current leaderboard (triangles will persist)
          return prevLeaderboard;
        }
      });
      
      setLoading(false);
    } catch (err) {
      console.error('Error loading data:', err);
      setError(err.message);
      setLoading(false);
    }
  };

  const loadComments = async () => {
    try {
      const sheetData = await fetchSheetData();
      const parsed = parseSheetData(sheetData);
      setComments(parsed.allComments);
    } catch (err) {
      console.error('Error loading comments:', err);
      // Don't set error state for comments, just log it
    }
  };

  const loadAllData = async () => {
    try {
      setError(null);
      const sheetData = await fetchSheetData();
      const parsed = parseSheetData(sheetData);
      
      setLeaderboard(parsed.leaderboard);
      setJudgeData(parsed.judgeData);
      // Don't set comments here - only loadComments() should update comments
      setPreviousLeaderboard([]); // Initialize empty, will be set on first update
      setLastUpdate(new Date());
      setLoading(false);
      return true;
    } catch (err) {
      console.error('Error loading data:', err);
      setError(err.message);
      setLoading(false);
      return false;
    }
  };

  // Initial load
  useEffect(() => {
    let mounted = true;

    loadAllData().then(() => {
      if (!mounted) return;

      // Load comments immediately on initial load
      loadComments();

      // Start intervals only after initial load completes
      // Set up polling for leaderboard (every 5 seconds)
      leaderboardIntervalRef.current = setInterval(() => {
        loadLeaderboard();
      }, POLL_INTERVAL);

      // Set up polling for comments (every 15 seconds) - completely independent
      // This is the ONLY mechanism that refreshes comments after initial load
      commentsIntervalRef.current = setInterval(() => {
        loadComments();
      }, COMMENTS_POLL_INTERVAL);
    });

    return () => {
      mounted = false;
      // Cleanup intervals on unmount
      if (leaderboardIntervalRef.current) {
        clearInterval(leaderboardIntervalRef.current);
        leaderboardIntervalRef.current = null;
      }
      if (commentsIntervalRef.current) {
        clearInterval(commentsIntervalRef.current);
        commentsIntervalRef.current = null;
      }
      if (selectedContenderTimeoutRef.current) {
        clearTimeout(selectedContenderTimeoutRef.current);
        selectedContenderTimeoutRef.current = null;
      }
    };
  }, []);

  return (
    <div className={`app ${revealMode ? 'reveal-mode' : ''}`}>
      {/* QR Code for accessing submission form */}
      <div className="qr-code-container">
        <img src="/qr-code.png" alt={appConfig.qrCodeAltText} className="qr-code-image" />
        <span className="qr-code-label" dangerouslySetInnerHTML={{ __html: appConfig.qrCodeLabel.replace(/\n/g, '<br />') }} />
      </div>
      
      <div className="app-container">
        <header className="app-header">
          <h1>{revealMode ? appConfig.revealModeTitle : appConfig.appTitle}</h1>
          {!revealMode && lastUpdate && (
            <div className="last-update">
              Last updated: {lastUpdate.toLocaleTimeString()}
            </div>
          )}
          {revealMode && (
            <div className="reveal-subtitle">
              {appConfig.revealModeSubtitle}
            </div>
          )}
        </header>

        {/* Reveal Mode Toggle */}
        {!loading && !error && (
          <div className="reveal-controls">
            {!revealMode ? (
              <button onClick={enterRevealMode} className="reveal-button">
                🎉 Enter Reveal Mode
              </button>
            ) : (
              <>
                <button onClick={exitRevealMode} className="exit-reveal-button">
                  ← Exit Reveal Mode
                </button>
                <button 
                  onClick={() => setShowJudgeAccuracy(true)} 
                  className="judge-accuracy-button"
                >
                  {appConfig.judgeAccuracyTitle}
                </button>
              </>
            )}
          </div>
        )}

        {loading && (
          <div className="loading">
            <div className="spinner"></div>
            <p>Loading leaderboard data...</p>
          </div>
        )}

        {error && (
          <div className="error">
            <h3>Error loading data</h3>
            <p>{error}</p>
            <button onClick={() => {
              loadAllData();
              loadComments(); // Also reload comments on retry
            }} className="retry-button">
              Retry
            </button>
            <div className="error-help">
              <p><strong>Setup Instructions:</strong></p>
              <ol>
                <li>Create a Google Sheet with columns: timestamp, &lt;contender_1&gt;, user_comment_1, &lt;contender_2&gt;, user_comment_2, etc.</li>
                <li>Publish the sheet to the web (File → Share → Publish to web)</li>
                <li>Get the Sheet ID from the URL: <code>https://docs.google.com/spreadsheets/d/[SHEET_ID]/edit</code></li>
                <li>Create a <code>.env</code> file with: <code>VITE_GOOGLE_SHEET_ID=your_sheet_id</code></li>
                <li>(Optional) For private sheets, add: <code>VITE_GOOGLE_API_KEY=your_api_key</code></li>
              </ol>
            </div>
          </div>
        )}

        {!loading && !error && (
          <div className="panels-container">
            <div className="panel panel-left">
              <Leaderboard 
                leaderboard={leaderboard} 
                previousLeaderboard={previousLeaderboard}
                selectedContender={selectedContender}
                onSelectContender={handleSelectContender}
                revealMode={revealMode}
                revealData={revealData}
                revealedContenders={revealedContenders}
                currentlyRevealing={currentlyRevealing}
              />
            </div>
            <div className="panel panel-right">
              <RotatingComments 
                comments={displayedComments}
                selectedContender={selectedContender}
                revealMode={revealMode}
                revealData={revealData}
                revealedContenders={revealedContenders}
              />
            </div>
          </div>
        )}

        {/* Judge Accuracy Modal */}
        {showJudgeAccuracy && (
          <JudgeAccuracy 
            judgeData={judgeData} 
            onClose={() => setShowJudgeAccuracy(false)}
            config={appConfig}
          />
        )}
      </div>
    </div>
  );
}

export default App;

