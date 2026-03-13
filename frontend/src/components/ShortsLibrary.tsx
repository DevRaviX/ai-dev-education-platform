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
    resultUrl?: string; // YouTube URL
    videoUrl?: string; // Local Video URL
    errorDetail?: string;
}

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

const ShortsLibrary: React.FC = () => {
    const [drafts, setDrafts] = useState<LibraryShort[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchLibrary = async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await axios.get(`${API_BASE_URL}/pipeline/library`);
            setDrafts(res.data);
        } catch (err: any) {
            setError(err.response?.data?.error || err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLibrary();
    }, []);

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
            // Need script title and a fallback body text since we didn't perfectly save the whole script.
            // In a production app you'd save the full JSON. For now we use the title.
            // Temporarily set status to uploading so UI reflects it immediately
            setDrafts(prev => prev.map(d => d.jobId === draft.jobId ? { ...d, status: 'uploading', progress: 90, message: 'Uploading to YouTube...' } : d));
            
            await axios.post(`${API_BASE_URL}/pipeline/upload-short`, { 
                jobId: draft.jobId, 
                title: draft.scriptTitle || draft.topic || 'Automated AI Short', 
                bodyText: 'Check out this automated short! #coding #ai'
            });
            
            // Re-fetch after a few seconds to hopefully see completion
            setTimeout(fetchLibrary, 3000);
        } catch (err: any) {
             alert('Failed to start upload: ' + (err.response?.data?.error || err.message));
             fetchLibrary(); // refresh state
        }
    };

    if (loading) {
        return <div style={{ color: 'var(--text-secondary)', padding: '24px' }}>Loading library...</div>;
    }

    if (error) {
        return <div className="error-banner">Failed to load library: {error}</div>;
    }

    if (drafts.length === 0) {
        return (
            <div style={{ textAlign: 'center', padding: '48px 24px', background: 'var(--bg-surface)', borderRadius: '12px' }}>
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>🗂️</div>
                <h3>No Shorts Found</h3>
                <p style={{ color: 'var(--text-secondary)' }}>You haven't generated any videos yet. Go to the Content Studio to create one!</p>
            </div>
        );
    }

    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '24px' }}>
            {drafts.map(draft => (
                <div key={draft.jobId} style={{ 
                    background: 'var(--bg-card)', 
                    borderRadius: '12px', 
                    overflow: 'hidden',
                    border: '1px solid rgba(255,255,255,0.1)',
                    display: 'flex',
                    flexDirection: 'column'
                }}>
                    {draft.videoUrl ? (
                         <video 
                            src={`${draft.videoUrl}?t=${Date.now()}`} 
                            muted 
                            controls 
                            style={{ width: '100%', height: 'auto', maxHeight: '400px', objectFit: 'cover', background: '#000' }} 
                        />
                    ) : (
                        <div style={{ height: '200px', background: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <span style={{ fontSize: '32px' }}>
                                {draft.status === 'error' ? '❌' : '⏳'}
                            </span>
                        </div>
                    )}
                    
                    <div style={{ padding: '16px', flex: 1, display: 'flex', flexDirection: 'column' }}>
                        <h4 style={{ margin: '0 0 8px 0', fontSize: '16px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {draft.scriptTitle || draft.topic || 'Untitled Draft'}
                        </h4>
                        
                        <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '16px' }}>
                            {draft.createdAt && new Date(draft.createdAt).toLocaleString()} • {draft.status.toUpperCase()}
                        </div>

                        {/* Progress Bar for Active Jobs */}
                        {['pending', 'audio_gen', 'visuals_gen', 'rendering', 'uploading'].includes(draft.status) && (
                            <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px', marginBottom: '16px' }}>
                                <div style={{ width: `${draft.progress}%`, height: '100%', background: 'var(--primary)' }} />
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
                            ) : draft.videoUrl ? (
                                <button className="btn btn-primary" style={{ flex: 1, padding: '8px' }} onClick={() => handleUpload(draft)}>
                                    Upload
                                </button>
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
    );
};

export default ShortsLibrary;
