import { ArrowUpRight, Bookmark, ExternalLink, Star } from 'lucide-react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'

export default function ToolCard({ tool, saved = false, onToggleSave }) {
  const toolId = tool.id || tool._id || tool.name
  return <motion.article className="tool-card" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} whileHover={{ scale: 1.015 }} transition={{ duration: 0.18 }}>
    <div className="tool-image-wrap">
      {tool.img && <img src={tool.img} alt={`${tool.name} logo`} loading="lazy" />}
      <span>{tool.tag || tool.category}</span>
    </div>
    <div className="tool-card-body">
      <p className="eyebrow">{tool.category}</p>
      <h3>{tool.name}</h3>
      <p className="muted">{tool.desc}</p>
      <p className="tool-rating">{tool.ratingCount ? <><Star size={15} fill="currentColor" /> {Number(tool.ratingAverage).toFixed(1)} <span>({tool.ratingCount})</span></> : <span>Not rated yet</span>}</p>
      <div className="card-actions">
        <Link className="button button-dark" to={`/tools/${encodeURIComponent(toolId)}`}>Details <ArrowUpRight size={15} /></Link>
        <a className="button button-accent" href={tool.link} target="_blank" rel="noreferrer">Visit <ExternalLink size={14} /></a>
      </div>
    </div>
    {onToggleSave && <button className={`heart ${saved ? 'saved' : ''}`} onClick={() => onToggleSave(tool)} title={saved ? 'Remove from saved tools' : 'Save tool'} aria-label={saved ? `Remove ${tool.name} from saved tools` : `Save ${tool.name}`}>
      <Bookmark size={17} fill={saved ? 'currentColor' : 'none'} />
    </button>}
  </motion.article>
}
