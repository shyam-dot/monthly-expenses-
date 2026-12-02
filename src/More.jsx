import {useState} from 'react'
import {addDoc,updateDoc,deleteDoc,collection,doc,setDoc} from 'firebase/firestore'
import {PieChart,Pie,Cell,Tooltip,ResponsiveContainer,BarChart,Bar,XAxis,YAxis,Legend,LineChart,Line} from 'recharts'
import {db} from './firebase'
import {inr,today,ymOf,sum,valid,shift,pal,errMsg} from './data'
import Field from './Field'
const nice = d => new Date(d + 'T00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short'})

export function CatPie({items}){
  const c = pal(), by = {}
  items.forEach(x => { by[x.cat] = (by[x.cat] || 0) + x.amount })
  const data = Object.entries(by).map(([name,value]) => ({name,value})).sort((a,b) => b.value - a.value), total = sum(items)
  const others = [...new Set(items.filter(x => x.cat === 'Others' && x.other).map(x => x.other))].slice(0,4).join(', ')
  if(!data.length) return <p className="mute">No spending yet, so nothing to slice.</p>
  return <>
    <ResponsiveContainer width="100%" height={250}><PieChart>
      <Pie isAnimationActive={false} data={data} dataKey="value" nameKey="name" innerRadius={42} outerRadius={74} stroke={c.paper} strokeWidth={3} label={d => d.percent > 0.07 ? d.name : ''} labelLine={false}>
        {data.map((_,i) => <Cell key={i} fill={c.g[i % 6]}/>)}</Pie>
      <Tooltip formatter={inr} contentStyle={{background:'#161616',border:'1px solid ' + c.line,borderRadius:14,color:c.ink}} itemStyle={{color:c.ink}}/></PieChart></ResponsiveContainer>
    <ul className="legend">{data.map((d,i) => <li key={d.name}><i style={{background:c.g[i % 6]}}/><span>{d.name}{d.name === 'Others' && others && <small>{others}</small>}</span><b>{inr(d.value)}</b><small>{Math.round(d.value / total * 100)}%</small></li>)}</ul>
  </>
}

export function Income({uid,inc,ym}){
  const dflt = ymOf(today()) === ym ? today() : ym + '-01'
  const [f,setF] = useState({text:'',amount:'',date:''}), [eid,setEid] = useState(null), [err,setErr] = useState('')
  const col = collection(db,'users',uid,'income')
  const list = inc.filter(i => ymOf(i.date) === ym).sort((a,b) => b.date.localeCompare(a.date))
  const save = async e => {
    e.preventDefault()
    const amount = +f.amount
    if(!valid(amount,f.text)) return setErr('Add a source (up to 60 characters) and an amount above 0.')
    setErr('')
    const data = {text:f.text.trim(),amount,date:f.date || dflt}
    try{ eid ? await updateDoc(doc(col,eid),data) : await addDoc(col,data) }catch(err){ return setErr(errMsg(err)) }
    setF({text:'',amount:'',date:''}); setEid(null)
  }
  return <section className="card">
    <h2>Money in<span>{inr(sum(list))}</span></h2>
    {list.length === 0 && <p className="mute">No income this month yet.</p>}
    {list.map(x => <div className="row" key={x.id}>
      <button className="grow" onClick={() => {setEid(x.id);setF({text:x.text,amount:String(x.amount),date:x.date})}}><b>{x.text}</b><small>{nice(x.date)}</small></button>
      <strong>{inr(x.amount)}</strong>
      <button className="x" aria-label={'Delete ' + x.text} onClick={() => deleteDoc(doc(col,x.id))}>×</button></div>)}
    <form onSubmit={save} className="form">
      <Field label="Where did it come from?"><input placeholder="pocket money" maxLength={60} value={f.text} onChange={e => setF({...f,text:e.target.value})}/></Field>
      <Field label="Amount (₹)"><input type="number" inputMode="decimal" min="0" step="0.01" placeholder="0" value={f.amount} onChange={e => setF({...f,amount:e.target.value})}/></Field>
      <Field label="Date"><input type="date" value={f.date || dflt} onChange={e => setF({...f,date:e.target.value})}/></Field>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn" type="submit">{eid ? 'Save changes' : 'Add income'}</button>
    </form>
  </section>
}

function Goal({g,col}){
  const [n,setN] = useState('')
  const pct = Math.min(100,g.saved / g.target * 100)
  const add = async e => {
    e.preventDefault()
    const v = +n
    if(!(v > 0 && v < 1e9)) return
    await updateDoc(doc(col,g.id),{saved:g.saved + v}); setN('')
  }
  return <li className="goal">
    <div className="gh"><b>{g.text}</b><button className="x" aria-label={'Delete ' + g.text} onClick={() => deleteDoc(doc(col,g.id))}>×</button></div>
    <div className="meter" role="img" aria-label={Math.round(pct) + '% saved'}><i style={{width:pct + '%'}}/></div>
    <p className="mute">{g.saved >= g.target ? `Goal hit. ${inr(g.saved)} saved.` : `${inr(g.saved)} of ${inr(g.target)}. ${inr(g.target - g.saved)} to go.`}</p>
    <form onSubmit={add} className="inline">
      <input type="number" inputMode="decimal" min="0" placeholder="Add ₹ to this" value={n} onChange={e => setN(e.target.value)} aria-label={'Add money to ' + g.text}/>
      <button className="btn" type="submit">Add</button>
    </form>
  </li>
}

