const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { DATA_DIR, getProjectDir, readJSON, writeJSON } = require('../utils/storage');
const fs = require('fs');
const path = require('path');

// 获取所有项目列表
router.get('/', (req, res) => {
  if (!fs.existsSync(DATA_DIR)) return res.json([]);
  const dirs = fs.readdirSync(DATA_DIR).filter(d =>
    fs.statSync(path.join(DATA_DIR, d)).isDirectory()
  );
  const projects = dirs.map(d => {
    const meta = readJSON(path.join(DATA_DIR, d, 'meta.json'));
    return meta;
  }).filter(Boolean).sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  res.json(projects);
});

// 获取单个项目详情
router.get('/:id', (req, res) => {
  const dir = getProjectDir(req.params.id);
  const meta = readJSON(path.join(dir, 'meta.json'));
  if (!meta) return res.status(404).json({ error: '项目不存在' });
  const worldbuilding = readJSON(path.join(dir, 'worldbuilding.json')) || {};
  const characters = readJSON(path.join(dir, 'characters.json')) || [];
  const powerSystem = readJSON(path.join(dir, 'power-system.json')) || {};
  const memory = readJSON(path.join(dir, 'memory.json')) || { characters: [], settings: [], foreshadowing: [], timeline: [] };
  res.json({ ...meta, worldbuilding, characters, powerSystem, memory });
});

// 创建项目
router.post('/', (req, res) => {
  const { title, genre, description } = req.body;
  const id = uuidv4();
  const now = new Date().toISOString();
  const meta = { id, title, genre: genre || '', description: description || '', createdAt: now, updatedAt: now, chapterCount: 0 };
  const dir = getProjectDir(id);
  writeJSON(path.join(dir, 'meta.json'), meta);
  writeJSON(path.join(dir, 'worldbuilding.json'), { geography: '', factions: '', rules: '', background: '' });
  writeJSON(path.join(dir, 'characters.json'), []);
  writeJSON(path.join(dir, 'power-system.json'), { name: '', levels: '', rules: '', description: '' });
  writeJSON(path.join(dir, 'chapters.json'), []);
  writeJSON(path.join(dir, 'memory.json'), { characters: [], settings: [], foreshadowing: [], timeline: [] });
  res.json(meta);
});

// 更新项目基础信息
router.put('/:id', (req, res) => {
  const dir = getProjectDir(req.params.id);
  const meta = readJSON(path.join(dir, 'meta.json'));
  if (!meta) return res.status(404).json({ error: '项目不存在' });
  const updated = { ...meta, ...req.body, id: meta.id, updatedAt: new Date().toISOString() };
  writeJSON(path.join(dir, 'meta.json'), updated);
  res.json(updated);
});

// 更新世界观设定
router.put('/:id/worldbuilding', (req, res) => {
  const dir = getProjectDir(req.params.id);
  writeJSON(path.join(dir, 'worldbuilding.json'), req.body);
  res.json({ success: true });
});

// 更新角色
router.put('/:id/characters', (req, res) => {
  const dir = getProjectDir(req.params.id);
  writeJSON(path.join(dir, 'characters.json'), req.body);
  res.json({ success: true });
});

// 更新力量体系
router.put('/:id/power-system', (req, res) => {
  const dir = getProjectDir(req.params.id);
  writeJSON(path.join(dir, 'power-system.json'), req.body);
  res.json({ success: true });
});

// 删除项目
router.delete('/:id', (req, res) => {
  const dir = getProjectDir(req.params.id);
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true });
  }
  res.json({ success: true });
});

module.exports = router;
