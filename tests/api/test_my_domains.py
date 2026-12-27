import pytest
from types import SimpleNamespace
from fastapi import HTTPException,FastAPI
from fastapi.testclient import TestClient
from app import my_domains as m
from app.routers import my_domains as api

@pytest.fixture()
def client(tmp_path,monkeypatch):
    monkeypatch.setattr(m,"root",tmp_path/"store")
    async def premium():
        return True
    monkeypatch.setattr(m,"premium_active",premium)
    async def targets():
        return dict(panel="admin.unit.test",sub="links.unit.test")
    async def valid(r,target):
        return True
    monkeypatch.setattr(api,"destinations",targets)
    monkeypatch.setattr(api,"verify_dns",valid)
    a=SimpleNamespace(is_owner=True,id=3,custom_api_key_id=None)
    app=FastAPI()
    app.include_router(api.router)
    app.dependency_overrides[api.get_current_session]=lambda:a
    app.add_middleware(m.DomainGate)
    @app.get("/"+m.subscription_env_settings.path+"/test")
    async def sub():
        return m.scope_admin.get()
    with TestClient(app) as c:
        yield c,a

def test_domains(client):
    c,a=client
    path="/api/my-domains"
    def post(action,status=200,**opts):
        r=c.post(path,json=dict(action=action,**{"kind":"sub",**opts}))
        assert r.status_code==status
        return r.json()
    post("install",422,value="https://foo.test/x")
    post("install",422,value="links.unit.test")
    a.is_owner=False
    post("install",403)
    m.grant(3,True)
    post("install",422,value="../foo")
    for kind in ("sub","panel"):
        r=post("install",kind=kind,value=kind+".user.test")["records"][kind]
        key=dict(host=r["host"],kind=kind)
        assert not r["active"] and "nonce" not in r
        post("install",409,kind=kind,value=kind+".user.test")
        post("enable",409,value="bad",**key)
        post("default",409,**key)
        url="https://"+r["host"]
        proof=c.get(url+m.probe_path+"/"+r["proof"]).text
        post("enable",value=proof,**key)
        assert post("default",**key)["records"][kind]["default"]
        assert c.get(url+path).status_code==(200 if kind=="panel" else 404)
        sub=c.get(url+"/"+m.subscription_env_settings.path+"/test")
        if kind=="panel":
            assert sub.status_code==404
            redirect=c.get(url+"/",follow_redirects=False)
            assert redirect.status_code==302 and redirect.headers["location"].startswith("/")
        else:
            assert sub.json()==3
        a.id=4
        m.grant(4,True)
        post("remove",409,**key)
        a.id=3
        assert not post("disable",**key)["records"][kind]["default"]
        assert c.get(url+path).status_code==404
        post("remove",**key)
        assert c.get(url+m.probe_path+"/"+r["proof"]).status_code==404
    m.grant(3,False)
    post("install",403)

def test_license(client,monkeypatch):
    async def inactive():
        return False
    monkeypatch.setattr(m,"premium_active",inactive)
    c,a=client
    assert c.post("/api/my-domains",json={"action":"install","kind":"sub"}).status_code==403

def test_dns_rejection(client,monkeypatch):
    async def invalid(*args):
        return False
    monkeypatch.setattr(api,"verify_dns",invalid)
    c,a=client
    path="/api/my-domains"
    h="sub.user.test"
    r=c.post(path,json=dict(action="install",kind="sub",value=h)).json()["records"]["sub"]
    proof=c.get("https://"+h+m.probe_path+"/"+r["proof"]).text
    result=c.post(path,json=dict(action="enable",kind="sub",host=h,value=proof))
    assert result.json()["detail"]=="dns"
    assert not c.get(path).json()["records"]["sub"]["active"]

def test_panel_scope():
    t=m.panel_admin.set(2)
    try:
        m.check_panel(2)
        with pytest.raises(HTTPException):
            m.check_panel(1)
    finally:
        m.panel_admin.reset(t)

def test_owner_settings(client,monkeypatch):
    async def missing():
        return dict(panel="",sub="")
    monkeypatch.setattr(api,"destinations",missing)
    c,a=client
    path="/api/my-domains"
    values={"panel":"https://panel.unit.test/","sub":"sub.unit.test"}
    assert c.get(path).json()["owner"]
    assert c.put(path,json={**values,"sub":"https://sub.unit.test/token"}).status_code==422
    assert c.put(path,json=values).json()["targets"]["panel"]=="panel.unit.test"
    a.is_owner=False
    m.grant(3,True)
    assert c.put(path,json=values).status_code==403
    assert c.get(path).json()["targets"]["sub"]=="sub.unit.test"
    a.is_owner=True
    assert c.put(path,json={"sub":"","panel":""}).json()["targets"]==dict(panel="",sub="")
