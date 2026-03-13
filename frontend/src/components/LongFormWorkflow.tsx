import React, { useState } from 'react';
import axios from 'axios';

interface ContentScene {
    text: string;
    keyword: string;
}

interface Chapter {
    title: string;
    scenes: ContentScene[];
}

interface LongScriptOutput {
    title: string;
    hook: ContentScene;
    intro: ContentScene;
    chapters: Chapter[];
    outro: ContentScene;
}

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

const LongFormWorkflow: React.FC = () => {
    const [step, setStep] = useState<1 | 2 | 3>(1);
    const [topic, setTopic] = useState('');
    const [isGeneratingScript, setIsGeneratingScript] = useState(false);
    const [script, setScript] = useState<LongScriptOutput | null>(null);
    const [error, setError] = useState<string | null>(null);

    const handleGenerateScript = async () => {
        if (!topic.trim()) return;
        setIsGeneratingScript(true);
        setError(null);
        try {
            const res = await axios.post(`${API_BASE_URL}/pipeline/generate-long-script`, { topic });
            setScript(res.data.script);
            setStep(2);
        } catch (err: any) {
            setError(err.response?.data?.error || err.message);
        } finally {
            setIsGeneratingScript(false);
        }
    };

    const renderStep1 = () => (
        <div className="workflow-step animate-fade-in-up">
            <h3>Step 1: Choose a Deep-Dive Topic</h3>
            <p>Enter a topic for your automated Long-Form YouTube Video.</p>
            <input 
                type="text" 
                className="search-input" 
                placeholder="e.g. The complete history of Artificial Intelligence" 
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
                <h3>Step 2: Review & Edit Long-Form Script</h3>
                <div style={{ background: 'var(--bg-card)', padding: '16px', borderRadius: '8px', marginBottom: '16px' }}>
                    <div style={{ marginBottom: '12px' }}>
                        <label style={{ display: 'block', fontSize: '14px', color: 'var(--text-secondary)' }}>Title</label>
                        <input className="search-input" style={{ width: '100%', padding: '8px' }} value={script.title} onChange={e => setScript({...script, title: e.target.value})} />
                    </div>
                    
                    <div style={{ marginBottom: '12px' }}>
                        <label style={{ display: 'block', fontSize: '14px', color: 'var(--text-secondary)' }}>Hook (Text | Keyword)</label>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <input className="search-input" style={{ flex: 1, padding: '8px' }} value={script.hook.text} onChange={e => setScript({...script, hook: {...script.hook, text: e.target.value}})} />
                            <input className="search-input" style={{ width: '120px', padding: '8px' }} value={script.hook.keyword} onChange={e => setScript({...script, hook: {...script.hook, keyword: e.target.value}})} />
                        </div>
                    </div>

                    <div style={{ marginBottom: '12px' }}>
                        <label style={{ display: 'block', fontSize: '14px', color: 'var(--text-secondary)' }}>Intro (Text | Keyword)</label>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <input className="search-input" style={{ flex: 1, padding: '8px' }} value={script.intro.text} onChange={e => setScript({...script, intro: {...script.intro, text: e.target.value}})} />
                            <input className="search-input" style={{ width: '120px', padding: '8px' }} value={script.intro.keyword} onChange={e => setScript({...script, intro: {...script.intro, keyword: e.target.value}})} />
                        </div>
                    </div>

                    <label style={{ display: 'block', fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '4px', marginTop: '16px' }}>Chapters</label>
                    {script.chapters.map((chapter, chapterIndex) => (
                        <div key={chapterIndex} style={{ padding: '12px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px', marginBottom: '12px' }}>
                            <label style={{ fontSize: '12px', color: 'var(--text-minor)' }}>Chapter Title</label>
                            <input className="search-input" style={{ width: '100%', padding: '8px', marginBottom: '8px' }} value={chapter.title} onChange={e => {
                                const newChapters = [...script.chapters];
                                newChapters[chapterIndex].title = e.target.value;
                                setScript({...script, chapters: newChapters});
                            }} />

                            {chapter.scenes.map((scene, sceneIndex) => (
                                <div key={sceneIndex} style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                                    <input className="search-input" style={{ flex: 1, padding: '8px' }} value={scene.text} onChange={e => {
                                        const newChapters = [...script.chapters];
                                        newChapters[chapterIndex].scenes[sceneIndex].text = e.target.value;
                                        setScript({...script, chapters: newChapters});
                                    }} />
                                    <input className="search-input" style={{ width: '120px', padding: '8px' }} value={scene.keyword} onChange={e => {
                                        const newChapters = [...script.chapters];
                                        newChapters[chapterIndex].scenes[sceneIndex].keyword = e.target.value;
                                        setScript({...script, chapters: newChapters});
                                    }} />
                                </div>
                            ))}
                        </div>
                    ))}

                    <div style={{ marginTop: '12px' }}>
                        <label style={{ display: 'block', fontSize: '14px', color: 'var(--text-secondary)' }}>Outro</label>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <input className="search-input" style={{ flex: 1, padding: '8px' }} value={script.outro.text} onChange={e => setScript({...script, outro: {...script.outro, text: e.target.value}})} />
                            <input className="search-input" style={{ width: '120px', padding: '8px' }} value={script.outro.keyword} onChange={e => setScript({...script, outro: {...script.outro, keyword: e.target.value}})} />
                        </div>
                    </div>
                </div>
                
                <div style={{ display: 'flex', gap: '12px' }}>
                    <button className="btn btn-ghost" onClick={() => setStep(1)}>Back</button>
                    <button className="btn btn-primary" onClick={() => setStep(3)}>Proceed to Render (Coming Soon)</button>
                </div>
            </div>
        );
    };

    const renderStep3 = () => (
        <div className="workflow-step animate-fade-in-up" style={{ textAlign: 'center', padding: '48px 0' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>🚧</div>
            <h3>Long-Form Rendering Coming Soon</h3>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '24px' }}>
                The video rendering pipeline for long-form videos is currently under construction. 
                You have successfully generated the long-form script wrapper!
            </p>
            <button className="btn btn-ghost" onClick={() => { setStep(1); setTopic(''); setScript(null); }}>
                Start Over
            </button>
        </div>
    );

    return (
        <div className="long-form-workflow-container" style={{ 
            background: 'var(--bg-surface)', 
            border: '1px solid rgba(255,255,255,0.1)', 
            borderRadius: '12px', 
            padding: '24px',
            marginTop: '32px'
        }}>
            <div style={{ display: 'flex', gap: '16px', marginBottom: '24px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '16px' }}>
                <span style={{ color: step >= 1 ? 'var(--primary)' : 'var(--text-secondary)' }}>1. Topic</span>
                <span style={{ color: step >= 2 ? 'var(--primary)' : 'var(--text-secondary)' }}>2. Script</span>
                <span style={{ color: step >= 3 ? 'var(--primary)' : 'var(--text-secondary)' }}>3. Render</span>
            </div>

            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}
        </div>
    );
};

export default LongFormWorkflow;
