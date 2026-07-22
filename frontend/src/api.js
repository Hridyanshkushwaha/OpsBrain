const API_BASE = '/api';

export async function fetchDashboard() {
  const res = await fetch(`${API_BASE}/dashboard`);
  return res.json();
}

export async function fetchDocuments() {
  const res = await fetch(`${API_BASE}/documents`);
  return res.json();
}

export async function uploadDocument(file) {
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`${API_BASE}/documents/upload`, { method: 'POST', body: form });
  return res.json();
}

export async function fetchKnowledgeGraph(maxNodes = 80) {
  const res = await fetch(`${API_BASE}/knowledge-graph?max_nodes=${maxNodes}`);
  return res.json();
}

export async function sendChat(message, history = []) {
  const res = await fetch(`${API_BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, conversation_history: history }),
  });
  return res.json();
}

export async function analyzeMaintenance(equipmentTag, symptoms = '') {
  const res = await fetch(`${API_BASE}/maintenance/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ equipment_tag: equipmentTag, symptoms }),
  });
  return res.json();
}

export async function checkCompliance(regulation) {
  const res = await fetch(`${API_BASE}/compliance/check`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ regulation }),
  });
  return res.json();
}

export async function fetchRegulations() {
  const res = await fetch(`${API_BASE}/compliance/regulations`);
  return res.json();
}

export async function fetchLessonsPatterns() {
  const res = await fetch(`${API_BASE}/lessons-learned/patterns`);
  return res.json();
}

export async function fetchLessonsTrends() {
  const res = await fetch(`${API_BASE}/lessons-learned/trends`);
  return res.json();
}

export async function loadSamples() {
  const res = await fetch(`${API_BASE}/documents/load-samples`, { method: 'POST' });
  return res.json();
}
