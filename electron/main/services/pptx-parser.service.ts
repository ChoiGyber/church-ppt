import JSZip from 'jszip'
import { readFileSync } from 'fs'
import { XMLParser } from 'fast-xml-parser'
import type { HymnSlide, ParsedPptxElement } from '../../src/types'

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  isArray: (tagName) => {
    const arrayTags = ['a:r', 'a:p', 'p:sp', 'p:pic', 'p:grpSp', 'a:br', 'Relationship']
    return arrayTags.includes(tagName)
  }
})

// EMU to pixels (1 inch = 914400 EMU, 96 DPI)
function emuToPx(emu: number): number {
  return Math.round((emu / 914400) * 96)
}

function extractText(txBody: any): { text: string; fontSize: number; fontFamily: string; color: string; bold: boolean; italic: boolean; align: string } {
  let text = ''
  let fontSize = 18
  let fontFamily = '맑은 고딕'
  let color = '#FFFFFF'
  let bold = false
  let italic = false
  let align = 'center'

  if (!txBody) return { text, fontSize, fontFamily, color, bold, italic, align }

  const paragraphs = Array.isArray(txBody['a:p']) ? txBody['a:p'] : [txBody['a:p']].filter(Boolean)

  for (let pi = 0; pi < paragraphs.length; pi++) {
    const p = paragraphs[pi]
    if (pi > 0) text += '\n'

    // Paragraph alignment
    if (p?.['a:pPr']?.['@_algn']) {
      const algn = p['a:pPr']['@_algn']
      if (algn === 'ctr') align = 'center'
      else if (algn === 'r') align = 'right'
      else align = 'left'
    }

    const runs = Array.isArray(p?.['a:r']) ? p['a:r'] : [p?.['a:r']].filter(Boolean)
    for (const run of runs) {
      if (run?.['a:t']) {
        const t = typeof run['a:t'] === 'object' ? run['a:t']['#text'] : run['a:t']
        text += t ?? ''
      }

      const rPr = run?.['a:rPr']
      if (rPr) {
        if (rPr['@_sz']) fontSize = Math.round(parseInt(rPr['@_sz']) / 100)
        if (rPr['@_b'] === '1' || rPr['@_b'] === 'true') bold = true
        if (rPr['@_i'] === '1' || rPr['@_i'] === 'true') italic = true

        const solidFill = rPr['a:solidFill']
        if (solidFill?.['a:srgbClr']?.['@_val']) {
          color = '#' + solidFill['a:srgbClr']['@_val']
        }

        const latin = rPr['a:latin']
        if (latin?.['@_typeface']) fontFamily = latin['@_typeface']
        const ea = rPr['a:ea']
        if (ea?.['@_typeface']) fontFamily = ea['@_typeface']
      }
    }

    // Handle line breaks
    const breaks = Array.isArray(p?.['a:br']) ? p['a:br'] : [p?.['a:br']].filter(Boolean)
    for (const _br of breaks) {
      text += '\n'
    }
  }

  return { text: text.trim(), fontSize, fontFamily, color, bold, italic, align }
}

function getPosition(spPr: any): { x: number; y: number; width: number; height: number } {
  const off = spPr?.['a:xfrm']?.['a:off']
  const ext = spPr?.['a:xfrm']?.['a:ext']
  return {
    x: off ? emuToPx(parseInt(off['@_x'] || '0')) : 0,
    y: off ? emuToPx(parseInt(off['@_y'] || '0')) : 0,
    width: ext ? emuToPx(parseInt(ext['@_cx'] || '0')) : 0,
    height: ext ? emuToPx(parseInt(ext['@_cy'] || '0')) : 0
  }
}

