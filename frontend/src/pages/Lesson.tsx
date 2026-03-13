import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchLesson } from '../services/api';
import VideoPlayer from '../components/VideoPlayer';
import { Lesson as ILesson } from '../types';

interface LessonParams {
  id?: string;
}

const Lesson: React.FC = () => {
  const { id } = useParams<LessonParams>();
  const [lesson, setLesson] = useState<ILesson | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const getLesson = async () => {
      try {
        if (!id) throw new Error('No lesson ID provided');
        const lessonData = await fetchLesson(id);
        setLesson(lessonData);
      } catch (err) {
        setError('Failed to load lesson');
      } finally {
        setLoading(false);
      }
    };
    
    getLesson();

    // Poll every 3 seconds if the video is still coming soon
    let interval: NodeJS.Timeout;
    if (lesson && !lesson.video) {
        interval = setInterval(() => {
            fetchLesson(id!).then(data => setLesson(data)).catch(console.error);
        }, 3000);
    }

    return () => clearInterval(interval);
  }, [id, lesson?.video]);

  if (loading && !lesson) {
    return (
      <div className="page-wrapper">
        <div className="lesson-page">
          <div className="skeleton" style={{ height: '20px', width: '180px', marginBottom: '24px' }} />
          <div className="skeleton" style={{ height: '36px', width: '65%', marginBottom: '12px' }} />
          <div className="skeleton" style={{ height: '20px', width: '300px', marginBottom: '28px' }} />
          <div className="skeleton-card" style={{ height: '400px', marginBottom: '20px' }} />
          <div className="skeleton-card" style={{ height: '180px' }} />
        </div>
      </div>
    );
  }

  if (error || !lesson) {
    return (
      <div className="page-wrapper">
        <div className="lesson-page">
          <div className="error-banner" style={{ margin: 0 }}>
            ⚠️ {error || 'Lesson not found.'}
          </div>
          <Link to="/" className="btn btn-ghost" style={{ marginTop: '16px', display: 'inline-flex' }}>
            ← Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  // Parse quiz questions safely
  let quizQuestions: string[] = [];
  try {
    const parsed = JSON.parse(lesson.quiz || '{}');
    quizQuestions = parsed.questions || [];
  } catch {
    quizQuestions = lesson.quiz ? [lesson.quiz] : [];
  }

  const difficulty = lesson.difficulty || 'Beginner';
  const getDiffClass = (d: string) => {
    switch (d.toLowerCase()) {
      case 'beginner': return 'badge-difficulty-beginner';
      case 'intermediate': return 'badge-difficulty-intermediate';
      case 'advanced': return 'badge-difficulty-advanced';
      default: return 'badge-difficulty-beginner';
    }
  };

  return (
    <div className="page-wrapper">
      <div className="lesson-page animate-fade-in">
        {/* Breadcrumb */}
        <nav className="breadcrumb">
          <Link to="/">Dashboard</Link>
          <span className="breadcrumb-sep">›</span>
          <span>{lesson.category || 'Lesson'}</span>
          <span className="breadcrumb-sep">›</span>
          <span style={{ color: 'var(--text-primary)' }}>{lesson.title}</span>
        </nav>

        {/* Header */}
        <div className="lesson-page-header">
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
            {lesson.category && (
              <span className="badge badge-category">{lesson.category}</span>
            )}
            <span className={`badge ${getDiffClass(difficulty)}`}>{difficulty}</span>
            {lesson.duration && (
              <span className="badge badge-duration">⏱ {lesson.duration}s</span>
            )}
          </div>
          <h1 className="lesson-page-title">{lesson.title}</h1>
        </div>

        {/* Video */}
        <VideoPlayer videoUrl={lesson.video} title={lesson.title} />

        {/* Notes */}
        {lesson.notes && (
          <div className="content-section animate-fade-in-up">
            <div className="content-section-title">
              📝 Lesson Notes
            </div>
            <p className="lesson-notes-text">{lesson.notes}</p>
          </div>
        )}

        {/* Quiz */}
        {quizQuestions.length > 0 && (
          <div className="content-section animate-fade-in-up">
            <div className="content-section-title">
              🧪 Quiz Questions
            </div>
            <div>
              {quizQuestions.map((q, i) => (
                <div key={i} className="quiz-question">
                  <span className="quiz-qnum">Q{i + 1}</span>
                  <span>{q}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Back link */}
        <Link to="/" className="btn btn-ghost" style={{ marginTop: '16px', display: 'inline-flex' }}>
          ← Back to Dashboard
        </Link>
      </div>
    </div>
  );
};

export default Lesson;