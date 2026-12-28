# Python 3.8+, macOS. Only explicitly listed read-only upstreams are contacted.
import json,html,re,math,time,threading,subprocess,sys,concurrent.futures,os,webbrowser,traceback
from pathlib import Path
from datetime import datetime,timedelta,timezone
from http.server import ThreadingHTTPServer,BaseHTTPRequestHandler
BASE=Path(__file__).resolve().parent
PUBLIC=BASE.parent/'public'
CACHE=PUBLIC/'sizing-data.json' if '--init' in sys.argv else BASE.parent/'.sizing-cache.json'
SEED=PUBLIC/'sizing-data.json'
PORT=18331
def now():return datetime.now(timezone(timedelta(hours=8))).strftime('%Y-%m-%d %H:%M:%S')
def fetch(url):
 return subprocess.check_output(['curl','-q','-fsSL','--proto','=https','--connect-timeout','6','--max-time','18','--max-filesize','18000000','-H','Cache-Control: no-cache',url],timeout=21,stderr=subprocess.DEVNULL).decode('utf8')
def plain(s):return ' '.join(html.unescape(re.sub('<[^>]+>',' ',re.sub(r'<(script|style)\b.*?</\1>','',s,flags=re.S))).split())
def n(v):
 v=float(v)
 if not math.isfinite(v) or v<0 or v>1e8:raise ValueError('价格超范围')
 return round(v,10)
def record(id,name,brand,price,url,**args):
 return dict(id=id,name=name,brand=brand,p=[n(i) if i is not None else None for i in price],url=url,**args)
ALI='https://help.aliyun.com/zh/model-studio/model-pricing'
OR='https://openrouter.ai/api/v1/models'
def ali():
 s=fetch(ALI);cache=plain(fetch('https://help.aliyun.com/zh/model-studio/context-cache').replace(r'\n',' '))
 if '每百万' not in s or '华北' not in s:raise ValueError()
 data={}
 for r in re.findall(r'<tr\b.*?</tr>',s,re.S):
  cols=[plain(i.replace(r'\n',' ')) for i in re.findall(r'<t[hd]\b.*?</t[hd]>',r,re.S)]
  if not cols:continue
  key=cols[0].split(' ')[0].lower()
  if any(k in cols for k in ['国际','全球','美国','欧盟','日本','中国香港']):continue
  money=[i.replace(' ','')[:-1] for i in cols[1:] if re.fullmatch(r'[0-9.]+\s*元',i)]
  if len(money)>=2 and key not in data:data[key]=(money[:2],cols)
 out=[]
 for key,name,brand,wp,limit in [('qwen3.8-27b','Qwen3.8 27B','阿里云',6,'1M'),('qwen3.6-35b-a3b','Qwen3.6 35B A3B','阿里云',5,'256K'),('qwen3.5-122b-a10b','Qwen3.5 122B-A10B','阿里云',4,'128K'),('zhipu/glm-5.3-flash','GLM-5.3 Flash','智谱',14,''),('qwen3.8-flash','Qwen3.8 Flash','阿里云',7,'1M'),]:
  if key not in data:continue
  price,cols=data[key]
  if limit and not any('≤'+limit in c.replace(' ','') for c in cols):continue
  if wp==6 and 'qwen3.8-27b' in cache and 'cached_token 单价为 input_token 单价的 20%' in cache and not re.search('qwen3.8-27b[^。]{0,110}(?:除外|单价不是)',cache):
   price=price+[float(price[0])*0.2]
  out.append(record('ali'+key,name,brand,price,ALI,wp=wp,candidate=wp==7,code=key if wp!=14 else 'ZHIPU/GLM-5.3-Flash',tag='北京 · '+('输入 ≤ '+limit if limit else '在线推理'),maxIn={'128K':131072,'256K':262144,'1M':1048576}.get(limit),note='华北 2（北京）在线推理，未扣免费额度与批量折扣。'+('隐式缓存按普通输入的 20% 计。' if len(price)>2 else '未采用缓存折扣。')))
 if not {5,6}.issubset({x['wp'] for x in out}):raise ValueError()
 return out
