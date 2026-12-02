import {useEffect,useState} from 'react'
import {collection,doc,onSnapshot} from 'firebase/firestore'
import {db} from './firebase'
export const CATS = ['Snacks','Food','Tea','Petrol','Bike expense','Shopping','Hangout','Selfcare','Others']
const KW = {
  Snacks:/snack|chips|biscuit|samosa|puff|chocolate|maggi/i,
  Tea:/\btea\b|chai|coffee/i,
  Food:/food|lunch|dinner|breakfast|swiggy|zomato|biryani|meal|grocer|milk|juice|dosa|idli/i,
  Petrol:/petrol|fuel|diesel/i,
  'Bike expense':/bike|service|puncture|helmet|chain|tyre|tire/i,
  Shopping:/amazon|flipkart|shirt|shoe|cloth|myntra|shopping/i,
  Hangout:/movie|trip|party|friends|hangout|cafe|game|netflix|outing/i,
  Selfcare:/salon|haircut|gym|medicine|skincare|doctor|spa|pharma/i
}
export const guess = t => Object.keys(KW).find(k => KW[k].test(t)) || null
export const catName = x => x.cat === 'Others' && x.other ? x.other : x.cat
export const pal = () => ({ink:'#FFFFFF',paper:'#000000',red:'#D71921',mute:'#8C8C8C',line:'#2A2A2A',g:['#D71921','#FFFFFF','#BDBDBD','#8C8C8C','#5C5C5C','#363636']})
export const inr = n => (n < 0 ? '-' : '') + '₹' + Math.abs(Math.round(n)).toLocaleString('en-IN')
export const today = () => new Date().toLocaleDateString('en-CA')
export const ymOf = d => d.slice(0,7)
export const sum = a => a.reduce((s,x) => s + x.amount, 0)
export const validAmount = a => a > 0 && a < 1e9
export const valid = (amount,text) => amount > 0 && amount < 1e9 && text.trim().length > 0 && text.length <= 60
export const shift = (ym,n) => new Date(+ym.slice(0,4), +ym.slice(5) - 1 + n, 1).toLocaleDateString('en-CA').slice(0,7)
export const label = ym => new Date(ym + '-01T00:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'})
export function errMsg(e){
  console.error(e)
  const c = e?.code
  if(c === 'permission-denied') return 'Permission denied. Publish firestore.rules in Firebase Console → Firestore → Rules.'
  if(c === 'unauthenticated') return 'Session expired. Log out and sign in again.'
  if(c === 'unavailable') return 'Cannot reach Firestore. Check your internet connection.'
  return `Could not save${c ? ' (' + c + ')' : ''}. Check your connection.`
}
export function useCol(uid,name){
  const [r,set] = useState([])
  useEffect(() => onSnapshot(collection(db,'users',uid,name), s => set(s.docs.map(d => ({id:d.id,...d.data()}))), e => console.error('Firestore read error:', name, e)), [uid,name])
  return r
}
export function useSettings(uid){
  const [s,set] = useState({budget:0})
  useEffect(() => onSnapshot(doc(db,'users',uid,'settings','main'), d => set({budget:0,...d.data()}), e => console.error('Firestore settings read error:', e)), [uid])
  return s
}
