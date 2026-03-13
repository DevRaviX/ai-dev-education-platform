import React, { useState, useEffect } from 'react';
import axios from 'axios';

interface ContentScene {
    text: string;
    keyword: string;
}

interface ScriptOutput {
    title: string;
    hook: ContentScene;
    body: ContentScene[];
    cta: ContentScene;
}

interface JobStatus {
    status: 'pending' | 'audio_gen' | 'visuals_gen' | 'rendering' | 'uploading' | 'completed' | 'error';
    progress: number;
    message: string;
    resultUrl?: string;
    videoUrl?: string;
    errorDetail?: string;
}

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

const ShortsWorkflow: React.FC = () => {
    const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
    const [topic, setTopic] = useState('');
    const [isGeneratingScript, setIsGeneratingScript] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [script, setScript] = useState<ScriptOutput | null>(null);
    const [jobId, setJobId] = useState<string | null>(null);
    const [jobStatus, setJobStatus] = useState<JobStatus | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleGenerateScript = async () => {
        if (!topic.trim()) return;
        setIsGeneratingScript(true);
        setError(null);
        try {
            const res = await axios.post(`${API_BASE_URL}/pipeline/generate-script`, { topic });
            setScript(res.data.script);
            setStep(2);
        } catch (err: any) {
            setError(err.response?.data?.error || err.message);
        } finally {
            setIsGeneratingScript(false);
        }
    };

    const handleStartRender = async () => {
        if (!script) return;
        setError(null);
        try {
            const res = await axios.post(`${API_BASE_URL}/pipeline/render-from-script`, { topic, script });
            setJobId(res.data.jobId);
            setStep(3);
        } catch (err: any) {
            setError(err.response?.data?.error || err.message);
        }
    };

    const handleUpload = async () => {
        if (!jobId || !script) return;
        setIsUploading(true);
        setError(null);
        try {
            await axios.post(`${API_BASE_URL}/pipeline/upload-short`, { 
                jobId, 
                title: script.title, 
                bodyText: script.body.map(b => b.text).join('\n') 
            });
            // Polling will naturally pick up the "uploading" status
            setStep(3); // Revert to progress bar view while uploading
        } catch (err: any) {
            setError(err.response?.data?.error || err.message);
        } finally {
            setIsUploading(false);
        }
    };

    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (step === 3 && jobId) {
            interval = setInterval(async () => {
                try {
                    const res = await axios.get(`${API_BASE_URL}/pipeline/status/${jobId}`);
                    setJobStatus(res.data);
                    if (res.data.status === 'completed' || res.data.status === 'error') {
                        clearInterval(interval);
                        if (res.data.status === 'completed') setStep(4);
                    }
                } catch (err) {
                    console.error("Failed to poll status", err);
                }
            }, 2000);
        }
        return () => clearInterval(interval);
    }, [step, jobId]);

    const renderStep1 = () => (
        <div className="workflow-step animate-fade-in-up">
            <h3>Step 1: Choose a Topic</h3>
            <p>Enter a topic for your automated YouTube Short.</p>
            <input 
                type="text" 
                className="search-input" 
                placeholder="e.g. Mind-blowing facts about artificial intelligence" 
                value={topic}
                onChange={e => setTopic(e.target.value)}
                style={{ width: '100%', marginBottom: '16px' }}
            />
            <button className="btn btn-primary" onClick={handleGenerateScript} disabled={isGeneratingScript || !topic.trim()}>
                {isGeneratingScript ? 'Generating Script...' : 'Generate Script'}
            </button>
            {error && <div className="error-banner" style={{ marginTop: '16px' }}>{error}</div>}
        </div>
    );

    const renderStep2 = () => {
        if (!script) return null;
        return (
            <div className="workflow-step animate-fade-in-up">
                <h3>Step 2: Review & Edit Script</h3>
                <div style={{ background: 'var(--bg-card)', padding: '16px', borderRadius: '8px', marginBottom: '16px' }}>
                    <div style={{ marginBottom: '12px' }}>
                        <label style={{ display: 'block', fontSize: '14px', color: 'var(--text-secondary)' }}>Title</label>
                        <input className="search-input" style={{ width: '100%', padding: '8px' }} value={script.title} onChange={e => setScript({...script, title: e.target.value})} />
                    </div>
                    
                    <div style={{ marginBottom: '12px' }}>
                        <label style={{ display: 'block', fontSize: '14px', color: 'var(--text-secondary)' }}>Hook Form (Text | Keyword)</label>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <input className="search-input" style={{ flex: 1, padding: '8px' }} value={script.hook.text} onChange={e => setScript({...script, hook: {...script.hook, text: e.target.value}})} />
                            <input className="search-input" style={{ width: '120px', padding: '8px' }} value={script.hook.keyword} onChange={e => setScript({...script, hook: {...script.hook, keyword: e.target.value}})} />
                        </div>
                    </div>

                    <label style={{ display: 'block', fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Body Scenes</label>
                    {script.body.map((scene, i) => (
                        <div key={i} style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                            <input className="search-input" style={{ flex: 1, padding: '8px' }} value={scene.text} onChange={e => {
                                const newBody = [...script.body];
                                newBody[i].text = e.target.value;
                                setScript({...script, body: newBody});
                            }} />
                            <input className="search-input" style={{ width: '120px', padding: '8px' }} value={scene.keyword} onChange={e => {
                                const newBody = [...script.body];
                                newBody[i].keyword = e.target.value;
                                setScript({...script, body: newBody});
                            }} />
                        </div>
                    ))}

                    <div style={{ marginTop: '12px' }}>
                        <label style={{ display: 'block', fontSize: '14px', color: 'var(--text-secondary)' }}>CTA</label>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <input className="search-input" style={{ flex: 1, padding: '8px' }} value={script.cta.text} onChange={e => setScript({...script, cta: {...script.cta, text: e.target.value}})} />
                            <input className="search-input" style={{ width: '120px', padding: '8px' }} value={script.cta.keyword} onChange={e => setScript({...script, cta: {...script.cta, keyword: e.target.value}})} />
                        </div>
                    </div>
                </div>
                
                <div style={{ display: 'flex', gap: '12px' }}>
                    <button className="btn btn-ghost" onClick={() => setStep(1)}>Back</button>
                    <button className="btn btn-primary" onClick={handleStartRender}>Start Rendering</button>
                </div>
                {error && <div className="error-banner" style={{ marginTop: '16px' }}>{error}</div>}
            </div>
        );
    };

    const renderStep3 = () => (
        <div className="workflow-step animate-fade-in-up">
            <h3>Step 3: Rendering Video</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
                Your video is being generated in the background. Please wait...
            </p>
            
            {jobStatus && (
                <div style={{ background: 'var(--bg-card)', padding: '24px', borderRadius: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <span style={{ fontWeight: 600, color: 'var(--primary)' }}>{jobStatus.message}</span>
                        <span>{jobStatus.progress}%</span>
                    </div>
                    {/* Progress Bar Container */}
                    <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
                        {/* Progress Bar Fill */}
                        <div style={{ 
                            width: `${jobStatus.progress}%`, 
                            height: '100%', 
                            background: 'var(--primary)',
                            transition: 'width 0.5s ease'
                        }} />
                    </div>
                    {jobStatus.status === 'error' && (
                         <div className="error-banner" style={{ marginTop: '16px' }}>Error: {jobStatus.errorDetail}</div>
                    )}
                </div>
            )}
        </div>
    );

    const renderStep4 = () => (
        <div className="workflow-step animate-fade-in-up" style={{ textAlign: 'center', padding: '24px 0' }}>
            {jobStatus?.status === 'completed' && jobStatus?.resultUrl ? (
                <>
                    <div style={{ fontSize: '48px', marginBottom: '16px' }}>🎉</div>
                    <h3>Short Successfully Published!</h3>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>
                        Your video has been rendered and uploaded to YouTube.
                    </p>

                    {jobStatus?.videoUrl && (
                        <div style={{ margin: '0 auto 24px', maxWidth: '300px', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 8px 32px rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)' }}>
                            <video src={`${jobStatus.videoUrl}?t=${Date.now()}`} autoPlay loop muted controls style={{ width: '100%', display: 'block' }} />
                        </div>
                    )}

                    <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '16px' }}>
                        <a href={jobStatus.resultUrl} target="_blank" rel="noreferrer" className="btn btn-primary" style={{ display: 'inline-flex' }}>
                            Watch on YouTube
                        </a>
                        {jobStatus?.videoUrl && (
                             <a href={`${jobStatus.videoUrl}?download=true`} download="my-ai-short.mp4" className="btn btn-ghost" style={{ display: 'inline-flex' }}>
                                 💾 Save Video
                             </a>
                        )}
                    </div>
                </>
            ) : (
                <>
                    <div style={{ fontSize: '48px', marginBottom: '16px' }}>🎞️</div>
                    <h3>Render Complete!</h3>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '16px' }}>
                        Preview your generated short below before publishing.
                    </p>

                    {jobStatus?.videoUrl && (
                        <div style={{ margin: '0 auto 24px', maxWidth: '300px', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 8px 32px rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)' }}>
                            <video src={jobStatus.videoUrl} autoPlay loop muted controls style={{ width: '100%', display: 'block' }} />
                        </div>
                    )}

                    <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
                        {jobStatus?.videoUrl && (
                             <a href={jobStatus.videoUrl} download="my-ai-short.mp4" className="btn btn-ghost" style={{ display: 'inline-flex' }}>
                                 💾 Save Video
                             </a>
                        )}
                        <button className="btn btn-primary" onClick={handleUpload} disabled={isUploading}>
                            {isUploading ? 'Uploading...' : '🚀 Upload Now'}
                        </button>
                    </div>
                    {error && <div className="error-banner" style={{ marginTop: '16px' }}>{error}</div>}
                </>
            )}

            <br/><br/>
            <button className="btn btn-ghost" onClick={() => { setStep(1); setTopic(''); setScript(null); setJobId(null); setJobStatus(null); }}>
                Create Another Short
            </button>
        </div>
    );

    return (
        <div className="shorts-workflow-container" style={{ 
            background: 'var(--bg-surface)', 
            border: '1px solid rgba(255,255,255,0.1)', 
            borderRadius: '12px', 
            padding: '24px',
            marginTop: '32px'
        }}>
            {/* Minimal Stepper Header */}
            <div style={{ display: 'flex', gap: '16px', marginBottom: '24px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '16px' }}>
                <span style={{ color: step >= 1 ? 'var(--primary)' : 'var(--text-secondary)' }}>1. Topic</span>
                <span style={{ color: step >= 2 ? 'var(--primary)' : 'var(--text-secondary)' }}>2. Script</span>
                <span style={{ color: step >= 3 ? 'var(--primary)' : 'var(--text-secondary)' }}>3. Render</span>
                <span style={{ color: step >= 4 ? 'var(--primary)' : 'var(--text-secondary)' }}>4. Done</span>
            </div>

            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}
            {step === 4 && renderStep4()}
        </div>
    );
};

export default ShortsWorkflow;