def router():
 data={m['id']:m for m in json.loads(fetch(OR))['data']};out=[]
 families={'openai':'OpenAI','anthropic':'Anthropic','google':'Google','qwen':'阿里云','z-ai':'智谱','tencent':'腾讯','deepseek':'DeepSeek','thinkingmachines':'Thinking Machines','moonshotai':'Moonshot','minimax':'MiniMax'}
 for key,label,wp in [
 ('qwen/qwen3-30b-a3b','Qwen3 30B A3B',3),('qwen/qwen3.8-flash','Qwen3.8 Flash Next',7),('z-ai/glm-4.7-flash','GLM-4.7-Flash',13),('google/gemma-4-26b-a4b-it','Gemma 4 26B A4B IT',15),('thinkingmachines/inkling-2-mini','Inkling 2 Mini',19),('thinkingmachines/inkling-small','Inkling Small',20),('deepseek/deepseek-v4-flash','DeepSeek V4 Flash',12),('tencent/hy4-flash','Hy4 Flash',18),('qwen/qwen3.8-27b','Qwen3.8 27B',6),('qwen/qwen3.6-35b-a3b','Qwen3.6 35B A3B',5),('qwen/qwen3.5-122b-a10b','Qwen3.5 122B-A10B',4),('z-ai/glm-5.3-flash','GLM-5.3 Flash',14)]:
  m=data.get(key)
  if not m:continue
  pr=m['pricing'];p=[n(float(pr[v])*1e6) for v in ('prompt','completion','input_cache_read') if pr.get(v)!=None]
  if len(p)<2 or pr.get('prompt') is None or pr.get('completion') is None or float(pr.get('request',0)):continue
  limit=min([i['min_prompt_tokens'] for i in pr.get('overrides',[]) if 'min_prompt_tokens' in i] or [0])
  out.append(record('or'+key,label,families[key.split('/')[0]],p,'https://openrouter.ai/'+key,wp=wp,candidate=wp in (3,12,15,19,20) or (wp==7 and m.get('hugging_face_id')!='Qwen/Qwen3.8-Flash-Next'),currency='USD',code=key,cap=m.get('context_length'),maxIn=limit-1 if limit else None,tag='聚合平台 · 美元',note='平台目录起价，实际路由和服务商可能改变账单。未计缓存写入、存储、工具及多模态附加费。'+('权重标识 '+m['hugging_face_id'] if m.get('hugging_face_id') else '')))
 if len(out)<8:raise ValueError()
 return out
def ref(key,url,pat,wp,name,brand,seller,candidate=False,unit='Token'):
 s=fetch(url);content=s if key=='fal' else plain(s)
 p=re.search(pat,content).groups()
 date=re.search(r'verified (\w+ \d+, \d{4})|Data as of ([0-9-]+)',content)
 return [record(key,name,brand,p,url,wp=wp,candidate=candidate,unit=unit,currency='USD',tag=seller,code=name,note=('页面标注 '+(date[1] or date[2])+'。' if date else '')+('仅供预算参考，请向上游确认可用性和账单。' if unit=='Token' else '按指定规格的成片秒数计费，未计其他素材和生成失败的费用。'))]
SOURCES={
 'ali':('阿里云百炼',ALI,ali,3600),'or':('OpenRouter',OR,router,3600)}
def add(k,title,*args):
 SOURCES[k]=(title,args[0],lambda:ref(k,*args),3600)
add('q14','AI Model Directory','https://www.modeldirectory.dev/models/qwen2-5-14b-instruct',r'Together AI Qwen/Qwen2.5-14B-Instruct \$([\d.]+) \$([\d.]+)',1,'Qwen2.5-14B-Instruct','阿里云','Together AI')
for k,slug,wp,label,brand,seller in [('d14','deepseek-r1-distill-qwen-14b',10,'DeepSeek-R1-Distill-Qwen-14B','DeepSeek','Nscale'),('d70','deepseek-r1-distill-llama-70b',11,'DeepSeek-R1-Distill-Llama-70B','DeepSeek','DeepInfra'),('q32','qwen2-5-32b',2,'Qwen2.5-32B','阿里云','Nebius')]:
 add(k,'LLM Cost · '+seller,'https://llmcost.app/models/'+slug,seller+r' Input / 1M \$([\d.]+) Output / 1M \$([\d.]+)',wp,label,brand,seller,wp==2)
ORNITH='ornith-ai/Ornith-1.5-35B-A3B'
ORN_PAGE='https://models.dev/models/deepreinforce/ornith-1.5-35b-a3b/'
def ornith():
 # Reference only. A provider entry in the catalog does not prove live availability.
 m=json.loads(fetch('https://models.dev/api.json'))['runinfra']['models'][ORNITH]
 if m['id']!=ORNITH or m['canonical_model_id']!='deepreinforce/ornith-1.5-35b-a3b':raise ValueError('Ornith model mismatch')
 cost=m['cost']
 prices=[cost['input'],cost['output']]
 if cost.get('cache_read') is not None:prices.append(cost['cache_read'])
 if any(type(p) not in (float,int) for p in prices):raise ValueError('Invalid rate')
 stamp=datetime.strptime(m['last_updated'],'%Y-%m-%d').date().isoformat()
 return [record('orn','Ornith 1.5 35B A3B','Ornith',prices,ORN_PAGE,wp=22,code=ORNITH,
   unit='Token',currency='USD',tag='RunInfra · '+stamp,referenceOnly=True,candidate=True,
   cap=m['limit']['context'],note='第三方收录的历史价格，服务可用性和当前价格需向供应商确认。')]
