function PlaybackControls({ isPlaying, currentTime, duration, onTogglePlay, onSeek }) {
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  const handleProgressClick = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    const newTime = percentage * duration;
    onSeek(newTime);
  };

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="playback-controls">
      <button className="btn btn-primary" onClick={onTogglePlay}>
        {isPlaying ? '⏸ 暂停' : '▶ 播放'}
      </button>

      <div className="time-display">
        {formatTime(currentTime)}
      </div>

      <div className="progress-bar" onClick={handleProgressClick}>
        <div 
          className="progress-fill" 
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="time-display">
        {formatTime(duration)}
      </div>
    </div>
  );
}

export default PlaybackControls;
