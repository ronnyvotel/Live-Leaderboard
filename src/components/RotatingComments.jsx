import React, { useState, useEffect, useMemo, useRef } from 'react';
import { appConfig } from '../config/appConfig';
import './RotatingComments.css';

const COMMENTS_PER_PAGE = 3;
const ROTATION_INTERVAL = 15000; // 15 seconds - matches the refresh interval

export default function RotatingComments({ 
  comments, 
  selectedContender,
  revealMode,
  revealData,
  revealedContenders
}) {
  const [currentPage, setCurrentPage] = useState(0);
  const lastCommentsRef = useRef(null);
  const lastSelectedContenderRef = useRef(null);

  // Reset page when selection changes
  useEffect(() => {
    if (lastSelectedContenderRef.current !== selectedContender) {
      setCurrentPage(0);
      lastSelectedContenderRef.current = selectedContender;
    }
  }, [selectedContender]);

  // Memoize shuffled comments - only recalculate when comments array actually changes
  // Use a stable comparison to detect real changes
  const shuffledComments = useMemo(() => {
    if (!comments || comments.length === 0) {
      return [];
    }
    
    // Create a stable key for the comments array
    const commentsKey = comments.map(c => `${c.contender}:${c.comment}:${c.rowIndex}`).join('|');
    
    // If comments haven't changed, keep the same shuffle
    if (lastCommentsRef.current && lastCommentsRef.current.key === commentsKey) {
      return lastCommentsRef.current.shuffled;
    }
    
    // Comments changed - create new shuffle (but not for selected contender or reveal mode - keep original order)
    const shuffled = (selectedContender || revealMode)
      ? [...comments] // Keep original order
      : [...comments].sort(() => Math.random() - 0.5);
    lastCommentsRef.current = { key: commentsKey, shuffled };
    return shuffled;
  }, [comments, selectedContender, revealMode]);

  const totalPages = Math.ceil(shuffledComments.length / COMMENTS_PER_PAGE);

  // Reset page when comments change significantly
  useEffect(() => {
    if (currentPage >= totalPages && totalPages > 0) {
      setCurrentPage(0);
    }
  }, [totalPages, currentPage]);

  // Rotate through pages every 15 seconds (only when no contender is selected and not in reveal mode)
  useEffect(() => {
    // Don't rotate when in reveal mode or when a specific contender is selected
    if (selectedContender || revealMode) return;
    if (totalPages <= 1) return;

    const interval = setInterval(() => {
      setCurrentPage((prev) => (prev + 1) % totalPages);
    }, ROTATION_INTERVAL);

    return () => clearInterval(interval);
  }, [totalPages, selectedContender, revealMode]);

  // Get the display name for a contender (revealed name or code name)
  const getDisplayName = (codeName) => {
    if (revealMode && revealedContenders && revealedContenders.has(codeName) && revealData) {
      const info = revealData.get(codeName);
      if (info) {
        return info.actualName;
      }
    }
    return codeName;
  };

  // Get reveal info for header
  const getRevealInfo = (codeName) => {
    if (revealData && revealData.has(codeName)) {
      return revealData.get(codeName);
    }
    return null;
  };

  const isContenderRevealed = selectedContender && revealedContenders && revealedContenders.has(selectedContender);
  const revealInfo = selectedContender ? getRevealInfo(selectedContender) : null;

  if (!comments || comments.length === 0) {
    return (
      <div className={`comments-container ${revealMode ? 'reveal-mode' : ''}`}>
        <h2>{revealMode ? appConfig.commentsTitleRevealMode : appConfig.commentsTitleNormal}</h2>
        {selectedContender ? (
          <p className="no-data">
            No comments for {isContenderRevealed && revealInfo ? revealInfo.actualName : selectedContender} yet
          </p>
        ) : revealMode ? (
          <p className="no-data">{appConfig.revealModeNoSelectionMessage}</p>
        ) : (
          <p className="no-data">No comments yet</p>
        )}
      </div>
    );
  }

  // When a contender is selected, show all comments; otherwise paginate
  const displayedComments = selectedContender
    ? shuffledComments // Show all comments for selected contender
    : shuffledComments.slice(
        currentPage * COMMENTS_PER_PAGE,
        currentPage * COMMENTS_PER_PAGE + COMMENTS_PER_PAGE
      );

  return (
    <div className={`comments-container ${selectedContender ? 'filtered' : ''} ${revealMode ? 'reveal-mode' : ''}`}>
      <h2>
        {selectedContender ? (
          <>
            {isContenderRevealed && revealInfo ? (
              <span className="selected-contender-label revealed-label">
                {revealInfo.actualName}
                <span className="brought-by-header">by {revealInfo.broughtBy}</span>
              </span>
            ) : (
              <span className="selected-contender-label">{selectedContender}</span>
            )}
            <span className="comments-count">({comments.length} comments)</span>
          </>
        ) : (
          revealMode ? appConfig.commentsTitleRevealMode : appConfig.commentsTitleNormal
        )}
      </h2>
      {selectedContender && !revealMode && (
        <div className="filter-notice">
          Click contender again to see all comments
        </div>
      )}
      {revealMode && !selectedContender && (
        <div className="filter-notice">
          {appConfig.revealModeNoSelectionMessage}
        </div>
      )}
      <div className={`comments-list ${selectedContender ? 'scrollable' : ''}`}>
        {displayedComments.map((comment, index) => (
          <div key={`${comment.rowIndex}-${index}`} className="comment-item">
            {!selectedContender && (
              <div className="comment-contender">{getDisplayName(comment.contender)}</div>
            )}
            <div className="comment-text">{'\u201C'}{comment.comment}{'\u201D'}</div>
            {comment.timestamp && (
              <div className="comment-timestamp">{comment.timestamp}</div>
            )}
          </div>
        ))}
      </div>
      {!selectedContender && !revealMode && totalPages > 1 && (
        <div className="page-indicator">
          {currentPage + 1} / {totalPages}
        </div>
      )}
    </div>
  );
}
