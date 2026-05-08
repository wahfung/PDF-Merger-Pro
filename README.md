# PDF Merger Pro

## 🛠 技术栈

- Frontend: Angular 17 + TypeScript + SCSS
- Backend: Python FastAPI + PyMuPDF
- 前端生产服务: Nginx
- 数据存储: 本地文件目录（uploads、merged、previews），无外部数据库

## 🚀 启动指南 (How to Run)

### 本地运行后端

```bash
cd backend
pip install -r requirements.txt
pip install PyMuPDF
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

### 本地运行前端

```bash
cd frontend
npm install
npm start
```

前端开发服务器将运行在 http://localhost:4200

### 单容器 Docker 部署

从项目根目录 `repo/` 执行，使用上一级目录的独立 Dockerfile：

```bash
docker build -f ../Dockerfile -t pdf-merger-pro .
docker run -d --name pdf-merger-pro -p 3000:80 -v pdf-uploads:/app/uploads -v pdf-merged:/app/merged -v pdf-previews:/app/previews pdf-merger-pro
```

## 🔗 服务地址 (Services)

- 本地前端开发服务: http://localhost:4200
- 本地后端 Swagger: http://localhost:8000/docs
- 本地后端健康检查: http://localhost:8000/health
- Docker 单容器访问地址: http://localhost:3000

## ✨ 功能特性

### PDF 上传与管理
- 支持拖拽上传多个 PDF 文件
- 显示文件名、页数、大小信息
- 拖拽排序调整合并顺序
- 一键清空已上传文件

### PDF 合并
- 按照指定顺序合并多个 PDF
- 自定义输出文件名
- 实时显示合并进度

### 预览功能
- 高清页面缩略图侧边栏
- 支持缩放（25% - 400%）
- 鼠标滚轮 + Ctrl 快速缩放
- 页面跳转与导航
- 适应宽度显示

### 下载功能
- 一键下载合并后的 PDF 文件

## 🎨 设计特点

- 现代科技感深色主题
- 渐变色彩与霓虹光效
- 流畅的交互动画
- 响应式布局适配移动端

## 📁 项目结构

```
1251/
├── backend/
│   ├── main.py           # FastAPI 主程序
│   └── requirements.txt  # Python 依赖
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── components/   # 公共组件
│   │   │   ├── pages/        # 页面组件
│   │   │   └── services/     # API 服务
│   │   ├── environments/     # 环境配置
│   │   └── styles.scss       # 全局样式
│   ├── nginx.conf
│   └── package.json
└── README.md
```
