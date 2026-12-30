import os, tempfile, base64, zlib, struct, logging, asyncio
from pydantic import BaseModel, ConfigDict, Field, field_validator
from app.personal_subscription import base, granted, premium_active

def clean_png(s):
    if not s:
        return ""
    prefix = "data:image/png;base64,"
    if not s.startswith(prefix):
        raise ValueError("PNG required")
    raw = base64.b64decode(s[len(prefix):],validate=True)
    magic = b"\x89PNG\r\n\x1a\n"
    if not raw.startswith(magic):
        raise ValueError("Invalid PNG")
    pos, data, header = 8, bytearray(), None
    while pos+12 <= len(raw):
        size = int.from_bytes(raw[pos:pos+4],"big")
        kind = raw[pos+4:pos+8]
        block = raw[pos+8:pos+8+size]
        pos += size+12
        if pos>len(raw) or zlib.crc32(kind+block)!=int.from_bytes(raw[pos-4:pos],"big"):
            raise ValueError("Invalid PNG chunk")
        if kind==b'IHDR' and pos==33 and block[:8]==struct.pack(">II",192,192) and block[8:] in (b'\x08\x06\0\0\0',b'\x08\x02\0\0\0'):
            header=block
        elif header and kind==b'IDAT':
            data.extend(block)
        elif header and kind==b'IEND' and size==0 and pos==len(raw):
            break
        elif not header or not kind[0]&32:
            raise ValueError("Use a 192px RGB or RGBA icon")
    else:
        raise ValueError("Incomplete PNG")
    stride=192*(4 if header[9]==6 else 3)+1
    decoder=zlib.decompressobj()
    try:
        pixels=decoder.decompress(data,192*stride+1)
    except zlib.error as exc:
        raise ValueError("Invalid image") from exc
    if not decoder.eof or decoder.unused_data or len(pixels)!=192*stride or max(pixels[::stride])>4:
        raise ValueError("Invalid pixels")
    def chunk(tag,content):
        return struct.pack(">I",len(content))+tag+content+struct.pack(">I",zlib.crc32(tag+content))
    png=magic+chunk(b'IHDR',header)+chunk(b'IDAT',zlib.compress(pixels))+chunk(b'IEND',b'')
    return prefix+base64.b64encode(png).decode()

class Branding(BaseModel):
    model_config=ConfigDict(extra="forbid",str_strip_whitespace=True)
    name:str=Field(default="",max_length=64)
    icon:str=Field(default="",max_length=220000)

    @field_validator("name")
    @classmethod
    def printable(cls,value):
        if any(ord(x)<32 or 127<=ord(x)<=159 or 0x202a<=ord(x)<=0x202e or 0x2066<=ord(x)<=0x2069 for x in value):
            raise ValueError("Invalid app name")
        return value

    @field_validator("icon")
    @classmethod
    def icon_check(cls,value):
        return clean_png(value)

def path(key):
    return base/("app-default.json" if key is None else f"app-{int(key)}.json")

def read_brand(key):
    try:
        return Branding.model_validate_json(path(key).read_bytes())
    except FileNotFoundError:
        return Branding()

def write_brand(key,value):
    base.mkdir(mode=0o700,parents=True,exist_ok=True)
    dest=path(key)
    if value==Branding():
        dest.unlink(missing_ok=True)
        return
    with tempfile.NamedTemporaryFile(dir=base,delete=False) as f:
        try:
            f.write(value.model_dump_json().encode())
            f.flush()
            os.replace(f.name,dest)
        finally:
            if os.path.exists(f.name):
                os.unlink(f.name)

async def effective_brand(key):
    async def load(k):
        try:
            return await asyncio.to_thread(read_brand,k)
        except (ValueError,OSError):
            logging.warning("Invalid app branding")
            return Branding()
    default=await load(None)
    if key is None or not path(key).is_file() or not await premium_active():
        return default
    if not granted(key):
        from app.db import GetDB
        from app.db.models import Admin
        from sqlalchemy import select
        async with GetDB() as db:
            if await db.scalar(select(Admin.role_id).where(Admin.id==key))!=1:
                return default
    personal=await load(key)
    return Branding(name=personal.name or default.name,icon=personal.icon or default.icon)
