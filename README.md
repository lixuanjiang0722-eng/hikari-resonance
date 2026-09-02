# Hikari Resonance

Windows-first, local-first GAL persistent-life prototype. This scaffold establishes the Tauri 2 + React + TypeScript shell, SQLite migration boundary, provider-neutral interfaces, and invariant tests. It intentionally contains no generated character, plot, or AI provider.

## Development

Requirements: Node.js 20+, Rust stable, and the Windows prerequisites required by Tauri 2.

```text
npm install
npm run dev
npm test
npm run tauri dev
```

SQLite migrations live in `src-tauri/migrations`. API keys must use the OS credential store and must never enter this database.

