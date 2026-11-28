# Kül Geçidi · tarayıcı uçtan uca testi (Playwright + Chrome).
# Kullanım: python3 tests/tarayici_test.py [Sınıf,Sınıf,Sınıf,Sınıf] [genişlik]
# Ortam: CHROME=/yol/chrome, NOGL=1 (WebGL kapalı), NORMAL=1 (Hızlı kapalı)
import sys, json, time, os
from playwright.sync_api import sync_playwright
html='file://'+os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','index.html')
team=sys.argv[1].split(',') if len(sys.argv)>1 else None
W=int(sys.argv[2]) if len(sys.argv)>2 else 390
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=(['--disable-webgl','--disable-3d-apis'] if os.environ.get('NOGL') else ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']))
    pg=b.new_page(viewport={'width':W,'height':844})
    errs=[]
    pg.on('pageerror',lambda e: errs.append(str(e)))
    pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto(html); pg.evaluate('localStorage.clear()'); pg.goto(html); pg.wait_for_timeout(500)
    c=lambda q: pg.evaluate("q=>{const b=document.querySelector('[data-do=\"'+q+'\"]');if(!b||b.disabled)return false;b.click();return true}",q)
    idle=lambda: pg.wait_for_function('()=>!playing',timeout=60000)
    c('new'); pg.wait_for_timeout(200)
    if not os.environ.get('NORMAL'): c('fast')
    if team:
        for t in team: c('pick/'+t)
    else: c('recommended')
    c('start'); pg.wait_for_timeout(300)
    t0=time.time(); actions=0; overflow=0
    for guard in range(400):
        scr=pg.evaluate('s.screen')
        if scr in('win','loss'): break
        if scr=='reward':
            c('reward/'+pg.evaluate("REWARDS[s.step][s.step===0?1:0][0]")); pg.wait_for_timeout(200); continue
        if scr=='path':
            c('path/safe'); pg.wait_for_timeout(200); continue
        # battle: pick a move via engine
        mv=pg.evaluate('''()=>{
          for(const a of s.party){ if(!a.hp||a.acted)continue;
            let best=null;
            for(const k of [1,0,2]){const ts=valid(s,a,k);if(!ts.length)continue;const b=ability(a,k);
              if(b.reach==='ally'||b.reach==='self'){ if(b.kind==='shield'||b.kind==='guard'){const tgt=alive(s.enemies).map(e=>e.intent&&e.intent.big&&!e.intent.cancel&&e.intent.target).find(Boolean); if(tgt&&ts.some(u=>u.id===tgt)) return [a.id,k,tgt];} if(b.kind==='clean'||b.kind==='hot'||b.kind==='bark'){const low=ts.filter(u=>u.hp<u.max*.6).sort((x,y)=>x.hp-y.hp)[0]; if(low) return [a.id,k,low.id];} continue;}
              const t=ts.slice().sort((x,y)=>x.hp-y.hp)[0]; if(!best)best=[a.id,k,t.id];}
            if(best)return best;}
          return null;}''')
        if not mv:
            c('end'); idle(); continue
        a,k,t=mv
        c('unit/'+a); c('skill/'+str(k)); c('unit/'+t)
        if not c('confirm'): c('back'); c('end')
        idle(); actions+=1
        sw=pg.evaluate('document.documentElement.scrollWidth')
        if sw>W: overflow+=1
    res=pg.evaluate("({has3d:Scene3D.has3d(),screen:s.screen,fights:s.fights,rewards:s.rewards,combos:s.combos,party:s.party.map(u=>u.id+' '+u.hp+'/'+u.max),route:s.route})")
    print(json.dumps(res,ensure_ascii=False),'actions',actions,'secs',round(time.time()-t0),'overflow',overflow,'errors',errs[:5])
    b.close()
