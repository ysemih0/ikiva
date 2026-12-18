#!/usr/bin/env python3
"""Real browser + loopback Node/SQLite; synthetic mail is captured in a private temp directory. No external SMTP."""
from contextlib import ExitStack
from pathlib import Path
from tempfile import TemporaryDirectory
import importlib.util
import os, secrets, sqlite3, subprocess, sys
from time import sleep
from playwright.sync_api import sync_playwright, expect
sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('responsive',ROOT/'scripts/qa-responsive.py')
legacy = importlib.util.module_from_spec(spec); spec.loader.exec_module(legacy)
URL = 'http://127.0.0.1:8793'
# Restrict the capture seam to the isolated launcher: production has no OTP-read route or debug flag.
LAUNCHER = r"""
import { writeFileSync,readFileSync } from 'node:fs';
import {env,server} from './server/node.mjs';
import {createEmailAuth} from './server/email-auth.mjs';
const store=process.env.QA_DIR;
const transport={providerNotice:{tr:'Bu yerel testte e-posta gönderilmez.',en:'Email is captured inside this local test.'},send:async d=>{
  if (!/^qa[a-z]+@example\.test$/.test(d.to)) throw Error('Invalid test mailbox');
  writeFileSync(store+'/'+d.purpose+'.code',d.code,{mode:0o600});
}};
let previous;
function apply() {
  const mode=readFileSync(store+'/mode','utf8');
  const b=mode!=='on';
  env.EMAIL_AUTH=mode==='paused'?'on':'off';
  env.MAIL_ACCOUNT=createEmailAuth(env.DB.sqlite,env.AUTH_PEPPER,b?null:transport);
  previous=mode;
}
apply();
server.prependListener('request',()=>{if(previous!==readFileSync(store+'/mode','utf8')) apply();});
server.listen(8793,'127.0.0.1');
"""
def context(browser,width=390,language='tr-TR'):
    return browser.new_context(viewport={'width':width,'height':844 if width<768 else 850},locale=language,
        is_mobile=width<768,has_touch=width<768)
def field(page,name): return page.locator(f'input[name="{name}"]:visible')
def click(page,label): page.get_by_role('button',name=label,exact=True).click()
def form_click(page,label): page.locator('form:visible').get_by_role('button',name=label,exact=True).click()
def join(page,name,pw,email=None):
    if email: field(page,'email').fill(email)
    field(page,'username').fill(name); field(page,'password').fill(pw); field(page,'age').fill('26')
    field(page,'terms').check(); field(page,'informed').check(); page.wait_for_timeout(1600)
def get_code(page,store,purpose,pw=None):
    expect(page.get_by_role('heading',name='Gelen kutunu kontrol et')).to_be_visible()
    expect(field(page,'code')).to_be_focused()
    expect(page.locator('.mail-controls button').first).to_be_disabled()
    legacy.no_overflow(page,'OTP '+purpose)
    for _ in range(25):
        if (store / (purpose+'.code')).is_file(): break
        sleep(.1)
    raw=(store/(purpose+'.code')).read_text().strip()
    assert len(raw)==6 and raw.isascii() and raw.isdigit()
    field(page,'code').fill(raw)
    if pw: field(page,'password').fill(pw)
    form_click(page,'Kodu doğrula')
def sign_in(page,ident,pw):
    page.goto(URL); page.locator('.ik-head .outline').click()
    field(page,'username').fill(ident);field(page,'password').fill(pw);form_click(page,'Giriş yap')
