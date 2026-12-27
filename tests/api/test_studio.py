import sqlite3,json
from types import SimpleNamespace
import pytest
from fastapi import HTTPException
from app.routers import studio as s, sales_bot as bot
from app import my_domains as m

def test_slots(tmp_path,monkeypatch):
    monkeypatch.setattr(bot,'data_dir',lambda:tmp_path)
    for i in [0,1,2,0]:
        token=bot.slot.set(i)
        try:
            bot.base.mkdir(parents=True,exist_ok=True)
            bot.save({'owner':i})
            assert bot.read()=={'owner':i}
            assert bot.config.path()==bot.sales_root(i)/'sales/settings.json'
        finally:bot.slot.reset(token)

def test_seal():
    body=s.seal(b'only-test','long-password')
    assert s.unseal(body,'long-password')==b'only-test'
    for b in (body,body[:-2]):
        with pytest.raises(HTTPException):s.unseal(b,'wrong-password')

def test_failover():
    pair={'sub':dict(active=True,default=True,failover=True,failures=3),'sub2':dict(active=True,healthy=True,default=False)}
    assert m.preferred(pair,'sub') is pair['sub2']
    pair['sub']['failures']=0
    assert m.preferred(pair,'sub') is pair['sub']

def test_studio_db(tmp_path,monkeypatch):
    monkeypatch.setattr(bot,'data_dir',lambda:tmp_path)
    bot.base.mkdir(parents=True)
    file=tmp_path/bot.MEMBER
    file.parent.mkdir()
    d=dict(owner=4,url='https://panel.test',token='123456:example',admin_id=9,generation='one',revision='rev')
    bot.save(d)
    req=SimpleNamespace(headers={'origin':d['url'],'host':'panel.test','x-bot-revision':'rev'})
    def call(action,**kw):return s.execute(req,SimpleNamespace(id=4),s.Task(action=action,**kw))
    with sqlite3.connect(file) as c:
        c.executescript("""create table payments(id,user_id,amount,status,method,created);
        insert into payments values(1,2,500,'spent','wallet',CURRENT_TIMESTAMP);
        create table products(id,title,price,active,gb,days);
        insert into products values(8,'A',230,1,4,30);
        create table users(id,username,balance,ref_earned,banned,is_reseller,reseller_pct,lang);
        create table tickets(id,user_id,subject,status);
        create table codes(id,code,kind,amount,percent,used,max_uses,active);
        create table menu_buttons(id,label);
        create table settings(key,value);""")
    call('price',key=8,amount=800)
    call('cost',amount=100)
    call('discount',text='TEST',key=10,amount=20)
    result=call('summary')
    assert result['net']==400 and result['products'][0]['price']==800
    assert result['codes'][0]['percent']==20
    f=call('backup',password='topsecret-pass')['file']
    assert s.unseal((s.archive(d)/f).read_bytes(),'topsecret-pass').startswith(b'PK')
    req.headers['host']='wrong.test'
    with pytest.raises(HTTPException):call('summary')

def test_health_requires_premium(monkeypatch):
    import asyncio
    from unittest.mock import AsyncMock
    monkeypatch.setattr(m,'premium_active',AsyncMock(return_value=False))
    with pytest.raises(HTTPException) as e:
        asyncio.run(s.health(SimpleNamespace(is_owner=True,id=1)))
    assert e.value.status_code==403
