import React from 'react';

interface VideoPlayerProps {
  videoUrl?: string;
  title?: string;
}

const isYouTubeUrl = (url: string): boolean => {
  return url.includes('youtube.com') || url.includes('youtu.be');
};

const getYouTubeEmbedUrl = (url: string): string => {
  const match = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/);
  if (match) {
    return `https://www.youtube.com/embed/${match[1]}?rel=0&modestbranding=1`;
  }
  return url;
};

const VideoPlayer: React.FC<VideoPlayerProps> = ({ videoUrl, title }) => {
  if (!videoUrl || videoUrl.includes('example.com') || videoUrl.includes('video-storage.com')) {
    return (
      <div className="video-player-wrapper">
        <div className="video-player-fallback">
          <div className="video-player-fallback-icon">🎬</div>
          <p style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>
            Video Coming Soon
          </p>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            This lesson is being processed by the video pipeline
          </p>
        </div>
      </div>
    );
  }

  if (isYouTubeUrl(videoUrl)) {
    return (
      <div className="video-player-wrapper">
        <iframe
          src={getYouTubeEmbedUrl(videoUrl)}
          title={title || 'Lesson Video'}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <div className="video-player-wrapper">
      <video controls>
        <source src={videoUrl} type="video/mp4" />
        Your browser does not support the video tag.
      </video>
    </div>
  );
};

export default VideoPlayer;