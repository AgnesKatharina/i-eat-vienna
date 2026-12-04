import type jsPDF from "jspdf"

const FONT_SIZE = 9
const LINE_HEIGHT = 4.5
const ITEM_GAP = 0.8
const BOX_PADDING = 4
const COLUMN_GAP = 6
const MARGIN_X = 20
const BOTTOM_LIMIT_OFFSET = 22
const CONTINUATION_START_Y = 35

type NoteItem = { lines: string[]; checkbox: boolean }

const pickColumnCount = (itemCount: number) => {
  if (itemCount <= 6) return 1
  if (itemCount <= 16) return 2
  return 3
}

const itemHeight = (item: NoteItem) => item.lines.length * LINE_HEIGHT + ITEM_GAP

/**
 * Draws the Special Infos section in the PDF.
 * Notes are laid out in up to 3 columns and continue onto following pages
 * instead of being cut off.
 * @param onNewPage - called after a page is added so the caller can draw its header/footer;
 *                    returns the Y position where content may start
 * @returns The new Y position after drawing the section
 */
export const drawSpecialInfosSection = (
  doc: jsPDF,
  notes: string,
  currentY: number,
  onNewPage?: () => number,
): number => {
  if (!notes || notes.trim() === "") return currentY

  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const bottomLimit = pageHeight - BOTTOM_LIMIT_OFFSET
  const boxWidth = pageWidth - MARGIN_X * 2

  const rawLines = notes
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "")

  const columnCount = pickColumnCount(rawLines.length)
  const columnWidth = (boxWidth - BOX_PADDING * 2 - COLUMN_GAP * (columnCount - 1)) / columnCount

  doc.setFont("helvetica", "normal")
  doc.setFontSize(FONT_SIZE)

  const items: NoteItem[] = rawLines.map((line) => {
    const checkbox = line.startsWith("CHECKBOX:")
    const text = checkbox ? line.replace("CHECKBOX:", "").trim() : line
    const textWidth = checkbox ? columnWidth - 5 : columnWidth
    return { lines: doc.splitTextToSize(text, textWidth) as string[], checkbox }
  })

  const addPage = () => {
    doc.addPage()
    return onNewPage ? onNewPage() : CONTINUATION_START_Y
  }

  const drawTitle = (title: string) => {
    doc.setFontSize(12)
    doc.setFont("helvetica", "bold")
    doc.setTextColor(0, 0, 0)
    doc.text(title, MARGIN_X, currentY)
    doc.line(MARGIN_X, currentY + 2, pageWidth - MARGIN_X, currentY + 2)
    currentY += 7
  }

  // Only move to a new page if not even the title and a few lines fit
  if (currentY + 7 + BOX_PADDING * 2 + LINE_HEIGHT * 3 > bottomLimit) {
    currentY = addPage()
  }

  let remaining = items
  let isFirstChunk = true

  while (remaining.length > 0) {
    drawTitle(isFirstChunk ? "Special Infos" : "Special Infos (Fortsetzung)")
    isFirstChunk = false

    const boxTop = currentY
    const maxColumnHeight = bottomLimit - boxTop - BOX_PADDING * 2
    const totalHeight = remaining.reduce((sum, item) => sum + itemHeight(item), 0)
    const fitsOnThisPage = totalHeight <= maxColumnHeight * columnCount

    // Balance the columns when everything fits, otherwise fill each column to the bottom
    const targetColumnHeight = fitsOnThisPage
      ? Math.min(maxColumnHeight, Math.max(totalHeight / columnCount, LINE_HEIGHT))
      : maxColumnHeight

    const columns: NoteItem[][] = Array.from({ length: columnCount }, () => [])
    let columnIndex = 0
    let columnHeight = 0
    let consumed = 0

    for (const item of remaining) {
      const height = itemHeight(item)
      const exceedsTarget = columnHeight + height > targetColumnHeight + 0.01
      const exceedsPage = columnHeight + height > maxColumnHeight
      if (columnHeight > 0 && (fitsOnThisPage ? exceedsTarget : exceedsPage) && columnIndex < columnCount - 1) {
        columnIndex++
        columnHeight = 0
      }
      if (columnHeight + height > maxColumnHeight && columnHeight > 0) break
      columns[columnIndex].push(item)
      columnHeight += height
      consumed++
    }

    const usedHeight = Math.max(
      ...columns.map((column) => column.reduce((sum, item) => sum + itemHeight(item), 0)),
    )
    const boxHeight = usedHeight + BOX_PADDING * 2

    doc.setDrawColor(0, 0, 0)
    doc.rect(MARGIN_X, boxTop, boxWidth, boxHeight)

    doc.setFont("helvetica", "normal")
    doc.setFontSize(FONT_SIZE)
    doc.setTextColor(0, 0, 0)

    columns.forEach((column, index) => {
      const columnX = MARGIN_X + BOX_PADDING + index * (columnWidth + COLUMN_GAP)
      let textY = boxTop + BOX_PADDING + LINE_HEIGHT - 1.2
      column.forEach((item) => {
        const textX = item.checkbox ? columnX + 5 : columnX
        if (item.checkbox) {
          doc.rect(columnX, textY - 2.8, 3, 3)
        }
        item.lines.forEach((line) => {
          doc.text(line, textX, textY)
          textY += LINE_HEIGHT
        })
        textY += ITEM_GAP
      })
    })

    remaining = remaining.slice(consumed)
    currentY = boxTop + boxHeight + 8

    if (remaining.length > 0) {
      currentY = addPage()
    }
  }

  return currentY
}
