"""Offline regression checks for the standalone server command."""
import io
import subprocess
import tarfile
import tempfile
import unittest
import zipfile
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "fars-panel"
SQL = b"-- MySQL dump\nCREATE TABLE admins (id INT);\nCREATE TABLE users (id INT);"


class RecoveryTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)

    def verify(self, path, command="restore", ok=True):
        result = subprocess.run(["bash", SCRIPT, command, path, "--check"], capture_output=True, text=True)
        self.assertEqual(result.returncode == 0, ok, result.stderr)
        self.assertNotIn("Traceback", result.stderr)
        return result.stdout

    def archive(self, files):
        path = self.root / "backup.zip"
        with zipfile.ZipFile(path, "w") as archive:
            for name, value in files.items():
                archive.writestr(name, value)
        return path

    def test_raw(self):
        path = self.root / "my backup.sql"
        path.write_bytes(SQL)
        self.assertIn("mysql", self.verify(path))
        path.write_bytes(b"-- PostgreSQL database dump\n" + SQL)
        self.assertIn("postgres", self.verify(path, "migrate-pasarguard"))
        path.write_bytes(b"BEGIN TRANSACTION;\n" + SQL)
        self.assertIn("sqlite", self.verify(path))
        path.write_bytes(b"")
        self.verify(path, ok=False)

    def test_manual(self):
        self.verify(self.archive({"database.sql": SQL, "format": "fars-panel-manual-mysql-v1\n"}))
        self.verify(self.archive({"backup/data.sql": SQL, "backup/.env": "SUBSCRIPTION_PATH=sub"}), "migrate-pasarguard")

    def test_unsafe(self):
        for entries in ({"../a.sql": SQL}, {"a.sql": SQL, "b.sql": SQL}, {"format": "unknown"}, {"database-data.tar": ""}):
            self.verify(self.archive(entries), ok=False)

    def test_managed(self):
        stream = io.BytesIO()
        with tarfile.open(fileobj=stream, mode="w") as tar:
            tar.addfile(tarfile.TarInfo("sample"))
        entries = {"format": "fars-panel-volume-backup-v1\n", ".env": "", ".installer.env": "FARS_DATABASE=mysql\n",
                   "panel-data.tar": stream.getvalue(), "database-data.tar": stream.getvalue()}
        self.verify(self.archive(entries))
        stream = io.BytesIO()
        with tarfile.open(fileobj=stream, mode="w") as tar:
            tar.addfile(tarfile.TarInfo("../invalid"))
        self.verify(self.archive({"database.sql": SQL, "panel-data.tar": stream.getvalue()}), ok=False)


if __name__ == "__main__":
    unittest.main()
