export type ChatHistory={url:string;replaced_at:string}[]
export type ChatTarget={kind:'task';id:string}|{kind:'fitness';id:string;day:number;section:string}|{kind:'academy';id:string;groupId:string}
export function validAiChatUrl(raw:string){try{const u=new URL(raw.trim());return u.protocol==='https:'&&!u.username&&!u.password&&['chatgpt.com','chat.openai.com'].includes(u.hostname)&&/^\/(?:g\/[^/]+\/)?c\/[^/]+\/?$/.test(u.pathname)}catch{return false}}
export function chatLinkChange(old:string,raw:string,history:unknown,at=new Date().toISOString()){
 const url=raw.trim()
 if(url!==old&&url&&!validAiChatUrl(url))throw new Error('请填写实际 ChatGPT 对话链接')
 if(url.length>2000)throw new Error('Chat 链接过长')
 const previous=Array.isArray(history)?history.filter((h):h is ChatHistory[number]=>!!h&&typeof h.url==='string'&&typeof h.replaced_at==='string'):[]
 if(url===old)return {url,history:previous,changed:false}
 const next=previous.filter(h=>h.url!==url&&h.url!==old)
 if(old&&validAiChatUrl(old))next.unshift({url:old,replaced_at:at})
 return {url,history:next,changed:true}
}
