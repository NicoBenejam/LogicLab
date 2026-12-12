import { getViewportForBounds, type Rect } from '@xyflow/react'
import { toPng } from 'html-to-image'

export async function exportImage(bounds: Rect) {
  const width = Math.min(4000, Math.max(800, bounds.width + 200)), height = Math.min(4000, Math.max(500, bounds.height + 200))
  const { x, y, zoom } = getViewportForBounds(bounds, width, height, 0.1, 1.5, 0.1)
  const url = await toPng(document.querySelector<HTMLElement>('.react-flow__viewport')!, {
    backgroundColor: '#141414', width, height,
    style: { width: `${width}px`, height: `${height}px`, transform: `translate(${x}px, ${y}px) scale(${zoom})` },
  })
  const link = document.createElement('a')
  link.href = url
  link.download = 'circuito.png'
  link.click()
}
