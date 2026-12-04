// Canonical ORBIT emblem. Generate every icon from the same geometry without external libraries.
import {mkdirSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {deflateSync} from 'node:zlib'
import {Buffer} from 'node:buffer'
const out='public'
mkdirSync(out,{recursive:true})
const stem='orbit-icon-v6'
const rgb={bg:[3,7,22],light:[17,27,66],gold:[247,200,121],blue:[107,202,255],ice:[235,251,255],track:[79,99,150]}
const hex=c=>'#'+c.map(v=>v.toString(16).padStart(2,'0')).join('')
const rad=a=>a*Math.PI/180
const polar=(r,a)=>[50+r*Math.sin(rad(a)),50-r*Math.cos(rad(a))]
const arc=(r,a,b)=>{const p=polar(r,a),q=polar(r,a+b);return 'M '+p.join(' ')+' A '+r+' '+r+' 0 '+(b>180?1:0)+' 1 '+q.join(' ')}
const star=[[50,32],[55,45],[68,50],[55,55],[50,68],[45,55],[32,50],[45,45]]
const diamond=[[50,42],[58,50],[50,58],[42,50]]
const satellite=polar(34,327)
const stars=[[12,20,.65],[22,12,.9],[79,12,.6],[88,27,.8],[10,61,.55],[19,82,.85],[35,91,.55],[70,87,.8],[89,73,.65],[76,34,.5],[32,24,.5],[84,48,.45],[55,8,.5],[8,42,.45]]
const starfield=stars.map(([x,y,r])=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#a9caff" opacity=".85"/>').join('')
const nebula='<ellipse cx="44" cy="52" rx="42" ry="22" transform="rotate(-34 44 52)" fill="url(#nebula)"/>'
const motif='<circle cx="50" cy="50" r="39" fill="none" stroke="#5066a6" stroke-width=".8" stroke-dasharray="1 5" opacity=".7"/><circle cx="50" cy="50" r="34" fill="none" stroke="'+hex(rgb.track)+'" stroke-width="1.5"/>'+
 '<path d="'+arc(34,22,280)+'" fill="none" stroke="'+hex(rgb.gold)+'" stroke-width="4.6" stroke-linecap="round"/>'+
 '<path d="'+arc(34,342,22)+'" fill="none" stroke="'+hex(rgb.blue)+'" stroke-width="4" stroke-linecap="round"/>'+
 '<ellipse cx="50" cy="50" rx="38" ry="17" transform="rotate(-30 50 50)" fill="none" stroke="'+hex(rgb.gold)+'" stroke-width="2.2" opacity=".9"/>'+
 '<polygon points="'+star.map(p=>p.join(',')).join(' ')+'" fill="'+hex(rgb.blue)+'"/>'+
 '<polygon points="'+diamond.map(p=>p.join(',')).join(' ')+'" fill="'+hex(rgb.ice)+'"/>'+
 '<circle cx="'+satellite[0]+'" cy="'+satellite[1]+'" r="3.8" fill="'+hex(rgb.blue)+'"/>'
const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><title>TaskRing ORBIT</title><defs><clipPath id="silhouette"><circle cx="50" cy="50" r="49"/></clipPath><radialGradient id="bg" cx=".5" cy=".5" r=".72"><stop stop-color="'+hex(rgb.light)+'"/><stop offset="1" stop-color="'+hex(rgb.bg)+'"/></radialGradient><radialGradient id="nebula"><stop stop-color="#483e9b" stop-opacity=".75"/><stop offset="1" stop-color="#2b2162" stop-opacity="0"/></radialGradient></defs><g clip-path="url(#silhouette)"><rect width="100" height="100" fill="url(#bg)"/>'+nebula+starfield+motif+'</g></svg>\n'
writeFileSync(join(out,stem+'.svg'),svg)
const inside=(points,x,y)=>{let yes=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])yes=!yes}return yes}
const dist=(x,y,p)=>Math.hypot(x-p[0],y-p[1])
function onArc(x,y,r,a,b,width){
 const dx=x-50,dy=y-50,angle=(Math.atan2(dx,-dy)*180/Math.PI+360)%360
 return (Math.abs(Math.hypot(dx,dy)-r)<=width/2&&(angle-a+360)%360<=b)||dist(x,y,polar(r,a))<=width/2||dist(x,y,polar(r,a+b))<=width/2
}
function pixel(x,y,scale){
 const fade=Math.min(1,Math.hypot(x-50,y-50)/72)
 let col=rgb.light.map((v,i)=>Math.round(v*(1-fade)+rgb.bg[i]*fade))
 const nx=(x-44)*Math.cos(rad(34))-(y-52)*Math.sin(rad(34)),ny=(x-44)*Math.sin(rad(34))+(y-52)*Math.cos(rad(34))
 const glow=Math.max(0,1-Math.hypot(nx/42,ny/22))*.75
 col=col.map((v,i)=>Math.round(v*(1-glow)+[72,62,155][i]*glow))
 if(stars.some(([sx,sy,r])=>Math.hypot(x-sx,y-sy)<=r))col=[169,202,255]
 x=50+(x-50)/scale;y=50+(y-50)/scale
 const dx=x-50,dy=y-50
 if(Math.abs(Math.hypot(dx,dy)-39)<=.4&&((Math.atan2(dy,dx)*39+250)%6+6)%6<1)col=[80,102,166]
 if(Math.abs(Math.hypot(dx,dy)-34)<=.75)col=rgb.track
 if(onArc(x,y,34,22,280,4.6))col=rgb.gold
 if(onArc(x,y,34,342,22,4))col=rgb.blue
 const ex=dx*Math.cos(rad(30))-dy*Math.sin(rad(30)),ey=dx*Math.sin(rad(30))+dy*Math.cos(rad(30))
 const q=Math.sqrt((ex/38)**2+(ey/17)**2)
 // Local gradient converts the implicit ellipse to a stroke of constant screen width.
 if(q>0&&Math.abs(q-1)/(Math.hypot(ex/(38*38),ey/(17*17))/q)<=1.1)col=rgb.gold
 if(inside(star,x,y))col=rgb.blue
 if(inside(diamond,x,y))col=rgb.ice
 if(dist(x,y,satellite)<=3.8)col=rgb.blue
 return col
}
const crcTable=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0})
function chunk(type,data){const name=Buffer.from(type),len=Buffer.alloc(4),crc=Buffer.alloc(4);len.writeUInt32BE(data.length);let c=0xffffffff;for(const v of Buffer.concat([name,data]))c=crcTable[(c^v)&255]^(c>>>8);crc.writeUInt32BE((c^0xffffffff)>>>0);return Buffer.concat([len,name,data,crc])}
// Supersampled alpha silhouettes. Keep maskable and Apple artwork full-bleed;
// their OS launchers apply their own masks. RGB is averaged over covered samples only.
function covered(x,y,shape){
 if(shape==='circle')return Math.hypot(x-50,y-50)<=49
 if(shape==='rounded'){
  const r=24
  return Math.hypot(Math.max(0,Math.abs(x-50)-(49-r)),Math.max(0,Math.abs(y-50)-(49-r)))<=r
 }
 return true
}
function png(size,scale,shape){
 const alpha=shape!=='full',channels=alpha?4:3
 const raw=Buffer.alloc(size*(size*channels+1)),stride=size*channels+1,ss=size<=32?8:3
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const sum=[0,0,0];let samples=0
  for(let j=0;j<ss;j++)for(let i=0;i<ss;i++){
   const px=(x+(i+.5)/ss)*100/size,py=(y+(j+.5)/ss)*100/size
   if(!covered(px,py,shape))continue
   const p=pixel(px,py,scale);samples++
   for(let k=0;k<3;k++)sum[k]+=p[k]
  }
  const offset=y*stride+1+x*channels
  for(let k=0;k<3;k++)raw[offset+k]=samples?Math.round(sum[k]/samples):0
  if(alpha)raw[offset+3]=Math.round(samples/(ss*ss)*255)
 }
 const ihdr=Buffer.alloc(13);ihdr.writeUInt32BE(size,0);ihdr.writeUInt32BE(size,4);ihdr[8]=8;ihdr[9]=alpha?6:2
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))])
}
for(const [name,size,scale,shape] of [['16',16,1,'circle'],['32',32,1,'circle'],['192',192,1,'rounded'],['512',512,1,'rounded'],['apple-180',180,1,'full'],['maskable-512',512,.88,'full']])writeFileSync(join(out,stem+'-'+name+'.png'),png(size,scale,shape))
