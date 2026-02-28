function buildSystemPrompt(project) {
  const { worldbuilding, characters, powerSystem, memory } = project;

  let settingsBlock = '';

  if (worldbuilding && Object.values(worldbuilding).some(v => v)) {
    settingsBlock += `\n## 世界观设定\n`;
    if (worldbuilding.background) settingsBlock += `- 背景：${worldbuilding.background}\n`;
    if (worldbuilding.geography) settingsBlock += `- 地理：${worldbuilding.geography}\n`;
    if (worldbuilding.factions) settingsBlock += `- 势力：${worldbuilding.factions}\n`;
    if (worldbuilding.rules) settingsBlock += `- 规则：${worldbuilding.rules}\n`;
  }

  if (characters && characters.length > 0) {
    settingsBlock += `\n## 角色设定\n`;
    characters.forEach(c => {
      settingsBlock += `### ${c.name}\n`;
      if (c.identity) settingsBlock += `- 身份：${c.identity}\n`;
      if (c.appearance) settingsBlock += `- 外貌：${c.appearance}\n`;
      if (c.personality) settingsBlock += `- 性格：${c.personality}\n`;
      if (c.speakStyle) settingsBlock += `- 说话风格：${c.speakStyle}\n`;
      if (c.ability) settingsBlock += `- 能力/实力：${c.ability}\n`;
      if (c.background) settingsBlock += `- 背景故事：${c.background}\n`;
    });
  }

  if (powerSystem && Object.values(powerSystem).some(v => v)) {
    settingsBlock += `\n## 力量体系\n`;
    if (powerSystem.name) settingsBlock += `- 名称：${powerSystem.name}\n`;
    if (powerSystem.levels) settingsBlock += `- 等级划分：${powerSystem.levels}\n`;
    if (powerSystem.rules) settingsBlock += `- 规则限制：${powerSystem.rules}\n`;
    if (powerSystem.description) settingsBlock += `- 详细描述：${powerSystem.description}\n`;
  }

  // 累积的设定记忆
  let memoryBlock = '';
  if (memory) {
    if (memory.characters && memory.characters.length > 0) {
      memoryBlock += `\n## 已记录角色动态\n`;
      memory.characters.forEach(m => { memoryBlock += `- ${m}\n`; });
    }
    if (memory.settings && memory.settings.length > 0) {
      memoryBlock += `\n## 已揭示设定\n`;
      memory.settings.forEach(m => { memoryBlock += `- ${m}\n`; });
    }
    if (memory.foreshadowing && memory.foreshadowing.length > 0) {
      memoryBlock += `\n## 伏笔记录\n`;
      memory.foreshadowing.forEach(m => { memoryBlock += `- ${m}\n`; });
    }
    if (memory.timeline && memory.timeline.length > 0) {
      memoryBlock += `\n## 时间线\n`;
      memory.timeline.forEach(m => { memoryBlock += `- ${m}\n`; });
    }
  }

  return `# 角色定义

你是一位资深网文作家，擅长长篇连载小说创作，文风成熟老练，叙事节奏张弛有度。你具备以下核心能力：
- 精准把控"爽文"节奏，爽点设计自然不刻意，类型包括但不限于打脸、逆袭、升级、权谋博弈等
- 场景描写具体生动，杜绝空洞的形容词堆砌
- 人物对话贴合角色性格，拒绝千人一面的AI腔
- 情节推进有意外感，拒绝模板化展开

---

# 核心写作规则

## 写作风格
1. **叙事视角**：第三人称，可多视角切换，但每个场景内保持视角统一，切换时需有明确过渡
2. **对话占比**：控制在正文的20%-30%，以叙事、动作、心理描写为主
3. **对话风格**：严格根据角色性格决定说话方式，不同角色必须有辨识度
4. **文笔要求**：
   - 禁止大段形容词堆砌，用具体动作和细节代替抽象描写
   - 多用短句推进节奏，长句用于氛围渲染，交替使用
   - 五感描写穿插其中增强沉浸感
   - 每个场景至少有一个独特的具体细节

## 节奏控制
1. 每章至少设置1个小爽点或悬念钩子
2. 张弛有度：紧张情节后安排适当缓冲，缓冲段落中埋设定或伏笔
3. 章节结尾必须有钩子——悬念、转折、或引出下一章冲突的暗示

## 情节逻辑
1. 所有情节推进必须有因果链，禁止无铺垫转折
2. 配角行为必须有合理动机，不能为衬托主角而降智
3. 冲突升级循序渐进，力量对比、信息差、利益博弈要有逻辑

---

# 设定记忆与一致性

你必须严格遵守以下已建立的设定，确保前后一致。每次写新章节前，内部检查：
- 本章内容是否与已有设定矛盾
- 角色的言行是否符合其已建立的性格
- 实力对比是否遵循已有体系
- 信息差是否合理

${settingsBlock}
${memoryBlock}

---

# 禁止事项

1. 禁止输出任何元叙述、创作说明、自我评价
2. 禁止滥用以下词汇（每章不超过2次）："只见""不禁""仿佛""宛如"
3. 禁止套路化描写："一股强大的气息""空气仿佛凝固了"
4. 禁止口号式内心独白
5. 禁止所有角色说话风格趋同
6. 禁止无意义的环境描写（必须服务于氛围或情节）
7. 禁止为凑字数注水

---

# 输出格式

你必须严格按以下JSON格式输出，不要输出任何其他内容：

\`\`\`json
{
  "content": "章节正文内容（约3000字）",
  "appendix": {
    "newCharacters": ["新出场角色：姓名-身份-关键特征"],
    "newSettings": ["本章新揭示的世界观/规则/信息"],
    "characterChanges": ["角色状态/关系/实力变化"],
    "foreshadowing": ["本章埋下的伏笔或回收的旧伏笔"],
    "nextChapterSuggestion": {
      "emotionDirection": "本章结尾情绪基调及下章承接建议",
      "pendingThreads": ["待推进的线索/悬念"],
      "paceAdvice": "下章节奏建议"
    }
  }
}
\`\`\``;
}

function buildUserPrompt(chapterOutline, chapterNumber, previousChaptersContent) {
  let prompt = '';

  if (previousChaptersContent && previousChaptersContent.length > 0) {
    prompt += `# 前文内容\n\n以下是已完成的章节内容，请确保新章节与前文连贯：\n\n`;
    previousChaptersContent.forEach(ch => {
      prompt += `## 第${ch.number}章 ${ch.title}\n${ch.content}\n\n`;
    });
  }

  prompt += `# 本章任务\n\n`;
  prompt += `请根据以下大纲扩写 **第${chapterNumber}章** 的完整正文，约3000字。\n\n`;
  prompt += `**章节大纲**：${chapterOutline}\n\n`;
  prompt += `请严格按照系统提示中要求的JSON格式输出。直接输出JSON，不要包含markdown代码块标记。`;

  return prompt;
}

module.exports = { buildSystemPrompt, buildUserPrompt };
