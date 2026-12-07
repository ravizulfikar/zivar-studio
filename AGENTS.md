# Instruksi Agent (Zivar Database Studio)

## Project

- Client database desktop (Electron 45 + electron-vite 6, React 19, TypeScript 7, CodeMirror) untuk PostgreSQL, MySQL/MariaDB, SQL Server, dan SQLite (`pg`, `mysql2`, `mssql`, `node-sqlite3-wasm`, tunnel `ssh2`). Repo publik `ravizulfikar/zivar-studio`, lisensi MIT.
- Struktur: `src/main/` (main process: `db/`, `dump.ts`, `transfer.ts`, `store.ts`, `updates.ts`), `src/preload/`, `src/renderer/` (UI React), `src/shared/` (logika bersama: `ddl.ts`, `filter.ts`, `sqlSplit.ts`, `sqlLiteral.ts`, `sync.ts`, `types.ts`), `tests/`, `scripts/`.
- Perintah: `npm run dev`, `npm run typecheck`, test `npm test` (`node tests/run.cjs`), test UI `npm run test:ui`, build `npm run build`. Jangan `npm run dist` atau rilis tanpa diminta.
- **Keamanan (wajib):** password koneksi disimpan lewat secure storage OS; jangan menyimpannya plaintext ke disk/log. Nilai dari user masuk ke SQL lewat parameter/binding atau escaping di `sqlLiteral.ts`, bukan string concat. Perubahan data dan DDL tetap dijalankan dalam transaksi seperti yang sudah ada.
- Jangan menyambung ke database sungguhan untuk tes tanpa izin user.
- README punya versi Indonesia (`README.id.md`); perbarui keduanya jika mengubah salah satunya.

## Codebase Memory

Project diindeks `codebase-memory-mcp` (path `C:/zivar/zivar-navicat`).
- Untuk alur, pemanggil/dependensi, atau struktur code, pakai `search_graph`, `trace_path`, `get_architecture`, `get_code_snippet` sebelum membaca banyak file atau grep luas. Verifikasi temuan penting di source sebelum mengedit.
- Jika repo belum diindeks, jalankan `index_repository` (`repo_path` project ini) sekali. Jika file, fungsi, atau class ditambah, dihapus, atau diganti nama: perbarui indeks sekali di akhir unit pekerjaan.
- Tool tidak tersedia: baca source seperti biasa dan sebutkan ke user.

## Cara Kerja

- Penjelasan singkat dan mudah dipahami; untuk perbaikan kecil cukup sebutkan file yang diubah dan hasilnya.
- Nyatakan asumsi dan ambiguitas sebelum mengubah kode; jangan menebak diam-diam.
- Pilih perubahan paling sederhana yang memenuhi permintaan: tanpa fitur spekulatif, tanpa refactor sampingan, sentuh hanya file yang perlu.
- Tetapkan kriteria sukses yang bisa diverifikasi, lalu jalankan test atau pemeriksaan yang relevan (test yang ditarget dulu, suite penuh di akhir).
- Jangan `git push`, membuat tag, atau menjalankan script rilis/publish tanpa diminta. Perintah yang menghapus file wajib konfirmasi dulu.
- Jangan menulis token, password, atau kunci rahasia ke jawaban, log, atau commit.
- Untuk UI/frontend, pakai skill `agency-*` yang relevan (UI Designer, UX Architect, Frontend Developer, UI Finish-Gate Reviewer). Teks UI pakai kata-kata biasa, jangan terkesan AI-generated.
- Skill project ada di `.agents/skills/` (Claude Code membacanya lewat `.claude/skills`).

<!-- zivar-codex-router:start -->
## Delegasi Subagent (Codex)

Bagian ini untuk Codex; Claude Code memakai subagent di `.claude/agents/`.
- Pencarian codebase (file, simbol, pemanggil, alur): delegasikan ke agent `explorer`.
- Setelah mengubah kode: jalankan verifikasi lewat agent `test_runner`.
- Setelah fitur atau perbaikan selesai, sebelum melapor selesai: minta agent `reviewer` memeriksa diff.
- Jangan membaca folder dependensi/build (`vendor/`, `node_modules/`, `target/`, `dist/`, `out/`, cache) atau lockfile kecuali diminta.
<!-- zivar-codex-router:end -->
