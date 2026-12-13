"""Run from project root. F100 is an external local path, never a fixture."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
base='http://localhost/company-law-game/'
with sync_playwright() as pw:
    b=pw.webkit.launch(executable_path=os.getenv('WEBKIT_BIN'))
    p=b.new_page(viewport={'width':820,'height':1180},has_touch=True,is_mobile=True)
    p.set_default_timeout(9000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:print(m.text[:150]) if m.type=='error' else None)
    def route(r):
        url=r.request.url
        path=url.removeprefix(base).split('?')[0] or 'index.html'
        assert url.startswith(base) and r.request.method=='GET'
        assert Path(path).suffix in ['.html','.css','.js','.jpg','.mjs']
        r.fulfill(path=path)
    p.route('**/*',route)
    p.goto(base+'?test=preferred')
    ev=p.evaluate
    assert ev('slots.every((id,i)=>{lesson=i;return pageList().length&&pageList().every(n=>n>0&&n<=268)})')
    p.locator('#record').fill('草稿')
    p.locator('#tools button').first.tap()
    p.locator('#counsel .guide button').tap()
    p.wait_for_function('!loading')
    p.locator('#pdfInput').set_input_files(os.environ['F100'])
    def wait(n):
        p.wait_for_function("n=>+$('slide').dataset.page===n && $('slide').width>0",arg=n)
    try:wait(13)
    except:
        print(p.locator('#pdfStatus').inner_text(),errors)
        raise
    assert ev("verified&&pdf.numPages===268")
    assert ev("new Set($('slide').getContext('2d').getImageData(0,0,600,360).data).size>10")
    p.locator('#next').tap()
    wait(14)
    p.locator('#prev').tap()
    wait(13)
    p.locator('#more').tap()
    p.wait_for_function("parseFloat($('slide').style.width)>$('paper').clientWidth")
    p.locator('#expand').tap()
    assert ev("reader.classList.contains('wide')")
    p.locator('#pageNo').fill('268')
    p.locator('#pageNo').press('Enter')
    wait(268)
    p.locator('#slides .top button').last.tap()
    p.locator('#counsel button').last.tap()
    assert p.locator('#record').input_value()=='草稿'
    p.reload()
    p.locator('section .guide button').tap()
    wait(13)
    p.locator('#directory').select_option('3')
    wait(8)
    p.locator('#directory').select_option('')
    wait(13)
    p.on('dialog',lambda d:d.accept())
    ev("$('forget').click()")
    p.wait_for_function('!pdf')
    assert ev("localStorage.length===0") and not errors,errors
    print('WebKit F100 PASS',b.version)
    b.close()
