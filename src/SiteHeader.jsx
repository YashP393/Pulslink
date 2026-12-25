import { useState } from 'react'
import { HeartPulse, Menu, UserRound } from 'lucide-react'

function SiteHeader({ activePage }) {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="topbar">
      <a className="brand" href="/" aria-label="PulseLink home">
        <span className="brand-mark"><HeartPulse size={20} strokeWidth={2.5} /></span>
        <span>pulse<span>link</span></span>
      </a>
      <nav className={menuOpen ? 'main-nav open' : 'main-nav'}>
        <a className={activePage === 'home' ? 'active' : ''} href="/#find">Find a donor</a>
        <a href="/#how">How it works</a>
       
      </nav>
      <div className="top-actions">
        <a className="text-button" href="/donate"><UserRound size={17} /> Become a donor</a>
        <button className="menu-button" aria-label="Open navigation" onClick={() => setMenuOpen(!menuOpen)}><Menu size={20} /></button>
      </div>
    </header>
  )
}

export default SiteHeader
