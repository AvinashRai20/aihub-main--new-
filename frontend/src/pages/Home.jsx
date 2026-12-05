import { ArrowDown, ArrowRight, Search, ShieldCheck, Sparkles } from 'lucide-react'
import { motion } from 'framer-motion'
import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import ToolCard from '../components/ToolCard'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'

const pageSize = 24

export default function Home() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [tools, setTools] = useState([])
  const [categories, setCategories] = useState([])
  const [stats, setStats] = useState(null)
  const [savedIds, setSavedIds] = useState(() => new Set())
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.categories().then(setCategories).catch((requestError) => setError(requestError.message))
    api.stats().then(setStats).catch((requestError) => setError(requestError.message))
  }, [])

  useEffect(() => {
    if (!user || user.role === 'admin') {
      setSavedIds(new Set())
      return
    }
    api.savedTools()
      .then((savedTools) => setSavedIds(new Set(savedTools.map((tool) => tool.id))))
      .catch((requestError) => setError(requestError.message))
  }, [user])

  useEffect(() => {
    let active = true
    const timer = setTimeout(() => {
      setLoading(true)
      setError('')
      const params = new URLSearchParams({ page: String(page), limit: String(pageSize) })
      if (search.trim()) params.set('search', search.trim())
      if (category !== 'all') params.set('category', category)
      api.tools(`?${params}`)
        .then((result) => { if (active) setTools(result) })
        .catch((requestError) => { if (active) { setTools([]); setError(requestError.message) } })
        .finally(() => { if (active) setLoading(false) })
    }, search ? 250 : 0)
    return () => { active = false; clearTimeout(timer) }
  }, [search, category, page])

  const featured = useMemo(() => tools.slice(0, 3), [tools])
  const updateCategory = (value) => { setCategory(value); setPage(1) }
  const toggleSaved = async (tool) => {
    if (!user) return navigate('/login')
    const id = tool.id || tool._id || tool.name
    try {
      if (savedIds.has(tool.id)) {
        await api.removeSavedTool(id)
        setSavedIds((current) => new Set([...current].filter((savedId) => savedId !== tool.id)))
      } else {
        await api.saveTool(id)
        setSavedIds((current) => new Set([...current, tool.id]))
      }
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  return <>
    <motion.section className="hero hero-home" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
      <p className="kicker"><Sparkles size={14} /> A thoughtful directory for curious minds</p>
      <h1>Discover the World of AI <em>in One Place.</em></h1>
      <p>Explore, discover, save, and share the best AI tools, applications, and digital platforms — all in one powerful hub.</p>
      <div className="hero-actions">
        <a className="button button-accent" href="#directory">Explore AI tools <ArrowDown size={16} /></a>
        <Link className="button button-dark" to={user ? '/dashboard' : '/register'}>{user ? 'Go to dashboard' : 'Get started'} <ArrowRight size={16} /></Link>
        <Link className="text-link" to={user ? '/submit' : '/register'}>Submit your tool</Link>
      </div>
      <div className="hero-orbit" aria-hidden="true"><span>AI</span><i /><i /><i /></div>
    </motion.section>

    <div className="stats">
      <div><strong>{stats?.toolCount ?? '—'}</strong><span>Tools indexed</span></div>
      <div><strong>{stats?.categoryCount ?? '—'}</strong><span>Categories</span></div>
      <div><strong>Open</strong><span>Discovery, always</span></div>
    </div>

    <section className="intro-grid">
      <div><p className="eyebrow">What is AI Hub?</p><h2>One clear place to find your next useful tool.</h2></div>
      <div><p className="muted">AI Hub helps students, creators, teams, and businesses explore practical AI products without the noise. Search the real directory, compare categories, and learn how to get started.</p><p className="muted">Our mission is to make useful technology easier to discover—and give developers a thoughtful way to share what they build.</p></div>
    </section>

    <section className="benefit-grid" aria-label="Why use AI Hub">
      <article><span>01</span><h3>Explore with purpose</h3><p className="muted">Search a focused directory by name, category, or what a tool helps you do.</p></article>
      <article><span>02</span><h3>Keep your discoveries</h3><p className="muted">Sign in to save tools privately and return to them whenever you need.</p></article>
      <article><span>03</span><h3>Build together</h3><p className="muted">Submit tools for review and help the community find new useful products.</p></article>
    </section>

    {featured.length > 0 && <section className="featured-section">
      <div className="section-title"><div><p className="eyebrow">From the directory</p><h2>Tools worth exploring.</h2></div><a className="text-link" href="#directory">Browse all tools <ArrowRight size={15} /></a></div>
      <div className="tool-grid">{featured.map((tool) => <ToolCard key={tool.id} tool={tool} saved={savedIds.has(tool.id)} onToggleSave={toggleSaved} />)}</div>
    </section>}

    <section className="category-section">
      <div><p className="eyebrow">Find your starting point</p><h2>Explore by category.</h2></div>
      <div className="category-chips">{categories.slice(0, 8).map((item) => <button key={item} className="filter" onClick={() => { updateCategory(item); document.getElementById('directory')?.scrollIntoView({ behavior: 'smooth' }) }}>{item}</button>)}</div>
    </section>

    <section className="how-section">
      <p className="eyebrow">Simple by design</p><h2>From idea to tool in a few steps.</h2>
      <div className="how-grid"><article><span>01</span><h3>Search</h3><p className="muted">Find tools by name, category, or keywords.</p></article><article><span>02</span><h3>Explore</h3><p className="muted">Review details, features, and getting-started steps.</p></article><article><span>03</span><h3>Save or share</h3><p className="muted">Bookmark useful finds or submit a tool for community review.</p></article></div>
    </section>

    <section id="directory" className="directory-section">
      <div className="section-title"><div><p className="eyebrow">The directory</p><h2>Find the right tool.</h2></div><p className="muted">Browse real AI tools from the connected directory.</p></div>
      <form className="search" onSubmit={(event) => { event.preventDefault(); setPage(1) }}>
        <Search size={19} /><input list="tool-search-suggestions" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1) }} placeholder="Search tools, categories, or keywords…" aria-label="Search AI tools" />
        <datalist id="tool-search-suggestions">{[...new Set([...tools.map((tool) => tool.name), ...categories])].map((suggestion) => <option key={suggestion} value={suggestion} />)}</datalist>
        <button className="button button-accent" type="submit">Search</button>
      </form>
      <div className="filters"><button className={`filter ${category === 'all' ? 'active' : ''}`} onClick={() => updateCategory('all')}>All tools</button>{categories.map((item) => <button key={item} className={`filter ${category === item ? 'active' : ''}`} onClick={() => updateCategory(item)}>{item}</button>)}</div>
      {error && <p className="error" role="alert">{error}</p>}
      {loading ? <p className="muted">Loading the directory…</p> : tools.length ? <div className="tool-grid">{tools.map((tool) => <ToolCard key={tool.id} tool={tool} saved={savedIds.has(tool.id)} onToggleSave={toggleSaved} />)}</div> : <p className="empty-state">No matching tools were found. Try a different search or category.</p>}
      {(page > 1 || tools.length === pageSize) && <div className="pagination"><button className="button button-dark" disabled={page === 1 || loading} onClick={() => setPage((current) => current - 1)}>Previous</button><span>Page {page}</span><button className="button button-dark" disabled={tools.length < pageSize || loading} onClick={() => setPage((current) => current + 1)}>Next</button></div>}
    </section>

    <section className="community-callout">
      <div><ShieldCheck size={23} /><p className="eyebrow">A reviewed community</p><h2>Built by people who find and make useful tools.</h2><p className="muted">Suggest a product for review. Approved submissions are added to the shared directory.</p></div>
      <Link className="button button-accent" to={user ? '/submit' : '/register'}>Submit your AI tool <ArrowRight size={16} /></Link>
    </section>
  </>
}
