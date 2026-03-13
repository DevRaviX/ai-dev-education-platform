import React, { useState, useEffect } from 'react';
import axios from 'axios';

interface ContentScene {
    text: string;
    keyword: string;
}

interface ScriptOutput {
    title: string;
    hooks: ContentScene[];
    body: ContentScene[];
    cta: ContentScene;
}

interface CaptionStyle {
    fontFamily: string;
    fontSize: number;
    primaryColor: string;
    outlineColor: string;
    outlineWidth: number;
    shadow: number;
    alignment: number;   // 2 = bottom-center, 5 = middle
    marginBottom: number;
}

interface JobStatus {
    status: 'pending' | 'audio_gen' | 'visuals_gen' | 'rendering' | 'uploading' | 'completed' | 'error';
    progress: number;
    message: string;
    resultUrl?: string;
    videoUrl?: string;
    errorDetail?: string;
}

const DEFAULT_STYLES: Record<string, CaptionStyle> = {
    premium: {
        fontFamily: 'Arial',
        fontSize: 32,
        primaryColor: '#FFFFFF',
        outlineColor: '#000000',
        outlineWidth: 4,
        shadow: 0,
        alignment: 2,
        marginBottom: 120,
    },
    classic: {
        fontFamily: 'Arial',
        fontSize: 32,
        primaryColor: '#FFD93D',
        outlineColor: '#000000',
        outlineWidth: 3,
        shadow: 0,
        alignment: 5,
        marginBottom: 0,
    },
};

const FONT_OPTIONS = ['Arial', 'Impact', 'Helvetica', 'Verdana', 'Georgia', 'Courier New', 'Trebuchet MS'];

