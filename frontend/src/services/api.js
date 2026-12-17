import axios from 'axios'

const API_URL =
    import.meta.env.VITE_API_URL || ''

const http = axios.create({
    baseURL: API_URL,
    withCredentials: true,
    timeout: 15000,
    headers: { 'Content-Type': 'application/json' }
})

async function request(path, options = {}) {
    try {
        const { body, ...config } = options
        const response = await http.request({ url: path, ...config, data: body })
        return response.data
    } catch (error) {
        if (axios.isAxiosError(error)) {
            const message = error.response?.data?.error || (error.response ? 'Request failed.' : 'Could not connect to AI Hub. Check that the API is running.')
            throw new Error(message)
        }
        throw error
    }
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
        updateProfile: (body) => request('/api/me', { method: 'PUT', body: JSON.stringify(body) }),
        updatePassword: (body) => request('/api/me/password', { method: 'POST', body: JSON.stringify(body) }),
        myActivity: () => request('/api/me/activity'),
        savedTools: () => request('/api/saved-tools'),
        saveTool: (id) => request(`/api/saved-tools/${encodeURIComponent(id)}`, { method: 'POST' }),
        removeSavedTool: (id) => request(`/api/saved-tools/${encodeURIComponent(id)}`, { method: 'DELETE' }),
        reviews: (id) => request(`/api/tools/${encodeURIComponent(id)}/reviews`),
        submitRating: (id, rating) => request(`/api/tools/${encodeURIComponent(id)}/reviews`, { method: 'POST', body: JSON.stringify({ rating }) }),
        comments: (id) => request(`/api/tools/${encodeURIComponent(id)}/comments`),
        addComment: (id, text, sentiment) => request(`/api/tools/${encodeURIComponent(id)}/comments`, { method: 'POST', body: JSON.stringify({ text, sentiment }) }),
        updateComment: (id, text, sentiment) => request(`/api/comments/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ text, sentiment }) }),
        deleteComment: (id) => request(`/api/comments/${encodeURIComponent(id)}`, { method: 'DELETE' }),
        submissions: () => request('/api/submissions'),
        createSubmission: (body) => request('/api/submissions', { method: 'POST', body: JSON.stringify(body) }),
        updateSubmission: (id, body) => request(`/api/submissions/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(body) }),
        createTool: (body) => request('/api/tools', { method: 'POST', body: JSON.stringify(body) }),
        updateTool: (id, body) => request(`/api/tools/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(body) }),
        deleteTool: (id) => request(`/api/tools/${encodeURIComponent(id)}`, { method: 'DELETE' }),
        createCategory: (key) => request('/api/categories', { method: 'POST', body: JSON.stringify({ key }) }),
        deleteCategory: (key) => request(`/api/categories/${encodeURIComponent(key)}`, { method: 'DELETE' }),
        adminStats: () => request('/api/admin/stats'),
        adminSubmissions: () => request('/api/admin/submissions'),
        adminComments: () => request('/api/admin/comments'),
        deleteAdminComment: (id) => request(`/api/admin/comments/${encodeURIComponent(id)}`, { method: 'DELETE' }),
        reviewSubmission: (id, body) => request(`/api/admin/submissions/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(body) }),
        adminUsers: (search = '') => request(`/api/admin/users${search ? `?search=${encodeURIComponent(search)}` : ''}`),
    updateAdminUser: (id, body) => request(`/api/admin/users/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(body) })
}