#!/usr/bin/env python3
"""Read-only discovery and consistent backups for Hikari Resonance SQLite saves.

Requires only Python's standard library. Never imports the app or runs SQLx migrations.
It reports schema metadata and row COUNTS, never chat contents, secrets or Reality values.

Usage (PowerShell, AFTER locating the real file):
  python scripts/audit_local_saves.py --db "C:\\path\\to\\hikari-resonance.sqlite3" \\
      --backup-dir "D:\\HikariResonanceBackups" \\
      --variant-11 "D:\\HikariResonance\\worktrees\\task-005-playable-hikari\\src-tauri\\migrations\\0005_character_messages.sql"

Use a separate --variant-12 path for the alternative no-AI branch.
Generated backups contain all private data; NEVER commit or upload them.
"""
from __future__ import annotations

import argparse
from contextlib import closing
import hashlib
import json
import sqlite3
import sys
import uuid
from pathlib import Path
from urllib.parse import quote


TRACKED_TABLES = (
    "worlds", "world_events", "reality_tasks", "app_settings",
    "character_messages", "conversation_messages",
)


def digest(path: Path) -> str:
    return hashlib.sha384(path.read_bytes()).hexdigest().upper()


def readonly_connection(path: Path) -> sqlite3.Connection:
    # Never create a source database. Avoid immutable=1 because it can ignore WAL.
    uri = "file:" + quote(path.resolve().as_posix(), safe="/:") + "?mode=ro"
    conn = sqlite3.connect(uri, uri=True, timeout=10)
    conn.execute("PRAGMA query_only=ON")
    return conn


def existing_tables(db: sqlite3.Connection) -> set[str]:
    return {row[0] for row in db.execute(
        "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name"
    )}


def schema_columns(db: sqlite3.Connection, table: str) -> list[str]:
    # Only call with a constant, known table name; no untrusted SQL identifiers.
    if table not in {"character_messages", "conversation_messages"}:
        return []
    return [row[1] for row in db.execute(f"PRAGMA table_info({table})")]


def audit_one(source_path: Path, backup_dir: Path,
              variant_hashes: dict[str, str]) -> dict[str, object]:
    if not source_path.is_file():
        raise FileNotFoundError("Source SQLite file does not exist; no database was created")
    if not backup_dir.is_dir():
        raise FileNotFoundError("Backup directory does not exist; create it explicitly")

    # A SQLite online backup is a consistent snapshot even with a live WAL writer.
    unique = uuid.uuid4().hex[:10]
    destination = backup_dir / f"{source_path.stem}.audit-{unique}.sqlite3"
    # Destination must be a new file, and cannot accidentally overwrite a save.
    with closing(readonly_connection(source_path)) as src:
        dst = sqlite3.connect(str(destination))
        try:
            src.backup(dst, pages=128, sleep=0.05)
            dst.commit()
        except BaseException:
            dst.close()
            destination.unlink(missing_ok=True)
            raise
        else:
            dst.close()

    try:
        with closing(readonly_connection(destination)) as snap:
            integrity = [row[0] for row in snap.execute("PRAGMA integrity_check")]
            if integrity != ["ok"]:
                raise RuntimeError("Backup failed SQLite integrity check")
            tables = existing_tables(snap)
            migrations: list[dict[str, object]] = []
            if "_sqlx_migrations" in tables:
                for version, description, success, checksum in snap.execute(
                    "SELECT version, description, success, hex(checksum) "
                    "FROM _sqlx_migrations ORDER BY version"
                ):
                    migrations.append({
                        "version": int(version),
                        "description": str(description),
                        "success": bool(success),
                        # Checksum is metadata, never the contents of user messages.
                        "checksum_sha384": str(checksum),
                    })
            fifth = [m for m in migrations if m["version"] == 5 and m["success"]]
            if not fifth:
                lineage = "NO_APPLIED_0005"
            elif len(fifth) != 1:
                lineage = "MULTIPLE_VERSION_0005_ROWS"
            else:
                matching = [name for name, checksum in variant_hashes.items()
                            if checksum == fifth[0]["checksum_sha384"]]
                lineage = matching[0] if len(matching) == 1 else "UNKNOWN_0005_CHECKSUM"

            counts = {
                table: snap.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
                for table in TRACKED_TABLES if table in tables
            }
            columns = {
                table: schema_columns(snap, table)
                for table in ("character_messages", "conversation_messages")
                if table in tables
            }
            return {
                "database_filename": source_path.name,
                "source_path_sha256_prefix": hashlib.sha256(
                    str(source_path.resolve()).encode("utf-8")
                ).hexdigest()[:12],
                "backup_filename": destination.name,
                "backup_directory": str(backup_dir.resolve()),
                "backup_integrity": "ok",
                "migration_0005_lineage": lineage,
                "migration_metadata": migrations,
                "tables": sorted(tables),
                "tracked_row_counts_only": counts,
                "message_table_columns_only": columns,
                "WARNING": "Backup contains private data. Never commit or upload it.",
            }
    except BaseException:
        # Keep a failed snapshot for manual recovery; don't overwrite or touch source.
        raise


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--db", type=Path, action="append", required=True,
                        help="Actual SQLite save; may be passed multiple times")
    parser.add_argument("--backup-dir", type=Path, required=True,
                        help="Existing private folder OUTSIDE the git repository")
    parser.add_argument("--variant-11", type=Path,
                        help="Exact PR #11 0005 migration file, if present locally")
    parser.add_argument("--variant-12", type=Path,
                        help="Exact PR #12 0005 migration file, if present locally")
    args = parser.parse_args(argv)

    hashes = {}
    for label, path in (("PR11_0005", args.variant_11), ("PR12_0005", args.variant_12)):
        if path is not None:
            if not path.is_file():
                parser.error(f"{label} SQL file not found; no fallback guesses allowed")
            hashes[label] = digest(path)

    reports = []
    for source in args.db:
        try:
            reports.append(audit_one(source, args.backup_dir, hashes))
        except (sqlite3.Error, OSError, RuntimeError) as exc:
            # Never leak DB contents or credentials. The path is not printed.
            reports.append({
                "database_filename": source.name,
                "status": "FAILED",
                "reason_type": type(exc).__name__,
                "message": "Read-only audit or backup failed; do not proceed with migration.",
            })
    print(json.dumps({"source": "local_readonly_backup_audit",
                      "variant_hashes": hashes, "reports": reports},
                     ensure_ascii=False, indent=2))
    return 1 if any(report.get("status") == "FAILED" for report in reports) else 0


if __name__ == "__main__":
    sys.exit(main())
