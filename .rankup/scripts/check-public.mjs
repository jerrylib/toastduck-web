import {execFileSync} from "node:child_process"
const base="https://www.toastduck.com/"
function read(url){
 if(!url?.startsWith(base))return ""
 try{
 const s=execFileSync("curl.exe",["-sS","--compressed","--max-time","12","-w","%{http_code}",url],{maxBuffer:16000000,encoding:"utf8"})
 const b=s.slice(0,-3)
 console.log(url.slice(26),s.slice(-3),b.length,(b.match(/<loc>/g)||[]).length,(b.match(/<lastmod>/g)||[]).length)
 return b
 }catch{return ""}
}
function page(u){
 const b=read(u)
 console.log(b.match(/<title>.*?<\/title>/)?.[0],b.match(/<link rel="canonical"[^>]+>/)?.[0],(b.match(/<h1[ >]/g)||[]).length,["gtag","googletagmanager","clarity.ms","cloudflareinsights","application/ld+json","coming soon","under construction","noindex"].filter(x=>b.toLowerCase().includes(x)))
}
page(base)
console.log(read(base+"robots.txt").split("\n").filter(x=>/cloudflare|sitemap:|gptbot|oai-searchbot/i.test(x)))
const locs=b=>Array.from(b.matchAll(/<loc>([^<]+)<\/loc>/g),m=>m[1])
let sample
for(const u of locs(read(base+"sitemap.xml")).slice(0,11)){
 const urls=locs(read(u))
 sample??=urls.find(x=>x.includes("/products/"))
}
if(sample)page(sample)
