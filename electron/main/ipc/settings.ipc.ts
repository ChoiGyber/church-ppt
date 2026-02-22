import { ipcMain } from 'electron'
import { getDatabase, saveDatabase } from '../db/connection'

export function registerSettingsIpc(): void {
  ipcMain.handle('settings:get', (_event, key: string) => {
    const db = getDatabase()
    const row = db.exec(`SELECT value FROM settings WHERE key = ?`, [key])
    if (row.length > 0 && row[0].values.length > 0) {
      return row[0].values[0][0] as string
    }
    return null
  })

  ipcMain.handle('settings:set', (_event, key: string, value: string) => {
    const db = getDatabase()
    db.run(
      `INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`,
      [key, value]
    )
    saveDatabase()
  })

  ipcMain.handle('settings:getAll', () => {
    const db = getDatabase()
    const rows = db.exec(`SELECT key, value FROM settings`)
    const result: Record<string, string> = {}
    if (rows.length > 0) {
      for (const row of rows[0].values) {
        result[row[0] as string] = row[1] as string
      }
    }
    return result
  })

  ipcMain.handle('settings:delete', (_event, key: string) => {
    const db = getDatabase()
    db.run(`DELETE FROM settings WHERE key = ?`, [key])
    saveDatabase()
  })
}
