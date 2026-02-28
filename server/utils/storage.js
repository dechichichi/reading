const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', '..', 'data', 'projects');
const SETTINGS_FILE = path.join(__dirname, '..', '..', 'data', 'settings.json');

function ensureDir(dir) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function getProjectDir(projectId) {
  return path.join(DATA_DIR, projectId);
}

function readJSON(filePath) {
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

function writeJSON(filePath, data) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

function getSettings() {
  if (!fs.existsSync(SETTINGS_FILE)) {
    return { apiKey: '', baseUrl: 'https://ark.cn-beijing.volces.com', model: 'deepseek-v3-2-251201' };
  }
  return JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf-8'));
}

function saveSettings(settings) {
  ensureDir(path.dirname(SETTINGS_FILE));
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf-8');
}

module.exports = { DATA_DIR, ensureDir, getProjectDir, readJSON, writeJSON, getSettings, saveSettings };
