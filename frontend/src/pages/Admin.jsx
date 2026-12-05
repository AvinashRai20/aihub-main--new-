import { useCallback, useEffect, useState } from 'react'
import { api } from '../services/api'

const blank = { name: '', category: '', tag: '', desc: '', img: '', link: '', features: '', howToUse: '' }

export default function Admin() {
  const [tools, setTools] = useState([])
  const [categories, setCategories] = useState([])
  const [submissions, setSubmissions] = useState([])
  const [comments, setComments] = useState([])
  const [users, setUsers] = useState([])
  const [userSearch, setUserSearch] = useState('')
  const [stats, setStats] = useState(null)
  const [form, setForm] = useState(blank)
  const [editingToolId, setEditingToolId] = useState('')
  const [newCategory, setNewCategory] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const [items, cats, pending, summary, recentComments, accounts] = await Promise.all([
        api.tools(), api.categories(), api.adminSubmissions(), api.adminStats(), api.adminComments(), api.adminUsers(userSearch)
      ])
      setTools(items)
      setCategories(cats)
      setSubmissions(pending)
      setStats(summary)
      setComments(recentComments)
      setUsers(accounts)
    } catch (requestError) {
      setError(requestError.message)
    }
  }, [userSearch])
  useEffect(() => { load() }, [load])

  const submitTool = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    const body = {
      ...form,
      features: form.features.split('\n').map((item) => item.trim()).filter(Boolean),
      howToUse: form.howToUse.split('\n').map((item) => item.trim()).filter(Boolean)
    }
    try {
      if (editingToolId) await api.updateTool(editingToolId, body)
      else await api.createTool(body)
      setForm(blank)
      setEditingToolId('')
      setNotice(editingToolId ? 'Tool changes saved.' : 'Tool added to the public directory.')
      await load()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }
  const addCategory = async (event) => {
    event.preventDefault()
    try {
      await api.createCategory(newCategory)
      setNewCategory('')
      setNotice('Category added.')
      await load()
    } catch (requestError) {
      setError(requestError.message)
    }
  }
  const removeCategory = async (category) => {
    if (!window.confirm(`Remove "${category}"? Categories containing tools cannot be removed.`)) return
    try {
      await api.deleteCategory(category)
      setNotice('Category removed.')
      await load()
    } catch (requestError) {
      setError(requestError.message)
    }
  }
  const deleteTool = async (tool) => {
    if (!window.confirm(`Delete "${tool.name}" from the directory?`)) return
    try {
      await api.deleteTool(tool.id || tool.name)
      await load()
    } catch (requestError) {
      setError(requestError.message)
    }
  }
  const editTool = (tool) => {
    setEditingToolId(tool.id || tool.name)
    setForm({
      name: tool.name || '', category: tool.category || '', tag: tool.tag || '',
      desc: tool.desc || '', img: tool.img || '', link: tool.link || '',
      features: Array.isArray(tool.features) ? tool.features.join('\n') : '',
      howToUse: Array.isArray(tool.howToUse) ? tool.howToUse.map((step) => typeof step === 'string' ? step : step.text || step.title).join('\n') : ''
    })
    document.getElementById('admin-tool-form')?.scrollIntoView({ behavior: 'smooth' })
  }
  const review = async (submission, status) => {
    const reviewNote = status === 'rejected' ? window.prompt('Optional note for the submitter:') || '' : ''
    try {
      await api.reviewSubmission(submission._id, { status, reviewNote })
      setNotice(`Submission ${status}.`)
      await load()
    } catch (requestError) {
      setError(requestError.message)
    }
  }
  const updateUser = async (account, changes) => {
    try {
      const updated = await api.updateAdminUser(account.id, changes)
      setUsers((current) => current.map((item) => item.id === account.id ? updated : item))
    } catch (requestError) {
      setError(requestError.message)
    }
  }
  const removeComment = async (comment) => {
    try {
      await api.deleteAdminComment(comment.id)
      setComments((current) => current.filter((item) => item.id !== comment.id))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return <section className="admin-panel admin-dashboard">
    <p className="kicker">Restricted workspace</p>
    <h1>Admin dashboard.</h1>
    <p className="muted">Manage the live directory and review community submissions.</p>
    {error && <p className="error" role="alert">{error}</p>}
    {notice && <p className="success" role="status">{notice}</p>}
    {stats && <div className="dashboard-stats admin-stats">{Object.entries({
      'Total users': stats.totalUsers, 'Public tools': stats.totalTools,
      'Pending submissions': stats.pendingSubmissions, 'Approved submissions': stats.approvedSubmissions,
      'Rejected submissions': stats.rejectedSubmissions, 'Comments': stats.totalComments, 'Ratings': stats.totalReviews
    }).map(([label, count]) => <article key={label}><strong>{count}</strong><span>{label}</span></article>)}</div>}

    <section className="admin-section">
      <p className="eyebrow">Community review</p><h2>Tool submissions ({submissions.length})</h2>
      {submissions.length ? submissions.map((submission) => <article className="submission-row" key={submission._id}>
        <div><h3>{submission.name} <span className={`status-badge status-${submission.status}`}>{submission.status}</span></h3><p className="muted">{submission.category} · Submitted by {submission.username}</p><p>{submission.desc}</p><a className="text-link" href={submission.link} target="_blank" rel="noreferrer">Visit proposed site</a>{submission.reviewNote && <p className="muted">Review note: {submission.reviewNote}</p>}</div>
        {submission.status === 'pending' && <div className="inline-actions"><button className="button button-accent" onClick={() => review(submission, 'approved')}>Approve</button><button className="button button-dark" onClick={() => review(submission, 'rejected')}>Reject</button></div>}
      </article>) : <p className="muted">No submissions yet.</p>}
    </section>

    <section className="admin-section">
      <p className="eyebrow">Directory</p><h2>Add a public tool</h2>
      <form className="form admin-form" id="admin-tool-form" onSubmit={submitTool}>
        <label>Tool name<input maxLength="100" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
        <label>Category<select required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value, tag: event.target.value.toUpperCase() })}><option value="">Choose category</option>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label>
        <label>Tag<input maxLength="60" required value={form.tag} onChange={(event) => setForm({ ...form, tag: event.target.value })} /></label>
        <label>Image URL<input type="url" required value={form.img} onChange={(event) => setForm({ ...form, img: event.target.value })} /></label>
        <label>Official website<input type="url" required value={form.link} onChange={(event) => setForm({ ...form, link: event.target.value })} /></label>
        <label>Short description<textarea maxLength="500" required value={form.desc} onChange={(event) => setForm({ ...form, desc: event.target.value })} /></label>
        <label>Features <span className="muted">(one per line)</span><textarea value={form.features} onChange={(event) => setForm({ ...form, features: event.target.value })} /></label>
        <label>How to use <span className="muted">(one step per line)</span><textarea value={form.howToUse} onChange={(event) => setForm({ ...form, howToUse: event.target.value })} /></label>
        <button className="button button-accent" disabled={busy}>{busy ? 'Saving…' : editingToolId ? 'Save tool changes' : 'Add tool'}</button>
        {editingToolId && <button className="button button-dark" type="button" onClick={() => { setEditingToolId(''); setForm(blank) }}>Cancel edit</button>}
      </form>
    </section>

    <section className="admin-section">
      <p className="eyebrow">Categories</p><h2>Manage categories</h2>
      <form className="inline-form" onSubmit={addCategory}><input aria-label="New category" required maxLength="60" value={newCategory} onChange={(event) => setNewCategory(event.target.value)} placeholder="New category name" /><button className="button button-dark">Add category</button></form>
      <div className="category-chips">{categories.map((category) => <span className="category-admin-chip" key={category}><span className="filter">{category}</span><button className="text-link danger-link" onClick={() => removeCategory(category)} aria-label={`Remove ${category} category`}>Remove</button></span>)}</div>
    </section>

    <section className="admin-section">
      <p className="eyebrow">Account access</p><h2>User management ({users.length})</h2>
      <input className="admin-search" aria-label="Search users" value={userSearch} onChange={(event) => setUserSearch(event.target.value)} placeholder="Search username, name, or email" />
      {users.map((account) => <div className="admin-user-row" key={account.id}>
        <div><strong>{account.fullName || account.username}</strong><p className="muted">{account.email} · {account.username}</p></div>
        <select aria-label={`Role for ${account.username}`} value={account.role} onChange={(event) => updateUser(account, { role: event.target.value })}><option value="user">User</option><option value="admin">Admin</option></select>
        <button className="button button-dark" onClick={() => updateUser(account, { isActive: !account.isActive })}>{account.isActive ? 'Disable' : 'Enable'}</button>
      </div>)}
      {!users.length && <p className="muted">No users match that search.</p>}
    </section>

    <section className="admin-section">
      <p className="eyebrow">Community moderation</p><h2>Recent comments ({comments.length})</h2>
      {comments.map((comment) => <article className="admin-comment-row" key={comment.id}><div><p>{comment.text}</p><small>{comment.username} · {new Date(comment.createdAt).toLocaleDateString()}</small></div><div className="inline-actions"><a className="text-link" href={`/tools/${encodeURIComponent(comment.toolId)}`}>View tool</a><button className="button button-dark" onClick={() => removeComment(comment)}>Remove</button></div></article>)}
      {!comments.length && <p className="muted">No comments to moderate.</p>}
    </section>

    <section className="admin-section">
      <p className="eyebrow">Public catalog</p><h2>Existing tools ({tools.length})</h2>
      {tools.map((tool) => <div className="admin-row" key={tool.id || tool.name}><span>{tool.name}</span><small>{tool.category}</small><div className="inline-actions"><button className="button button-accent" onClick={() => editTool(tool)}>Edit</button><button className="button button-dark" onClick={() => deleteTool(tool)}>Delete</button></div></div>)}
    </section>
  </section>
}
