"""Run from repository root with Python Playwright and WebKit installed."""
import json, os, subprocess
from playwright.sync_api import sync_playwright

url = 'http://localhost/company-law-game/'
old = subprocess.check_output(['git','show','030efd0:index.html'])
# Serve the exact static files under a project subpath without external access.
from pathlib import Path
def serve(route):
    name = route.request.url.removeprefix(url).split("?")[0]
    if name == 'trial':
        return route.fulfill(path=os.environ['TRIAL'])
    if name == 'legacy':
        return route.fulfill(body=old, content_type='text/html; charset=utf-8')
    if name and name not in files:
        return route.abort()
    route.fulfill(path=name or 'index.html')

files = {str(f) for pattern in ['*.js','*.css','assets/*.jpg'] for f in Path('.').glob(pattern)}
def complete(i, practice=False):
    result = ev('''i=>{
      const click=sel=>{if(!document.querySelector(sel))throw Error(i+sel);document.querySelector(sel).click()}
      if(s.room!==T[i][0])click('section button.primary')
      if(s.room!==T[i][0]||s.step!==i)throw Error('navigation '+i)
      document.querySelectorAll('section input[type=checkbox]').forEach(el=>el.click())
      document.querySelectorAll('section select').forEach(el=>el.value='yes')
      if(i===2)s.shares.forEach((v,j)=>$('pay'+j).value=v*s.price)
      if(i===9){
        for(const n of [0,5,1,4,2,7,3,6])click('[onclick="flip('+n+')"]')
        for(const n of [0,1])click('[onclick="allocate('+n+')"]')
        click('[onclick="approveBudget()"]');click('[onclick="compromise()"]')
      }
      if(i>=12){
        click('section button[onclick*="NEW"]')
        if($('amount'))$('amount').value=({16:200,24:30,26:30,31:10})[i]
      }
      for(const btn of document.querySelectorAll('section label+button:not(.primary):not([onclick])')){
        const before=$('record')?.value
        btn.click()
        if(!$('counsel').open)throw Error('advisor')
        for(let q=0;q<4;q++)$('counsel').querySelectorAll('button')[q].click();$("counsel").lastElementChild.click()
        if($('record')?.value!==before)throw Error('draft')
      }
      click('section button.primary')
      return [s.step,err,!!replay?.result]
    }''',i)
    assert result==[i if practice else i+1,'',practice],(i,result)

