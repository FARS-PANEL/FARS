from app.traffic_policy import compile_policy,TAG
from app.routers.subscription import check_browser_access
from starlette.requests import Request
from unittest.mock import patch
import vpn142

def test_domain_rules():
    cfg=dict(inbounds=[dict(protocol='shadowsocks'),dict(protocol='dokodemo-door')],outbounds=[dict(protocol='freedom')],routing={'rules':[{'outboundTag':'direct'}]})
    res=compile_policy(cfg,['ir'],['ir'],geoip_available=['ir'])
    assert 'sniffing' not in cfg['inbounds'][0]
    assert 'sniffing' not in res['inbounds'][1]
    assert res['inbounds'][0]['sniffing']['routeOnly']
    assert 'tls' in res['inbounds'][0]['sniffing']['destOverride']
    assert [r['outboundTag'] for r in res['routing']['rules']]==[TAG,TAG,'direct']
    assert 'domain:ir' in res['routing']['rules'][0]['domain']
    assert compile_policy(cfg)==cfg

def test_status_after_disconnect():
    with patch.object(vpn142,'wanted',return_value=False):
        assert vpn142.verified({'warp':'ready'})['warp']=='off'

async def test_html_excluded():
    r=Request(dict(type='http',headers=[(b'accept',b'application/json, text/html;q=0')]))
    with patch('app.routers.subscription.subscription_settings') as settings:
        await check_browser_access(r)
        settings.assert_not_called()
