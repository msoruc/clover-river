// A scene switch reloads the offline document. Consume the request once, in this tab only.
function takeFieldRequest(){
 try{
  const text=sessionStorage.getItem('cr2launch')
  sessionStorage.removeItem('cr2launch')
  if(text!==null&&/^\d{1,3}$/.test(text)&&Number(text)<=100)return Number(text)
 }catch{}
 return null
}
const requestedField=takeFieldRequest(),freePlay=requestedField!==null
const density=freePlay?requestedField:100
const get=(k,d)=>{try{const s=localStorage.getItem('cr2'+k);return s===null?d:JSON.parse(s)}catch{return d}},put=(k,v)=>{try{localStorage.setItem('cr2'+k,JSON.stringify(v))}catch{}}
