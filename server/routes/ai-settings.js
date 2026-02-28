const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const { getProjectDir, readJSON, writeJSON } = require('../utils/storage');

function getAISettings(body) {
  const { apiKey, baseUrl, model } = body;
  if (!apiKey) return null;
  return { apiKey, baseUrl: baseUrl || 'https://ark.cn-beijing.volces.com', model: model || 'deepseek-v3-2-251201' };
}

async function callAI(settings, systemPrompt, userPrompt) {
  const response = await fetch(`${settings.baseUrl}/api/v3/responses`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${settings.apiKey}`
    },
    body: JSON.stringify({
      model: settings.model || 'deepseek-v3-2-251201',
      stream: false,
      input: [
        { role: 'system', content: [{ type: 'input_text', text: systemPrompt }] },
        { role: 'user', content: [{ type: 'input_text', text: userPrompt }] }
      ]
    })
  });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(`API调用失败: ${response.status} ${err}`);
  }
  const data = await response.json();
  // 提取文本：兼容多种返回格式
  let text = '';
  if (data.output?.content) {
    for (const item of data.output.content) {
      if (item.type === 'output_text') text += item.text;
    }
  }
  if (!text && data.choices?.[0]?.message?.content) {
    text = data.choices[0].message.content;
  }
  if (!text) text = JSON.stringify(data);
  return text;
}

function parseJSON(text) {
  let str = text.trim();
  if (str.startsWith('```')) {
    str = str.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
  }
  return JSON.parse(str);
}

