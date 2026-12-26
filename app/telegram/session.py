from aiogram.client.session.aiohttp import AiohttpSession

from app.utils.ssl_context import create_outbound_ssl_context


class NativeTLSAiohttpSession(AiohttpSession):
    """Use native OpenSSL with system and certifi roots for Telegram HTTPS."""

    def __init__(self, proxy=None, limit: int = 100, **kwargs):
        """Initialize aiogram and apply the scoped outbound SSL context."""
        super().__init__(proxy=proxy, limit=limit, **kwargs)


        self._connector_init["ssl"] = create_outbound_ssl_context()
