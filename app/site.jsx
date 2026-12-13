'use client'
import {Quiz,Dashboard,Select} from "./assessment"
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
 api('me').then(r=>{auth.current=true;A(r.admin);rev.current=r.rev;if(!r.p&&localStorage.ikiva&&!enter){local.current=true;P(JSON.parse(localStorage.ikiva))}else P(r.p);if(enter)go(r.p?token.current?'Davet':'Profil':'register')}).catch(e=>{auth.current=e.status===401?false:null;if(localStorage.ikiva&&!enter){local.current=true;P(JSON.parse(localStorage.ikiva))}if(enter)go('register')})
 },[])
 function start(){go(p?'Profil':'register')}
 function login(){if(auth.current===true)start();else signin()}
 const [index,I]=useState(0),[unread,U]=useState(0)
 const offline=local.current
 function begin(i){I(i);go('Test')}
 async function act(fn){if(pending)return;B(true);try{return await fn()}catch(e){tell(e.message)}finally{B(false)}}
 async function save(next,share=false){return act(async()=>{
 if(offline){localStorage.ikiva=JSON.stringify(next);P(next)}
 else{let r=await api('save',{p:next,rev:rev.current,share});rev.current=r.rev;P(r.p)}
 return true
 })}
 async function register(e){
 e.preventDefault()
 const f=new FormData(e.currentTarget)
 act(async()=>{
 if(f.get('mode')==='local'){
 local.current=true
 const next={...blank,name:'Misafir'}
 localStorage.ikiva=JSON.stringify(next);P(next);begin(0);return
 }
 if(auth.current===false){signin();return}
 let r=await api('start',{name:f.get('name'),birth:f.get('birth'),consent:true})
 local.current=false;rev.current=r.rev;P(r.p);A(r.admin);go(token.current?'Davet':'Profil')
 })
 }
 useEffect(()=>{
 if(!p?.notify||offline||screen==='home'||screen==='Test')return
 let live=true
 const load=()=>{if(!document.hidden)api('matches').then(x=>{if(live)U(x.list.reduce((a,b)=>a+b.unread,0))}).catch(()=>{})}
 load();let t=setInterval(load,60000);return()=>{live=false;clearInterval(t)}
 },[!!p,p?.notify,offline,screen])
 if(screen==='home')return <Home {...{start,login,theme,has:!!p}}/>
 const ctx={p,go,begin,save,offline,act,api,tell,admin,token,busy:pending,index,signin}
 let tabs=offline?['Profil','Ayarlar']:['Profil','Keşfet','Mesajlar','Davet','Ayarlar']
 return <><header className="wrap"><Brand/><div className="row"><Theme {...theme}/>{p&&!offline&&<a href="/signout-with-chatgpt?return_to=%2F" target="_top">Çıkış</a>}</div></header>
 <main className="desk stack">
 {toast&&<div role="status" className="toast" onClick={()=>T('')}>{toast}</div>}
 {screen==='register'?<div className="sheet stack"><div className="eyebrow">Özel sürüm · 18+</div><h2>Nasıl başlamak istersin?</h2><p>Keşif başlangıçta kapalı. Testi sadece bu cihazda çözebilir veya ilerlemeni hesabına kaydedebilirsin. Deneme için kurgusal bilgiler kullan.</p>
 {!token.current&&<form onSubmit={register} className="stack"><input type="hidden" name="mode" value="local"/><label className="check"><input required type="checkbox"/>18 yaşımı doldurdum. Yanıtlarım bu tarayıcıda saklansın.</label><button disabled={pending} className="primary">Bu cihazda teste başla</button></form>}
 <hr/><h3>Hesapla devam et</h3>
 {auth.current===false?<button className="outline" onClick={signin}>ChatGPT ile giriş yap</button>:<form className="stack" onSubmit={register}><label>Takma ad<input name="name" required minLength={2} maxLength={32}/></label><label>Doğum tarihi<input required type="date" name="birth"/></label><label className="check"><input required type="checkbox"/>18 yaşımı doldurdum. Profilimin ve yanıtlarımın hesabıma kaydedilmesini kabul ediyorum.</label><button className="outline" disabled={pending}>Hesabımı oluştur</button></form>}
 <a className="link" href="/gizlilik" target="_blank">Gizlilik ve veri kullanımı</a></div>:p&&<>
 {screen!=='Test'&&<div className="tabs">{tabs.map(t=><button disabled={pending} key={t} className={t===screen?'on':''} onClick={()=>go(t)}>{t}{p.notify&&t==='Mesajlar'&&unread>0?' ('+unread+')':''}</button>)}</div>}
 {offline&&screen!=='Test'&&<p>Yalnızca bu tarayıcıda · <button className="link" onClick={()=>{local.current=false;P(null);go('register')}}>Ayrı hesap oluştur</button></p>}
 {screen==='Test'?<Quiz {...ctx}/>:screen==='Profil'?<Dashboard {...ctx}/>:screen==='Ayarlar'?<Settings {...ctx}/>:<Social key={screen} {...ctx} screen={screen}/>}</>}
 </main></>
}
function Settings({p,save,go,begin,offline,api,tell,act,admin,busy}){
 const [v,V]=useState(p),put=(k,x)=>V({...v,[k]:x})
 function field(k,label,n){return <label>{label}<input value={v[k]} maxLength={n} onChange={e=>put(k,e.target.value)}/></label>}
 function check(k,title){return <label className="check"><input type="checkbox" checked={v[k]} onChange={e=>put(k,e.target.checked)}/>{title}</label>}
 function pick(k,title,opts){return <Select title={title} options={opts} value={v[k]} onChange={x=>put(k,x)}/>}
 return <div className="stack">{!offline&&<div className="sheet stack"><h2>Ayarlar</h2>
 {field('name','Takma ad',32)}{field('city','Şehir',50)}{field('tags','İlgi alanları · virgülle ayır',140)}
 <label>Hakkımda<textarea maxLength={400} rows={3} value={v.bio} onChange={e=>put('bio',e.target.value)}/></label>
 {pick('tone','Monogram rengi',['Lavanta','Şeftali','Nane','Mavi'])}
 {pick('gender','Cinsiyetim',genders)}
 <h3>Kimlerle tanışmak istersin?</h3><p>Seçim yapmazsan tüm seçeneklere açıksın. Seçtiklerin kesin koşul sayılır.</p>
 {genders.map((x,i)=><label className="check" key={i}><input type="checkbox" checked={v.seek.includes(i)} onChange={e=>put('seek',e.target.checked?[...v.seek,i]:v.seek.filter(n=>n!==i))}/>{i===3?'Belirtmeyenler':x}</label>)}
 <div className="row">{['min','max'].map((k,i)=><label key={k}>{i?'En yüksek yaş':'En düşük yaş'}<input type="number" min="18" max="110" value={v[k]||''} onChange={e=>put(k,+e.target.value)}/></label>)}</div>
 {pick('ageWeight','Yaş aralığı',priority)}{pick('cityWeight','Aynı şehirde olmak',priority)}
 <p>İlişki amacın · {sections[2][0].split('|')[p.answers['2-0']?.x]||'Henüz seçilmedi'}</p>
 <button className="outline" onClick={()=>begin(60)}>Yaşam hedeflerini düzenle</button><small>Bölüm değiştirmeden önce ayarlarını kaydet.</small>
 {check('notify','Okunmamış mesaj sayısını menüde göster')}
 {check('research','İsteğe bağlı ilişki değerlendirmelerimi model araştırması için sakla. İzni kapatırsam ilgili değerlendirmeleri sil.')}
 {check('visible','Keşfi aç. Takma adım, yaşım, şehrim, tanıtımım, ilgi alanlarım ve karşılıklı uyum özetim uygun adaylara gösterilsin.')}
 <p>Keşif için şehir ve ilişki amacı gerekli. Keşfi durdurmak mevcut eşleşmelerini etkilemez.</p>
 <button className="primary" disabled={busy} onClick={async()=>{if(await save(v,true))tell('Ayarların kaydedildi.')}}>Ayarları kaydet</button>
 {admin&&<button className="outline" onClick={()=>go('Yönetim')}>Moderasyon</button>}</div>}
 <div className="sheet stack"><h3>Verilerim</h3><a href="/gizlilik" className="link">Gizlilik koşulları</a>
 <button className="outline" onClick={()=>act(async()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(offline?p:await api('export'),null,2)],{type:'application/json'}));a.download='ikiva.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)})}><Download/>Verilerimi indir</button>
 <button className="danger quiet" onClick={()=>act(async()=>{if(prompt('Bu işlem geri alınamaz. Onaylamak için SİL yaz.')!=='SİL')return;if(offline)localStorage.removeItem('ikiva');else await api('delete',{confirm:'SİL'});location.assign('/')})}>{offline?'Bu cihazdaki yanıtları sil':'Hesabımı sil'}</button></div></div>
}
function Social(){return null}
