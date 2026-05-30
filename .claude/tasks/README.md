# Task Warden database

This directory is the local "database" the **task-warden** agent reads and writes to keep
work on task. It is plain files in the repo — version-controlled and durable across sessions.

Drive it with the `/task` slash command, or invoke the `task-warden` agent directly.

## Layout

```
.claude/tasks/
├── index.json          # registry of all projects
├── README.md           # this file (schema reference)
├── _template.json      # blank state.json to copy for new projects
└── <slug>/
    ├── state.json      # full machine state for one project
    └── log.md          # append-only human-readable activity log
```

`slug` = lowercase, hyphen-separated id derived from the title ("Auth refactor" → `auth-refactor`).

## index.json

```json
{
  "projects": [
    { "slug": "auth-refactor", "title": "Auth refactor", "mode": "planning", "status": "active", "updated": "2026-05-30" }
  ]
}
```

`mode`/`status`/`updated` here mirror the project's `state.json` and must be kept in sync.

## state.json

The six modes always run in order: **research → planning → construction → coding → review → final**.
A project is in exactly one `currentMode` at a time. Each mode has a `status`
(`pending` | `in_progress` | `done`) and a checklist of `steps` (the "sets"). A mode may not be
marked `done` — and the next mode may not start — until its required steps are `done`, unless an
override is recorded in `driftLog`.

`status` (top level): `active` | `paused` | `complete` | `abandoned`.

See `_template.json` for a ready-to-copy blank with the default step checklists for all six modes.
