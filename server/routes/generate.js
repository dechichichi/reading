const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const { getProjectDir, readJSON, writeJSON } = require('../utils/storage');
const { buildSystemPrompt, buildUserPrompt } = require('../ai/prompt-engine');

// AI生成章节
router.post('/:id/generate/:chapterId', async (req, res) => {
  try {
    const { apiKey, baseUrl, model } = req.body || {};
    if (!apiKey) {
      return res.status(400).json({ error: '请先在设置中配置 API Key' });
    }
    const settings = { apiKey, baseUrl: baseUrl || 'https://ark.cn-beijing.volces.com', model: model || 'deepseek-v3-2-251201' };

    const dir = getProjectDir(req.params.id);
    const meta = readJSON(path.join(dir, 'meta.json'));
    if (!meta) return res.status(404).json({ error: '项目不存在' });

    const chapters = readJSON(path.join(dir, 'chapters.json')) || [];
    const chapterIdx = chapters.findIndex(c => c.id === req.params.chapterId);
    if (chapterIdx === -1) return res.status(404).json({ error: '章节不存在' });

    const chapter = chapters[chapterIdx];

    // 更新状态为生成中
    chapters[chapterIdx].status = 'generating';
    writeJSON(path.join(dir, 'chapters.json'), chapters);

    // 构建项目完整信息
    const worldbuilding = readJSON(path.join(dir, 'worldbuilding.json')) || {};
    const characters = readJSON(path.join(dir, 'characters.json')) || [];
    const powerSystem = readJSON(path.join(dir, 'power-system.json')) || {};
    const memory = readJSON(path.join(dir, 'memory.json')) || { characters: [], settings: [], foreshadowing: [], timeline: [] };

    const project = { ...meta, worldbuilding, characters, powerSystem, memory };

    // 获取前文内容
    const previousChapters = [];
    for (let i = 0; i < chapterIdx; i++) {
      const contentFile = path.join(dir, 'chapters', `${chapters[i].id}.txt`);
      const content = fs.existsSync(contentFile) ? fs.readFileSync(contentFile, 'utf-8') : '';
      if (content) {
        previousChapters.push({
          number: chapters[i].number,
          title: chapters[i].title,
          content
        });
      }
    }

    const systemPrompt = buildSystemPrompt(project);
    const userPrompt = buildUserPrompt(chapter.outline, chapter.number, previousChapters);

    // 设置SSE响应头用于流式输出
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // 调用火山引擎 ARK API（流式）
    const response = await fetch(`${settings.baseUrl}/api/v3/responses`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.apiKey}`
      },
      body: JSON.stringify({
        model: settings.model || 'deepseek-v3-2-251201',
        stream: true,
        input: [
          { role: 'system', content: [{ type: 'input_text', text: systemPrompt }] },
          { role: 'user', content: [{ type: 'input_text', text: userPrompt }] }
        ]
      })
    });

    if (!response.ok) {
      const err = await response.text();
      chapters[chapterIdx].status = 'outline';
      writeJSON(path.join(dir, 'chapters.json'), chapters);
      res.write(`data: ${JSON.stringify({ error: `API调用失败: ${response.status} ${err}` })}\n\n`);
      res.write('data: [DONE]\n\n');
      return res.end();
    }

    let fullContent = '';
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('event:') || trimmed.startsWith('id:')) continue;
        if (trimmed.startsWith('data: ')) {
          const data = trimmed.slice(6);
          if (data === '[DONE]') continue;
          try {
            const parsed = JSON.parse(data);
            // 火山引擎 responses API 流式格式：提取 output_text delta
            let delta = '';
            if (parsed.type === 'response.output_text.delta') {
              delta = parsed.delta || '';
            } else if (parsed.choices?.[0]?.delta?.content) {
              // 兼容 OpenAI 格式
              delta = parsed.choices[0].delta.content;
            }
            if (delta) {
              fullContent += delta;
              res.write(`data: ${JSON.stringify({ delta })}\n\n`);
            }
          } catch (e) {
            // 忽略解析错误
          }
        }
      }
    }

    // 解析AI返回的JSON
    let parsedResult;
    try {
      // 尝试提取JSON
      let jsonStr = fullContent.trim();
      // 移除可能的markdown代码块标记
      if (jsonStr.startsWith('```')) {
        jsonStr = jsonStr.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
      }
      parsedResult = JSON.parse(jsonStr);
    } catch (e) {
      // 如果JSON解析失败，把整个内容作为正文
      parsedResult = { content: fullContent, appendix: null };
    }

    // 保存章节内容
    const chapDir = path.join(dir, 'chapters');
    if (!fs.existsSync(chapDir)) fs.mkdirSync(chapDir, { recursive: true });
    const chapterContent = parsedResult.content || fullContent;
    fs.writeFileSync(path.join(chapDir, `${chapter.id}.txt`), chapterContent, 'utf-8');

    // 更新章节元数据
    const updatedChapters = readJSON(path.join(dir, 'chapters.json')) || [];
    const uIdx = updatedChapters.findIndex(c => c.id === chapter.id);
    if (uIdx !== -1) {
      updatedChapters[uIdx].status = 'done';
      updatedChapters[uIdx].wordCount = chapterContent.length;
      updatedChapters[uIdx].appendix = parsedResult.appendix || null;
      writeJSON(path.join(dir, 'chapters.json'), updatedChapters);
    }

    // 更新设定记忆
    if (parsedResult.appendix) {
      const currentMemory = readJSON(path.join(dir, 'memory.json')) || { characters: [], settings: [], foreshadowing: [], timeline: [] };
      const app = parsedResult.appendix;
      if (app.newCharacters) currentMemory.characters.push(...app.newCharacters);
      if (app.newSettings) currentMemory.settings.push(...app.newSettings);
      if (app.foreshadowing) currentMemory.foreshadowing.push(...app.foreshadowing);
      if (app.characterChanges) currentMemory.characters.push(...app.characterChanges);
      currentMemory.timeline.push(`第${chapter.number}章：${chapter.outline}`);
      writeJSON(path.join(dir, 'memory.json'), currentMemory);
    }

    // 更新项目时间
    const metaUpdate = readJSON(path.join(dir, 'meta.json'));
    if (metaUpdate) {
      metaUpdate.updatedAt = new Date().toISOString();
      writeJSON(path.join(dir, 'meta.json'), metaUpdate);
    }

    res.write(`data: ${JSON.stringify({ done: true, chapter: updatedChapters[uIdx] })}\n\n`);
    res.write('data: [DONE]\n\n');
    res.end();

  } catch (err) {
    console.error('生成失败:', err);
    // 恢复状态
    try {
      const dir = getProjectDir(req.params.id);
      const chapters = readJSON(path.join(dir, 'chapters.json')) || [];
      const idx = chapters.findIndex(c => c.id === req.params.chapterId);
      if (idx !== -1) {
        chapters[idx].status = 'outline';
        writeJSON(path.join(dir, 'chapters.json'), chapters);
      }
    } catch (e) {}
    if (!res.headersSent) {
      res.status(500).json({ error: err.message });
    } else {
      res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    }
  }
});

module.exports = router;