SOURCES['orn']=('Models.dev · RunInfra',ORN_PAGE,ornith,3600)
add('ltx','LTX 官网','https://ltx.io/studio/platform/text-to-video-ai',r'Text-to-Video LTX-2.5 Pro.{1,120}?1280x720[^$]{0,100}\$([\d.]+) /sec',16,'LTX-2.5 Pro','Lightricks','文生视频 · 720p',True,'秒')
add('fal','fal','https://fal.ai/models/minimax/h3/text-to-video',r'Video costs [^"]{0,150}?\$([\d.]+)\*\* per second at \*\*2K\*\*',21,'MiniMax H3','MiniMax','文生视频 · 2K',True,'秒')
FX='https://www.chinamoney.com.cn/r/cms/www/chinamoney/data/fx/ccpr.json'
def get_rate(old):
 data=json.loads(fetch(FX))
 row,=[r for r in data['records'] if r.get('vrtEName')=='USD/CNY']
 stamp=datetime.strptime(data['data']['lastDate'],'%Y-%m-%d %H:%M').strftime('%Y-%m-%d %H:%M')
 value=n(row['price'])
 if data['head'].get('rep_code')!='200' or not 1<value<30 or stamp>now() or stamp<old.get('date',''):raise ValueError('Invalid or older FX data')
 return dict(date=stamp,value=value,checked=time.time(),last=now(),error=False)
LOCK=threading.Lock()
DB=json.loads(CACHE.read_text()) if CACHE.exists() else json.loads(SEED.read_text())
# Discard cached records from a retired provider before the first sync.
if DB['sources'].get('orn',{}).get('url')!=ORN_PAGE:
 DB['sources']['orn']=json.loads(SEED.read_text())['sources']['orn']
def sync(force=False):
 LOCK.acquire()
 try:
  def run(key):
   label,url,func,ttl=SOURCES[key];old=DB['sources'].get(key,{})
   if not force and time.time()-old.get('checked',0)<(ttl if not old.get('error') else 240):return None
   x=dict(old,title=label,url=url,interval=ttl,checked=time.time(),error=False)
   try:
    rows=[r for r in func() if 1<=r.get('wp',0)<=22]
    if not rows or len(set(r['id'] for r in rows))!=len(rows) or any(r.get('currency','CNY') not in ('CNY','USD') for r in rows):raise ValueError()
    x.update(rows=rows,last=now())
   except Exception:
    x['error']=True;x.setdefault('rows',[]);x.setdefault('last','')
   return key,x
  with concurrent.futures.ThreadPoolExecutor(6) as e:
   oldfx=DB.get('fx',{})
   task=e.submit(get_rate,oldfx) if force or time.time()-oldfx.get('checked',0)>(240 if oldfx.get('error') else 3600) else None
   updates=[u for u in e.map(run,SOURCES) if u]
   if task:
    try:DB['fx']=task.result()
    except Exception:DB['fx']=dict(oldfx,error=True,checked=time.time())
  if not updates and not task:return
  for key,x in updates:
   DB['sources'][key]=x
  DB['events']=[]
  try:
   tmp=CACHE.with_suffix('.tmp');tmp.write_text(json.dumps(DB,ensure_ascii=False,indent=2)+'\n',encoding='utf8');tmp.replace(CACHE)
  except OSError:pass
 finally:LOCK.release()
class Handler(BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def send(self,b,ctype='application/json'):
  self.send_response(200);self.send_header('Content-Type',ctype+'; charset=utf-8')
  self.send_header('Cache-Control','no-store');self.send_header('X-Content-Type-Options','nosniff')
  self.send_header('X-Frame-Options','SAMEORIGIN');self.send_header('Content-Length',str(len(b)));self.end_headers();self.wfile.write(b)
 def valid(self):
  return self.headers.get('Host')=='127.0.0.1:'+str(PORT)
 def do_GET(self):
  if not self.valid():return self.send_error(403)
  if self.path.split('?')[0]=='/sizing':return self.send((PUBLIC/'ai-sizing-tool.html').read_bytes(),'text/html')
  if self.path.split('?')[0]=='/':return self.send((PUBLIC/'ai-sizing-tool.html').read_bytes(),'text/html')
  if self.path=='/favicon.ico':return self.send(b'','image/x-icon')
  if self.path=='/prices':return self.send(json.dumps(DB,ensure_ascii=False).encode())
  if self.path=='/health':return self.send(b'{"sizingPublic":1}')
  self.send_error(404)
 def do_POST(self):
  if not self.valid() or self.headers.get('Origin')!='http://127.0.0.1:'+str(PORT) or self.path!='/sync' or self.headers.get('X-Fusion')!='1':return self.send_error(403)
  sync(self.headers.get('X-Manual')=='1')
  self.send(json.dumps(DB,ensure_ascii=False).encode())
if __name__=='__main__':
 if '--init' in sys.argv:
  sync(True);print([(k,len(x['rows']),x['error']) for k,x in DB['sources'].items()]);sys.exit()
 base='http://127.0.0.1:%d/'%PORT
 page=base+('sizing' if '--sizing' in sys.argv else '')+('?lang=en' if '--en' in sys.argv else '')
 try:srv=ThreadingHTTPServer(('127.0.0.1',PORT),Handler)
 except OSError:
  if b'sizingPublic' in subprocess.check_output(['curl','-qfsS','--noproxy','*','--max-time','2',base+'health']):
   webbrowser.open(page);sys.exit()
  raise
 print('AI Sizing Tool  ·  '+page+'\nKeep the terminal open. Press Control+C to stop.',flush=True)
 if '--silent' not in sys.argv:webbrowser.open(page)
 try:srv.serve_forever()
 except KeyboardInterrupt:pass
