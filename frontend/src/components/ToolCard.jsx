import { ArrowUpRight, ExternalLink, Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
export default function ToolCard({ tool }) {
  return <article className="tool-card"><div className="tool-image-wrap"><img src={tool.img} alt={`${tool.name} logo`} /><span>{tool.tag || tool.category}</span></div><div className="tool-card-body"><p className="eyebrow">{tool.category}</p><h3>{tool.name}</h3><p className="muted">{tool.desc}</p><div className="card-actions"><Link className="button button-dark" to={`/tools/${encodeURIComponent(tool._id || tool.name)}`}>Details <ArrowUpRight size={15} /></Link><a className="button button-accent" href={tool.link} target="_blank" rel="noreferrer">Visit <ExternalLink size={14} /></a></div></div><button className="heart" title="Like tool"><Heart size={17} /></button></article>
}
