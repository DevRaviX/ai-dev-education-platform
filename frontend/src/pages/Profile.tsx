import React, { useEffect, useState } from 'react';
import { fetchUserProfile } from '../services/api';
import ProgressTracker from '../components/ProgressTracker';
import { User } from '../types';

const Profile: React.FC = () => {
  const [userProfile, setUserProfile] = useState<Omit<User, 'password'> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const getUserProfile = async () => {
      try {
        const profile = await fetchUserProfile();
        setUserProfile(profile);
      } catch (err) {
        // Profile requires auth — show a demo state
        setError('Sign in to view your profile and progress.');
      } finally {
        setLoading(false);
      }
    };
    getUserProfile();
  }, []);

  const getInitials = (username?: string): string => {
    if (!username) return '?';
    return username.slice(0, 2).toUpperCase();
  };

  if (loading) {
    return (
      <div className="page-wrapper">
        <div className="profile-page">
          <div className="skeleton" style={{ height: '140px', borderRadius: '24px', marginBottom: '20px' }} />
          <div className="skeleton-card" style={{ height: '200px' }} />
        </div>
      </div>
    );
  }

  return (
    <div className="page-wrapper">
      <div className="profile-page animate-fade-in">
        {/* Profile Header */}
        <div className="profile-header-card">
          <div className="profile-avatar">
            {userProfile ? getInitials(userProfile.username) : '👤'}
          </div>
          <div>
            <div className="profile-name">
              {userProfile?.username || 'Developer'}
            </div>
            <div className="profile-email">
              {userProfile?.email || 'Connect your account to track progress'}
            </div>
            {error && (
              <div style={{
                marginTop: '10px',
                padding: '7px 14px',
                background: 'rgba(99, 102, 241, 0.1)',
                border: '1px solid rgba(99, 102, 241, 0.25)',
                borderRadius: '8px',
                fontSize: '0.82rem',
                color: 'var(--accent-primary)',
              }}>
                🔒 {error}
              </div>
            )}
          </div>
        </div>

        {/* Stats Row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px', marginBottom: '24px' }}>
          {[
            { label: 'Lessons Completed', value: '0', icon: '✅' },
            { label: 'Total Watch Time', value: '0m', icon: '⏱' },
            { label: 'Quiz Score Avg', value: '—', icon: '🧪' },
          ].map((stat) => (
            <div key={stat.label} className="glass-card" style={{ padding: '18px', textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', marginBottom: '6px' }}>{stat.icon}</div>
              <div style={{ fontSize: '1.3rem', fontWeight: 800, background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                {stat.value}
              </div>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', marginTop: '4px' }}>
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        {/* Progress Tracker */}
        <ProgressTracker progress={[]} />

        {/* Learning Journey placeholder */}
        <div className="content-section">
          <div className="content-section-title">🚀 Learning Journey</div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
            Your learning history will appear here once you start completing lessons.
            Each lesson you complete brings you one step closer to mastering AI development.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Profile;