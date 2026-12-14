# What Tsugite Relies On

[Tsugite](https://github.com/bowo-prasetyo/tsugite) (継手) is Engawa's sibling: a quiet studio where visitors gather small fragments of everyday life and bind them into vignettes. Its **Engawa bridge** lets a visitor bring reflections from Engawa's journal in as fragments. This page lists the few things in Engawa that the bridge depends on, so that a change here can be checked against it.

Tsugite's own description of the bridge is [docs/ENGAWA_BRIDGE.md](https://github.com/bowo-prasetyo/tsugite/blob/main/docs/ENGAWA_BRIDGE.md) in its repository. The two pages describe the same contract; when one changes, update the other.

`tests/tsugite-contract.test.js` checks every item below against Engawa's own code. If it fails, you are changing something Tsugite reads: see §4.

## 1. Why Tsugite Can Read Engawa's Data

Both apps are served from the same origin, `https://bowo-prasetyo.github.io`, at `/engawa/` and `/tsugite/`. Browsers separate storage by origin, not by path, so the two apps share IndexedDB, `localStorage`, Cache Storage and the persistent-storage grant. Tsugite reads Engawa's database directly when both are used in the same browser; on another device, it reads Engawa's plain JSON export instead.

Tsugite's promises to Engawa:

* It reads only when the visitor asks, and it only reads. It never creates, upgrades, writes to or deletes Engawa's database, keys or caches.
* It opens the database with **no version number**, so it never upgrades it, and it aborts the open if the database does not exist, so it never creates an empty `engawa` database. Such a database would stop Engawa's own first upgrade from creating the `entries` store.
* It reads in one read-only transaction, closes the connection straight away, and closes early if Engawa needs to upgrade (`versionchange`), so it never blocks an Engawa upgrade.
* It never opens sealed reflections and never asks for, receives or stores the passphrase.

## 2. The Contract

### 2.1 The database

| Item | Value | Where in Engawa |
|---|---|---|
| Database name | `engawa` | `DB_NAME` in `src/services/storage.js` |
| Object store | `entries`, key path `id` | `ENTRIES` in `src/services/storage.js` |
| A plain reflection | `id` (string, at most 100 characters), `createdAt` (milliseconds since the epoch), `text` (non-empty string), `encrypted: false` | `normalizeEntry` in `src/services/storage.js` (design §7.6) |
| A sealed reflection | `encrypted: true` | `sealEntry` in `src/services/crypto.js` (design §7.6) |

Tsugite reads nothing else: not `updatedAt`, `mood`, `promptId`, the `meta` store or the lock record. Engawa can change or add any of those freely. A record that does not match is skipped, and a database without an `entries` store is treated as "no journal found", so a change outside the contract cannot break Tsugite.

### 2.2 The export file

| Item | Value | Where in Engawa |
|---|---|---|
| Format | `"format": "engawa-journal"` | `EXPORT_FORMAT` in `src/services/exporter.js` |
| Plain copy | `"version": 1`, with `entries` shaped as in §2.1 | `EXPORT_VERSION`, `toJson` |
| Locked copy | `"version": 2` | `LOCKED_EXPORT_VERSION`, `toLockedJson` |

Tsugite reads version 1. It refuses version 2 with a message suggesting that the visitor unlock the journal and use *Export (JSON)*. It refuses any higher version as one it cannot read yet.

### 2.3 Names in the interface

Tsugite's messages name Engawa's buttons so that visitors can find them: *Export (JSON)*, 「書き出す（JSON）」 and *Ekspor (JSON)* (`data.exportJson`). It calls the entries *reflections*, 記録 and *renungan*, as Engawa does. Renaming these in Engawa will not break anything, but Tsugite's text should then be updated to match.

## 3. Engawa's Side of Sharing an Origin

Tsugite keeps its data in the IndexedDB database `tsugite`, in `localStorage` keys that start with `tsugite:`, and in caches that start with `tsugite-`. Engawa must leave them alone:

* **"Delete everything Engawa stores on this device"** deletes only the `engawa` database (`deleteJournal`) and `engawa:` keys (`clearSettings`). It must never call `localStorage.clear()`, delete caches it did not create, or send `Clear-Site-Data`, because any of these would also erase a visitor's Tsugite notebook.
* **The service worker** is registered at `/engawa/`, never at the origin root. Workbox only cleans up outdated precaches of its own scope, so neither app removes the other's.
* **Asking for persistent storage** covers the whole origin, Tsugite included. That is harmless, and Tsugite's Settings page says so.

The contract test checks the first point: Engawa's delete-everything leaves a `tsugite` database and `tsugite:` keys intact.

## 4. Changing Something in the Contract

Changes are welcome; they only need to stay in step:

1. **Adding** fields, stores or export versions needs nothing from Tsugite.
2. **Renaming or moving** anything in §2 (the database, the `entries` store, `id`, `createdAt`, `text`, `encrypted`, the export format or its version numbers) needs a matching change in Tsugite's bridge (`src/services/engawaBridge.js`). Open an issue or pull request in the Tsugite repository, update both contract pages, and update `tests/tsugite-contract.test.js` here.
3. **A new database version** is fine. Tsugite opens whatever version exists and closes on `versionchange`, so it never blocks an upgrade.
4. **A new export version** (3 or higher) is refused by Tsugite until its bridge learns to read it.
