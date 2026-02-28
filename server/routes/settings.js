const express = require('express');
const router = express.Router();
const { getSettings, saveSettings } = require('../utils/storage');

router.get('/', (req, res) => {
  const settings = getSettings();
  // 隐藏API Key的中间部分
  const masked = settings.apiKey
    ? settings.apiKey.slice(0, 6) + '***' + settings.apiKey.slice(-4)
    : '';
  res.json({ ...settings, apiKeyMasked: masked });
});

router.put('/', (req, res) => {
  const current = getSettings();
  const { apiKey, baseUrl, model } = req.body;
  const updated = {
    apiKey: apiKey !== undefined ? apiKey : current.apiKey,
    baseUrl: baseUrl !== undefined ? baseUrl : current.baseUrl,
    model: model !== undefined ? model : current.model
  };
  saveSettings(updated);
  res.json({ success: true });
});

module.exports = router;
