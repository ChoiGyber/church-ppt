import { readdirSync, statSync } from 'fs'
import { join, extname, basename } from 'path'
import type { HymnFile } from '../../src/types'

const SUPPORTED_EXTENSIONS = ['.pptx', '.ppt']

const SKIP_DIRECTORIES = new Set([
  'node_modules',
  '.git',
  '.vscode',
  '.idea',
  'dist',
  'out',
  'build',
  '.next',
  '__pycache__',
  '.cache',
  '$RECYCLE.BIN',
  'System Volume Information'
])

// Various patterns for hymn file names
const HYMN_NUMBER_PATTERNS = [
  /^(\d{1,3})\s/,                    // "001 만복의 근원.pptx"
  /^(\d{1,3})_/,                     // "001_만복의_근원.pptx"
  /^(\d{1,3})\./,                    // "001.만복의 근원.pptx"
  /^(\d{1,3})-/,                     // "001-만복의 근원.pptx"
  /찬송가\s*(\d{1,3})/,              // "찬송가 001.pptx"
  /새찬송가\s*[_\s]*(\d{1,3})/,      // "새찬송가_001.pptx"
  /^[가-힣]+\s*(\d{1,3})\s/,         // "새 001 만복의 근원.pptx"
  /(\d{1,3})장/,                     // "001장 만복의 근원.pptx"
]

function extractHymnNumber(filename: string): number | null {
  for (const pattern of HYMN_NUMBER_PATTERNS) {
    const match = filename.match(pattern)
    if (match) {
      const num = parseInt(match[1], 10)
      if (num >= 1 && num <= 645) {
        return num
      }
    }
  }
  return null
}

function extractTitle(filename: string): string {
  let name = filename.replace(/\.pptx?$/i, '')
  name = name
    .replace(/^(\d{1,3})\s*[-_.]?\s*/, '')
    .replace(/^찬송가\s*\d{1,3}\s*[-_.]?\s*/, '')
    .replace(/^새찬송가\s*[_\s]*\d{1,3}\s*[-_.]?\s*/, '')
    .replace(/^\d{1,3}장\s*/, '')
    .trim()
  return name || filename.replace(/\.pptx?$/i, '')
}

function isPptFile(filename: string): boolean {
  const ext = extname(filename).toLowerCase()
  return SUPPORTED_EXTENSIONS.includes(ext)
}

export function scanDirectory(dirPath: string): Omit<HymnFile, 'id'>[] {
  const results: Omit<HymnFile, 'id'>[] = []

  console.log(`[HymnScanner] Scanning: ${dirPath}`)

  function scan(dir: string): void {
    let entries: string[]
    try {
      entries = readdirSync(dir)
    } catch (err) {
      console.error(`[HymnScanner] Cannot read directory: ${dir}`, err)
      return
    }

    console.log(`[HymnScanner] Found ${entries.length} entries in: ${dir}`)

    for (const entry of entries) {
      const fullPath = join(dir, entry)
      try {
        const stat = statSync(fullPath)
        if (stat.isDirectory()) {
          // Skip hidden folders and known non-content directories
          if (entry.startsWith('.') || SKIP_DIRECTORIES.has(entry)) {
            console.log(`[HymnScanner] Skipping: ${entry}`)
            continue
          }
          scan(fullPath)
        } else if (stat.isFile() && isPptFile(entry)) {
          const fileName = basename(entry)
          console.log(`[HymnScanner] Found PPT: ${fileName}`)
          results.push({
            number: extractHymnNumber(fileName),
            title: extractTitle(fileName),
            filePath: fullPath,
            directory: dirPath,
            slideCount: 0
          })
        }
      } catch (err) {
        console.error(`[HymnScanner] Cannot access: ${fullPath}`, err)
      }
    }
  }

  scan(dirPath)
  console.log(`[HymnScanner] Total found: ${results.length} files`)
  return results.sort((a, b) => {
    if (a.number !== null && b.number !== null) return a.number - b.number
    if (a.number !== null) return -1
    if (b.number !== null) return 1
    return a.title.localeCompare(b.title)
  })
}
