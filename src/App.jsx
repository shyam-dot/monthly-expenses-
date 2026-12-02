import {useEffect,useState} from 'react'
import {onAuthStateChanged,GoogleAuthProvider,signInWithPopup,signOut} from 'firebase/auth'
import {doc,setDoc} from 'firebase/firestore'
import {auth,db} from './firebase'
import {useCol,useSettings,inr,today,ymOf,sum,shift,label} from './data'
import Spend from './Spend'
import {Income,Savings,Reports,CatPie} from './More'

const TABS = [['home','Home'],['spend','Daily'],['income','Income'],['plan','Saved'],['stats','Stats']]

function Auth(){
  const [err,setErr] = useState('')
  const go = async () => {
    setErr('')
    try{ await signInWithPopup(auth,new GoogleAuthProvider()) }
    catch(x){ if(!['auth/popup-closed-by-user','auth/cancelled-popup-request'].includes(x.code)) setErr('Google sign-in failed. Allow pop-ups for this site and try again.') }
  }
  return <main className="auth">
    <h1>Where did my money go?</h1>
    <p>Log every day’s spending. Watch the month add up. Stop guessing.</p>
    <button className="btn" onClick={go}>Continue with Google</button>
    {err && <p className="err" role="alert">{err}</p>}
  </main>
}

function Home({exp,inc,st,ym}){
  const m = exp.filter(e => ymOf(e.date) === ym), spent = sum(m), earned = sum(inc.filter(i => ymOf(i.date) === ym)), bal = earned - spent
  const used = st.budget ? spent / st.budget : 0
  return <>
    {used >= 1 && <p className="alert bad" role="alert">Over budget by {inr(spent - st.budget)}. Time to chill on spending.</p>}
    {used >= 0.8 && used < 1 && <p className="alert warn" role="status">{Math.round(used * 100)}% of your budget is gone. {inr(st.budget - spent)} left.</p>}
    <section className="lead">
      <p>Left in your pocket</p>
      <strong className="fig">{inr(bal)}</strong>
      {st.budget > 0 && <div className="ruler" role="img" aria-label={`${Math.round(used * 100)}% of budget used`}><i style={{width:Math.min(100,used * 100) + '%'}}/></div>}
    </section>
    <dl className="ledger">
      <div><dt>Money in</dt><dd>{inr(earned)}</dd></div>
      <div><dt>Spent</dt><dd>{inr(spent)}</dd></div>
      <div><dt>Spent today</dt><dd>{inr(sum(exp.filter(e => e.date === today())))}</dd></div>
      {st.budget > 0 && <div><dt>Budget left</dt><dd>{inr(st.budget - spent)}</dd></div>}
    </dl>
    <section className="card"><h2>Where it went</h2><CatPie items={m}/></section>
  </>
}

function Shell({user}){
  const uid = user.uid, first = (user.displayName || 'there').split(' ')[0]
  const [tab,setTab] = useState('home'), [ym,setYm] = useState(import.meta.env.VITE_START_YM || today().slice(0,7))
  const [theme,setTheme] = useState(() => { try{ return localStorage.getItem('theme') }catch{ return null } })
  const exp = useCol(uid,'expenses'), inc = useCol(uid,'income'), goals = useCol(uid,'goals'), st = useSettings(uid)
  useEffect(() => { if(theme){ document.documentElement.dataset.theme = theme; try{ localStorage.setItem('theme',theme) }catch{} } },[theme])
  useEffect(() => {
    const last = {}, now = today().slice(0,7)
    exp.filter(e => e.recurring && e.rid).forEach(e => { if(!last[e.rid] || e.date > last[e.rid].date) last[e.rid] = e })
    Object.values(last).forEach(({id,...e}) => {
      if(ymOf(e.date) < now) setDoc(doc(db,'users',uid,'expenses',e.rid + '_' + now),{...e,date:now + '-' + String(Math.min(+e.date.slice(8),28)).padStart(2,'0')})
    })
  },[exp,uid])
  const dark = (theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')) === 'dark'
  return <div className="app">
    <header><h1>Hey, {first}</h1>
      <button className="ghost" onClick={() => setTheme(dark ? 'light' : 'dark')}>{dark ? 'Light' : 'Dark'}</button>
      <button className="ghost" onClick={() => signOut(auth)}>Log out</button></header>
    {tab !== 'plan' && <div className="months"><button onClick={() => setYm(shift(ym,-1))} aria-label="Previous month">‹</button><span>{label(ym)}</span><button onClick={() => setYm(shift(ym,1))} aria-label="Next month">›</button></div>}
    <main>
      {tab === 'home' && <Home exp={exp} inc={inc} st={st} ym={ym}/>}
      {tab === 'spend' && <Spend uid={uid} exp={exp} ym={ym}/>}
      {tab === 'income' && <Income uid={uid} inc={inc} ym={ym}/>}
      {tab === 'plan' && <Savings key={st.budget} uid={uid} goals={goals} st={st}/>}
      {tab === 'stats' && <Reports exp={exp} inc={inc} ym={ym}/>}
    </main>
    <nav>{TABS.map(([k,n]) => <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>{n}</button>)}</nav>
  </div>
}

export default function App(){
  const [user,setUser] = useState(undefined)
  useEffect(() => onAuthStateChanged(auth,setUser),[])
  if(user === undefined) return <p className="pad">Loading…</p>
  return user ? <Shell user={user}/> : <Auth/>
}
