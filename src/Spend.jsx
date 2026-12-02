import {useState} from 'react'
import {addDoc,updateDoc,deleteDoc,collection,doc} from 'firebase/firestore'
import {db} from './firebase'
import {CATS,guess,catName,inr,today,ymOf,valid,errMsg} from './data'
import Field from './Field'
const blank = {text:'',amount:'',cat:'',other:'',recurring:false}
export default function Spend({uid,exp,ym}){
  const [sel,setSel] = useState(today()), [f,setF] = useState(blank), [eid,setEid] = useState(null), [err,setErr] = useState('')
  const date = ymOf(sel) === ym ? sel : ym + '-01'
  const [y,m] = ym.split('-').map(Number)
  const lead = (new Date(y,m-1,1).getDay() + 6) % 7, n = new Date(y,m,0).getDate()
  const key = d => ym + '-' + String(d).padStart(2,'0')
  const by = {}; exp.forEach(e => { by[e.date] = (by[e.date] || 0) + e.amount })
  const max = Math.max(1,...Object.values(by))
  const cells = Array(lead).fill(null).concat(Array.from({length:n},(_,i) => i + 1))
  const list = exp.filter(e => e.date === date)
  const col = collection(db,'users',uid,'expenses')
  const save = async e => {
    e.preventDefault()
    const amount = +f.amount
    if(!valid(amount,f.text)) return setErr('Add a name (up to 60 characters) and an amount above 0.')
    if(f.cat === 'Others' && !f.other.trim()) return setErr('You picked Others. Tell us what kind of spend it was.')
    setErr('')
    const cat = f.cat || guess(f.text) || 'Others'
    const data = {text:f.text.trim(),amount,cat,recurring:f.recurring,date}
    if(cat === 'Others') data.other = (f.other.trim() || f.text.trim()).slice(0,30)
    if(f.rid) data.rid = f.rid
    else if(f.recurring) data.rid = crypto.randomUUID().slice(0,8)
    try{ eid ? await updateDoc(doc(col,eid),data) : await addDoc(col,data) }catch(err){ return setErr(errMsg(err)) }
    setF(blank); setEid(null)
  }
  const edit = x => { setEid(x.id); setF({text:x.text,amount:String(x.amount),cat:x.cat,other:x.other || '',recurring:!!x.recurring,rid:x.rid}) }
  return <>
    <section className="card">
      <div className="cal">{['M','T','W','T','F','S','S'].map((d,i) => <b key={i}>{d}</b>)}
        {cells.map((d,i) => d ? <button key={i} className={'day' + (key(d) === date ? ' on' : '') + (key(d) === today() ? ' now' : '')}
          aria-label={d + (by[key(d)] ? ', ' + inr(by[key(d)]) + ' spent' : ', nothing logged')} onClick={() => setSel(key(d))}>
          <span>{d}</span><em style={{width:(by[key(d)] ? Math.max(16,Math.sqrt(by[key(d)] / max) * 100) : 0) + '%'}}/></button> : <i key={i}/>)}
      </div>
    </section>
    <section className="card">
      <h2>{new Date(date + 'T00:00').toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'short'})}<span>{inr(list.reduce((s,x) => s + x.amount,0))}</span></h2>
      {list.length === 0 && <p className="mute">Nothing logged this day. Add what you spent below.</p>}
      {list.map(x => <div className="row" key={x.id}>
        <button className="grow" onClick={() => edit(x)}><b>{x.text}{x.recurring ? ' (monthly)' : ''}</b><small>{catName(x)}</small></button>
        <strong>{inr(x.amount)}</strong>
        <button className="x" aria-label={'Delete ' + x.text} onClick={() => deleteDoc(doc(col,x.id))}>×</button></div>)}
      <form onSubmit={save} className="form">
        <Field label="What did you buy?"><input placeholder="chai with friends" maxLength={60} value={f.text} onChange={e => setF({...f,text:e.target.value})}/></Field>
        <Field label="Amount (₹)"><input type="number" inputMode="decimal" min="0" step="0.01" placeholder="0" value={f.amount} onChange={e => setF({...f,amount:e.target.value})}/></Field>
        <div className="fld"><span id="catlbl">Category</span><div className="chips" role="group" aria-labelledby="catlbl">
          {CATS.map(c => <button type="button" key={c} className={f.cat === c ? 'on' : ''} aria-pressed={f.cat === c} onClick={() => setF({...f,cat:f.cat === c ? '' : c})}>{c}</button>)}
        </div></div>
        {f.cat === 'Others'
          ? <Field label="Which other category?"><input placeholder="bike parking" maxLength={30} value={f.other} onChange={e => setF({...f,other:e.target.value})}/></Field>
          : !f.cat && <small>No category picked? We guess it from the name.</small>}
        <label className="chk"><input type="checkbox" checked={f.recurring} onChange={e => setF({...f,recurring:e.target.checked})}/> Repeats every month</label>
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn" type="submit">{eid ? 'Save changes' : 'Add expense'}</button>
        {eid && <button type="button" className="ghost" onClick={() => {setEid(null);setF(blank)}}>Cancel</button>}
      </form>
    </section>
  </>
}
