import React, { useState } from 'react';
import LessonCard from '../components/LessonCard';
import ProgressTracker from '../components/ProgressTracker';
import ShortsWorkflow from '../components/ShortsWorkflow';
import LongFormWorkflow from '../components/LongFormWorkflow';
import ShortsLibrary from '../components/ShortsLibrary';
import useLessons from '../hooks/useLessons';
import { triggerShortGeneration } from '../services/api';

const FILTERS = ['All', 'Beginner', 'Intermediate', 'Advanced'];
const CATEGORIES = ['AI/ML', 'Algorithms', 'Web Dev', 'NLP', 'Computer Vision', 'Deep Learning', 'Backend', 'Data Structures'];

const Dashboard: React.FC = () => {
  const { lessons, loading, error } = useLessons();
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [showStudio, setShowStudio] = useState(false);
  const [showLongFormStudio, setShowLongFormStudio] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);

  const filteredLessons = lessons.filter(lesson => {
    const matchesSearch =
      lesson.title.toLowerCase().includes(search.toLowerCase()) ||
      (lesson.notes || '').toLowerCase().includes(search.toLowerCase()) ||
      (lesson.category || '').toLowerCase().includes(search.toLowerCase());
    const matchesDifficulty =
      activeFilter === 'All' ||
      (lesson.difficulty || 'Beginner').toLowerCase() === activeFilter.toLowerCase();
    return matchesSearch && matchesDifficulty;
  });

  const completedCount = 0; // Will be populated once user auth is wired
  const totalLessons = lessons.length;

  return (
    <div className="page-wrapper">
      {/* Hero */}
      <div className="hero-section animate-fade-in">
        <div className="hero-badge">⚡ Auto-Generated · AI-Powered</div>
        <h1 className="hero-title">
          Master <span className="gradient-text">AI Development</span>
          <br />in 60 seconds at a time
        </h1>
        <p className="hero-subtitle">
          High-retention coding lessons generated daily from trending developer topics —
          watch, learn, and track your progress.
        </p>
        <div className="hero-stats">
          <div className="stat-item">
            <span className="stat-value">{totalLessons}</span>
            <span className="stat-label">Lessons</span>
          </div>
          <div className="stat-item">
            <span className="stat-value">{CATEGORIES.length}</span>
            <span className="stat-label">Topics</span>
          </div>
          <div className="stat-item">
            <span className="stat-value">60s</span>
            <span className="stat-label">Per Lesson</span>
          </div>
          <div className="stat-item">
            <span className="stat-value">Daily</span>
            <span className="stat-label">Updates</span>
          </div>
        </div>
        <div style={{ marginTop: '24px', display: 'flex', gap: '12px' }}>
          <button className="btn btn-primary" onClick={() => { setShowStudio(!showStudio); setShowLongFormStudio(false); setShowLibrary(false); }}>
            {showStudio ? 'Close Shorts Studio' : '📱 Shorts Studio'}
          </button>
          <button className="btn btn-primary" onClick={() => { setShowLongFormStudio(!showLongFormStudio); setShowStudio(false); setShowLibrary(false); }}>
            {showLongFormStudio ? 'Close Long-Form Studio' : '🎬 Long-Form Studio'}
          </button>
          <button className="btn btn-ghost" onClick={() => { setShowLibrary(!showLibrary); setShowStudio(false); setShowLongFormStudio(false); }}>
            {showLibrary ? 'Close Library' : '🗂️ View Drafts'}
          </button>
        </div>
      </div>

      {/* Interactive Shorts Workflow Mount */}
      {showStudio && (
          <div className="container animate-fade-in-up" style={{ paddingBottom: '32px' }}>
              <ShortsWorkflow />
          </div>
      )}

      {/* Interactive Long-Form Workflow Mount */}
      {showLongFormStudio && (
          <div className="container animate-fade-in-up" style={{ paddingBottom: '32px' }}>
              <LongFormWorkflow />
          </div>
      )}

      {/* Drafts Library Mount */}
      {showLibrary && (
          <div className="container animate-fade-in-up" style={{ paddingBottom: '32px' }}>
              <ShortsLibrary />
          </div>
      )}

      {/* Error state */}
      {error && (
        <div className="error-banner">
          ⚠️ {error} — Make sure the backend is running on port 3001.
        </div>
      )}

      {/* Search + Filter */}
      <div className="search-filter-bar">
        <div className="search-input-wrapper">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            id="lesson-search"
            type="text"
            className="search-input"
            placeholder="Search lessons, topics, concepts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="filter-pills">
          {FILTERS.map(f => (
            <button
              key={f}
              id={`filter-${f.toLowerCase()}`}
              className={`filter-pill${activeFilter === f ? ' active' : ''}`}
              onClick={() => setActiveFilter(f)}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Section header */}
      <div className="section-header">
        <span className="section-title">
          {search || activeFilter !== 'All'
            ? `${filteredLessons.length} results`
            : '🔥 Latest Lessons'}
        </span>
      </div>

      {/* Lesson cards */}
      <div className="lesson-list">
        {loading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton-card" />
          ))
        ) : filteredLessons.length > 0 ? (
          filteredLessons.map((lesson) => {
            const l = lesson as any;
            return <LessonCard key={l._id || lesson.id} lesson={lesson} />;
          })
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">🔍</div>
            <div className="empty-state-title">No lessons found</div>
            <p className="empty-state-desc">
              Try a different search term or difficulty filter
            </p>
          </div>
        )}
      </div>

      {/* Progress (shown when authenticated) */}
      <div className="container" style={{ paddingBottom: '48px' }}>
        <ProgressTracker progress={[]} />
      </div>
    </div>
  );
};

export default Dashboard;