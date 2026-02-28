const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { getProjectDir, readJSON, writeJSON } = require('../utils/storage');
const path = require('path');

// 获取章节列表
router.get('/:id/chapters', (req, res) => {
  const dir = getProjectDir(req.params.id);
  const chapters = readJSON(path.join(dir, 'chapters.json')) || [];
  res.json(chapters);
});

// 获取单个章节
router.get('/:id/chapters/:chapterId', (req, res) => {
  const dir = getProjectDir(req.params.id);
  const chapters = readJSON(path.join(dir, 'chapters.json')) || [];
  const chapter = chapters.find(c => c.id === req.params.chapterId);
  if (!chapter) return res.status(404).json({ error: '章节不存在' });
  // 读取章节正文
  const contentFile = path.join(dir, 'chapters', `${chapter.id}.txt`);
  const content = require('fs').existsSync(contentFile) ? require('fs').readFileSync(contentFile, 'utf-8') : '';
  res.json({ ...chapter, content });
});

// 创建章节（添加大纲）
router.post('/:id/chapters', (req, res) => {
  const dir = getProjectDir(req.params.id);
  const chapters = readJSON(path.join(dir, 'chapters.json')) || [];
  const { title, outline } = req.body;
  const chapter = {
    id: uuidv4(),
    number: chapters.length + 1,
    title: title || `第${chapters.length + 1}章`,
    outline: outline || '',
    status: 'outline', // outline | generating | done
    wordCount: 0,
    createdAt: new Date().toISOString(),
    appendix: null // 章节附录（设定记录+衔接建议）
  };
  chapters.push(chapter);
  writeJSON(path.join(dir, 'chapters.json'), chapters);
  // 更新项目meta
  const meta = readJSON(path.join(dir, 'meta.json'));
  if (meta) {
    meta.chapterCount = chapters.length;
    meta.updatedAt = new Date().toISOString();
    writeJSON(path.join(dir, 'meta.json'), meta);
  }
  res.json(chapter);
});

// 更新章节信息
router.put('/:id/chapters/:chapterId', (req, res) => {
  const dir = getProjectDir(req.params.id);
  const chapters = readJSON(path.join(dir, 'chapters.json')) || [];
  const idx = chapters.findIndex(c => c.id === req.params.chapterId);
  if (idx === -1) return res.status(404).json({ error: '章节不存在' });
  const { title, outline, content, status, appendix } = req.body;
  if (title !== undefined) chapters[idx].title = title;
  if (outline !== undefined) chapters[idx].outline = outline;
  if (status !== undefined) chapters[idx].status = status;
  if (appendix !== undefined) chapters[idx].appendix = appendix;
  if (content !== undefined) {
    const fs = require('fs');
    const chapDir = path.join(dir, 'chapters');
    if (!fs.existsSync(chapDir)) fs.mkdirSync(chapDir, { recursive: true });
    fs.writeFileSync(path.join(chapDir, `${chapters[idx].id}.txt`), content, 'utf-8');
    chapters[idx].wordCount = content.length;
  }
  writeJSON(path.join(dir, 'chapters.json'), chapters);
  res.json(chapters[idx]);
});

// 删除章节
router.delete('/:id/chapters/:chapterId', (req, res) => {
  const dir = getProjectDir(req.params.id);
  const chapters = readJSON(path.join(dir, 'chapters.json')) || [];
  const idx = chapters.findIndex(c => c.id === req.params.chapterId);
  if (idx === -1) return res.status(404).json({ error: '章节不存在' });
  const removed = chapters.splice(idx, 1)[0];
  // 重新编号
  chapters.forEach((c, i) => c.number = i + 1);
  writeJSON(path.join(dir, 'chapters.json'), chapters);
  // 删除正文文件
  const fs = require('fs');
  const contentFile = path.join(dir, 'chapters', `${removed.id}.txt`);
  if (fs.existsSync(contentFile)) fs.unlinkSync(contentFile);
  // 更新meta
  const meta = readJSON(path.join(dir, 'meta.json'));
  if (meta) {
    meta.chapterCount = chapters.length;
    meta.updatedAt = new Date().toISOString();
    writeJSON(path.join(dir, 'meta.json'), meta);
  }
  res.json({ success: true });
});

module.exports = router;
