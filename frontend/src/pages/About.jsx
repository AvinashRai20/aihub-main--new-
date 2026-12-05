import { ArrowRight, Compass, Lightbulb, Users } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function About() {
  return <section className="about-page">
    <p className="kicker">About AI Hub</p>
    <h1>A calmer way to explore AI.</h1>
    <p className="about-lead">AI Hub is a platform where users can discover useful AI tools, explore digital applications, share their own projects, and help build a growing AI community.</p>
    <div className="about-values">
      <article><Compass size={23} /><h2>Our vision</h2><p className="muted">Make it easier for everyone to find technology that genuinely helps them work, learn, and create.</p></article>
      <article><Lightbulb size={23} /><h2>Our mission</h2><p className="muted">Bring practical AI products together in a thoughtful, searchable directory with clear starting points.</p></article>
      <article><Users size={23} /><h2>Our community</h2><p className="muted">Give developers, students, creators, and businesses a place to share products for review and discovery.</p></article>
    </div>
    <section className="about-story">
      <div><p className="eyebrow">Why we built it</p><h2>Less noise. More useful discovery.</h2></div>
      <div><p className="muted">New AI products appear every day. Finding a tool that fits a real task can take longer than using it. AI Hub keeps discovery approachable: browse categories, search the directory, read practical details, and save the tools you want to revisit.</p><p className="muted">Community submissions are reviewed before publication. This helps keep the public catalog useful while giving independent builders a clear path to share their work.</p></div>
    </section>
    <section className="community-callout">
      <div><p className="eyebrow">For developers and makers</p><h2>Have something useful to share?</h2><p className="muted">Submit an AI product for review. Approved tools can become part of the public directory.</p></div>
      <Link to="/submit" className="button button-accent">Submit your tool <ArrowRight size={16} /></Link>
    </section>
  </section>
}
