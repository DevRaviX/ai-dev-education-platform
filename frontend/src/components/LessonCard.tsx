import React from 'react';
import { Link } from 'react-router-dom';
import { Lesson } from '../types';

interface LessonCardProps {
  lesson: Lesson;
}

const CATEGORY_ICONS: Record<string, string> = {
  'AI/ML': '🤖',
  'Algorithms': '⚡',
  'Web Dev': '🌐',
  'NLP': '💬',
  'Computer Vision': '👁️',
  'Deep Learning': '🧠',
  'Backend': '⚙️',
  'Data Structures': '🔗',
  'default': '📚',
};

const BANNER_GRADIENTS = [
  'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)',
  'linear-gradient(135deg, #0c1a3a 0%, #1e3a5f 50%, #1e40af 100%)',
  'linear-gradient(135deg, #0f2027 0%, #203a43 50%, #2c5364 100%)',
  'linear-gradient(135deg, #1a0533 0%, #4a044e 50%, #7c3aed 100%)',
  'linear-gradient(135deg, #0d2137 0%, #0e4d6a 50%, #06b6d4 100%)',
];

const getBannerGradient = (id: string): string => {
  const hash = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return BANNER_GRADIENTS[hash % BANNER_GRADIENTS.length];
};

const getDifficultyClass = (difficulty?: string): string => {
  switch (difficulty?.toLowerCase()) {
    case 'beginner': return 'badge-difficulty-beginner';
    case 'intermediate': return 'badge-difficulty-intermediate';
    case 'advanced': return 'badge-difficulty-advanced';
    default: return 'badge-difficulty-beginner';
  }
};

const LessonCard: React.FC<LessonCardProps> = ({ lesson }) => {
  const lessonAny = lesson as any;
  const lessonId = lesson.id || lessonAny._id || '';
  const icon = CATEGORY_ICONS[lesson.category || ''] || CATEGORY_ICONS['default'];
  const bannerGradient = getBannerGradient(lessonId);
  const difficulty = lesson.difficulty || 'Beginner';
  const duration = lesson.duration ? `${lesson.duration}s` : '60s';

  return (
    <Link to={`/lesson/${lessonId}`} className="lesson-card">
      {/* Banner */}
      <div
        className="lesson-card-banner"
        style={{ background: bannerGradient }}
      >
        <span style={{ fontSize: '3.5rem', position: 'relative', zIndex: 1 }}>{icon}</span>
      </div>

      {/* Body */}
      <div className="lesson-card-body">
        <div className="lesson-card-meta">
          {lesson.category && (
            <span className="badge badge-category">{lesson.category}</span>
          )}
          <span className={`badge ${getDifficultyClass(difficulty)}`}>{difficulty}</span>
          <span className="badge badge-duration">⏱ {duration}</span>
        </div>

        <h3 className="lesson-card-title">{lesson.title}</h3>
        <p className="lesson-card-notes">
          {lesson.notes
            ? lesson.notes.substring(0, 110) + (lesson.notes.length > 110 ? '...' : '')
            : 'No notes available for this lesson.'}
        </p>
      </div>

      {/* Footer */}
      <div className="lesson-card-footer">
        <span className="lesson-card-footer-text">
          {lesson.category || 'General'} · AI Generated
        </span>
        <span style={{ color: 'var(--accent-primary)', fontSize: '0.85rem' }}>→</span>
      </div>
    </Link>
  );
};

export default LessonCard;