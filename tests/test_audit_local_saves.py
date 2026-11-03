import sqlite3
from contextlib import closing
import tempfile
import unittest
from pathlib import Path
from scripts.audit_local_saves import audit_one, digest


class AuditTests(unittest.TestCase):
    def test_snapshot_and_lineage(self):
        with tempfile.TemporaryDirectory() as dirname:
            root = Path(dirname)
            db_path = root / "sample.sqlite3"
            sql_path = root / "0005.sql"
            sql_path.write_text("SELECT 1;\n", encoding="utf-8")
            with closing(sqlite3.connect(db_path)) as conn:
                conn.execute("CREATE TABLE _sqlx_migrations(version INTEGER, description TEXT, success INTEGER, checksum BLOB)")
                conn.execute("CREATE TABLE character_messages(id TEXT)")
                conn.execute("INSERT INTO _sqlx_migrations VALUES (5, 'test', 1, ?)", (bytes.fromhex(digest(sql_path)),))
                conn.execute("INSERT INTO character_messages VALUES ('fixture')")
                conn.commit()
            out = audit_one(db_path, root, {"TEST_0005": digest(sql_path)})
            self.assertEqual(out["migration_0005_lineage"], "TEST_0005")
            self.assertEqual(out["backup_integrity"], "ok")
            self.assertEqual(out["tracked_row_counts_only"]["character_messages"], 1)
            self.assertTrue((root / out["backup_filename"]).is_file())

    def test_source_must_exist(self):
        with tempfile.TemporaryDirectory() as dirname:
            root = Path(dirname)
            with self.assertRaises(FileNotFoundError):
                audit_one(root / "missing.sqlite3", root, {})
            self.assertFalse((root / "missing.sqlite3").exists())


if __name__ == "__main__":
    unittest.main()
