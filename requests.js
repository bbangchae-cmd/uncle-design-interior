import { DatabaseSync } from 'node:sqlite'
const db = new DatabaseSync((process.env.DATA_DIR || 'data') + '/requests.sqlite', { readOnly: true })
for (const row of db.prepare("SELECT id, datetime(created,'unixepoch','+9 hours') AS kst, details FROM requests WHERE created >= unixepoch('now','-90 days') ORDER BY id DESC").iterate()) {
  console.log(row.id, row.kst, JSON.parse(row.details))
}
db.close()
