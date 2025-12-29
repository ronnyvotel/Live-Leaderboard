import React from 'react';
import './JudgeAccuracy.css';

export default function JudgeAccuracy({ judgeData, onClose, config }) {
  if (!judgeData || judgeData.length === 0) {
    return (
      <div className="judge-accuracy-overlay">
        <div className="judge-accuracy-modal">
          <div className="modal-header">
            <h2>{config?.judgeAccuracyTitle || '🎯 Rater Accuracy Rankings'}</h2>
            <button className="close-button" onClick={onClose}>×</button>
          </div>
          <div className="no-data">
            No rater data available. Make sure your sheet has a rater/judge name column.
          </div>
        </div>
      </div>
    );
  }

  // Find max correlation for scaling
  const maxCorrelation = Math.max(...judgeData.map(j => j.correlation));
  const minCorrelation = Math.min(...judgeData.map(j => j.correlation));

  return (
    <div className="judge-accuracy-overlay" onClick={onClose}>
      <div className="judge-accuracy-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{config?.judgeAccuracyTitle || '🎯 Rater Accuracy Rankings'}</h2>
          <button className="close-button" onClick={onClose}>×</button>
        </div>
        
        <div className="modal-description">
          <p>
            {config?.judgeAccuracyDescription || 'Raters are ranked by how closely their scores aligned with the group average. A higher score means the rater agreed with the crowd more often.'}
          </p>
        </div>

        <div className="judges-list">
          {judgeData.map((judge, index) => {
            const isPositive = judge.correlation >= 0;
            const barWidth = Math.abs(judge.correlation) * 100;
            
            // Determine medal/rank indicator
            let rankIndicator = `#${index + 1}`;
            if (index === 0) rankIndicator = '🥇';
            else if (index === 1) rankIndicator = '🥈';
            else if (index === 2) rankIndicator = '🥉';
            
            // Determine alignment label
            let alignmentLabel = '';
            if (judge.correlation >= 0.8) alignmentLabel = 'Crowd Favorite';
            else if (judge.correlation >= 0.5) alignmentLabel = 'Team Player';
            else if (judge.correlation >= 0.2) alignmentLabel = 'Moderate';
            else if (judge.correlation >= -0.2) alignmentLabel = 'Independent';
            else alignmentLabel = 'Contrarian';

            return (
              <div 
                key={judge.name} 
                className={`judge-item ${index < 3 ? 'top-three' : ''}`}
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="judge-rank">{rankIndicator}</div>
                <div className="judge-info">
                  <div className="judge-name-row">
                    <span className="judge-name">{judge.name}</span>
                    <span className={`alignment-badge ${isPositive ? 'positive' : 'negative'}`}>
                      {alignmentLabel}
                    </span>
                  </div>
                  <div className="correlation-bar-container">
                    <div 
                      className={`correlation-bar ${isPositive ? 'positive' : 'negative'}`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                  <div className="judge-stats">
                    <span className="correlation-value">
                      Correlation: {(judge.correlation * 100).toFixed(1)}%
                    </span>
                    <span className="scores-count">
                      {judge.scoresCount} items rated
                    </span>
                    <span className="avg-diff">
                      Avg diff: ±{judge.avgDifference.toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="modal-footer">
          <p className="correlation-explainer">
            <strong>How to read:</strong> 100% = perfectly matched group averages, 
            0% = no correlation, negative = opposite of group
          </p>
        </div>
      </div>
    </div>
  );
}

