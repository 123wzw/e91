import { useState, useRef } from 'react';

function FileUpload({ onFileUpload, file, uploadStatus }) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && isWavFile(droppedFile)) {
      onFileUpload(droppedFile);
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      onFileUpload(selectedFile);
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const isWavFile = (file) => {
    return file.name.toLowerCase().endsWith('.wav') || 
           file.type === 'audio/wav' || 
           file.type === 'audio/x-wav';
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  };

  return (
    <section className="upload-section">
      <div
        className={`upload-area ${isDragging ? 'dragover' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleClick}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".wav,audio/wav,audio/x-wav"
          onChange={handleFileChange}
          className="file-input"
        />
        <div className="upload-icon">🎧</div>
        <p className="upload-text">
          {file ? file.name : '点击或拖拽上传 .wav 文件'}
        </p>
        <p className="upload-hint">支持 WAV 格式，最大 50MB</p>
      </div>

      {file && (
        <div className="file-info">
          <h3>
            {uploadStatus === 'success' ? '✓ 文件已上传' : 
             uploadStatus === 'uploading' ? '⏳ 上传中...' :
             uploadStatus === 'error' ? '✗ 上传失败' : '📁 文件信息'}
          </h3>
          <p>文件名: {file.name}</p>
          <p>文件大小: {formatFileSize(file.size)}</p>
          <p>文件类型: {file.type || 'audio/wav'}</p>
        </div>
      )}
    </section>
  );
}

export default FileUpload;
