'use client'
import {useEffect,useState,useRef} from 'react'
import {Brand,Home,Theme,Motif} from './home'
import {blank,sections,traits,priority,genders,intros,names,endpoints} from '../core/tr.mjs'
import {profile} from '../core/model.mjs'
import {Check,ChevronLeft,Compass,MessagesSquare,UserRound,Settings2,Blend,Download,Sun,PenLine,Share2} from 'lucide-react'
async function api(op,data={}){
 const r=await fetch('/api',{method:'POST',headers:{'content-type':'application/json','x-ikiva':'1'},body:JSON.stringify({op,...data})})
 const v=await r.json()
 if(!r.ok)throw Object.assign(Error(v.error),{status:r.status})
 return v
}
const signin=()=>location.assign('/signin-with-chatgpt?return_to='+encodeURIComponent('/?panel=1'+location.hash))
export default function Site(){
 const [dark,D]=useState(false),[screen,S]=useState('home'),[p,P]=useState(null),[admin,A]=useState(false),[toast,T]=useState(''),[pending,B]=useState(false)
 const rev=useRef(0),timer=useRef(),local=useRef(false),auth=useRef(null),token=useRef('')
 function tell(t){clearTimeout(timer.current);T(t);timer.current=setTimeout(()=>T(''),4200)}
 function go(s){S(s);window.scrollTo(0,0)}
 function mode(d){D(d);document.documentElement.dataset.theme=d?'dark':'light';localStorage.theme=d?'dark':'light'}
 const theme={dark,toggle:()=>mode(!dark)}
 useEffect(()=>{
 mode(localStorage.theme==='dark')
 token.current=location.hash.match(/^#davet=([a-f0-9-]{36})$/)?.[1]||''
 const enter=location.search.includes('panel=1')||!!token.current
 api('me').then(r=>{auth.current=true;A(r.admin);rev.current=r.rev;P(r.p);if(enter)go(r.p?token.current?'Davet':'Profil':'register')}).catch(e=>{auth.current=e.status===401?false:null;if(enter)go('register')})
 },[])
 function start(){go(p?'Profil':'register')}
 function login(){if(auth.current===true)start();else signin()}
 if(screen==='home')return <Home {...{start,login,theme,has:!!p}}/>
 return <div className="wrap"><header><Brand/><Theme {...theme}/></header></div>
}
