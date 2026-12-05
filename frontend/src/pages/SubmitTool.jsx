import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../services/api'

const initialForm = {
  name: '', category: '', desc: '', fullDescription: '', img: '', link: '',
  features: '', howToUse: '', developerName: '', developerEmail: ''
}

export default function SubmitTool() {
  const [searchParams] = useSearchParams()
  const editId = searchParams.get('edit')
  const [form, setForm] = useState(initialForm)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!editId) return
    api.submissions().then((items) => {
      const submission = items.find((item) => item._id === editId)
      if (!submission || submission.status !== 'pending') {
        setError('Only your pending submissions can be edited.')
        return
      }
      setForm({
        name: submission.name, category: submission.category, desc: submission.desc,
        fullDescription: submission.fullDescription || '', img: submission.img || '',
        link: submission.link, features: (submission.features || []).join('\n'),
        howToUse: (submission.howToUse || []).join('\n'),
        developerName: submission.developerName || '', developerEmail: submission.developerEmail || ''
      })
    }).catch((requestError) => setError(requestError.message))
  }, [editId])
  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value })
  const submit = async (event) => {
    event.preventDefault()
    setNotice('')
    setError('')
    setBusy(true)
    const body = {
      ...form,
      features: form.features.split('\n').map((item) => item.trim()).filter(Boolean),
      howToUse: form.howToUse.split('\n').map((item) => item.trim()).filter(Boolean)
    }
    try {
      const result = editId ? await api.updateSubmission(editId, body) : await api.createSubmission(body)
      setNotice(editId ? 'Your pending submission was updated.' : result.message)
      if (!editId) setForm(initialForm)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setBusy(false)
    }
  }
  return <section className="form-page">
    <p className="kicker">Build the community</p>
    <h1>Submit an AI tool.</h1>
    <p className="muted">Every submission is reviewed by our team before it appears in the public directory.</p>
    <form className="form submission-form" onSubmit={submit}>
      <label>Tool name<input name="name" maxLength="100" required value={form.name} onChange={change} /></label>
      <label>Category<input name="category" maxLength="60" required value={form.category} onChange={change} placeholder="For example: Writing, Image, Coding" /></label>
      <label>Short description<textarea name="desc" maxLength="500" required value={form.desc} onChange={change} /></label>
      <label>Full description<textarea name="fullDescription" maxLength="5000" value={form.fullDescription} onChange={change} /></label>
      <label>Tool logo / image URL<input name="img" type="url" value={form.img} onChange={change} /></label>
      <label>Official website URL<input name="link" type="url" required value={form.link} onChange={change} /></label>
      <label>Features <span className="muted">(one per line)</span><textarea name="features" value={form.features} onChange={change} /></label>
      <label>How to use <span className="muted">(one step per line)</span><textarea name="howToUse" value={form.howToUse} onChange={change} /></label>
      <label>Developer name<input name="developerName" maxLength="100" value={form.developerName} onChange={change} /></label>
      <label>Developer email<input name="developerEmail" type="email" maxLength="254" value={form.developerEmail} onChange={change} /></label>
      {notice && <p className="success" role="status">{notice} Track its status in your <Link to="/dashboard">dashboard</Link>.</p>}
      {error && <p className="error" role="alert">{error}</p>}
      <button className="button button-accent" disabled={busy}>{busy ? 'Saving…' : editId ? 'Update submission' : 'Send for review'}</button>
    </form>
  </section>
}
