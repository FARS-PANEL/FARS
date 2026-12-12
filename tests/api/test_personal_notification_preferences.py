from tests.api import client
from tests.api.helpers import auth_headers, create_admin, delete_admin


def test_personal_notification_preferences_are_account_scoped(access_token):
    operator = create_admin(access_token)
    account_url = "/api/admin"
    preferences = f"{account_url}/me/notifications"
    owner_headers = auth_headers(access_token)
    try:
        owner_before = client.get(account_url, headers=owner_headers).json()["notification_enable"]
        login = client.post("/api/admin/token", data={
            "username": operator["username"], "password": operator["password"],
        })
        assert login.status_code == 200
        headers = auth_headers(login.json()["access_token"])
        assert client.patch(preferences, json={"create": False}).status_code == 401
        assert client.patch(preferences, headers=headers, json={"admin_id": 1, "create": False}).status_code == 422
        result = client.patch(preferences, headers=headers, json={"create": False})
        assert result.status_code == 200, result.text
        assert result.json()["create"] is False
        assert result.json()["delete"] is True
        assert client.get(account_url, headers=headers).json()["notification_enable"]["create"] is False
        assert client.get(account_url, headers=owner_headers).json()["notification_enable"] == owner_before
    finally:
        delete_admin(access_token, operator["username"])
