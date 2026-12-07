import {useLayoutEffect,useRef,type ReactNode} from 'react'

// Keep card DOM order and identity. Dense grid fills the shortest available column;
// natural heights are measured rather than relying on experimental CSS masonry.
export function MasonryGrid({className,children,single=false}:{className:string;children:ReactNode;single?:boolean}){
 const ref=useRef<HTMLDivElement>(null)
 useLayoutEffect(()=>{
  const grid=ref.current
  if(!grid||typeof ResizeObserver==='undefined')return
  let frame=0
  const cards=Array.from(grid.children) as HTMLElement[]
  grid.dataset.masonry='true'
  const layout=()=>{
   const style=getComputedStyle(grid)
   const step=parseFloat(style.gridAutoRows)
   const columns=style.gridTemplateColumns.trim().split(/\s+/).length
   const active=columns>1&&step===4
   const spans=cards.map(card=>active?'span '+Math.max(1,Math.ceil((card.getBoundingClientRect().height+8)/4)):'')
   cards.forEach((card,i)=>{if(card.style.gridRowEnd!==spans[i])card.style.gridRowEnd=spans[i]})
  }
  const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(layout)}
  const observer=new ResizeObserver(schedule)
  observer.observe(grid)
  cards.forEach(card=>observer.observe(card))
  layout()
  return()=>{observer.disconnect();cancelAnimationFrame(frame);delete grid.dataset.masonry;cards.forEach(card=>{card.style.gridRowEnd=''})}
 },[children,single])
 return <div className={className+' or-masonry-grid'} data-single={single||undefined} ref={ref}>{children}</div>
}