with sync_playwright() as pw:
    browser=pw.webkit.launch(executable_path=os.getenv('WEBKIT_BIN'))
    p=browser.new_page(viewport={'width':820,'height':1180},has_touch=True,is_mobile=True)
    p.set_default_timeout(3500)
    errors=[]
    p.on('pageerror',lambda e: (errors.append(str(e)),print(e)))
    p.route('**/*', serve)
    ev=p.evaluate
    p.goto(url+'legacy')
    p.locator('section button.primary').tap()
    legacy=ev("localStorage.getItem('companylaw-v03')")
    assert json.loads(legacy)['step']==1
    p.goto(url)
    assert ev('s.step')==1
    p.locator('#tools button').first.tap()
    p.locator('#counsel button').last.tap()
    ev("tab('settings')")
    with p.expect_download() as info:
        p.get_by_text('匯出存檔',exact=True).tap()
    data=json.loads(info.value.path().read_text())
    assert data==ev('s')
    def upload(obj):
        p.locator('input[type=file]').first.set_input_files(dict(name='save.json',mimeType='application/json',buffer=json.dumps(obj).encode()))
        p.wait_for_timeout(100)
    upload({'version':3})
    assert ev('s')==data and ev('err').startswith('匯入失敗')
    upload(json.loads(legacy))
    p.reload()
    assert ev('s.step')==1 and ev('s.tab')=='office'
    ev("tab('settings')")
    upload(data)
    p.reload()
    assert ev('s')==data
    assert ev("localStorage.getItem('companylaw-v03')")==legacy
    print('legacy, download, invalid import, round trip OK')
    p.on('dialog',lambda d:d.accept())
    p.get_by_text('重新開始',exact=True).tap()
    assert ev('T.length')==35
    for i in range(35):
        if i==12:
            ev("go('法務部')")
            p.locator('#record').fill('保留草稿')
            p.locator('#tools button').first.tap()
            p.locator('#counsel button').last.tap()
            assert p.locator('#record').input_value()=='保留草稿'
        if i==13:
            baseline=ev('s')
            del baseline['progress']
        if i==16:
            ev("go('財務部');$('record').value='保留草稿';execute()")
            assert ev("!!err && $('record').value==='保留草稿'")
        if i==20:
            p.set_viewport_size({'width':1180,'height':820})
        complete(i)
        assert ev('document.body.scrollWidth<=innerWidth')
    assert ev('s.cash')==3000000
    print('35 main OK')
    ev("tab('case');startCase();advance();advance();advance();advance();restore();tab('journal')")
    ev('''()=>{window.writes=0;const original=Storage.prototype.setItem;
        Storage.prototype.setItem=function(...args){window.writes++;return original.apply(this,args)}}''')
    before=ev('s')
    stored=ev('localStorage.getItem(KEY)')
    assert before['cases']==['通知保障危機']
    for i in range(35):
        ev("i=>document.querySelectorAll('.archive')[i].children[3].click()",i)
        ev("$('back').click()")
        assert ev('s')==before
        ev("i=>document.querySelectorAll('.archive')[i].querySelector('button').click()",i)
        complete(i,True)
        assert ev('localStorage.getItem(KEY)')==stored
        ev("$('back').click()")
        assert ev('s')==before and ev('localStorage.getItem(KEY)')==stored
    ev("replayTask(28,'法律複習')")
    assert ev("$('counsel').open")
    assert ev('writes')==0
    p.reload()
    assert ev('s')==before
    print('35 replay + exit, crisis, reload OK')
    ev("tab('settings')")
    del before['starts']
    upload(before)
    ev("replayTask(11,'完整重玩')")
    assert ev('s.authorized')==20000
    complete(11,True)
    ev("exitReplay();replayTask(0,'完整重玩')")
    p.wait_for_function("document.images[0]?.naturalWidth>0")
    ev("document.images[0].src='./missing.jpg'")
    p.get_by_text('暫用插圖未載入',exact=False).first.wait_for()
    ev("exitReplay();tab('settings');restoreBackup(legacy)")
    assert ev('s.step')==1
    ev("tab('settings');restoreBackup(KEY+'-backup')")
    assert ev('s.step')==35
    if os.getenv('TRIAL'):
        ev('localStorage.clear()')
        p.goto(url+'trial')
        p.locator('section button.primary').tap()
        trial=ev('s')
        assert trial['step']==1 and trial['snapshots']
        p.goto(url)
        assert ev('s.snapshots')==trial['snapshots']
        assert ev("JSON.parse(localStorage.getItem(legacy))")==trial
        ev("tab('journal');replayTask(0,'完整重玩')")
        complete(0,True)
        ev("exitReplay()")
        assert ev('s.step')==1
        print('trial import + replay OK')
    ev("x=>{localStorage.clear();localStorage.setItem(KEY,JSON.stringify(x))}",baseline)
    p.goto(url+'?test=preferred')
    assert ev('s.step===13 && !!dev && !!$("record")')
    assert ev('JSON.parse(localStorage.getItem(KEY))')==baseline
    p.locator('#record').fill('test')
    p.get_by_text('重置本任務',exact=True).tap()
    assert p.locator('#record').input_value()==''
    complete(13)
    p.locator('#devbar button').last.tap()
    assert ev('s.step===13 && !dev')
    assert ev('JSON.parse(localStorage.getItem(KEY))')==baseline
    ev('save()')
    p.reload()
    assert ev("JSON.parse(localStorage.getItem(KEY+'-before-ids'))")==baseline
    main=ev('s')
    assert main['progress']['current']=='preferred'
    assert all(main[k]==v for k,v in baseline.items())
    ev('''()=>{window.writes=0;const original=Storage.prototype.setItem;
        Storage.prototype.setItem=function(...args){window.writes++;return original.apply(this,args)}}''')
    p.locator('#developer').tap()
    p.locator('#chapter').select_option('1')
    p.locator('#pick').select_option('9')
    p.locator('#picker button.primary').tap()
    ev("flip(0);resetTask()")
    assert ev('s.side.open.length===0')
    for i in range(35):
        ev('i=>jump(i)',i)
        assert ev('s.docs.length===s.step && s.relations.length>0')
        if i==13:
            assert ev('s.authorized===30000 && s.cash===1000000 && s.journal.length===13')
        complete(i)
    ev('exitTest()')
    assert ev('writes')==0 and ev('s')==main and ev('JSON.parse(localStorage.getItem(KEY))')==main
    assert ev('''()=>{
      const x=clone(s);x.step=2;
      order.unshift('inserted'); order.splice(order.indexOf('preferred'),1);order.push('preferred')
      const ok=migrate(x).step===13 && x.progress.done.length===13
      return ok && resolveProgress({done:[...order.slice(1)],current:null},order)==='inserted'
    }''')
    p.reload()
    complete(13)
    assert ev("s.progress.current==='impairment'")
    print('35 developer jumps, reset, migration, order, isolation OK')
    assert not errors, errors
    print('WebKit',browser.version,'PASS')
    browser.close()
