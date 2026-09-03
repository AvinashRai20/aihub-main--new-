const API_URL =
    import.meta.env.VITE_API_URL || ''

async function request(path, options = {}) {
    const response = await fetch(`${API_URL}${path}`, { credentials: 'include', headers: { 'Content-Type': 'application/json', ...options.headers }, ...options })
    const data = await response.json().catch(() => ({}))
    if (!response.ok) throw new Error(data.error || 'Request failed')
    return data
}

export const api = {
    tools: (params = '') => request(`/api/tools${params}`),
    tool: (id) => request(`/api/tools/${encodeURIComponent(id)}`),
    categories: () => request('/api/categories'),
    stats: () => request('/api/stats'),
    login: (body) => request('/api/login', { method: 'POST', body: JSON.stringify(body) }),
    register: (body) => request('/api/register', { method: 'POST', body: JSON.stringify(body) }),
    me: () => request('/api/me'),
    logout: () => request('/api/logout', { method: 'POST' }),
    createTool: (body) => request('/api/tools', { method: 'POST', body: JSON.stringify(body) }),
    updateTool: (id, body) => request(`/api/tools/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(body) }),
    deleteTool: (id) => request(`/api/tools/${encodeURIComponent(id)}`, { method: 'DELETE' }),
    createCategory: (key) => request('/api/categories', { method: 'POST', body: JSON.stringify({ key }) })
}