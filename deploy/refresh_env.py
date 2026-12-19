"""Rebuild the local dotenv from the release template without executing its contents."""
import argparse
import os
import re
import tempfile
from pathlib import Path

ENTRY = re.compile(r'^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$')
ALIAS = {'PASARGUARD_DB_ENGINE': 'FARS_DB_ENGINE'}


def render(template, old):
    values = {}
    original = {}
    for number, line in enumerate(old.splitlines(), 1):
        if not line.strip() or line.lstrip().startswith('#'):
            continue
        match = ENTRY.fullmatch(line)
        if not match:
            raise ValueError(f'Unsupported .env line {number}; original file kept')
        key, value = match.groups()
        if value.startswith(("'", '"', '`')):
            quote = re.escape(value[0])
            if not re.fullmatch(quote + r'(?:\\.|[^' + quote + r'\\])*' + quote + r'\s*(?:#.*)?', value):
                raise ValueError(f'Unsupported multiline value on line {number}; original file kept')
        if key in ALIAS and ALIAS[key] in values:
            continue
        key = ALIAS.get(key, key)
        if key in values:
            del values[key]
        values[key] = value
        original[key] = value
    # Keep assignment order if Compose expands references between variables.
    references = any('$' in v and not v.startswith("'") for v in values.values())
    output = []
    for line in template.splitlines():
        match = ENTRY.fullmatch(line.removeprefix('#').lstrip())
        if not match:
            output.append(line)
            continue
        key = match[1]
        if key in values and (not references or (key == 'PANEL_URL_PREFIX' and not values[key])):
            output.append(f'{key}={values.pop(key)}')
        elif not line.startswith('#'):
            if key not in original and key == 'PANEL_URL_PREFIX':
                output.append('PANEL_URL_PREFIX=')
            else:
                output.append('# ' + line)
        else:
            output.append(line)
    if values:
        output += ['', '## Local settings retained by FARS PANEL']
        output.extend(f'{k}={v}' for k, v in values.items())
    return '\n'.join(output).rstrip('\n') + '\n'


def refresh(path, template, check=False):
    if path.is_symlink() or not path.is_file() or path.stat().st_nlink != 1:
        raise ValueError('A regular, unlinked .env file is required')
    stat = path.stat()
    old = path.read_bytes()
    new = render(template.read_text(encoding='utf-8'), old.decode('utf-8-sig')).encode()
    if check or new == old:
        return
    with tempfile.NamedTemporaryFile(dir=path.parent, prefix='.env.', delete=False) as tmp:
        name = Path(tmp.name)
        try:
            tmp.write(new)
            tmp.flush()
            if os.geteuid() == 0:
                os.fchown(tmp.fileno(), stat.st_uid, stat.st_gid)
            os.fchmod(tmp.fileno(), 0o600)
            os.fsync(tmp.fileno())
            if path.is_symlink() or path.read_bytes() != old:
                raise ValueError('.env changed during update; retry')
            os.replace(name, path)
        finally:
            name.unlink(missing_ok=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('env', type=Path)
    parser.add_argument('template', type=Path)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    try:
        refresh(args.env, args.template, args.check)
    except (ValueError, OSError) as exc:
        raise SystemExit(f'FARS PANEL: {exc}') from None
