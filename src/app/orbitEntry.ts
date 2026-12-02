export function resolveOrbitEntry(pathname:string,search:string,base=import.meta.env.BASE_URL){
  const mode=new URLSearchParams(search).get('orbit')
  const root=pathname.replace(/\/+$/,'')===base.replace(/\/+$/,'')||pathname==='/'
  return mode==='demo'?'demo':mode==='1'||mode!=='0'&&root?'orbit':'legacy'
}

