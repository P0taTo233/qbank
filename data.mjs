import path from "path"
import { DatabaseSync } from "node:sqlite"

const db = new DatabaseSync(path.join(import.meta.dirname, "data", "bank.db"))

db.exec(`
    CREATE TABLE IF NOT EXISTS problems (
        id INTEGER UNIQUE PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        tags TEXT NOT NULL DEFAULT '',
        stem TEXT NOT NULL DEFAULT '',
        answer TEXT NOT NULL DEFAULT ''
    )
`)

const allProblems = db.prepare("SELECT * FROM problems ORDER BY id")
const problemsByPage = db.prepare("SELECT * FROM problems ORDER BY id LIMIT ? OFFSET ?")

export function getProblems(page = 0) {
    const all = allProblems.all()
    const problems = page === 0 ? all : problemsByPage.all(20, (page - 1) * 20)
    return { "all_pages": Math.ceil(all.length / 20), "problems": problems }
}
