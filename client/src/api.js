const API = '';

async function request(url, options = {}) {
  const res = await fetch(`${API}${url}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || '请求失败');
  }
  return res.json();
}

// 项目
export const getProjects = () => request('/api/projects');
export const getProject = (id) => request(`/api/projects/${id}`);
export const createProject = (data) => request('/api/projects', { method: 'POST', body: data });
export const updateProject = (id, data) => request(`/api/projects/${id}`, { method: 'PUT', body: data });
export const deleteProject = (id) => request(`/api/projects/${id}`, { method: 'DELETE' });

// 设定
export const updateWorldbuilding = (id, data) => request(`/api/projects/${id}/worldbuilding`, { method: 'PUT', body: data });
export const updateCharacters = (id, data) => request(`/api/projects/${id}/characters`, { method: 'PUT', body: data });
export const updatePowerSystem = (id, data) => request(`/api/projects/${id}/power-system`, { method: 'PUT', body: data });

// 章节
export const getChapters = (id) => request(`/api/projects/${id}/chapters`);
export const getChapter = (projectId, chapterId) => request(`/api/projects/${projectId}/chapters/${chapterId}`);
export const createChapter = (id, data) => request(`/api/projects/${id}/chapters`, { method: 'POST', body: data });
export const updateChapter = (projectId, chapterId, data) => request(`/api/projects/${projectId}/chapters/${chapterId}`, { method: 'PUT', body: data });
export const deleteChapter = (projectId, chapterId) => request(`/api/projects/${projectId}/chapters/${chapterId}`, { method: 'DELETE' });

// AI生成（SSE流式）
export function generateChapter(projectId, chapterId, onDelta, onDone, onError, aiSettings = {}) {
  fetch(`/api/projects/${projectId}/generate/${chapterId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(aiSettings)
  }).then(async (response) => {
      if (!response.ok) {
        const err = await response.json().catch(() => ({ error: response.statusText }));
        onError?.(err.error || `请求失败: ${response.status}`);
        return;
      }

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
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6);
          if (data === '[DONE]') {
            onDone?.();
            return;
          }
          try {
            const parsed = JSON.parse(data);
            if (parsed.error) {
              onError?.(parsed.error);
              return;
            }
            if (parsed.delta) {
              onDelta?.(parsed.delta);
            }
            if (parsed.done) {
              onDone?.(parsed.chapter);
            }
          } catch (e) {}
        }
      }
      // 流结束但没收到 [DONE]
      onDone?.();
    })
    .catch(err => onError?.(err.message));
}

// AI 生成设定
export const aiGenerateWorldbuilding = (id, hint = '', aiSettings = {}) => request(`/api/projects/${id}/ai/worldbuilding`, { method: 'POST', body: { hint, ...aiSettings } });
export const aiGenerateCharacters = (id, hint = '', aiSettings = {}) => request(`/api/projects/${id}/ai/characters`, { method: 'POST', body: { hint, ...aiSettings } });
export const aiGeneratePowerSystem = (id, hint = '', aiSettings = {}) => request(`/api/projects/${id}/ai/power-system`, { method: 'POST', body: { hint, ...aiSettings } });
export const aiExtractSettings = (id, aiSettings = {}) => request(`/api/projects/${id}/ai/extract-settings`, { method: 'POST', body: aiSettings });
export const aiGenerateOutlines = (id, hint = '', count = 5, aiSettings = {}) => request(`/api/projects/${id}/ai/outlines`, { method: 'POST', body: { hint, count, ...aiSettings } });
