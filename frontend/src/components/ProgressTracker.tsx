import React from 'react';
import { Progress } from '../types';

interface ProgressTrackerProps {
  progress?: Progress[];
  lessonTitles?: Record<string, string>;
}

const ProgressTracker: React.FC<ProgressTrackerProps> = ({ progress = [], lessonTitles = {} }) => {
  if (progress.length === 0) {
    return (
      <div className="progress-tracker">
        <div className="progress-tracker-header">
          <h3 className="progress-tracker-title">📊 Learning Progress</h3>
        </div>
        <p className="progress-empty">
          No progress yet — start a lesson to track your journey!
        </p>
      </div>
    );
  }

  const completedCount = progress.filter(p => p.completionStatus).length;
  const overallPct = Math.round((completedCount / progress.length) * 100);

  return (
    <div className="progress-tracker animate-fade-in">
      <div className="progress-tracker-header">
        <h3 className="progress-tracker-title">📊 Learning Progress</h3>
        <span className="progress-overall">{overallPct}%</span>
      </div>

      {/* Overall bar */}
      <div style={{ marginBottom: '20px' }}>
        <div className="progress-item-label" style={{ marginBottom: '8px' }}>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            {completedCount} of {progress.length} lessons completed
          </span>
        </div>
        <div className="progress-bar-track" style={{ height: '8px' }}>
          <div
            className="progress-bar-fill"
            style={{ width: `${overallPct}%` }}
          />
        </div>
      </div>

      {/* Per-lesson rows */}
      <div className="progress-items">
        {progress.map((item) => {
          const pct = item.progressPercentage ?? (item.completionStatus ? 100 : 0);
          const title = lessonTitles[item.lessonId] || `Lesson ${item.lessonId.substring(0, 6)}...`;
          return (
            <div key={item.lessonId}>
              <div className="progress-item-label">
                <span className="progress-item-name">{title}</span>
                <span className="progress-item-pct">
                  {item.completionStatus ? '✅' : `${pct}%`}
                </span>
              </div>
              <div className="progress-bar-track">
                <div
                  className="progress-bar-fill"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ProgressTracker;