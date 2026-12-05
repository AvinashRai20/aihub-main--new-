import { useEffect, useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import ToolCard from '../components/ToolCard'
import { api } from '../services/api'

export default function SavedTools() {
  const [tools, setTools] = useState([])
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [error, setError] = useState('')
  useEffect(() => {
    api.savedTools().then(setTools).catch((requestError) => setError(requestError.message))
  }, [])
  const categories = useMemo(() => [...new Set(tools.map((tool) => tool.category).filter(Boolean))], [tools])
  const filtered = useMemo(() => tools.filter((tool) => (category === 'all' || tool.category === category) && `${tool.name} ${tool.category} ${tool.desc}`.toLowerCase().includes(search.toLowerCase())), [tools, search, category])
  const remove = async (tool) => {
    try {
      await api.removeSavedTool(tool.id || tool.name)
      setTools((current) => current.filter((savedTool) => savedTool.id !== tool.id))
    } catch (requestError) {
      setError(requestError.message)
    }
  }
  return <section className="directory-page">
    <p className="kicker">Your collection</p>
    <h1>Saved tools.</h1>
    <p className="muted">A private list of tools you want to come back to.</p>
    <label className="search saved-search"><Search size={19} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your saved tools…" aria-label="Search saved tools" /></label>
    <label className="saved-category">Filter by category<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">All categories</option>{categories.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
    {error && <p className="error" role="alert">{error}</p>}
    {filtered.length ? <div className="tool-grid">{filtered.map((tool) => <ToolCard key={tool.id} tool={tool} saved onToggleSave={() => remove(tool)} />)}</div> : <p className="empty-state">{tools.length ? 'No saved tools match your search.' : 'You have not saved any tools yet.'}</p>}
  </section>
}
