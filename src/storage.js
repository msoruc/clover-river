const get=(k,d)=>{try{const s=localStorage.getItem('cr2'+k);return s===null?d:JSON.parse(s)}catch{return d}},put=(k,v)=>{try{localStorage.setItem('cr2'+k,JSON.stringify(v))}catch{}}
