"""Bridge a systemd-activated private Unix socket to an unprivileged shell."""

import errno
import fcntl
import os
import pty
import select
import signal
import struct
import termios


def write_all(fd: int, data: bytes) -> None:
    remaining = memoryview(data)
    while remaining:
        remaining = remaining[os.write(fd, remaining):]


def bridge(fd: int) -> None:
    pending = bytearray()
    while True:
        readable, _, _ = select.select([0, fd], [], [])
        if fd in readable:
            try:
                output = os.read(fd, 16384)
            except OSError as exc:
                if exc.errno != errno.EIO:
                    raise
                return
            if not output:
                return
            write_all(1, output)
        if 0 not in readable:
            continue
        chunk = os.read(0, 16384)
        if not chunk:
            return
        pending.extend(chunk)
        while len(pending) >= 5:
            kind, length = struct.unpack_from("!BI", pending)
            if (kind == 0 and length <= 65536) or (kind == 1 and length == 4):
                if len(pending) < 5 + length:
                    break
            else:
                return
            payload = bytes(pending[5:5 + length])
            del pending[:5 + length]
            if kind == 0:
                write_all(fd, payload)
            else:
                cols, rows = struct.unpack("!HH", payload)
                if 1 <= cols <= 512 and 1 <= rows <= 256:
                    fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", rows, cols, 0, 0))


def main() -> None:
    pid, fd = pty.fork()
    if pid == 0:
        os.chdir("/")
        os.environ["TERM"] = "xterm-256color"
        os.execv("/bin/bash", ["bash", "--noprofile", "--norc", "-i"])
    try:
        fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack("HHHH", 24, 80, 0, 0))
        bridge(fd)
    finally:
        os.close(fd)
        try:
            os.killpg(pid, signal.SIGKILL)
        except ProcessLookupError:
            pass
        try:
            os.waitpid(pid, 0)
        except ChildProcessError:
            pass


if __name__ == "__main__":
    main()
