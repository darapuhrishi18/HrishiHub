import { useEffect, useState } from 'react'
import { BookOpen, Search, ShieldCheck, ArrowUpRight, FileText, GraduationCap, Menu, X, LockKeyhole, UploadCloud, Check, XCircle, Clock3, Download, Sparkles, LibraryBig, Users, ChevronRight } from 'lucide-react'

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000'
const subjects = [
  { name: 'Engineering', detail: 'BTech • MTech • Question banks', icon: '⌘', tone: 'lavender' },
  { name: 'Nursing', detail: 'BSc Nursing • Applied subjects', icon: '✚', tone: 'mint' },
  { name: 'Computer Science', detail: 'AI/ML • Programming • DAA', icon: '⌁', tone: 'peach' },
  { name: 'Exam Prep', detail: 'Previous papers • Quick revision', icon: '✳', tone: 'blue' },
]

export default function App() {
  const [tab, setTab] = useState('home')
  const [mobile, setMobile] = useState(false)
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [requestForm, setRequestForm] = useState({ name: '', email: '', reason: '' })
  const [email, setEmail] = useState('')
  const [notes, setNotes] = useState([])
  const [accessStatus, setAccessStatus] = useState('')
  const [adminKey, setAdminKey] = useState('')
  const [requests, setRequests] = useState([])
  const [upload, setUpload] = useState({ title: '', subject: '', file: null })
  const [search, setSearch] = useState('')

  const message = (text) => { setNotice(text); window.setTimeout(() => setNotice(''), 4500) }
  const call = async (path, options = {}) => {
    const res = await fetch(`${API}${path}`, options)
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || 'Something went wrong.')
    return data
  }

  const submitRequest = async (e) => {
    e.preventDefault(); setBusy(true)
    try {
      const data = await call('/api/requests', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(requestForm) })
      message(data.message); setRequestForm({ name: '', email: '', reason: '' })
    } catch (err) { message(err.message) } finally { setBusy(false) }
  }

  const checkNotes = async (e) => {
    e?.preventDefault(); setBusy(true); setNotes([]); setAccessStatus('')
    try {
      const status = await call(`/api/access?email=${encodeURIComponent(email)}`)
      setAccessStatus(status.status)
      if (status.status === 'approved') setNotes(await call(`/api/notes?email=${encodeURIComponent(email)}`))
      else message(status.status === 'pending' ? 'Your request is still waiting for approval.' : status.status === 'rejected' ? 'Your request was not approved.' : 'No access request found for this email.')
    } catch (err) { message(err.message) } finally { setBusy(false) }
  }

  const loadRequests = async () => {
    try { setRequests(await call('/api/admin/requests', { headers: { 'X-Admin-Key': adminKey } })) }
    catch (err) { message(err.message) }
  }
  const updateRequest = async (id, status) => {
    try {
      await call(`/api/admin/requests/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json', 'X-Admin-Key': adminKey }, body: JSON.stringify({ status }) })
      message(`Request ${status}.`); loadRequests()
    } catch (err) { message(err.message) }
  }
  const uploadNote = async (e) => {
    e.preventDefault()
    if (!upload.file) return message('Choose a PDF file first.')
    const body = new FormData(); body.append('title', upload.title); body.append('subject', upload.subject); body.append('file', upload.file)
    try {
      await call('/api/admin/notes', { method: 'POST', headers: { 'X-Admin-Key': adminKey }, body })
      message('Note uploaded successfully.'); setUpload({ title: '', subject: '', file: null }); e.target.reset()
    } catch (err) { message(err.message) }
  }
  const download = (id) => window.open(`${API}/api/notes/${id}/download?email=${encodeURIComponent(email)}`, '_blank')

  const nav = (next) => { setTab(next); setMobile(false); setNotice(''); window.scrollTo({ top: 0, behavior: 'smooth' }) }

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#" onClick={(e) => { e.preventDefault(); nav('home') }}>
        <span className="brand-mark"><BookOpen size={21}/></span><span>Hrishi<span className="brand-accent">Hub</span><small>LEARN. SHARE. GROW.</small></span>
      </a>
      <nav className={mobile ? 'nav-links open' : 'nav-links'}>
        <button className={tab === 'home' ? 'nav-active' : ''} onClick={() => nav('home')}>Home</button>
        <button className={tab === 'library' ? 'nav-active' : ''} onClick={() => nav('library')}>Notes library</button>
        <button className={tab === 'request' ? 'nav-active' : ''} onClick={() => nav('request')}>Request access</button>
        <button className={tab === 'admin' ? 'nav-active' : ''} onClick={() => nav('admin')}>Admin</button>
      </nav>
      <button className="header-cta" onClick={() => nav('request')}>Get access <ArrowUpRight size={16}/></button>
      <button className="menu-btn" onClick={() => setMobile(!mobile)} aria-label="Toggle menu">{mobile ? <X/> : <Menu/>}</button>
    </header>

    {notice && <div className="toast" role="status">{notice}<button onClick={() => setNotice('')}><X size={15}/></button></div>}

    {tab === 'home' && <main>
      <section className="hero">
        <div className="hero-glow glow-one"></div><div className="hero-glow glow-two"></div>
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot"></span> YOUR STUDY SPACE, REIMAGINED</div>
          <h1>Good notes.<br/><span>Better futures.</span></h1>
          <p className="hero-description">A focused space for sharing study materials, finding the right resources, and making every study session count.</p>
          <div className="hero-actions"><button className="btn-primary" onClick={() => nav('library')}>Explore notes <ArrowUpRight size={17}/></button><button className="btn-ghost" onClick={() => nav('request')}>Request access <ChevronRight size={17}/></button></div>
          <div className="hero-proof"><div className="avatar-stack"><i>H</i><i>✦</i><i>+</i></div><span><b>A better way to study</b><br/>Organised resources. One hub.</span></div>
        </div>
        <div className="hero-visual">
          <div className="orbit orbit-a"></div><div className="orbit orbit-b"></div>
          <div className="floating-card card-top"><span className="mini-icon violet"><FileText size={17}/></span><span><b>Study materials</b><small>All in one place</small></span><span className="status-pill">READY</span></div>
          <div className="book-art"><div className="book-shadow"></div><div className="book-cover"><div className="cover-symbol"><BookOpen size={45}/></div><span>THE<br/><b>KNOWLEDGE</b><br/>COLLECTION</span><div className="cover-lines"></div><small>HRISHIHUB · VOL. 01</small></div><div className="book-pages"></div></div>
          <div className="floating-card card-bottom"><span className="mini-icon green"><ShieldCheck size={18}/></span><span><b>Access, your way</b><small>Owner-approved resources</small></span><span className="check-bubble"><Check size={13}/></span></div>
          <div className="sparkle s1">✳</div><div className="sparkle s2">✦</div><div className="sparkle s3">✧</div>
        </div>
        <div className="hero-bottom-label"><span>01 /</span> A LITTLE MORE CLARITY IN YOUR LEARNING JOURNEY</div>
      </section>

      <section className="stats-row">
        <div><b><LibraryBig/> Curated library</b><span>Resources organised by subject</span></div>
        <div><b><ShieldCheck/> Permission-first</b><span>You stay in control of access</span></div>
        <div><b><GraduationCap/> Student-focused</b><span>Built to make studying simpler</span></div>
      </section>

      <section className="section categories-section">
        <div className="section-heading"><div><div className="eyebrow muted">FIND YOUR SUBJECT</div><h2>One hub. Many <em>possibilities.</em></h2></div><button className="text-link" onClick={() => nav('library')}>View library <ArrowUpRight size={16}/></button></div>
        <div className="category-grid">{subjects.map((s) => <button className="category-card" key={s.name} onClick={() => nav('library')}><span className={`category-icon ${s.tone}`}>{s.icon}</span><span className="category-name">{s.name}</span><span className="category-detail">{s.detail}</span><ArrowUpRight className="category-arrow" size={18}/></button>)}</div>
      </section>
      <section className="access-banner"><div className="banner-icon"><LockKeyhole size={23}/></div><div><div className="eyebrow">A SIMPLE, SECURE PROCESS</div><h2>Good resources should be shared <em>thoughtfully.</em></h2><p>Send an access request. Once it is approved, your notes are ready to explore.</p></div><button className="btn-light" onClick={() => nav('request')}>Request access <ArrowUpRight size={17}/></button></section>
    </main>}

    {tab === 'library' && <main className="page-wrap">
      <div className="page-intro"><div className="eyebrow muted">THE COLLECTION</div><h1>Notes <em>library.</em></h1><p>Find your study material. Access is granted by the HrishiHub admin.</p></div>
      <div className="library-panel">
        <div className="panel-title"><div><h2>Access your notes</h2><p>Enter the email address you used when requesting access.</p></div><span className="lock-label"><LockKeyhole size={14}/> APPROVAL REQUIRED</span></div>
        <form className="inline-form" onSubmit={checkNotes}><input type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required/><button className="btn-primary" disabled={busy}>{busy ? 'Checking...' : 'Check access'} <ArrowUpRight size={16}/></button></form>
        {accessStatus === 'approved' && <div className="success-line"><Check size={16}/> Your access is approved.</div>}
        {notes.length > 0 && <div className="notes-list">{notes.map(n => <div className="note-row" key={n.id}><span className="pdf-icon"><FileText/></span><span className="note-meta"><b>{n.title}</b><small>{n.subject} · {n.original_name}</small></span><button className="download-btn" onClick={() => download(n.id)}>Download <Download size={15}/></button></div>)}</div>}
        {accessStatus === 'approved' && notes.length === 0 && <div className="empty-state">You're approved! No notes have been uploaded yet.</div>}
      </div>
      <div className="library-help"><ShieldCheck/><span><b>Your access is protected.</b> Notes are only listed for approved email addresses.</span></div>
    </main>}

    {tab === 'request' && <main className="page-wrap request-layout">
      <div className="request-side"><div className="eyebrow muted">JOIN THE HUB</div><h1>Get access to<br/><em>good things.</em></h1><p>Tell us a little about yourself and what you're looking for. The admin will review your request.</p><div className="request-perk"><span><ShieldCheck/></span><div><b>Owner-approved access</b><small>Your request is reviewed before notes are shared.</small></div></div><div className="request-perk"><span><BookOpen/></span><div><b>Organised study material</b><small>Find resources by subject and topic.</small></div></div></div>
      <form className="form-card" onSubmit={submitRequest}><div className="form-card-head"><span className="form-icon"><Users/></span><div><h2>Request access</h2><p>All fields are required.</p></div></div>
        <label>Full name<input value={requestForm.name} onChange={e => setRequestForm({...requestForm, name:e.target.value})} placeholder="Your name" required/></label>
        <label>Email address<input type="email" value={requestForm.email} onChange={e => setRequestForm({...requestForm, email:e.target.value})} placeholder="you@example.com" required/></label>
        <label>Why do you need access?<textarea value={requestForm.reason} onChange={e => setRequestForm({...requestForm, reason:e.target.value})} placeholder="Tell us which subjects or notes you're interested in..." rows="4" required/></label>
        <button className="btn-primary full-btn" disabled={busy}>{busy ? 'Submitting...' : 'Send request'} <ArrowUpRight size={17}/></button><small className="privacy-note"><LockKeyhole size={12}/> Your details are used only to manage your access request.</small>
      </form>
    </main>}

    {tab === 'admin' && <main className="page-wrap admin-wrap">
      <div className="page-intro"><div className="eyebrow muted">OWNER CONTROL CENTRE</div><h1>Admin <em>dashboard.</em></h1><p>Manage access requests and publish new study materials.</p></div>
      <div className="admin-key-card"><label>Admin key<input type="password" value={adminKey} onChange={e => setAdminKey(e.target.value)} placeholder="Enter the ADMIN_KEY from backend/.env"/></label><button className="btn-primary" onClick={loadRequests}>Load requests <ArrowUpRight size={16}/></button></div>
      <div className="admin-grid">
        <section className="admin-card"><div className="admin-card-heading"><div><h2>Access requests</h2><p>Review students who want to join.</p></div><span className="count-badge">{requests.length}</span></div>
          {requests.length === 0 ? <div className="empty-state">Enter your admin key and load requests.</div> : requests.map(r => <div className="request-row" key={r.id}><div className="request-person"><b>{r.name}</b><small>{r.email}</small><p>{r.reason}</p></div><div className="request-actions"><span className={`status status-${r.status}`}>{r.status}</span>{r.status !== 'approved' && <button title="Approve" className="icon-action approve" onClick={() => updateRequest(r.id, 'approved')}><Check size={16}/></button>}{r.status !== 'rejected' && <button title="Reject" className="icon-action reject" onClick={() => updateRequest(r.id, 'rejected')}><XCircle size={16}/></button>}</div></div>)}
        </section>
        <section className="admin-card"><div className="admin-card-heading"><div><h2>Upload notes</h2><p>Share a PDF with approved students.</p></div><UploadCloud className="heading-icon"/></div>
          <form className="upload-form" onSubmit={uploadNote}><label>Note title<input value={upload.title} onChange={e => setUpload({...upload, title:e.target.value})} placeholder="e.g. Unit 1 — Introduction" required/></label><label>Subject<input value={upload.subject} onChange={e => setUpload({...upload, subject:e.target.value})} placeholder="e.g. Machine Learning" required/></label><label className="file-label">PDF file<input type="file" accept="application/pdf,.pdf" onChange={e => setUpload({...upload, file:e.target.files?.[0] || null})} required/><small>{upload.file ? upload.file.name : 'PDF only · Maximum 20 MB'}</small></label><button className="btn-primary full-btn">Upload PDF <UploadCloud size={16}/></button></form>
        </section>
      </div>
      <p className="admin-warning"><ShieldCheck size={15}/> Keep your admin key private. This starter uses a simple shared key; upgrade authentication before public launch.</p>
    </main>}

    <footer className="footer"><div className="footer-brand"><span className="brand-mark"><BookOpen size={18}/></span><b>Hrishi<span className="brand-accent">Hub</span></b></div><span>Learn. Share. Grow.</span><span>© {new Date().getFullYear()} HrishiHub. Made for curious minds.</span></footer>
  </div>
}
