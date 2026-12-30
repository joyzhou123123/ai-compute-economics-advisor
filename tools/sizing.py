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
# The release snapshot fixes the model IDs, units, price tiers and eligible providers.
# Remote responses may update amounts, never these mappings or the URLs to fetch.
SEED_DB=json.loads(SEED.read_text(encoding='utf8'))
SOURCES=SEED_DB['sources']
NUM=r'([0-9]+(?:\.[0-9]+)?)'
def captures(pattern,text):
 found=re.findall(pattern,text)
 if len(found)!=1:raise ValueError('报价缺失或不唯一')
 return [n(a) for a in (found[0] if isinstance(found[0],tuple) else [found[0]])]
def read_prices(key,row,page,text):
 code=row['code']
 if key=='or':
  model,=[m for m in page if m['id']==code]
  pricing=model['pricing']
  if model['context_length']!=row['cap'] or float(pricing.get('request',0)) or pricing.get('overrides'):
   raise ValueError('OpenRouter 报价条件不匹配')
  fields=['prompt','completion']
  if pricing.get('input_cache_read') is not None:fields.append('input_cache_read')
  return [n(float(pricing[f])*1e6) for f in fields]
 if key=='ali':
  # The generic table omits cache reads. Never infer a cache discount from it.
  if len(row['p'])>2:raise ValueError('需核验缓存单价')
  beijing=r'华北 2（北京） 模型 ID.{0,90}?输入单价（每百万 Token） 输出单价（每百万 Token）.{0,180}?'
  pair=NUM+' 元 '+NUM+r' 元 \2 元'
  if row.get('tier'):
   return captures(beijing+re.escape(code)+r' 0<Token≤128K '+pair+r' 无 128K<Token≤256K '+NUM+' 元 '+NUM+r' 元 \4 元',text)
  return captures(beijing+re.escape(code)+r' 0<Token≤256K '+pair,text)
 if key=='deepseek':
  if '模型 deepseek-flash (1) deepseek-v4-pro' not in text or '模型版本 DeepSeek-V4.1-Flash-1214 ' not in text:raise ValueError()
  slot={'offpeak':0,'peak':1}[row['slot']]
  return [captures('百万tokens'+label+' 空闲时段 '+NUM+r'元 [\d.]+元 高峰时段 '+NUM+'元',text)[slot]
          for label in ('输入 （缓存未命中）','输出','输入 （缓存命中）')]
 if key=='google':
  return captures(r'Gemma 4 26B Input \$'+NUM+r' Output \$'+NUM+r' Cache Hit \$'+NUM,text)
 if key=='glm':
  if code=='glm-4.7-flash' and 'GLM-4.7-Flash 200K 免费 免费 限时免费 免费' in text:return [0,0,0]
  if code=='glm-5.3-flash':return captures(r'GLM-5\.3-Flash 1M '+NUM+' '+NUM+' 限时免费 '+NUM+r' ',text)
 if key=='tinker':
  data,=re.findall(r'data-row-id="'+re.escape(code)+r'"(.*?)</tr>',page,re.S)
  return [captures('data-column="'+field+r'"[^>]*>\$'+NUM+'</td>',data)[0] for field in ('input','output','cached_input')]
 if key=='ltx':return captures(r'v2/text-to-video \. Model Resolution Cost per second .{0,285}ltx-2-5-pro 1280x720 (?:/ [0-9]+x[0-9]+ )+\$'+NUM,text)
 if key=='minimax':return captures(r'Output Video per second Input Video per second Input Image per image beyond free quota MiniMax-H3 [^$]{0,90} 2K \$'+NUM,text)
 raise ValueError('需人工核验官方计费表')
def prices_ok(p,ref):
 return (isinstance(p,list) and len(p)==len(ref)
         and all(type(a) in (int,float) and 0<=a<=1e8 for a in p)
         and (any(p[:2]) or not any(ref[:2])))
def refresh(key,old):
 if key=='hy':raise ValueError('腾讯混元价格待人工核验')
 page=fetch(SOURCES[key]['url'])
 if key=='or':page=json.loads(page)['data'];text=''
 else:text=plain(page.replace(r'\n',' '))
 rows=[]
 for row in old['rows']:
  try:
   p=read_prices(key,row,page,text)
   if not prices_ok(p[:len(row['p'])],row['p']):raise ValueError()
   item=dict(row,p=p[:len(row['p'])])
   if 'tier' in row:
    if not prices_ok(p[len(row['p']):],row['tier']['p']):raise ValueError()
    item['tier']=dict(row['tier'],p=p[len(row['p']):])
   elif len(p)!=len(row['p']):raise ValueError()
   item.pop('savedAt',None)
  except (ValueError,KeyError,TypeError,IndexError,OverflowError):
   item=dict(row,savedAt=row.get('savedAt',old['last']))
  rows.append(item)
 if all('savedAt' in r for r in rows) or (key=='deepseek' and any('savedAt' in r for r in rows)):
  raise ValueError('未取得完整有效报价')
 return rows
def compatible(data):
 if set(data['sources'])!=set(SOURCES) or data.get('events')!=[]:return False
 for key,src in SOURCES.items():
  x=data['sources'][key]
  if any(x[f]!=src[f] for f in ('url','title','interval')) or x['last']<src['last'] or len(x['rows'])!=len(src['rows']):return False
  if not isinstance(x['checked'],(int,float)) or not isinstance(x['error'],bool):return False
  for row,ref in zip(x['rows'],src['rows']):
   if not ref.get('savedAt',src['last'])<=row.get('savedAt',x['last'])<=x['last']:return False
   if not prices_ok(row['p'],ref['p']):return False
   normalized=dict(row,p=ref['p'])
   normalized.pop('savedAt',None)
   if 'tier' in ref:
    if not prices_ok(row['tier']['p'],ref['tier']['p']):return False
    normalized['tier']=dict(row['tier'],p=ref['tier']['p'])
   if normalized!={k:v for k,v in ref.items() if k!='savedAt'}:return False
 fx=data['fx']
 return 1<fx['value']<30 and fx['date']>=SEED_DB['fx']['date'] and isinstance(fx['checked'],(int,float))
FX='https://www.chinamoney.com.cn/r/cms/www/chinamoney/data/fx/ccpr.json'
def get_rate(old):
 data=json.loads(fetch(FX))
 row,=[r for r in data['records'] if r.get('vrtEName')=='USD/CNY']
 stamp=datetime.strptime(data['data']['lastDate'],'%Y-%m-%d %H:%M').strftime('%Y-%m-%d %H:%M')
 value=n(row['price'])
 if data['head'].get('rep_code')!='200' or not 1<value<30 or stamp>now() or stamp<old.get('date',''):raise ValueError('Invalid or older FX data')
 return dict(date=stamp,value=value,checked=time.time(),last=now(),error=False)
LOCK=threading.Lock()
DB=json.loads(SEED.read_text(encoding='utf8'))
if CACHE!=SEED and CACHE.exists():
 try:
  cached=json.loads(CACHE.read_text(encoding='utf8'))
  if compatible(cached):DB=cached
 except (OSError,ValueError,KeyError,TypeError,AttributeError):pass
def sync(force=False):
 LOCK.acquire()
 try:
  def run(key):
   old=DB['sources'][key];ttl=old['interval']
   if not force and time.time()-old.get('checked',0)<(ttl if not old.get('error') else 240):return None
   x=dict(old,checked=time.time(),error=False)
   try:
    rows=refresh(key,old)
    x.update(rows=rows,last=now())
   except Exception:x['error']=True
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
