import React, { useState, useEffect } from 'react';
import axios from 'axios';

interface LibraryShort {
    jobId: string;
    status: 'pending' | 'audio_gen' | 'visuals_gen' | 'rendering' | 'uploading' | 'completed' | 'error';
    progress: number;
    message: string;
    topic?: string;
    scriptTitle?: string;
    createdAt?: number;
    resultUrl?: string;
    videoUrl?: string;
    errorDetail?: string;
}

interface ScheduledPost {
    _id: string;
    jobId: string;
    platform: string;
    publishAt: string;
    status: 'pending' | 'processing' | 'published' | 'failed' | 'cancelled';
    title: string;
    resultUrl?: string;
    errorDetail?: string;
    createdAt: string;
}

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

const ShortsLibrary: React.FC = () => {
    const [drafts, setDrafts] = useState<LibraryShort[]>([]);
    const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeTab, setActiveTab] = useState<'library' | 'scheduled'>('library');

    // Schedule modal state
    const [scheduleModal, setScheduleModal] = useState<{ open: boolean; draft: LibraryShort | null }>({ open: false, draft: null });
    const [scheduleDate, setScheduleDate] = useState('');
    const [scheduleTime, setScheduleTime] = useState('');

    const fetchLibrary = async () => {
        setLoading(true);
        setError(null);
        try {
            const [libRes, schedRes] = await Promise.allSettled([
                axios.get(`${API_BASE_URL}/pipeline/library`),
                axios.get(`${API_BASE_URL}/pipeline/schedule`),
            ]);
            if (libRes.status === 'fulfilled') setDrafts(libRes.value.data);
            if (schedRes.status === 'fulfilled') setScheduledPosts(schedRes.value.data);
        } catch (err: any) {
            setError(err.response?.data?.error || err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchLibrary(); }, []);

    const handleDelete = async (jobId: string) => {
        if (!window.confirm('Are you sure you want to delete this draft?')) return;
        try {
            await axios.delete(`${API_BASE_URL}/pipeline/library/${jobId}`);
            setDrafts(prev => prev.filter(d => d.jobId !== jobId));
        } catch (err: any) {
            alert('Failed to delete: ' + (err.response?.data?.error || err.message));
        }
    };

    const handleUpload = async (draft: LibraryShort) => {
        try {
            setDrafts(prev => prev.map(d => d.jobId === draft.jobId ? { ...d, status: 'uploading', progress: 90, message: 'Uploading to YouTube...' } : d));
            await axios.post(`${API_BASE_URL}/pipeline/upload-short`, { 
                jobId: draft.jobId, 
                title: draft.scriptTitle || draft.topic || 'Automated AI Short', 
                bodyText: 'Check out this automated short! #coding #ai'
            });
            setTimeout(fetchLibrary, 3000);
        } catch (err: any) {
             alert('Failed to start upload: ' + (err.response?.data?.error || err.message));
             fetchLibrary();
        }
    };

    const handleOpenScheduleModal = (draft: LibraryShort) => {
        // Default to tomorrow at 10:00 AM
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(10, 0, 0, 0);
        
        setScheduleDate(tomorrow.toISOString().split('T')[0]);
        setScheduleTime('10:00');
        setScheduleModal({ open: true, draft });
    };

    const handleScheduleSubmit = async () => {
        if (!scheduleModal.draft || !scheduleDate || !scheduleTime) return;
        
        const publishAt = new Date(`${scheduleDate}T${scheduleTime}:00`);
        if (publishAt <= new Date()) {
            alert('Please select a future date and time.');
            return;
        }

        try {
            await axios.post(`${API_BASE_URL}/pipeline/schedule`, {
                jobId: scheduleModal.draft.jobId,
                publishAt: publishAt.toISOString(),
                platform: 'youtube',
                title: scheduleModal.draft.scriptTitle || scheduleModal.draft.topic || 'Automated AI Short',
                bodyText: 'Check out this automated short! #coding #ai',
            });
            setScheduleModal({ open: false, draft: null });
            fetchLibrary();
        } catch (err: any) {
            alert('Failed to schedule: ' + (err.response?.data?.error || err.message));
        }
    };

    const handleCancelScheduled = async (postId: string) => {
        if (!window.confirm('Cancel this scheduled upload?')) return;
        try {
            await axios.delete(`${API_BASE_URL}/pipeline/schedule/${postId}`);
            setScheduledPosts(prev => prev.map(p => p._id === postId ? { ...p, status: 'cancelled' } : p));
        } catch (err: any) {
            alert('Failed to cancel: ' + (err.response?.data?.error || err.message));
        }
    };

    const getStatusBadge = (status: string) => {
        const colors: Record<string, { bg: string; text: string }> = {
            pending: { bg: 'rgba(245,158,11,0.15)', text: '#f59e0b' },
            processing: { bg: 'rgba(99,102,241,0.15)', text: '#6366f1' },
            published: { bg: 'rgba(16,185,129,0.15)', text: '#10b981' },
            failed: { bg: 'rgba(239,68,68,0.15)', text: '#ef4444' },
            cancelled: { bg: 'rgba(148,163,184,0.15)', text: '#94a3b8' },
        };
        const c = colors[status] || colors.pending;
        return (
            <span style={{
                padding: '2px 10px', borderRadius: '999px', fontSize: '0.72rem',
                fontWeight: 700, textTransform: 'uppercase' as const, letterSpacing: '0.04em',
                background: c.bg, color: c.text,
                border: `1px solid ${c.text}33`,
            }}>
                {status}
            </span>
        );
    };

    if (loading) {
        return <div style={{ color: 'var(--text-secondary)', padding: '24px' }}>Loading library...</div>;
    }

    if (error) {
        return <div className="error-banner">Failed to load library: {error}</div>;
    }

    const pendingScheduled = scheduledPosts.filter(p => p.status === 'pending' || p.status === 'processing');

    return (
        <div>
            {/* Tab Switcher */}
            <div style={{ 
                display: 'inline-flex', 
                background: 'var(--glass-bg)', 
                border: '1px solid var(--glass-border)', 
                borderRadius: '999px', 
                padding: '3px', 
                marginBottom: '24px' 
            }}>
                <button 
                    onClick={() => setActiveTab('library')}
                    style={{
                        padding: '8px 20px', borderRadius: '999px', border: 'none', cursor: 'pointer',
                        fontSize: '0.85rem', fontWeight: 600, fontFamily: 'Inter, sans-serif',
                        background: activeTab === 'library' ? 'var(--accent-gradient)' : 'transparent',
                        color: activeTab === 'library' ? 'white' : 'var(--text-secondary)',
                        boxShadow: activeTab === 'library' ? '0 2px 10px rgba(99,102,241,0.3)' : 'none',
                        transition: 'all 0.2s ease',
                    }}
                >
                    📁 Library ({drafts.length})
                </button>
                <button 
                    onClick={() => setActiveTab('scheduled')}
                    style={{
                        padding: '8px 20px', borderRadius: '999px', border: 'none', cursor: 'pointer',
                        fontSize: '0.85rem', fontWeight: 600, fontFamily: 'Inter, sans-serif',
                        background: activeTab === 'scheduled' ? 'var(--accent-gradient)' : 'transparent',
                        color: activeTab === 'scheduled' ? 'white' : 'var(--text-secondary)',
                        boxShadow: activeTab === 'scheduled' ? '0 2px 10px rgba(99,102,241,0.3)' : 'none',
                        transition: 'all 0.2s ease',
                    }}
                >
                    📅 Scheduled ({pendingScheduled.length})
                </button>
            </div>

            {/* ═══════ Library Tab ═══════ */}
            {activeTab === 'library' && (
                drafts.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '48px 24px', background: 'var(--bg-surface)', borderRadius: '12px' }}>
                        <div style={{ fontSize: '48px', marginBottom: '16px' }}>🗂️</div>
                        <h3>No Shorts Found</h3>
                        <p style={{ color: 'var(--text-secondary)' }}>You haven't generated any videos yet. Go to the Content Studio to create one!</p>
                    </div>
                ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '24px' }}>
                        {drafts.map(draft => (
                            <div key={draft.jobId} style={{ 
                                background: 'var(--bg-card)', borderRadius: '12px', overflow: 'hidden',
                                border: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column'
                            }}>
                                {draft.videoUrl ? (
                                     <video 
                                        src={`${draft.videoUrl}?t=${Date.now()}`} muted controls 
                                        style={{ width: '100%', height: 'auto', maxHeight: '400px', objectFit: 'cover', background: '#000' }} 
                                    />
                                ) : (
                                    <div style={{ height: '200px', background: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                        <span style={{ fontSize: '32px' }}>{draft.status === 'error' ? '❌' : '⏳'}</span>
                                    </div>
                                )}
                                
                                <div style={{ padding: '16px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                                    <h4 style={{ margin: '0 0 8px 0', fontSize: '16px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        {draft.scriptTitle || draft.topic || 'Untitled Draft'}
                                    </h4>
                                    
                                    <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                                        {draft.createdAt && new Date(draft.createdAt).toLocaleString()} • {draft.status.toUpperCase()}
                                    </div>

                                    {['pending', 'audio_gen', 'visuals_gen', 'rendering', 'uploading'].includes(draft.status) && (
                                        <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', marginBottom: '16px' }}>
                                            <div style={{ width: `${draft.progress}%`, height: '100%', background: 'var(--accent-gradient)' }} />
                                        </div>
                                    )}

                                    {draft.status === 'error' && (
                                        <div style={{ fontSize: '12px', color: '#ff5252', marginBottom: '16px', wordBreak: 'break-word' }}>
                                            {draft.errorDetail}
                                        </div>
                                    )}

                                    <div style={{ marginTop: 'auto', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                        {draft.resultUrl ? (
                                            <a href={draft.resultUrl} target="_blank" rel="noreferrer" className="btn btn-primary" style={{ flex: 1, textAlign: 'center', padding: '8px' }}>
                                                View on YouTube
                                            </a>
                                        ) : draft.videoUrl && draft.status === 'completed' ? (
                                            <>
                                                <button className="btn btn-primary" style={{ flex: 1, padding: '8px' }} onClick={() => handleUpload(draft)}>
                                                    Upload Now
                                                </button>
                                                <button className="btn btn-ghost" style={{ padding: '8px' }} onClick={() => handleOpenScheduleModal(draft)} title="Schedule Upload">
                                                    📅
                                                </button>
                                            </>
                                        ) : null}
                                        
                                        {draft.videoUrl && (
                                            <a href={`${draft.videoUrl}?download=true`} download={`short-${draft.jobId}.mp4`} className="btn btn-ghost" style={{ padding: '8px' }}>
                                                💾
                                            </a>
                                        )}
                                        
                                        <button className="btn btn-ghost" style={{ padding: '8px', color: '#ff5252' }} onClick={() => handleDelete(draft.jobId)}>
                                            🗑️
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )
            )}

            {/* ═══════ Scheduled Tab ═══════ */}
            {activeTab === 'scheduled' && (
                scheduledPosts.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '48px 24px', background: 'var(--bg-surface)', borderRadius: '12px' }}>
                        <div style={{ fontSize: '48px', marginBottom: '16px' }}>📅</div>
                        <h3>No Scheduled Posts</h3>
                        <p style={{ color: 'var(--text-secondary)' }}>
                            Schedule your renders for automatic upload by clicking 📅 on a completed video.
                        </p>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {scheduledPosts.map(post => (
                            <div key={post._id} style={{
                                background: 'var(--bg-card)', borderRadius: '12px', padding: '16px 20px',
                                border: '1px solid rgba(255,255,255,0.1)',
                                display: 'flex', alignItems: 'center', gap: '16px',
                                opacity: post.status === 'cancelled' ? 0.5 : 1,
                            }}>
                                <div style={{ fontSize: '1.5rem' }}>
                                    {post.status === 'pending' ? '⏰' : post.status === 'processing' ? '🔄' : post.status === 'published' ? '✅' : post.status === 'failed' ? '❌' : '🚫'}
                                </div>
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontWeight: 600, fontSize: '0.95rem', marginBottom: '4px' }}>
                                        {post.title}
                                    </div>
                                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                        {getStatusBadge(post.status)}
                                        <span>📅 {new Date(post.publishAt).toLocaleString()}</span>
                                        <span style={{ textTransform: 'uppercase', fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-cyan)' }}>
                                            {post.platform}
                                        </span>
                                    </div>
                                    {post.errorDetail && (
                                        <div style={{ fontSize: '0.78rem', color: '#ef4444', marginTop: '4px' }}>{post.errorDetail}</div>
                                    )}
                                </div>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                    {post.resultUrl && (
                                        <a href={post.resultUrl} target="_blank" rel="noreferrer" className="btn btn-primary" style={{ padding: '6px 14px', fontSize: '0.82rem' }}>
                                            View
                                        </a>
                                    )}
                                    {post.status === 'pending' && (
                                        <button className="btn btn-ghost" style={{ padding: '6px 14px', fontSize: '0.82rem', color: '#ef4444' }} onClick={() => handleCancelScheduled(post._id)}>
                                            Cancel
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )
            )}

            {/* ═══════ Schedule Modal ═══════ */}
            {scheduleModal.open && (
                <div style={{
                    position: 'fixed', inset: 0, zIndex: 9999,
                    background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(8px)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                }} onClick={() => setScheduleModal({ open: false, draft: null })}>
                    <div style={{
                        background: 'var(--bg-secondary, #0f1629)', borderRadius: '16px', padding: '32px',
                        border: '1px solid var(--glass-border)', boxShadow: '0 24px 80px rgba(0,0,0,0.6)',
                        width: '100%', maxWidth: '420px',
                    }} onClick={e => e.stopPropagation()}>
                        <h3 style={{ marginBottom: '8px' }}>📅 Schedule Upload</h3>
                        <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '24px' }}>
                            <strong>{scheduleModal.draft?.scriptTitle || scheduleModal.draft?.topic}</strong>
                        </p>
                        
                        <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
                            <div style={{ flex: 1 }}>
                                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Date</label>
                                <input 
                                    type="date" value={scheduleDate}
                                    onChange={e => setScheduleDate(e.target.value)}
                                    style={{
                                        width: '100%', padding: '10px', borderRadius: '8px',
                                        background: 'var(--glass-bg)', border: '1px solid var(--glass-border)',
                                        color: 'var(--text-primary)', fontFamily: 'Inter, sans-serif',
                                        fontSize: '0.9rem', outline: 'none',
                                    }}
                                />
                            </div>
                            <div style={{ flex: 1 }}>
                                <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Time</label>
                                <input 
                                    type="time" value={scheduleTime}
                                    onChange={e => setScheduleTime(e.target.value)}
                                    style={{
                                        width: '100%', padding: '10px', borderRadius: '8px',
                                        background: 'var(--glass-bg)', border: '1px solid var(--glass-border)',
                                        color: 'var(--text-primary)', fontFamily: 'Inter, sans-serif',
                                        fontSize: '0.9rem', outline: 'none',
                                    }}
                                />
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: '12px' }}>
                            <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setScheduleModal({ open: false, draft: null })}>
                                Cancel
                            </button>
                            <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleScheduleSubmit}>
                                📅 Schedule
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ShortsLibrary;
