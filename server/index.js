const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const projectRoutes = require('./routes/projects');
const chapterRoutes = require('./routes/chapters');
const generateRoutes = require('./routes/generate');
const aiSettingsRoutes = require('./routes/ai-settings');

const app = express();
const PORT = 3001;

// 确保数据目录存在
const DATA_DIR = path.join(__dirname, '..', 'data', 'projects');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// 路由
app.use('/api/projects', projectRoutes);
app.use('/api/projects', chapterRoutes);
app.use('/api/projects', generateRoutes);
app.use('/api/projects', aiSettingsRoutes);

app.listen(PORT, () => {
  console.log(`服务器已启动: http://localhost:${PORT}`);
});
