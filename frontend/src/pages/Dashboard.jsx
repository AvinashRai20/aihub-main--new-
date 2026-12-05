import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function Dashboard() {
  const { user, updateUser } = useAuth()
  const [saved, setSaved] = useState([])
  const [submissions, setSubmissions] = useState([])
  const [activity, setActivity] = useState({ reviews: [], comments: [] })
  const [recentTools, setRecentTools] = useState([])
  const [stats, setStats] = useState(null)
  const [profile, setProfile] = useState({ fullName: user?.fullName || '', mobile: user?.mobile || '' })
  const [password, setPassword] = useState({ currentPassword: '', newPassword: '' })
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    Promise.all([api.savedTools(), api.submissions(), api.myActivity(), api.stats()])
      .then(async ([savedTools, userSubmissions, userActivity, directoryStats]) => {
        setSaved(savedTools)
        setSubmissions(userSubmissions)
        setActivity(userActivity)
        setStats(directoryStats)
        const recentIds = JSON.parse(localStorage.getItem('aihub_recent_tools') || '[]')
        const recent = await Promise.all(recentIds.slice(0, 5).map((id) => api.tool(id).catch(() => null)))
        setRecentTools(recent.filter(Boolean))
      })
      .catch((requestError) => setError(requestError.message))
  }, [])

  const updateProfile = async (event) => {
    event.preventDefault()
    setNotice('')
    setError('')
    setBusy(true)
    try {
      const updated = await api.updateProfile(profile)
      updateUser(updated)
      setNotice('Your profile was updated.')
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  const updatePassword = async (event) => {
    event.preventDefault()
    setNotice('')
    setError('')
    setBusy(true)
    try {
      const result = await api.updatePassword(password)
      setPassword({ currentPassword: '', newPassword: '' })
      setNotice(result.message)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  return <section className="dashboard-page">
    <div className="page-heading">
      <p className="kicker">Your AI Hub</p>
      <h1>Welcome, {user?.fullName || user?.username || 'there'}.</h1>
      <p className="muted">Your saved discoveries and community activity, all in one place.</p>
    </div>
    <div className="dashboard-stats">
      <article><strong>{stats?.toolCount ?? '—'}</strong><span>AI tools available</span></article>
      <article><strong>{saved.length}</strong><span>Saved tools</span></article>
      <article><strong>{submissions.length}</strong><span>My submissions</span></article>
      <article><strong>{submissions.filter((item) => item.status === 'pending').length}</strong><span>Awaiting review</span></article>
    </div>
    <div className="dashboard-columns">
      <section className="surface-panel">
        <p className="eyebrow">Account profile</p>
        <h2>Your information</h2>
        <p><strong>User ID</strong><br /><span className="muted">{user?.id || 'Administrator account'}</span></p>
        <p><strong>Email</strong><br /><span className="muted">{user?.email || 'Not set'}</span></p>
        <p><strong>Member since</strong><br /><span className="muted">{user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</span></p>
        {user?.role !== 'admin' && <form className="form" onSubmit={updateProfile}>
          <label>Full name<input maxLength="100" value={profile.fullName} onChange={(event) => setProfile({ ...profile, fullName: event.target.value })} required /></label>
          <label>Mobile number<input maxLength="30" value={profile.mobile} onChange={(event) => setProfile({ ...profile, mobile: event.target.value })} /></label>
          {notice && <p className="success" role="status">{notice}</p>}
          {error && <p className="error" role="alert">{error}</p>}
          <button className="button button-accent" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
        </form>}
        {user?.role !== 'admin' && <form className="form password-form" onSubmit={updatePassword}>
          <p className="eyebrow">Security settings</p>
          <label>Current password<input type="password" autoComplete="current-password" required value={password.currentPassword} onChange={(event) => setPassword({ ...password, currentPassword: event.target.value })} /></label>
          <label>New password<input type="password" autoComplete="new-password" minLength="8" maxLength="128" required value={password.newPassword} onChange={(event) => setPassword({ ...password, newPassword: event.target.value })} /></label>
          <button className="button button-dark" disabled={busy}>Change password</button>
        </form>}
      </section>
      <section className="surface-panel">
        <div className="section-title"><div><p className="eyebrow">Your library</p><h2>Saved tools</h2></div><Link className="text-link" to="/saved">View all</Link></div>
        {saved.length ? <ul className="simple-list">{saved.slice(0, 5).map((tool) => <li key={tool.id}><Link to={`/tools/${encodeURIComponent(tool.id || tool.name)}`}>{tool.name}</Link><span>{tool.category}</span></li>)}</ul> : <p className="muted">Save tools from the directory and they will appear here.</p>}
        <div className="section-title submission-heading"><div><p className="eyebrow">Recently viewed</p><h2>Pick up where you left off</h2></div></div>
        {recentTools.length ? <ul className="simple-list">{recentTools.map((tool) => <li key={tool.id}><Link to={`/tools/${encodeURIComponent(tool.id)}`}>{tool.name}</Link><span>{tool.category}</span></li>)}</ul> : <p className="muted">Tools you view on this device will appear here.</p>}
        <div className="section-title submission-heading"><div><p className="eyebrow">Community</p><h2>My submissions</h2></div><Link className="text-link" to="/submit">Submit a tool</Link></div>
        {submissions.length ? <ul className="simple-list">{submissions.slice(0, 5).map((submission) => <li key={submission._id}><span>{submission.name}{submission.status === 'pending' && <> · <Link className="text-link" to={`/submit?edit=${submission._id}`}>Edit</Link></>}</span><span className={`status-badge status-${submission.status}`}>{submission.status}</span></li>)}</ul> : <p className="muted">No community submissions yet.</p>}
        <div className="section-title submission-heading"><div><p className="eyebrow">Your activity</p><h2>Reviews & comments</h2></div></div>
        {activity.reviews.length || activity.comments.length ? <ul className="simple-list">
          {activity.reviews.slice(0, 5).map((review) => <li key={`review-${review.id}`}><Link to={`/tools/${encodeURIComponent(review.toolId)}`}>Your {review.rating}-star rating</Link><span>Review</span></li>)}
          {activity.comments.slice(0, 5).map((comment) => <li key={`comment-${comment.id}`}><Link to={`/tools/${encodeURIComponent(comment.toolId)}`}>{comment.text.slice(0, 60)}</Link><span>Comment</span></li>)}
        </ul> : <p className="muted">Your reviews and comments will appear here.</p>}
      </section>
    </div>
  </section>
}
