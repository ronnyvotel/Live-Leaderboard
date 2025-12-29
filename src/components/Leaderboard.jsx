import React from 'react';
import { appConfig } from '../config/appConfig';
import './Leaderboard.css';

export default function Leaderboard({ 
  leaderboard, 
  previousLeaderboard, 
  selectedContender, 
  onSelectContender,
  revealMode,
  revealData,
  revealedContenders,
  currentlyRevealing
}) {
  if (!leaderboard || leaderboard.length === 0) {
    return (
      <div className="leaderboard-container">
        <h2>Leaderboard</h2>
        <p className="no-data">No data available yet</p>
      </div>
    );
  }

  // Calculate position changes
  const getPositionChange = (contenderName, currentIndex) => {
    if (!previousLeaderboard || previousLeaderboard.length === 0) {
      return null; // No previous data available
    }
    
    // Find previous position by name
    const previousIndex = previousLeaderboard.findIndex(item => item.name === contenderName);
    if (previousIndex === -1) {
      return null; // Contender is new, no previous position
    }
    
    const change = previousIndex - currentIndex; // Positive = moved up, Negative = moved down
    if (change === 0) {
      return null; // No change
    }
    
    return change;
  };

  // Get reveal info for a contender
  const getRevealInfo = (codeName) => {
    if (!revealData || !revealData.has(codeName)) {
      return null;
    }
    return revealData.get(codeName);
  };

  return (
    <div className={`leaderboard-container ${revealMode ? 'reveal-mode' : ''}`}>
      <h2>{revealMode ? 'Final Results' : 'Leaderboard'}</h2>
      <div className="leaderboard-list">
        {leaderboard.map((item, index) => {
          const positionChange = getPositionChange(item.name, index);
          const isSelected = selectedContender === item.name;
          const isRevealed = revealedContenders && revealedContenders.has(item.name);
          const isRevealing = currentlyRevealing === item.name;
          const revealInfo = getRevealInfo(item.name);
          
          return (
            <div 
              key={item.name} 
              className={`leaderboard-item ${isSelected ? 'selected' : ''} ${isRevealed ? 'revealed' : ''} ${isRevealing ? 'revealing' : ''} ${revealMode && !isRevealed && !isRevealing ? 'unrevealed' : ''}`}
              onClick={() => onSelectContender && onSelectContender(item.name)}
            >
              <div className="rank">#{index + 1}</div>
              <div className="contender-info">
                <div className="contender-name-row">
                  {isRevealing ? (
                    <div className="reveal-animation">
                      <div className="reveal-spinner"></div>
                      <span className="revealing-text">Revealing...</span>
                    </div>
                  ) : isRevealed && revealInfo ? (
                    <div className="revealed-info">
                      <div className="revealed-name">{revealInfo.actualName}</div>
                      <div className="brought-by">{appConfig.revealBroughtByLabel} {revealInfo.broughtBy}</div>
                      <div className="code-name-small">({item.name})</div>
                    </div>
                  ) : (
                    <>
                      <div className="contender-name">{item.name}</div>
                      {!revealMode && positionChange !== null && (
                        <div className={`position-change ${positionChange > 0 ? 'up' : 'down'}`}>
                          {positionChange > 0 ? (
                            <>
                              <span className="triangle-up">▲</span>
                              <span className="change-number">{positionChange}</span>
                            </>
                          ) : (
                            <>
                              <span className="triangle-down">▼</span>
                              <span className="change-number">{Math.abs(positionChange)}</span>
                            </>
                          )}
                        </div>
                      )}
                      {revealMode && !isRevealed && (
                        <div className="click-to-reveal">Click to reveal</div>
                      )}
                    </>
                  )}
                </div>
                <div className="contender-stats">
                  <span className="average">Avg: {item.average.toFixed(2)}</span>
                  <span className="count">({item.count} votes)</span>
                </div>
              </div>
              <div className="score-bar-container">
                <div 
                  className="score-bar" 
                  style={{ width: `${(item.average / 10) * 100}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
