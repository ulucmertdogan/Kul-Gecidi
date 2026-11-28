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
    idle=lambda: pg.wait_for_function("()=>!playing||document.getElementById('ozan')||document.getElementById('final')",timeout=60000)
    c('begin'); pg.wait_for_timeout(300)
    c('new'); pg.wait_for_timeout(200)
    if not os.environ.get('NORMAL'): c('fast')
    if team:
        for t in team: c('pick/'+t)
    else: c('recommended')
    c('start'); pg.wait_for_timeout(300)
    t0=time.time(); actions=0; overflow=0; ozans=0
    for guard in range(900):
        if pg.evaluate("(()=>{const o=document.getElementById('ozan');if(!o)return false;o.click();o.click();return true})()"):
            ozans+=1; pg.wait_for_timeout(350); continue
        scr=pg.evaluate('s.screen')
        if scr in('win','loss'): break
        if scr=='reward':
            k=pg.evaluate("(()=>{const lo=s.party.filter(u=>u.hp).reduce((a,u)=>a+u.hp/u.max,0)/4<.55;let i=s.offer.findIndex(o=>o.kind===(lo?'heal':'relic'));return i<0?0:i;})()")
            c('reward/'+str(k)); pg.wait_for_timeout(150); continue
        if scr=='map':
            k=pg.evaluate("(()=>{const ok=choices(s),row=s.map[s.row+1];const lo=s.party.some(u=>!u.hp||u.hp<u.max*.6);const pref=ok.find(i=>row[i].type===(lo?'rest':'event'))??ok.find(i=>row[i].type==='fight')??ok[0];return pref;})()")
            c('msel/'+str(k)); pg.wait_for_timeout(80); c('go/'+str(k)); pg.wait_for_timeout(250); continue
        if scr=='event':
            k=pg.evaluate("canChoose(s,0)?0:1"); c('ev/'+str(k)); pg.wait_for_timeout(150); continue
        if scr=='rest':
            c('rest/heal'); pg.wait_for_timeout(150); continue
        if scr=='shop':
            k=pg.evaluate("s.stock.findIndex(o=>!o.sold&&s.kor>=o.price&&o.kind!=='heal')")
            if k>=0: c('buy/'+str(k))
            c('leave'); pg.wait_for_timeout(150); continue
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
    # final: sesler, seçim (sesleri bırak → ilk kahraman), son ve epilog
    finals=[]
    for guard in range(40):
        if pg.evaluate("!playing&&!document.getElementById('ozan')&&!document.getElementById('final')"): break
        f=pg.evaluate("(()=>{const f=document.getElementById('final');if(f){const b=f.querySelector('[data-f^=hero]')||f.querySelector('[data-f=free]');const k=b.dataset.f;b.click();return k}const o=document.getElementById('ozan');if(o){const t=o.querySelector('p').textContent;o.click();o.click();return 'ozan'}return ''})()")
        if f: finals.append(f)
        pg.wait_for_timeout(400)
    if finals: print('final:',finals,'boy:',pg.evaluate("JSON.stringify(boy)"),'baslik:',pg.evaluate("document.querySelector('.result h2')?.textContent"))
    res=pg.evaluate("({has3d:Scene3D.has3d(),seed:s.seed,screen:s.screen,row:s.row,fights:s.fights,rewards:s.rewards,combos:s.combos,party:s.party.map(u=>u.id+' '+u.hp+'/'+u.max),kor:s.kor})")
    print(json.dumps(res,ensure_ascii=False),'actions',actions,'secs',round(time.time()-t0),'overflow',overflow,'ozan',ozans,'errors',errs[:5])
    b.close()
