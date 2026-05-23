function PeakTable({ peaks, currentTime }) {
  const formatFrequency = (freq) => {
    if (freq >= 1000) {
      return (freq / 1000).toFixed(2) + ' kHz';
    }
    return freq.toFixed(1) + ' Hz';
  };

  const formatDB = (db) => {
    return db.toFixed(1) + ' dB';
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 100);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}`;
  };

  return (
    <div className="peak-table-section">
      <div className="peak-table-header">
        <h3>📊 频率峰值分析</h3>
        <span className="current-time-badge">
          当前时间: {formatTime(currentTime)}
        </span>
      </div>

      {peaks && peaks.length > 0 ? (
        <div className="peak-table-container">
          <table className="peak-table">
            <thead>
              <tr>
                <th>排名</th>
                <th>频率</th>
                <th>分贝</th>
                <th>强度</th>
              </tr>
            </thead>
            <tbody>
              {peaks.map((peak, index) => (
                <tr key={index} className={index === 0 ? 'peak-row-primary' : ''}>
                  <td className="peak-rank">
                    <span className={`rank-badge rank-${index + 1}`}>
                      {index + 1}
                    </span>
                  </td>
                  <td className="peak-frequency">
                    {formatFrequency(peak.frequency)}
                  </td>
                  <td className="peak-db">
                    {formatDB(peak.db)}
                  </td>
                  <td className="peak-intensity">
                    <div className="intensity-bar-container">
                      <div 
                        className="intensity-bar"
                        style={{ 
                          width: `${Math.min(100, Math.max(0, (peak.db + 100) * 1.2))}%`,
                          background: getIntensityColor(index)
                        }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="peak-table-empty">
          等待音频播放...
        </div>
      )}

      <div className="peak-legend">
        <div className="legend-item">
          <span className="legend-dot primary" />
          <span>主峰值</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot secondary" />
          <span>次峰值</span>
        </div>
        <div className="legend-item">
          <span className="legend-dot harmonic" />
          <span>谐波/泛音</span>
        </div>
      </div>
    </div>
  );
}

function getIntensityColor(index) {
  const colors = [
    'linear-gradient(90deg, #00d4ff, #7b2ff7)',
    'linear-gradient(90deg, #4caf50, #8bc34a)',
    'linear-gradient(90deg, #ff9800, #ffc107)',
    'linear-gradient(90deg, #f44336, #e91e63)',
    'linear-gradient(90deg, #9c27b0, #673ab7)'
  ];
  return colors[index % colors.length];
}

export default PeakTable;
