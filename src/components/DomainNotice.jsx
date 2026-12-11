// src/components/DomainNotice.jsx
//
// The site has a home of its own now, www.acsolutiondesigns.com: anyone on
// the copy GitHub serves (a-cccc.github.io/portfolio) is told so, on their
// first two visits there, with a way across to the same page on it. Never
// on the domain itself, nor on a computer running the site locally.
import { useEffect, useState } from 'react'
import { Globe } from 'lucide-react'

const HOME = 'https://www.acsolutiondesigns.com'
const COUNT_KEY = 'domain-told'          // visits on which it has been shown
const VISIT_KEY = 'domain-told-visit'    // (this visit counted already)
const TIMES = 2

const due = (() => {
  if (typeof window === 'undefined' || !window.location.hostname.endsWith('github.io')) return false
  try {
    let n = Number(localStorage.getItem(COUNT_KEY)) || 0
    if (!sessionStorage.getItem(VISIT_KEY)) {
      if (n >= TIMES) return false
      n += 1
      localStorage.setItem(COUNT_KEY, String(n))
      sessionStorage.setItem(VISIT_KEY, '1')
    }
    return sessionStorage.getItem(VISIT_KEY) === '1'
  } catch { return false }
})()

// the page this is, on the domain (without the folder GitHub serves it from)
const there = () => {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '')
  const { pathname, search, hash } = window.location
  const path = base && pathname.startsWith(base) ? pathname.slice(base.length) || '/' : pathname
  return `${HOME}${path}${search}${hash}`
}

export default function DomainNotice() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!due) return undefined
    const timer = setTimeout(() => setOpen(true), 1200)
    return () => clearTimeout(timer)
  }, [])
  if (!open) return null
  // (put away for the rest of this visit)
  const close = () => { setOpen(false); try { sessionStorage.setItem(VISIT_KEY, 'closed') } catch { /* shown again on a reload */ } }
  return (
    <div className="glass glass-vivid nav-glass domain-notice" role="dialog" aria-label="This site has moved">
      <p className="domain-notice-words">
        <Globe size={18} strokeWidth={2} aria-hidden="true" />
        <span>This site has a new home at <b>www.acsolutiondesigns.com</b></span>
      </p>
      <div className="domain-notice-choices">
        <a className="domain-notice-go" href={there()} onClick={close}>Take me there</a>
        <button type="button" className="domain-notice-stay" onClick={close}>Stay here</button>
      </div>
    </div>
  )
}
