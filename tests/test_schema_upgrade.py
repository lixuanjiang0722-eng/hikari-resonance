"""SQLite-only migration regression on synthetic saves; NEVER uses actual user databases."""
import sqlite3
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

MIGRATIONS = Path(__file__).resolve().parents[1] / "src-tauri" / "migrations"


def apply(conn, n):
    files = sorted(MIGRATIONS.glob("*.sql"))
    for path in files:
        if int(path.name[:4]) == n:
            conn.executescript(path.read_text(encoding="utf-8"))
            return
    raise AssertionError(f"missing migration {n}")


def make_base(conn, stop):
    conn.execute("PRAGMA foreign_keys=ON")
    for n in range(1, stop + 1):
        apply(conn, n)
    world = conn.execute(
        "SELECT value FROM database_metadata WHERE key='active_world_id'"
    ).fetchone()[0]
    # Synthetic pre-existing data to verify each step is additive.
    if stop >= 3:
        conn.execute(
            """INSERT INTO reality_tasks
               (id,world_id,title,description,status,priority,category,
                created_at,updated_at,completed_at)
               VALUES ('old-task',?,'old item',NULL,'pending','medium',
                       'study','time','time',NULL)""",
            (world,),
        )
    if stop >= 5:
        conn.execute(
            """INSERT INTO character_messages
               (id,world_id,character_id,role,content,created_at,reply_to)
               VALUES ('old-human',?,'hikari','player','historical test','time',NULL)""",
            (world,),
        )
        conn.execute(
            """INSERT INTO character_messages
               (id,world_id,character_id,role,content,created_at,reply_to)
               VALUES ('old-ai',?,'hikari','character','legacy AI-Hikari','time','old-human')""",
            (world,),
        )
    conn.commit()
    return world


class UpgradeTests(unittest.TestCase):
    def test_upgrade_all_real_audit_starting_versions(self):
        for version in (2, 3, 4, 5):
            with self.subTest(start_version=version), tempfile.TemporaryDirectory() as d:
                with closing(sqlite3.connect(str(Path(d) / "fixture.db"))) as db:
                    world = make_base(db, version)
                    for n in range(version + 1, 8):
                        apply(db, n)
                    self.assertEqual(
                        db.execute(
                            "SELECT value FROM database_metadata WHERE key='active_world_id'"
                        ).fetchone()[0], world
                    )
                    self.assertEqual(
                        db.execute(
                            "SELECT value FROM database_metadata WHERE key='schema_version'"
                        ).fetchone()[0], "7"
                    )
                    self.assertEqual(db.execute("PRAGMA integrity_check").fetchone()[0], "ok")
                    self.assertEqual(db.execute("PRAGMA foreign_key_check").fetchall(), [])
                    self.assertEqual(
                        db.execute("SELECT COUNT(*) FROM approved_npcs").fetchone()[0], 0
                    )
                    self.assertEqual(
                        db.execute("SELECT COUNT(*) FROM npc_turns").fetchone()[0], 0
                    )
                    if version >= 3:
                        self.assertEqual(db.execute(
                            "SELECT COUNT(*) FROM reality_tasks WHERE id='old-task'"
                        ).fetchone()[0], 1)
                    if version >= 5:
                        self.assertEqual(db.execute(
                            "SELECT COUNT(*) FROM character_messages"
                        ).fetchone()[0], 2)
                    if version >= 4:
                        self.assertEqual(db.execute(
                            "SELECT COUNT(*) FROM app_settings"
                        ).fetchone()[0], 1)

    def test_db_enforces_non_player_npc_authority(self):
        with tempfile.TemporaryDirectory() as d:
            with closing(sqlite3.connect(str(Path(d) / "fixture.db"))) as db:
                world = make_base(db, 6)
                self.assertEqual(db.execute("SELECT COUNT(*) FROM approved_npcs").fetchone()[0], 0)
                with self.assertRaises(sqlite3.IntegrityError):
                    db.execute(
                        "INSERT INTO approved_npcs(world_id,npc_id,display_name,canon_version,profile_json,approved_at,discovered_by_player) VALUES (?, 'hikari', 'Wrong', '1', '{}', 'time',1)",
                        (world,),
                    )
                db.execute(
                    "INSERT INTO approved_npcs(world_id,npc_id,display_name,canon_version,profile_json,approved_at,discovered_by_player) VALUES (?, 'npc_test_001', 'Fixture NPC', '1', '{}', 'time',1)",
                    (world,),
                )
                db.execute(
                    "INSERT INTO npc_threads VALUES ('thread-1', ?, 'npc_test_001', 'time')",
                    (world,),
                )
                with self.assertRaises(sqlite3.IntegrityError):
                    db.execute(
                        """INSERT INTO npc_turns
                           VALUES('wrong','thread-1','NPC','hikari','npc_model',
                                  'hello','PLAYER','time',NULL)"""
                    )
                with self.assertRaises(sqlite3.IntegrityError):
                    db.execute(
                        """INSERT INTO npc_turns
                           VALUES('wrong2','thread-1','NPC','npc_other','npc_model',
                                  'hello','PLAYER','time',NULL)"""
                    )
                with self.assertRaises(sqlite3.IntegrityError):
                    db.execute(
                        """INSERT INTO npc_turns
                           VALUES('wrong3','thread-1','PLAYER','hikari','npc_model',
                                  'hello','PLAYER','time','req-1')"""
                    )
                db.execute(
                    """INSERT INTO npc_turns
                       VALUES('p1','thread-1','PLAYER','hikari','human_input',
                              '你好','PLAYER','time','req-1')"""
                )
                db.execute(
                    """INSERT INTO npc_turns
                       VALUES('n1','thread-1','NPC','npc_test_001','npc_model',
                              '今天挺忙','DISCOVERED','time',NULL)"""
                )
                with self.assertRaises(sqlite3.IntegrityError):
                    db.execute("UPDATE npc_turns SET content = 'rewrite' WHERE turn_id = 'n1'")
                self.assertEqual(
                    db.execute("SELECT COUNT(*) FROM npc_turns").fetchone()[0], 2
                )

    def test_no_legacy_data_is_automatically_relabelled(self):
        with tempfile.TemporaryDirectory() as d:
            with closing(sqlite3.connect(str(Path(d) / "fixture.db"))) as db:
                make_base(db, 5)
                apply(db, 6)
                self.assertEqual(db.execute("SELECT COUNT(*) FROM character_messages").fetchone()[0], 2)
                self.assertEqual(db.execute("SELECT COUNT(*) FROM npc_turns").fetchone()[0], 0)
                self.assertEqual(db.execute("SELECT COUNT(*) FROM npc_threads").fetchone()[0], 0)


if __name__ == "__main__":
    unittest.main()
