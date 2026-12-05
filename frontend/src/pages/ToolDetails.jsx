import { ArrowLeft, Bookmark, ExternalLink, Star } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'

export default function ToolDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [tool, setTool] = useState(null)
  const [summary, setSummary] = useState({ average: 0, count: 0, reviews: [] })
  const [comments, setComments] = useState([])
  const [saved, setSaved] = useState(false)
  const [rating, setRating] = useState(0)
  const [commentText, setCommentText] = useState('')
  const [commentSentiment, setCommentSentiment] = useState('general')
  const [editing, setEditing] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([api.tool(id), api.reviews(id), api.comments(id)])
      .then(([toolData, ratingData, commentData]) => {
        if (!active) return
        setTool(toolData)
        setSummary(ratingData)
        setComments(commentData)
        const ownRating = ratingData.reviews.find((review) => review.username === user?.username)
        setRating(ownRating?.rating || 0)
        const recent = JSON.parse(localStorage.getItem('aihub_recent_tools') || '[]')
        localStorage.setItem('aihub_recent_tools', JSON.stringify([toolData.id, ...recent.filter((toolId) => toolId !== toolData.id)].slice(0, 10)))
      })
      .catch((requestError) => { if (active) setError(requestError.message) })
    return () => { active = false }
  }, [id, user?.username])

  useEffect(() => {
    if (!user || user.role === 'admin' || !tool?.id) return
    api.savedTools().then((items) => setSaved(items.some((item) => item.id === tool.id))).catch((requestError) => setError(requestError.message))
  }, [user, tool?.id])

  const toggleSave = async () => {
    if (!user) return navigate('/login')
    try {
      if (saved) await api.removeSavedTool(tool.id)
      else await api.saveTool(tool.id)
      setSaved(!saved)
      setNotice(saved ? 'Removed from your saved tools.' : 'Saved to your collection.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }
  const submitRating = async (value) => {
    if (!user) return navigate('/login')
    try {
      await api.submitRating(tool.id, value)
      setRating(value)
      setSummary(await api.reviews(tool.id))
      setNotice('Your rating has been saved.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }
  const submitComment = async (event) => {
    event.preventDefault()
    if (!user) return navigate('/login')
    setError('')
    try {
      if (editing) {
        const updated = await api.updateComment(editing, commentText, commentSentiment)
        setComments((current) => current.map((item) => item.id === editing ? updated : item))
      } else {
        const created = await api.addComment(tool.id, commentText, commentSentiment)
        setComments((current) => [created, ...current])
      }
      setCommentText('')
      setCommentSentiment('general')
      setEditing(null)
      setNotice('Your comment was saved.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }
  const deleteComment = async (commentId) => {
    try {
      await api.deleteComment(commentId)
      setComments((current) => current.filter((item) => item.id !== commentId))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  if (error && !tool) return <section className="detail"><p className="error">{error}</p><Link to="/">Back to tools</Link></section>
  if (!tool) return <section className="detail">Loading tool…</section>
  const steps = Array.isArray(tool.howToUse) && tool.howToUse.length ? tool.howToUse : ['Open the official website.', 'Create an account or sign in.', 'Enter your question or requirements.', 'Review the generated result.']
  const features = Array.isArray(tool.features) ? tool.features : []

  return <section className="detail tool-detail">
    <Link to="/" className="text-link"><ArrowLeft size={14} /> Back to directory</Link>
    <p className="eyebrow detail-category">{tool.category}</p>
    <h1>{tool.name}</h1>
    <p className="muted detail-description">{tool.fullDescription || tool.desc}</p>
    {tool.img && <img src={tool.img} alt={`${tool.name} logo`} />}
    <div className="detail-actions">
      <a className="button button-accent" href={tool.link} target="_blank" rel="noreferrer">Visit official website <ExternalLink size={16} /></a>
      {user?.role !== 'admin' && <button className={`button button-dark ${saved ? 'is-saved' : ''}`} onClick={toggleSave}><Bookmark size={16} fill={saved ? 'currentColor' : 'none'} />{saved ? 'Saved' : 'Save tool'}</button>}
    </div>
    {notice && <p className="success" role="status">{notice}</p>}
    {error && <p className="error" role="alert">{error}</p>}
    {features.length > 0 && <><h2>Features</h2><ul className="feature-list">{features.map((feature, index) => <li key={`${feature}-${index}`}>{feature}</li>)}</ul></>}
    <h2>How to use it</h2>
    <ol className="steps">{steps.map((step, index) => <li key={index}>{typeof step === 'string' ? step : step.text || step.title}</li>)}</ol>

    <section className="feedback-panel">
      <p className="eyebrow">Community feedback</p>
      <h2>Ratings & reviews</h2>
      <p className="rating-summary"><strong>{summary.count ? Number(summary.average).toFixed(1) : '—'}</strong> {summary.count ? `out of 5 · ${summary.count} ${summary.count === 1 ? 'rating' : 'ratings'}` : 'No ratings yet'}</p>
      <div className="star-picker" aria-label="Rate this tool">
        {[1, 2, 3, 4, 5].map((value) => <button key={value} onClick={() => submitRating(value)} disabled={!user || user.role === 'admin'} aria-label={`Rate ${value} out of 5`} title={user ? `Rate ${value} out of 5` : 'Sign in to rate'}><Star size={23} fill={value <= rating ? 'currentColor' : 'none'} /></button>)}
      </div>
      {!user && <p className="muted"><Link className="text-link" to="/login">Sign in</Link> to rate and comment.</p>}
      <div className="review-list">{summary.reviews.map((review) => <p key={`${review.username}-${review.updatedAt}`}><strong>{review.username}</strong><span>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span></p>)}</div>
    </section>

    <section className="feedback-panel">
      <p className="eyebrow">Discussion</p>
      <h2>Comments</h2>
      {user && user.role !== 'admin' && <form className="form comment-form" onSubmit={submitComment}>
        <label>Feedback type<select value={commentSentiment} onChange={(event) => setCommentSentiment(event.target.value)}><option value="general">General</option><option value="positive">Positive feedback</option><option value="negative">Needs improvement</option></select></label>
        <label>{editing ? 'Edit your comment' : 'Share your thoughts'}<textarea maxLength="2000" required value={commentText} onChange={(event) => setCommentText(event.target.value)} /></label>
        <div className="inline-actions"><button className="button button-accent">{editing ? 'Update comment' : 'Post comment'}</button>{editing && <button type="button" className="button button-dark" onClick={() => { setEditing(null); setCommentText(''); setCommentSentiment('general') }}>Cancel</button>}</div>
      </form>}
      <div className="comment-list">{comments.length ? comments.map((comment) => <article key={comment.id}>
        <div className="section-title"><strong>{comment.username}</strong><time>{new Date(comment.createdAt).toLocaleDateString()}</time></div>
        {comment.sentiment && comment.sentiment !== 'general' && <span className={`feedback-type ${comment.sentiment}`}>{comment.sentiment === 'positive' ? 'Positive feedback' : 'Needs improvement'}</span>}
        <p>{comment.text}</p>
        {(user?.role === 'admin' || user?.id === comment.userId) && <div className="inline-actions">
          {user?.id === comment.userId && <button className="text-link" onClick={() => { setEditing(comment.id); setCommentText(comment.text); setCommentSentiment(comment.sentiment || 'general') }}>Edit</button>}
          <button className="text-link danger-link" onClick={() => deleteComment(comment.id)}>Delete</button>
        </div>}
      </article>) : <p className="muted">No comments yet. Start the conversation.</p>}</div>
    </section>
  </section>
}
