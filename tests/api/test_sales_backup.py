import json,time,sqlite3,io,zipfile
from unittest.mock import AsyncMock
from fastapi import HTTPException
from app.routers import sales_bot as bot
from tests.api import client
from tests.api.helpers import auth_headers

def test_bot_roundtrip(access_token,monkeypatch,tmp_path):
    base=tmp_path/'sales'
    base.mkdir()
    monkeypatch.setattr(bot,'base',base)
    monkeypatch.setattr(bot,'config',base/'settings.json')
    db=tmp_path/bot.MEMBER
    db.parent.mkdir()
    with sqlite3.connect(db) as c:
        c.execute('create table users(id integer primary key)')
        c.execute('insert into users values(1)')
    d=dict(owner=client.get("/api/admin",headers=auth_headers(access_token)).json()["id"],url='https://testserver',token='123456:mocksecret',generation='example',revision='first',paused=False)
    bot.save(d)
    headers=dict(auth_headers(access_token),origin=d['url'],**{'x-bot-revision':'first','x-confirm-restore':'RESTORE'})
    def post(path,body=b''):
        return client.post('/api/sales-bot/'+path,headers=headers,content=body)
    gate=AsyncMock(side_effect=HTTPException(403))
    monkeypatch.setattr(bot,'require_split',gate)
    assert post('backup').status_code==403
    assert post('restore').status_code==403
    gate.side_effect=None
    res=post('backup')
    assert res.status_code==200,res.text[:100]
    assert 'no-store' in res.headers['cache-control']
    with zipfile.ZipFile(io.BytesIO(res.content)) as z:
        assert set(z.namelist())=={bot.MEMBER,'manifest.json'}
        assert b'mocksecret' not in z.read('manifest.json')
    assert post('restore',res.content).status_code==409
    d['paused']=True;bot.save(d)
    monkeypatch.setattr(bot,'state',lambda:dict(state='paused',generation=d['generation']))
    with sqlite3.connect(db) as c:c.execute('insert into users values(2)')
    assert post('restore',b'wrong').status_code==422
    d['token']='999999:mocksecret';bot.save(d)
    assert post('restore',res.content).status_code==422
    d['token']='123456:mocksecret';bot.save(d)
    assert post('restore',res.content).status_code==200
    assert post('restore',res.content).status_code==409
    assert bot.read()['paused'] and bot.read()['token']==d['token']
    with sqlite3.connect(db) as c:assert c.execute('select * from users').fetchall()==[(1,)]
    headers['x-bot-revision']=bot.read()['revision']
    safe=post('backup?previous=true')
    assert safe.status_code==200
    assert post('restore',safe.content).status_code==200
    with sqlite3.connect(db) as c:assert c.execute('select * from users').fetchall()==[(1,),(2,)]
    headers['x-bot-revision']=bot.read()['revision']
    def legacy(data):
        result=io.BytesIO()
        with zipfile.ZipFile(result,'w') as archive:
            archive.writestr('sales/settings.json',json.dumps({'token':'123456:old-secret'}))
            archive.writestr(bot.MEMBER,data)
        return result.getvalue()
    assert post('restore',legacy(b'invalid'*128)).status_code==422
    with zipfile.ZipFile(io.BytesIO(res.content)) as source:
        original=source.read(bot.MEMBER)
    assert post('restore',legacy(original)).status_code==200
    assert bot.read()['token']==d['token']
    with sqlite3.connect(db) as c:assert c.execute('select * from users').fetchall()==[(1,)]
    headers['x-bot-revision']=bot.read()['revision']
    headers['origin']='https://different.example'
    assert post('backup').status_code==403
    assert post('restore',legacy(original)).status_code==403