// Resolve relative target path from rels to absolute zip path
// e.g. "../media/image1.png" from "ppt/slides/_rels/slide1.xml.rels" => "ppt/media/image1.png"
function resolveRelTarget(target: string): string {
  // ../media/image1.png -> ppt/media/image1.png
  return target.replace(/^\.\.\//g, 'ppt/').replace(/\\/g, '/')
}

async function loadMediaFiles(zip: JSZip): Promise<Record<string, string>> {
  const mediaFiles: Record<string, string> = {}
  const mediaEntries = Object.keys(zip.files).filter(
    (f) => f.startsWith('ppt/media/') && !zip.files[f].dir
  )
  for (const mediaPath of mediaEntries) {
    const file = zip.file(mediaPath)
    if (file) {
      try {
        const data = await file.async('base64')
        const ext = mediaPath.split('.').pop()?.toLowerCase() || 'png'
        let mime = `image/${ext}`
        if (ext === 'jpg' || ext === 'jpeg') mime = 'image/jpeg'
        else if (ext === 'emf') mime = 'image/emf'
        else if (ext === 'wmf') mime = 'image/wmf'
        mediaFiles[mediaPath] = `data:${mime};base64,${data}`
      } catch {
        // skip unreadable media
      }
    }
  }
  return mediaFiles
}

async function parseRels(zip: JSZip, slideNum: string): Promise<Record<string, string>> {
  const relsMap: Record<string, string> = {}
  const relsFile = `ppt/slides/_rels/slide${slideNum}.xml.rels`
  const relsXml = await zip.file(relsFile)?.async('text')
  if (!relsXml) return relsMap

  try {
    const relsData = parser.parse(relsXml)
    const rels = relsData?.['Relationships']?.['Relationship']
    const relsArr = Array.isArray(rels) ? rels : [rels].filter(Boolean)
    for (const rel of relsArr) {
      if (rel?.['@_Id'] && rel?.['@_Target']) {
        relsMap[rel['@_Id']] = resolveRelTarget(rel['@_Target'])
      }
    }
  } catch {
    // skip parse error
  }
  return relsMap
}

function findBlipEmbed(obj: any): string | null {
  if (!obj) return null
  // Direct blip
  if (obj['a:blip']?.['@_r:embed']) return obj['a:blip']['@_r:embed']
  // Nested in blipFill
  if (obj['a:blipFill']?.['a:blip']?.['@_r:embed']) return obj['a:blipFill']['a:blip']['@_r:embed']
  return null
}

// Extract solid fill color from a background element
function extractBgColor(bg: any): string | null {
  if (!bg) return null
  // p:bgPr > a:solidFill > a:srgbClr
  const bgPr = bg['p:bgPr']
  if (bgPr?.['a:solidFill']?.['a:srgbClr']?.['@_val']) {
    return '#' + bgPr['a:solidFill']['a:srgbClr']['@_val']
  }
  // p:bgRef (theme reference - often white)
  const bgRef = bg['p:bgRef']
  if (bgRef?.['a:srgbClr']?.['@_val']) {
    return '#' + bgRef['a:srgbClr']['@_val']
  }
  return null
}

// Parse rels for layout/master files
async function parseGenericRels(zip: JSZip, xmlPath: string): Promise<Record<string, string>> {
  const relsMap: Record<string, string> = {}
  // e.g. ppt/slides/slide1.xml -> ppt/slides/_rels/slide1.xml.rels
  const parts = xmlPath.split('/')
  const fileName = parts.pop()!
  const dir = parts.join('/')
  const relsFile = `${dir}/_rels/${fileName}.rels`
  const relsXml = await zip.file(relsFile)?.async('text')
  if (!relsXml) return relsMap
  try {
    const relsData = parser.parse(relsXml)
    const rels = relsData?.['Relationships']?.['Relationship']
    const relsArr = Array.isArray(rels) ? rels : [rels].filter(Boolean)
    for (const rel of relsArr) {
      if (rel?.['@_Id'] && rel?.['@_Target']) {
        relsMap[rel['@_Id']] = resolveRelTarget(rel['@_Target'])
      }
    }
  } catch { /* skip */ }
  return relsMap
}

// Find layout path from slide rels, then master path from layout rels
async function findLayoutAndMasterBg(
  zip: JSZip,
  slideRels: Record<string, string>,
  mediaFiles: Record<string, string>
): Promise<{ bgImage?: string; bgColor?: string }> {
  // Find slide layout path from slide rels
  let layoutPath = ''
  for (const target of Object.values(slideRels)) {
    if (target.includes('slideLayout')) {
      layoutPath = target
      break
    }
  }
  if (!layoutPath) return {}

  // Parse layout XML for background
  const layoutXml = await zip.file(layoutPath)?.async('text')
  if (layoutXml) {
    try {
      const layoutData = parser.parse(layoutXml)
      const layoutBg = layoutData?.['p:sldLayout']?.['p:cSld']?.['p:bg']
      if (layoutBg) {
        const layoutRels = await parseGenericRels(zip, layoutPath)
        const blipId = findBlipEmbed(layoutBg?.['p:bgPr'])
        if (blipId) {
          const mediaPath = layoutRels[blipId]
          if (mediaPath && mediaFiles[mediaPath]) return { bgImage: mediaFiles[mediaPath] }
        }
        const color = extractBgColor(layoutBg)
        if (color) return { bgColor: color }
      }
    } catch { /* skip */ }
  }

  // Find slide master from layout rels
  const layoutRels = await parseGenericRels(zip, layoutPath)
  let masterPath = ''
  for (const target of Object.values(layoutRels)) {
    if (target.includes('slideMaster')) {
      masterPath = target
      break
    }
  }
  if (!masterPath) return {}

  const masterXml = await zip.file(masterPath)?.async('text')
  if (masterXml) {
    try {
      const masterData = parser.parse(masterXml)
      const masterBg = masterData?.['p:sldMaster']?.['p:cSld']?.['p:bg']
      if (masterBg) {
        const masterRels = await parseGenericRels(zip, masterPath)
        const blipId = findBlipEmbed(masterBg?.['p:bgPr'])
        if (blipId) {
          const mediaPath = masterRels[blipId]
          if (mediaPath && mediaFiles[mediaPath]) return { bgImage: mediaFiles[mediaPath] }
        }
        const color = extractBgColor(masterBg)
        if (color) return { bgColor: color }
      }
    } catch { /* skip */ }
  }

  return {}
}

export async function parsePptx(filePath: string): Promise<HymnSlide[]> {
  console.log(`[PptxParser] Starting parse: ${filePath}`)

  // Check if .ppt (binary format - not supported)
  if (filePath.toLowerCase().endsWith('.ppt')) {
    console.warn(`[PptxParser] .ppt binary format is not supported. Please convert to .pptx: ${filePath}`)
    return []
  }

  let fileBuffer: Buffer
  try {
    fileBuffer = readFileSync(filePath)
    console.log(`[PptxParser] File read OK, size: ${fileBuffer.length} bytes`)
  } catch (err) {
    console.error(`[PptxParser] Cannot read file: ${filePath}`, err)
    return []
  }

  let zip: JSZip
  try {
    zip = await JSZip.loadAsync(fileBuffer)
    console.log(`[PptxParser] ZIP loaded, entries: ${Object.keys(zip.files).length}`)
  } catch (err) {
    console.error(`[PptxParser] Not a valid PPTX/ZIP file: ${filePath}`, err)
    return []
  }

  const slides: HymnSlide[] = []
  const mediaFiles = await loadMediaFiles(zip)
  console.log(`[PptxParser] Media files loaded: ${Object.keys(mediaFiles).length}`)

  // Extract slide dimensions from presentation.xml
  let slideWidth = 960 // default 960px
  let slideHeight = 540 // default 540px (16:9)
  try {
    const presXml = await zip.file('ppt/presentation.xml')?.async('text')
    if (presXml) {
      const presData = parser.parse(presXml)
      const sldSz = presData?.['p:presentation']?.['p:sldSz']
      if (sldSz) {
        const cx = parseInt(sldSz['@_cx'] || '0')
        const cy = parseInt(sldSz['@_cy'] || '0')
        if (cx > 0 && cy > 0) {
          slideWidth = emuToPx(cx)
          slideHeight = emuToPx(cy)
        }
      }
    }
  } catch { /* use defaults */ }
  console.log(`[PptxParser] Slide dimensions: ${slideWidth}x${slideHeight}px`)

  // Find slide files
  const slideFiles = Object.keys(zip.files)
    .filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f))
    .sort((a, b) => {
      const numA = parseInt(a.match(/slide(\d+)/)?.[1] || '0')
      const numB = parseInt(b.match(/slide(\d+)/)?.[1] || '0')
      return numA - numB
    })
  console.log(`[PptxParser] Slide files found: ${slideFiles.length}`, slideFiles)

  for (let i = 0; i < slideFiles.length; i++) {
    const slideFile = slideFiles[i]
    const slideXml = await zip.file(slideFile)?.async('text')
    if (!slideXml) continue

    let slideData: any
    try {
      slideData = parser.parse(slideXml)
    } catch {
      continue
    }

    const spTree = slideData?.['p:sld']?.['p:cSld']?.['p:spTree']
    const elements: ParsedPptxElement[] = []
    const texts: string[] = []
    let backgroundImage: string | undefined

    // Parse relationships
    const slideNum = slideFile.match(/slide(\d+)/)?.[1] || '1'
    const relsMap = await parseRels(zip, slideNum)

    let backgroundColor: string | undefined

    // Check slide background (multiple possible structures)
    const bg = slideData?.['p:sld']?.['p:cSld']?.['p:bg']
    if (bg) {
      // bgPr > a:blipFill (image background)
      const bgBlipId = findBlipEmbed(bg?.['p:bgPr'])
      if (bgBlipId) {
        const mediaPath = relsMap[bgBlipId]
        if (mediaPath && mediaFiles[mediaPath]) {
          backgroundImage = mediaFiles[mediaPath]
        }
      }
      // Solid color background
      if (!backgroundImage) {
        const color = extractBgColor(bg)
        if (color) backgroundColor = color
      }
    }

    // If no slide-level background, check layout/master
    if (!backgroundImage && !backgroundColor) {
      const inherited = await findLayoutAndMasterBg(zip, relsMap, mediaFiles)
      if (inherited.bgImage) backgroundImage = inherited.bgImage
      else if (inherited.bgColor) backgroundColor = inherited.bgColor
    }

    // Recursively parse shapes from a shape tree (handles p:sp, p:pic, p:grpSp)
    const hasSlideBg = !!backgroundImage
    function parseShapeTree(
      tree: any,
      textsOut: string[],
      elementsOut: ParsedPptxElement[],
      rels: Record<string, string>,
      media: Record<string, string>
    ): string | undefined {
      if (!tree) return undefined
      let bgImg: string | undefined

      // Parse shapes (p:sp)
      const shapes = Array.isArray(tree['p:sp']) ? tree['p:sp'] : [tree['p:sp']].filter(Boolean)
      for (const sp of shapes) {
        const txBody = sp?.['p:txBody']
        const spPr = sp?.['p:spPr']
        const pos = getPosition(spPr)

        if (txBody) {
          const textInfo = extractText(txBody)
          if (textInfo.text) {
            textsOut.push(textInfo.text)
            elementsOut.push({
              type: 'text',
              ...pos,
              text: textInfo.text,
              fontSize: textInfo.fontSize,
              fontFamily: textInfo.fontFamily,
              color: textInfo.color,
              bold: textInfo.bold,
              italic: textInfo.italic,
              align: textInfo.align
            })
          }
        }
      }

      // Parse pictures (p:pic)
      const pics = Array.isArray(tree['p:pic']) ? tree['p:pic'] : [tree['p:pic']].filter(Boolean)
      for (const pic of pics) {
        const blipId = findBlipEmbed(pic?.['p:blipFill']) || findBlipEmbed(pic)
        const spPr = pic?.['p:spPr']
        const pos = getPosition(spPr)

        if (blipId) {
          const mediaPath = rels[blipId]
          if (mediaPath && media[mediaPath]) {
            // Only treat as background if no slide-level background exists
            if (!hasSlideBg && pos.width > 800 && pos.height > 500 && !bgImg) {
              bgImg = media[mediaPath]
            } else {
              elementsOut.push({
                type: 'image',
                ...pos,
                src: media[mediaPath]
              })
            }
          }
        }
      }

      // Recurse into group shapes (p:grpSp)
      const groups = Array.isArray(tree['p:grpSp']) ? tree['p:grpSp'] : [tree['p:grpSp']].filter(Boolean)
      for (const grp of groups) {
        const innerBg = parseShapeTree(grp, textsOut, elementsOut, rels, media)
        if (innerBg && !bgImg) bgImg = innerBg
      }

      return bgImg
    }

    // Parse shapes from spTree
    if (spTree) {
      const treeBgImg = parseShapeTree(spTree, texts, elements, relsMap, mediaFiles)
      if (treeBgImg && !backgroundImage) {
        backgroundImage = treeBgImg
      }
    }

    console.log(`[PptxParser] Slide ${i + 1}: ${texts.length} texts, ${elements.length} elements, bg: ${!!backgroundImage}, bgColor: ${backgroundColor || 'none'}`)
    slides.push({
      index: i,
      texts,
      backgroundImage,
      backgroundColor,
      elements,
      slideWidth,
      slideHeight
    })
  }

  console.log(`[PptxParser] Total parsed: ${slides.length} slides`)
  return slides
}
