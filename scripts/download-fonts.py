import concurrent.futures, urllib.request, pathlib, re, time
root=pathlib.Path(__file__).resolve().parents[1]
opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
sources={
 'sans-variable.ttf':'https://raw.githubusercontent.com/google/fonts/main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf',
 'serif-variable.ttf':'https://raw.githubusercontent.com/google/fonts/main/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf',
 'kai.ttf':'https://raw.githubusercontent.com/lxgw/LxgwWenKai/main/fonts/TTF/LXGWWenKai-Regular.ttf'
}
def download(item):
 name,url=item
 req=urllib.request.Request(url+'?size=1',headers={'Range':'bytes=0-0'})
 with opener.open(req,timeout=30) as r: total=int(r.headers['Content-Range'].split('/')[-1])
 chunk=512*1024
 def part(start):
  end=min(total-1,start+chunk-1)
  for attempt in range(4):
   try:
    req=urllib.request.Request(url+f'?chunk={start}',headers={'Range':f'bytes={start}-{end}'})
    with opener.open(req,timeout=90) as r:
     data=r.read()
     if len(data)!=end-start+1: raise ValueError('Incomplete range')
     return data
   except Exception:
    if attempt==3:raise
    time.sleep(1)
 with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool: data=b''.join(pool.map(part,range(0,total,chunk)))
 (root/'public/fonts'/name).write_bytes(data)
 print(name,len(data),flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool: list(pool.map(download,sources.items()))