const SAMPLE_PASTE_SCRIPT = `{
  "title": "My Custom Video Title",
  "hooks": [
    { "text": "Did you know AI writes code now?", "keyword": "robot typing" }
  ],
  "body": [
    { "text": "GPT models can generate code in seconds.", "keyword": "coding screen" },
    { "text": "The future of programming is here.", "keyword": "futuristic cityscape" }
  ],
  "cta": { "text": "Subscribe for more AI facts!", "keyword": "subscribe button" }
}`;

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

    // -- Paste Script Mode --
    const [inputMode, setInputMode] = useState<'generate' | 'paste'>('generate');
    const [pasteText, setPasteText] = useState('');
    const [pasteError, setPasteError] = useState<string | null>(null);

    // -- Caption Style Editor --
    const [selectedPreset, setSelectedPreset] = useState<'premium' | 'classic' | 'custom'>('premium');
    const [captionStyle, setCaptionStyle] = useState<CaptionStyle>(DEFAULT_STYLES.premium);
    const [showStyleEditor, setShowStyleEditor] = useState(false);

    // -- Selected Hook Index --
    const [selectedHookIndex, setSelectedHookIndex] = useState(0);

    const handlePresetChange = (preset: 'premium' | 'classic' | 'custom') => {
        setSelectedPreset(preset);
        if (preset !== 'custom') {
            setCaptionStyle(DEFAULT_STYLES[preset]);
        }
    };

    const handleStyleChange = (key: keyof CaptionStyle, value: string | number) => {
        setSelectedPreset('custom');
        setCaptionStyle(prev => ({ ...prev, [key]: value }));
    };

    const handleGenerateScript = async () => {
        if (!topic.trim()) return;
        setIsGeneratingScript(true);
        setError(null);
        try {
            const res = await axios.post(`${API_BASE_URL}/pipeline/generate-script`, { topic });
            setScript(res.data.script);
            setSelectedHookIndex(0);
            setStep(2);
        } catch (err: any) {
            setError(err.response?.data?.error || err.message);
        } finally {
            setIsGeneratingScript(false);
        }
    };

    const handlePasteScript = () => {
        setPasteError(null);
        try {
            const parsed = JSON.parse(pasteText);
            
            // Validate structure
            if (!parsed.title || typeof parsed.title !== 'string') {
                throw new Error('Missing or invalid "title" field (must be a string).');
            }
            if (!parsed.hooks || !Array.isArray(parsed.hooks) || parsed.hooks.length === 0) {
                throw new Error('Missing or invalid "hooks" field (must be a non-empty array of {text, keyword}).');
            }
            if (!parsed.body || !Array.isArray(parsed.body) || parsed.body.length === 0) {
                throw new Error('Missing or invalid "body" field (must be a non-empty array of {text, keyword}).');
            }
            if (!parsed.cta || typeof parsed.cta.text !== 'string') {
                throw new Error('Missing or invalid "cta" field (must be {text, keyword}).');
            }
            // Validate each scene has text + keyword
            for (const scene of [...parsed.hooks, ...parsed.body]) {
                if (!scene.text || !scene.keyword) {
                    throw new Error('Every scene must have both "text" and "keyword" fields.');
                }
            }
            
            setScript(parsed as ScriptOutput);
            setSelectedHookIndex(0);
            setStep(2);
        } catch (err: any) {
            setPasteError(err.message);
        }
    };

    const handleStartRender = async () => {
        if (!script) return;
        setError(null);
        try {
            // Build the script to send — use the selected hook
            const scriptToSend = {
                ...script,
                hooks: [script.hooks[selectedHookIndex]],
            };
            const res = await axios.post(`${API_BASE_URL}/pipeline/render-from-script`, {
                topic: topic || script.title,
                script: scriptToSend,
                captionStyle: selectedPreset === 'custom' ? captionStyle : undefined,
                style: selectedPreset !== 'custom' ? selectedPreset : undefined,
            });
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
            setStep(3);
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

    // =================== STEP 1 ===================
    const renderStep1 = () => (
        <div className="workflow-step animate-fade-in-up">
            <h3>Step 1: Create Your Script</h3>

            {/* Mode Toggle */}
            <div style={{ 
                display: 'inline-flex', 
                background: 'var(--glass-bg)', 
                border: '1px solid var(--glass-border)', 
                borderRadius: '999px', 
                padding: '3px', 
                marginBottom: '20px' 
            }}>
                <button 
                    onClick={() => setInputMode('generate')}
                    style={{
                        padding: '8px 20px',
                        borderRadius: '999px',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        fontFamily: 'Inter, sans-serif',
                        transition: 'all 0.2s ease',
                        background: inputMode === 'generate' ? 'var(--accent-gradient)' : 'transparent',
                        color: inputMode === 'generate' ? 'white' : 'var(--text-secondary)',
                        boxShadow: inputMode === 'generate' ? '0 2px 10px rgba(99,102,241,0.3)' : 'none',
                    }}
                >
                    ✨ AI Generate
                </button>
                <button 
                    onClick={() => setInputMode('paste')}
                    style={{
                        padding: '8px 20px',
                        borderRadius: '999px',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        fontFamily: 'Inter, sans-serif',
                        transition: 'all 0.2s ease',
                        background: inputMode === 'paste' ? 'var(--accent-gradient)' : 'transparent',
                        color: inputMode === 'paste' ? 'white' : 'var(--text-secondary)',
                        boxShadow: inputMode === 'paste' ? '0 2px 10px rgba(99,102,241,0.3)' : 'none',
                    }}
                >
                    📋 Paste Script
                </button>
            </div>

            {inputMode === 'generate' ? (
                <>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '12px' }}>
                        Enter a topic and let AI generate a viral script for you.
                    </p>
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
                </>
            ) : (
                <>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '12px' }}>
                        Paste a script in JSON format. Must include <code style={{ color: 'var(--accent-cyan)', background: 'rgba(6,182,212,0.1)', padding: '2px 6px', borderRadius: '4px' }}>title</code>, <code style={{ color: 'var(--accent-cyan)', background: 'rgba(6,182,212,0.1)', padding: '2px 6px', borderRadius: '4px' }}>hooks[]</code>, <code style={{ color: 'var(--accent-cyan)', background: 'rgba(6,182,212,0.1)', padding: '2px 6px', borderRadius: '4px' }}>body[]</code>, and <code style={{ color: 'var(--accent-cyan)', background: 'rgba(6,182,212,0.1)', padding: '2px 6px', borderRadius: '4px' }}>cta</code>.
                    </p>
                    <textarea
                        value={pasteText}
                        onChange={e => setPasteText(e.target.value)}
                        placeholder={SAMPLE_PASTE_SCRIPT}
                        style={{ 
                            width: '100%', 
                            minHeight: '220px', 
                            padding: '14px', 
                            borderRadius: '8px', 
                            background: 'var(--glass-bg)', 
                            border: '1px solid var(--glass-border)', 
                            color: 'var(--text-primary)', 
                            fontFamily: "'Fira Code', monospace", 
                            fontSize: '0.82rem', 
                            resize: 'vertical',
                            outline: 'none',
                            lineHeight: '1.6',
                            marginBottom: '12px',
                        }}
                    />
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                        <button className="btn btn-primary" onClick={handlePasteScript} disabled={!pasteText.trim()}>
                            Load Script
                        </button>
                        <button 
                            className="btn btn-ghost" 
                            onClick={() => setPasteText(SAMPLE_PASTE_SCRIPT)}
                            style={{ fontSize: '0.82rem' }}
                        >
                            Load Example
                        </button>
                    </div>
                    {pasteError && (
                        <div className="error-banner" style={{ marginTop: '16px' }}>
                            <strong>JSON Error:</strong> {pasteError}
                        </div>
                    )}
                </>
            )}
            {error && <div className="error-banner" style={{ marginTop: '16px' }}>{error}</div>}
        </div>
    );

    // =================== STEP 2 ===================
    const renderStep2 = () => {
        if (!script) return null;
        return (
            <div className="workflow-step animate-fade-in-up">
                <h3>Step 2: Review Script & Caption Style</h3>
                <div style={{ background: 'var(--bg-card)', padding: '16px', borderRadius: '8px', marginBottom: '16px' }}>
                    {/* Title */}
                    <div style={{ marginBottom: '12px' }}>
                        <label style={{ display: 'block', fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Title</label>
                        <input className="search-input" style={{ width: '100%', padding: '8px' }} value={script.title} onChange={e => setScript({...script, title: e.target.value})} />
                    </div>
                    
                    {/* Hook Selector — A/B Testing */}
                    <div style={{ marginBottom: '12px' }}>
                        <label style={{ display: 'block', fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '8px' }}>
                            Hook Variations — Select the strongest opener
                        </label>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            {script.hooks.map((hook, i) => (
                                <div
                                    key={i}
                                    onClick={() => setSelectedHookIndex(i)}
                                    style={{
                                        display: 'flex',
                                        gap: '10px',
                                        alignItems: 'center',
                                        padding: '10px 14px',
                                        borderRadius: '8px',
                                        cursor: 'pointer',
                                        border: selectedHookIndex === i
                                            ? '2px solid var(--accent-primary)'
                                            : '1px solid var(--glass-border)',
                                        background: selectedHookIndex === i
                                            ? 'rgba(99,102,241,0.08)'
                                            : 'transparent',
                                        transition: 'all 0.2s ease',
                                    }}
                                >
                                    <div style={{
                                        width: '24px',
                                        height: '24px',
                                        borderRadius: '50%',
                                        background: selectedHookIndex === i ? 'var(--accent-gradient)' : 'var(--glass-bg)',
                                        border: selectedHookIndex === i ? 'none' : '2px solid var(--glass-border)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        color: 'white',
                                        fontSize: '0.7rem',
                                        fontWeight: 700,
                                        flexShrink: 0,
                                    }}>
                                        {selectedHookIndex === i ? '✓' : String.fromCharCode(65 + i)}
                                    </div>
                                    <div style={{ flex: 1 }}>
                                        <input 
                                            className="search-input" 
                                            style={{ width: '100%', padding: '6px 8px', fontSize: '0.88rem' }} 
                                            value={hook.text} 
                                            onClick={(e) => e.stopPropagation()}
                                            onChange={e => {
                                                const newHooks = [...script.hooks];
                                                newHooks[i] = { ...newHooks[i], text: e.target.value };
                                                setScript({...script, hooks: newHooks});
                                            }} 
                                        />
                                    </div>
                                    <input 
                                        className="search-input" 
                                        style={{ width: '120px', padding: '6px 8px', fontSize: '0.82rem' }} 
                                        value={hook.keyword} 
                                        placeholder="keyword"
                                        onClick={(e) => e.stopPropagation()}
                                        onChange={e => {
                                            const newHooks = [...script.hooks];
                                            newHooks[i] = { ...newHooks[i], keyword: e.target.value };
                                            setScript({...script, hooks: newHooks});
                                        }} 
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Body Scenes */}
                    <label style={{ display: 'block', fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '4px' }}>Body Scenes</label>
                    {script.body.map((scene, i) => (
                        <div key={i} style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                            <input className="search-input" style={{ flex: 1, padding: '8px' }} value={scene.text} onChange={e => {
                                const newBody = [...script.body];
                                newBody[i] = { ...newBody[i], text: e.target.value };
                                setScript({...script, body: newBody});
                            }} />
                            <input className="search-input" style={{ width: '120px', padding: '8px' }} value={scene.keyword} onChange={e => {
                                const newBody = [...script.body];
                                newBody[i] = { ...newBody[i], keyword: e.target.value };
                                setScript({...script, body: newBody});
                            }} />
                        </div>
                    ))}

                    {/* CTA */}
                    <div style={{ marginTop: '12px' }}>
                        <label style={{ display: 'block', fontSize: '14px', color: 'var(--text-secondary)' }}>CTA</label>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <input className="search-input" style={{ flex: 1, padding: '8px' }} value={script.cta.text} onChange={e => setScript({...script, cta: {...script.cta, text: e.target.value}})} />
                            <input className="search-input" style={{ width: '120px', padding: '8px' }} value={script.cta.keyword} onChange={e => setScript({...script, cta: {...script.cta, keyword: e.target.value}})} />
                        </div>
                    </div>
                </div>

                {/* ═══════ Caption Style Editor ═══════ */}
                <div style={{ 
                    background: 'var(--bg-card)', 
                    padding: '16px', 
                    borderRadius: '8px', 
                    marginBottom: '16px',
                    border: '1px solid var(--glass-border)',
                }}>
                    <div style={{ 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center', 
                        marginBottom: showStyleEditor ? '16px' : '0',
                        cursor: 'pointer',
                    }}
                         onClick={() => setShowStyleEditor(!showStyleEditor)}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '1.1rem' }}>🎨</span>
                            <span style={{ fontWeight: 600, fontSize: '0.95rem' }}>Caption Style</span>
                            <span style={{ 
                                padding: '2px 10px', 
                                borderRadius: '999px', 
                                fontSize: '0.72rem', 
                                fontWeight: 700,
                                textTransform: 'uppercase',
                                background: 'rgba(99,102,241,0.15)',
                                color: 'var(--accent-primary)',
                                border: '1px solid rgba(99,102,241,0.25)',
                            }}>
                                {selectedPreset}
                            </span>
                        </div>
                        <span style={{ 
                            color: 'var(--text-muted)', 
                            transition: 'transform 0.2s', 
                            transform: showStyleEditor ? 'rotate(180deg)' : 'rotate(0)',
                            fontSize: '0.9rem',
                        }}>▼</span>
                    </div>

                    {showStyleEditor && (
                        <div className="animate-fade-in-up">
                            {/* Preset Pills */}
                            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
                                {(['premium', 'classic', 'custom'] as const).map(preset => (
                                    <button
                                        key={preset}
                                        className={`filter-pill ${selectedPreset === preset ? 'active' : ''}`}
                                        onClick={() => handlePresetChange(preset)}
                                    >
                                        {preset === 'premium' ? '⭐ Premium' : preset === 'classic' ? '🟡 Classic' : '⚙️ Custom'}
                                    </button>
                                ))}
                            </div>

                            {/* Style Controls */}
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                                {/* Font Family */}
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Font</label>
                                    <select
                                        value={captionStyle.fontFamily}
                                        onChange={e => handleStyleChange('fontFamily', e.target.value)}
                                        style={{ 
                                            width: '100%', padding: '8px', borderRadius: '8px',
                                            background: 'var(--glass-bg)', border: '1px solid var(--glass-border)',
                                            color: 'var(--text-primary)', fontFamily: 'Inter, sans-serif', fontSize: '0.85rem',
                                            outline: 'none', cursor: 'pointer',
                                        }}
                                    >
                                        {FONT_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
                                    </select>
                                </div>

                                {/* Font Size */}
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
                                        Size: {captionStyle.fontSize}
                                    </label>
                                    <input 
                                        type="range" min={16} max={56} value={captionStyle.fontSize}
                                        onChange={e => handleStyleChange('fontSize', parseInt(e.target.value))}
                                        style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
                                    />
                                </div>

                                {/* Primary Color */}
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Text Color</label>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <input 
                                            type="color" value={captionStyle.primaryColor}
                                            onChange={e => handleStyleChange('primaryColor', e.target.value)}
                                            style={{ width: '40px', height: '36px', border: 'none', borderRadius: '6px', cursor: 'pointer', background: 'transparent' }}
                                        />
                                        <input 
                                            className="search-input" 
                                            value={captionStyle.primaryColor}
                                            onChange={e => handleStyleChange('primaryColor', e.target.value)}
                                            style={{ flex: 1, padding: '6px 8px', fontSize: '0.82rem', fontFamily: "'Fira Code', monospace" }}
                                        />
                                    </div>
                                </div>

                                {/* Outline Color */}
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Outline Color</label>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <input 
                                            type="color" value={captionStyle.outlineColor}
                                            onChange={e => handleStyleChange('outlineColor', e.target.value)}
                                            style={{ width: '40px', height: '36px', border: 'none', borderRadius: '6px', cursor: 'pointer', background: 'transparent' }}
                                        />
                                        <input 
                                            className="search-input" 
                                            value={captionStyle.outlineColor}
                                            onChange={e => handleStyleChange('outlineColor', e.target.value)}
                                            style={{ flex: 1, padding: '6px 8px', fontSize: '0.82rem', fontFamily: "'Fira Code', monospace" }}
                                        />
                                    </div>
                                </div>

                                {/* Outline Width */}
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
                                        Outline: {captionStyle.outlineWidth}px
                                    </label>
                                    <input 
                                        type="range" min={0} max={8} value={captionStyle.outlineWidth}
                                        onChange={e => handleStyleChange('outlineWidth', parseInt(e.target.value))}
                                        style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
                                    />
                                </div>

                                {/* Margin Bottom */}
                                <div>
                                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '4px', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>
                                        Bottom Margin: {captionStyle.marginBottom}px
                                    </label>
                                    <input 
                                        type="range" min={0} max={300} value={captionStyle.marginBottom}
                                        onChange={e => handleStyleChange('marginBottom', parseInt(e.target.value))}
                                        style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
                                    />
                                </div>

                                {/* Position */}
                                <div style={{ gridColumn: '1 / -1' }}>
                                    <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 600 }}>Position</label>
                                    <div style={{ display: 'flex', gap: '8px' }}>
                                        <button 
                                            className={`filter-pill ${captionStyle.alignment === 2 ? 'active' : ''}`}
                                            onClick={() => handleStyleChange('alignment', 2)}
                                        >
                                            Bottom Center
                                        </button>
                                        <button 
                                            className={`filter-pill ${captionStyle.alignment === 5 ? 'active' : ''}`}
                                            onClick={() => handleStyleChange('alignment', 5)}
                                        >
                                            Middle Center
                                        </button>
                                        <button 
                                            className={`filter-pill ${captionStyle.alignment === 8 ? 'active' : ''}`}
                                            onClick={() => handleStyleChange('alignment', 8)}
                                        >
                                            Top Center
                                        </button>
                                    </div>
                                </div>
                            </div>

                            {/* Live Preview Block */}
                            <div style={{
                                marginTop: '16px',
                                padding: '20px',
                                borderRadius: '8px',
                                background: '#000',
                                display: 'flex',
                                alignItems: captionStyle.alignment === 8 ? 'flex-start' : captionStyle.alignment === 5 ? 'center' : 'flex-end',
                                justifyContent: 'center',
                                minHeight: '100px',
                                border: '1px solid var(--glass-border)',
                            }}>
                                <span style={{
                                    fontFamily: captionStyle.fontFamily,
                                    fontSize: `${Math.min(captionStyle.fontSize, 28)}px`,
                                    color: captionStyle.primaryColor,
                                    textShadow: `0 0 ${captionStyle.outlineWidth}px ${captionStyle.outlineColor}, 
                                                  ${captionStyle.outlineWidth}px 0 ${captionStyle.outlineWidth}px ${captionStyle.outlineColor}, 
                                                  0 ${captionStyle.outlineWidth}px ${captionStyle.outlineWidth}px ${captionStyle.outlineColor}`,
                                    fontWeight: 700,
                                    textAlign: 'center',
                                    marginBottom: captionStyle.alignment === 2 ? `${Math.min(captionStyle.marginBottom / 4, 30)}px` : '0',
                                    marginTop: captionStyle.alignment === 8 ? '10px' : '0',
                                }}>
                                    {script.hooks[selectedHookIndex]?.text || 'Preview Text'}
                                </span>
                            </div>
                        </div>
                    )}
                </div>
                
                <div style={{ display: 'flex', gap: '12px' }}>
                    <button className="btn btn-ghost" onClick={() => setStep(1)}>Back</button>
                    <button className="btn btn-primary" onClick={handleStartRender}>🚀 Start Rendering</button>
                </div>
                {error && <div className="error-banner" style={{ marginTop: '16px' }}>{error}</div>}
            </div>
        );
    };

    // =================== STEP 3 ===================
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
                    <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
                        <div style={{ 
                            width: `${jobStatus.progress}%`, 
                            height: '100%', 
                            background: 'var(--accent-gradient)',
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

    // =================== STEP 4 ===================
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
            {/* Stepper Header */}
            <div style={{ display: 'flex', gap: '16px', marginBottom: '24px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '16px' }}>
                <span style={{ color: step >= 1 ? 'var(--accent-primary)' : 'var(--text-secondary)', fontWeight: step === 1 ? 700 : 400 }}>1. Script</span>
                <span style={{ color: step >= 2 ? 'var(--accent-primary)' : 'var(--text-secondary)', fontWeight: step === 2 ? 700 : 400 }}>2. Review & Style</span>
                <span style={{ color: step >= 3 ? 'var(--accent-primary)' : 'var(--text-secondary)', fontWeight: step === 3 ? 700 : 400 }}>3. Render</span>
                <span style={{ color: step >= 4 ? 'var(--accent-primary)' : 'var(--text-secondary)', fontWeight: step === 4 ? 700 : 400 }}>4. Done</span>
            </div>

            {step === 1 && renderStep1()}
            {step === 2 && renderStep2()}
            {step === 3 && renderStep3()}
            {step === 4 && renderStep4()}
        </div>
    );
};

export default ShortsWorkflow;