// AI 生成世界观
router.post('/:id/ai/worldbuilding', async (req, res) => {
  try {
    const settings = getAISettings(req.body);
    if (!settings) return res.status(400).json({ error: '请先配置 API Key' });

    const dir = getProjectDir(req.params.id);
    const meta = readJSON(path.join(dir, 'meta.json'));
    if (!meta) return res.status(404).json({ error: '项目不存在' });

    const { hint } = req.body; // 用户可选的额外提示
    const current = readJSON(path.join(dir, 'worldbuilding.json')) || {};

    const systemPrompt = `你是一位专业的小说世界观设计师。请根据小说信息生成完整的世界观设定。
输出严格JSON格式，不要输出其他内容：
{"background":"故事背景","geography":"地理环境","factions":"势力阵营","rules":"世界规则"}
每个字段200-500字，内容丰富具体。`;

    let userPrompt = `小说名称：${meta.title}\n类型：${meta.genre || '未指定'}\n简介：${meta.description || '无'}`;
    if (hint) userPrompt += `\n额外要求：${hint}`;
    if (Object.values(current).some(v => v)) {
      userPrompt += `\n\n当前已有设定（请在此基础上完善和扩展）：\n${JSON.stringify(current)}`;
    }

    const result = await callAI(settings, systemPrompt, userPrompt);
    const parsed = parseJSON(result);
    writeJSON(path.join(dir, 'worldbuilding.json'), parsed);
    res.json(parsed);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// AI 生成角色
router.post('/:id/ai/characters', async (req, res) => {
  try {
    const settings = getAISettings(req.body);
    if (!settings) return res.status(400).json({ error: '请先配置 API Key' });

    const dir = getProjectDir(req.params.id);
    const meta = readJSON(path.join(dir, 'meta.json'));
    if (!meta) return res.status(404).json({ error: '项目不存在' });

    const { hint } = req.body;
    const worldbuilding = readJSON(path.join(dir, 'worldbuilding.json')) || {};
    const current = readJSON(path.join(dir, 'characters.json')) || [];

    const systemPrompt = `你是一位专业的小说角色设计师。请根据小说信息生成主要角色设定。
输出严格JSON数组格式，不要输出其他内容：
[{"name":"姓名","identity":"身份","appearance":"外貌特征","personality":"性格特点","speakStyle":"说话风格","ability":"能力/实力","background":"背景故事"}]
生成3-5个核心角色，每个字段50-150字，角色之间要有鲜明差异和关联。`;

    let userPrompt = `小说名称：${meta.title}\n类型：${meta.genre || '未指定'}\n简介：${meta.description || '无'}`;
    if (Object.values(worldbuilding).some(v => v)) {
      userPrompt += `\n世界观：${JSON.stringify(worldbuilding)}`;
    }
    if (hint) userPrompt += `\n额外要求：${hint}`;
    if (current.length > 0) {
      userPrompt += `\n\n当前已有角色（请在此基础上完善和扩展）：\n${JSON.stringify(current)}`;
    }

    const result = await callAI(settings, systemPrompt, userPrompt);
    const parsed = parseJSON(result);
    const chars = Array.isArray(parsed) ? parsed : [parsed];
    writeJSON(path.join(dir, 'characters.json'), chars);
    res.json(chars);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// AI 生成力量体系
router.post('/:id/ai/power-system', async (req, res) => {
  try {
    const settings = getAISettings(req.body);
    if (!settings) return res.status(400).json({ error: '请先配置 API Key' });

    const dir = getProjectDir(req.params.id);
    const meta = readJSON(path.join(dir, 'meta.json'));
    if (!meta) return res.status(404).json({ error: '项目不存在' });

    const { hint } = req.body;
    const worldbuilding = readJSON(path.join(dir, 'worldbuilding.json')) || {};
    const current = readJSON(path.join(dir, 'power-system.json')) || {};

    const systemPrompt = `你是一位专业的小说力量体系设计师。请根据小说信息生成完整的力量/修炼体系。
输出严格JSON格式，不要输出其他内容：
{"name":"体系名称","levels":"等级划分（从低到高，包含特征描述）","rules":"规则限制（升级条件、使用限制等）","description":"体系详细描述"}
每个字段100-400字，要有层次感和逻辑性。`;

    let userPrompt = `小说名称：${meta.title}\n类型：${meta.genre || '未指定'}\n简介：${meta.description || '无'}`;
    if (Object.values(worldbuilding).some(v => v)) {
      userPrompt += `\n世界观：${JSON.stringify(worldbuilding)}`;
    }
    if (hint) userPrompt += `\n额外要求：${hint}`;
    if (Object.values(current).some(v => v)) {
      userPrompt += `\n\n当前已有体系（请在此基础上完善和扩展）：\n${JSON.stringify(current)}`;
    }

    const result = await callAI(settings, systemPrompt, userPrompt);
    const parsed = parseJSON(result);
    writeJSON(path.join(dir, 'power-system.json'), parsed);
    res.json(parsed);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// AI 生成章节大纲
router.post('/:id/ai/outlines', async (req, res) => {
  try {
    const settings = getAISettings(req.body);
    if (!settings) return res.status(400).json({ error: '请先配置 API Key' });

    const dir = getProjectDir(req.params.id);
    const meta = readJSON(path.join(dir, 'meta.json'));
    if (!meta) return res.status(404).json({ error: '项目不存在' });

    const { hint, count } = req.body;
    const chapterCount = Math.min(Math.max(parseInt(count) || 5, 1), 20);

    const worldbuilding = readJSON(path.join(dir, 'worldbuilding.json')) || {};
    const characters = readJSON(path.join(dir, 'characters.json')) || [];
    const powerSystem = readJSON(path.join(dir, 'power-system.json')) || {};
    const memory = readJSON(path.join(dir, 'memory.json')) || { characters: [], settings: [], foreshadowing: [], timeline: [] };
    const chapters = readJSON(path.join(dir, 'chapters.json')) || [];

    // 收集已有章节信息
    let existingOutlines = '';
    if (chapters.length > 0) {
      existingOutlines = chapters.map(ch => `第${ch.number}章 ${ch.title}：${ch.outline}`).join('\n');
    }

    // 收集最近几章正文摘要
    const doneChapters = chapters.filter(c => c.status === 'done');
    let recentContent = '';
    const recentDone = doneChapters.slice(-3); // 最近3章
    for (const ch of recentDone) {
      const contentFile = path.join(dir, 'chapters', `${ch.id}.txt`);
      if (fs.existsSync(contentFile)) {
        const content = fs.readFileSync(contentFile, 'utf-8');
        // 取最后500字作为摘要
        recentContent += `\n第${ch.number}章 ${ch.title}（结尾）：\n${content.slice(-500)}\n`;
      }
    }

    let settingsInfo = '';
    if (Object.values(worldbuilding).some(v => v)) settingsInfo += `\n世界观：${JSON.stringify(worldbuilding)}`;
    if (characters.length > 0) settingsInfo += `\n角色：${JSON.stringify(characters)}`;
    if (Object.values(powerSystem).some(v => v)) settingsInfo += `\n力量体系：${JSON.stringify(powerSystem)}`;
    if (memory.foreshadowing?.length > 0) settingsInfo += `\n未回收伏笔：${memory.foreshadowing.join('；')}`;
    if (memory.timeline?.length > 0) settingsInfo += `\n已有时间线：${memory.timeline.join('；')}`;

    const startNumber = chapters.length + 1;

    const systemPrompt = `你是一位专业的网文大纲策划师，擅长设计引人入胜的章节大纲。你需要：
1. 保持故事节奏张弛有度，有爽点、有转折、有悬念
2. 前后章节之间要有因果关系和递进
3. 每章大纲要具体明确，包含主要事件、冲突点和情感基调
4. 与已有设定和已完成章节保持连贯

输出严格JSON数组格式，不要输出其他内容：
[{"title":"章节标题","outline":"章节大纲（50-150字，描述本章主要情节、冲突和转折）"}]
生成${chapterCount}个章节大纲，从第${startNumber}章开始。`;

    let userPrompt = `小说名称：${meta.title}\n类型：${meta.genre || '未指定'}\n简介：${meta.description || '无'}`;
    if (settingsInfo) userPrompt += `\n\n${settingsInfo}`;
    if (existingOutlines) userPrompt += `\n\n已有章节大纲：\n${existingOutlines}`;
    if (recentContent) userPrompt += `\n\n最近章节内容（用于保持连贯）：\n${recentContent}`;
    if (hint) userPrompt += `\n\n额外要求/剧情方向提示：${hint}`;

    const result = await callAI(settings, systemPrompt, userPrompt);
    const parsed = parseJSON(result);
    const outlines = Array.isArray(parsed) ? parsed : [parsed];

    res.json(outlines);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// AI 从已有章节中提取设定
router.post('/:id/ai/extract-settings', async (req, res) => {
  try {
    const settings = getAISettings(req.body);
    if (!settings) return res.status(400).json({ error: '请先配置 API Key' });

    const dir = getProjectDir(req.params.id);
    const meta = readJSON(path.join(dir, 'meta.json'));
    if (!meta) return res.status(404).json({ error: '项目不存在' });

    const chapters = readJSON(path.join(dir, 'chapters.json')) || [];
    const doneChapters = chapters.filter(c => c.status === 'done');
    if (doneChapters.length === 0) return res.status(400).json({ error: '没有已完成的章节' });

    // 收集所有已完成章节内容
    let allContent = '';
    for (const ch of doneChapters) {
      const contentFile = path.join(dir, 'chapters', `${ch.id}.txt`);
      if (fs.existsSync(contentFile)) {
        const content = fs.readFileSync(contentFile, 'utf-8');
        allContent += `\n--- 第${ch.number}章 ${ch.title} ---\n${content}\n`;
      }
    }

    const systemPrompt = `你是一位专业的小说分析师。请从给定的小说正文中提取世界观、角色和力量体系设定。
输出严格JSON格式，不要输出其他内容：
{
  "worldbuilding": {"background":"故事背景","geography":"地理环境","factions":"势力阵营","rules":"世界规则"},
  "characters": [{"name":"姓名","identity":"身份","appearance":"外貌特征","personality":"性格特点","speakStyle":"说话风格","ability":"能力/实力","background":"背景故事"}],
  "powerSystem": {"name":"体系名称","levels":"等级划分","rules":"规则限制","description":"详细描述"}
}
只提取正文中明确出现或可推断的信息，没有的字段留空字符串。`;

    const userPrompt = `小说名称：${meta.title}\n\n以下是小说正文内容：\n${allContent}`;

    const result = await callAI(settings, systemPrompt, userPrompt);
    const parsed = parseJSON(result);

    // 合并而非覆盖
    if (parsed.worldbuilding) {
      const current = readJSON(path.join(dir, 'worldbuilding.json')) || {};
      const merged = {};
      for (const key of ['background', 'geography', 'factions', 'rules']) {
        merged[key] = current[key] || parsed.worldbuilding[key] || '';
      }
      writeJSON(path.join(dir, 'worldbuilding.json'), merged);
    }

    if (parsed.characters && Array.isArray(parsed.characters)) {
      const current = readJSON(path.join(dir, 'characters.json')) || [];
      const existingNames = new Set(current.map(c => c.name));
      const newChars = parsed.characters.filter(c => c.name && !existingNames.has(c.name));
      writeJSON(path.join(dir, 'characters.json'), [...current, ...newChars]);
    }

    if (parsed.powerSystem) {
      const current = readJSON(path.join(dir, 'power-system.json')) || {};
      const merged = {};
      for (const key of ['name', 'levels', 'rules', 'description']) {
        merged[key] = current[key] || parsed.powerSystem[key] || '';
      }
      writeJSON(path.join(dir, 'power-system.json'), merged);
    }

    res.json(parsed);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

module.exports = router;