export function Savings({uid,goals,st}){
  const col = collection(db,'users',uid,'goals')
  const [f,setF] = useState({text:'',target:''}), [err,setErr] = useState(''), [b,setB] = useState(st.budget || '')
  const addGoal = async e => {
    e.preventDefault()
    const target = +f.target
    if(!valid(target,f.text) || f.text.length > 40) return setErr('Name the item (up to 40 characters) and set a target above 0.')
    setErr('')
    try{ await addDoc(col,{text:f.text.trim(),target,saved:0}) }catch(err){ return setErr(errMsg(err)) }
    setF({text:'',target:''})
  }
  const saveBudget = e => { e.preventDefault(); setDoc(doc(db,'users',uid,'settings','main'),{budget:Math.max(0,+b || 0)}) }
  return <>
    <section className="lead"><p>Saved across {goals.length} {goals.length === 1 ? 'item' : 'items'}</p><strong className="fig">{inr(sum(goals.map(g => ({amount:g.saved}))))}</strong></section>
    <ul className="goals">{goals.map(g => <Goal key={g.id} g={g} col={col}/>)}</ul>
    {goals.length === 0 && <p className="mute">Nothing here yet. Add what you are saving for below.</p>}
    <section className="card">
      <h2>New savings item</h2>
      <form onSubmit={addGoal} className="form">
        <Field label="What are you saving for?"><input placeholder="laptop, goa trip, helmet" maxLength={40} value={f.text} onChange={e => setF({...f,text:e.target.value})}/></Field>
        <Field label="Target amount (₹)"><input type="number" inputMode="decimal" min="0" placeholder="0" value={f.target} onChange={e => setF({...f,target:e.target.value})}/></Field>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn" type="submit">Add savings item</button>
      </form>
    </section>
    <section className="card">
      <h2>Monthly budget</h2>
      <p className="mute">Set a spending limit. You get an alert at 80% and when you pass it.</p>
      <form onSubmit={saveBudget} className="inline"><input type="number" min="0" placeholder="Budget (₹)" value={b} onChange={e => setB(e.target.value)} aria-label="Monthly budget in rupees"/><button className="btn" type="submit">Save</button></form>
    </section>
  </>
}

export function Reports({exp,inc,ym}){
  const [r,setR] = useState('1M'), c = pal(), N = {'1M':1,'6M':6,'1Y':12}[r]
  const months = Array.from({length:N},(_,i) => shift(ym,i - N + 1))
  const [y,m] = ym.split('-').map(Number)
  const rows = r === '1M'
    ? Array.from({length:new Date(y,m,0).getDate()},(_,i) => ({m:i + 1,Spent:sum(exp.filter(x => x.date === ym + '-' + String(i + 1).padStart(2,'0')))}))
    : months.map(k => { const s = sum(exp.filter(x => ymOf(x.date) === k)), i = sum(inc.filter(x => ymOf(x.date) === k)); return {m:k.slice(2),Income:i,Spent:s,Saved:i - s} })
  const tip = {formatter:inr,contentStyle:{background:'#161616',border:'1px solid ' + c.line,borderRadius:14,color:c.ink},itemStyle:{color:c.ink},cursor:{fill:'#161616'}}
  const spent = sum(exp.filter(x => months.includes(ymOf(x.date)))), earned = sum(inc.filter(x => months.includes(ymOf(x.date))))
  return <>
    <div className="seg" role="group" aria-label="Report range">{['1M','6M','1Y'].map(k => <button key={k} className={r === k ? 'on' : ''} aria-pressed={r === k} onClick={() => setR(k)}>{k === '1M' ? '1 month' : k === '6M' ? '6 months' : '1 year'}</button>)}</div>
    <dl className="ledger"><div><dt>Money in</dt><dd>{inr(earned)}</dd></div><div><dt>Spent</dt><dd>{inr(spent)}</dd></div><div><dt>Kept</dt><dd>{inr(earned - spent)}</dd></div></dl>
    <section className="card"><h2>Where it went</h2><CatPie items={exp.filter(x => months.includes(ymOf(x.date)))}/></section>
    <section className="card">
      {r === '1M' ? <><h2>Spend by day</h2>
        <ResponsiveContainer width="100%" height={200}><BarChart data={rows}><XAxis dataKey="m" interval={4}/><YAxis width={48}/><Tooltip {...tip}/><Bar isAnimationActive={false} dataKey="Spent" fill={c.red} radius={[3,3,0,0]}/></BarChart></ResponsiveContainer></>
      : <><h2>Money in vs spent</h2>
        <ResponsiveContainer width="100%" height={220}><BarChart data={rows}><XAxis dataKey="m"/><YAxis width={48}/><Tooltip {...tip}/><Legend/>
          <Bar isAnimationActive={false} dataKey="Income" fill={c.ink} radius={[3,3,0,0]}/><Bar isAnimationActive={false} dataKey="Spent" fill={c.red} radius={[3,3,0,0]}/></BarChart></ResponsiveContainer>
        <h2>Savings trend</h2>
        <ResponsiveContainer width="100%" height={180}><LineChart data={rows}><XAxis dataKey="m"/><YAxis width={48}/><Tooltip {...tip}/>
          <Line isAnimationActive={false} dataKey="Saved" stroke={c.ink} strokeWidth={3} dot={{r:3,fill:c.ink}}/></LineChart></ResponsiveContainer></>}
    </section>
  </>
}