def main():
  with TemporaryDirectory(prefix='ikiva-mail-ui-') as name,ExitStack() as stack,sync_playwright() as pw:
    store=Path(name); db=store/'test.sqlite'; (store/'mode').write_text('on')
    subprocess.run(['node','server/migrate.mjs',str(db)],cwd=ROOT,check=True,stdout=subprocess.DEVNULL)
    env={**os.environ,'DB_FILE':str(db),'QA_DIR':name,'PORT':'8793','PUBLIC_SCHEME':'http',
         'STATIC_DIR':str(ROOT/'dist'),'RATE_LIMITS':'off','QA_ONLY':'isolated','EMAIL_AUTH':'off',
         'AUTH_PEPPER':secrets.token_hex(32),'MODERATOR_HASH':secrets.token_hex(32)}
    server=legacy.start(stack,['node','--input-type=module','-e',LAUNCHER],env=env)
    legacy.healthy(server,URL)
    with pw.chromium.launch(**({'executable_path':os.environ['IKIVA_CHROMIUM']} if os.environ.get('IKIVA_CHROMIUM') else {})) as br:
      errors=[]
      def open_page(width=390,language='tr-TR'):
        c=context(br,width,language);page=c.new_page();page.set_default_timeout(6000)
        page.on('pageerror',lambda e: errors.append(type(e).__name__));return page
      p=open_page(320); p.goto(URL); p.locator('.ik-head .outline').click()
      expect(p.get_by_role('heading',name='Kayıt olmadan kullan')).to_be_visible()
      click(p,'Kayıt ol');legacy.no_overflow(p,'320px signup')
      pw1=secrets.token_urlsafe(16);pw2=secrets.token_urlsafe(16)
      join(p,'qa_browser',pw1,'qainbox@example.test');form_click(p,'Doğrulama kodu iste')
      get_code(p,store,'signup');expect(p.get_by_text('Seni tanıyalım.')).to_be_visible()
      assert legacy.call(p,'me')['emailVerified'] is True
      assert not p.get_by_role('heading',name='Kurtarma anahtarını sakla').count()
      legacy.call(p,'logout')
      sign_in(p,'qainbox@example.test',pw1);expect(p.get_by_text('Seni tanıyalım.')).to_be_visible()
      legacy.call(p,'logout')
      sign_in(p,'qa_browser',pw1);expect(p.get_by_text('Seni tanıyalım.')).to_be_visible()
      # Clear only synthetic cooldowns, simulating a reset requested a day later.
      with sqlite3.connect(db) as sql: sql.execute("DELETE FROM limits WHERE key LIKE 'mail:%'")
      deep=open_page(1280); deep.goto(URL);deep.locator('.ik-head .outline').click();click(deep,'Şifremi unuttum')
      field(deep,'email').fill('qainbox@example.test');deep.wait_for_timeout(1600);form_click(deep,'Doğrulama kodu iste')
      get_code(deep,store,'reset',pw2);expect(deep.get_by_text('Şifren güncellendi. Yeni şifrenle giriş yapabilirsin.')).to_be_visible()
      p.goto(URL);expect(p.locator('.ik-head')).to_be_visible()
      sign_in(p,'qainbox@example.test',pw2);expect(p.get_by_text('Seni tanıyalım.')).to_be_visible()
      print('PASS 320/1280: verified signup, username and email login, password reset and previous session invalidation')
      # Choose the distinct no-account compatibility route, create a card invite, preserve it on conversion.
      g=open_page();g.goto(URL);g.locator('.ik-head .outline').click()
      g.get_by_role('button',name='Uyum kartı',exact=False).click()
      g.locator('[name=name]').fill('Misafir QA');field(g,'age').fill('31');field(g,'terms').check();field(g,'informed').check()
      g.wait_for_timeout(1600);form_click(g,'Başla');legacy.finish_card_assessment(g)
      click(g,'Karşılaştırma daveti oluştur');expect(g.get_by_role('heading',name='Birlikte karşılaştırın')).to_be_visible()
      click(g,'Davet bağlantısı oluştur');expect(g.get_by_role('textbox',name='Davet bağlantısı')).to_be_visible()
      token=legacy.call(g,'links')['list'][0]['token']
      g.get_by_role('button',name='Geri',exact=True).click();legacy.nav(g,'Profil');click(g,'Kalıcı hesaba geç')
      field(g,'email').fill('qaguest@example.test');field(g,'username').fill('qa_guest');field(g,'password').fill(pw1)
      form_click(g,'Doğrulama kodu iste');get_code(g,store,'claim')
      expect(g.get_by_text('E-postan doğrulandı. Adresin profilinde görünmez.')).to_be_visible()
      assert legacy.call(g,'links')['list'][0]['token']==token
      bio=g.locator('textarea[maxlength="400"]');bio.fill('Kalıcı profil denemesi')
      bio.locator('xpath=ancestor::form').get_by_role('button',name='Kaydet',exact=True).click()
      expect(g.get_by_role('status')).to_have_text('Kaydedildi.')
      assert legacy.call(g,'me')['p']['bio']=='Kalıcı profil denemesi'
      print('PASS guest comparison, invite creation, verify-and-convert retains invite and profile; save after revision change')
      (store/'mode').write_text('off');l=open_page();l.goto(URL+'/kayit');join(l,'qa_legacy',pw1);form_click(l,'Hesabı aç')
      expect(l.get_by_role('heading',name='Kurtarma anahtarını sakla')).to_be_visible()
      click(l,'Kaydettim, devam et');expect(l.get_by_text('Seni tanıyalım.')).to_be_visible()
      city=l.locator('input[list=cities]');city.fill('Kocaeli');city.press('Tab');l.get_by_role('button',name='Devam',exact=True).click()
      expect(l.locator('.test')).to_be_visible();l.locator('.testbar').get_by_role('button',name='Kapat',exact=True).click()
      # Refresh stays on Profile instead of redirecting to the unfinished test.
      (store/'mode').write_text('on');l.reload();expect(l.locator('.hero-me')).to_be_visible()
      l.get_by_text('Kurtarma e-postası ekle',exact=True).click()
      field(l,'email').fill('qalegacy@example.test');field(l,'password').fill(pw1);form_click(l,'Doğrulama kodu iste');get_code(l,store,'link')
      expect(l.get_by_text('E-postan doğrulandı. Adresin profilinde görünmez.')).to_be_visible()
      expect(l.get_by_text('Kurtarma anahtarını yenile',exact=True)).not_to_be_visible()
      assert legacy.call(l,'me')['emailVerified'] is True
      en=open_page(375,'en-US');en.goto(URL+'/en');en.locator('.ik-head .outline').click()
      en.get_by_role('button',name='Sign up',exact=True).click()
      expect(en.get_by_text('Email address',exact=True)).to_be_visible();legacy.no_overflow(en,'375px English')
      expect(en.get_by_role('link',name='How is my email used?')).to_have_attribute('href','/en/privacy')
      (store/'mode').write_text('paused');en.goto(URL+'/kayit')
      expect(en.get_by_text('Email verification is temporarily unavailable.',exact=False)).to_be_visible()
      expect(field(en,'password')).not_to_be_visible()
      expect(en.get_by_role('heading',name='Continue without an account')).to_be_visible()
      click(en,'Sign in');expect(field(en,'password')).to_be_visible()
      assert not errors,errors
      print('PASS legacy fallback, verified migration with current password, EN mobile layout, privacy link, paused signup, guest + login still available, no page crashes')
if __name__=='__main__': main()
