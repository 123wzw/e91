# 音频频谱分析器

一个使用 Rust + WebAssembly + React + Node.js 构建的音频频谱分析应用。

## 技术栈

- **音频处理**: Rust + WebAssembly (rustfft 库实现 FFT)
- **前端**: React 18 + Vite
- **后端**: Node.js + Express
- **可视化**: Canvas 2D

## 功能特性

- 上传 .wav 格式音频文件
- 使用 Rust Wasm 模块进行高性能 FFT 频谱分析
- Canvas 绘制彩色频谱图
- 音频播放控制
- 实时播放进度指示
- 音频信息显示

## 项目结构

```
e91/
├── audio-processor/      # Rust + WebAssembly 音频处理模块
│   ├── src/
│   │   └── lib.rs       # FFT 频谱分析实现
│   ├── Cargo.toml
│   └── build-wasm.bat
├── backend/              # Node.js 后端服务
│   ├── server.js        # Express 服务器
│   └── package.json
├── frontend/             # React 前端应用
│   ├── src/
│   │   ├── components/
│   │   │   ├── FileUpload.jsx
│   │   │   ├── SpectrogramCanvas.jsx
│   │   │   └── PlaybackControls.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── public/
│   │   └── wasm/        # 编译后的 Wasm 模块
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
└── package.json          # 根项目配置
```

## 快速开始

### 前置要求

- [Node.js](https://nodejs.org/) (v16+)
- [Rust](https://www.rust-lang.org/tools/install) (最新稳定版)
- [wasm-pack](https://rustwasm.github.io/wasm-pack/installer/)

### 安装依赖

```bash
# 安装所有依赖
npm run install-all

# 或分别安装
cd backend && npm install
cd ../frontend && npm install
```

### 构建 WebAssembly 模块

```bash
# Windows
npm run build-wasm

# Linux/macOS
npm run build-wasm:bash
```

### 启动开发服务器

```bash
# 同时启动前后端
npm start

# 或分别启动
# 后端 (端口 3001)
npm run dev:backend

# 前端 (端口 3000)
npm run dev:frontend
```

### 访问应用

打开浏览器访问: http://localhost:3000

## 使用说明

1. 点击上传区域或拖拽 .wav 文件到上传区域
2. 文件上传后，系统会自动进行 FFT 分析
3. 分析完成后，频谱图将显示在 Canvas 上
4. 使用播放控制按钮播放/暂停音频
5. 点击进度条可跳转到指定位置

## 技术实现

### Rust WebAssembly 模块

- 使用 `rustfft` 库实现高效的 FFT 变换
- 应用汉宁窗函数减少频谱泄漏
- 输出分贝(dB)格式的频谱数据
- FFT 大小: 2048

### 频谱图可视化

- 使用 Canvas ImageData 进行高性能绘制
- 颜色映射: 蓝 -> 青 -> 绿 -> 黄 -> 红
- Y轴: 频率 (0 Hz 到 奈奎斯特频率)
- X轴: 时间

### 后端 API

- `POST /api/upload` - 上传音频文件
- `GET /api/files` - 获取上传文件列表

## 许可证

MIT
