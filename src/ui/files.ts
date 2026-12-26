export function download(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = name
  document.body.append(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
}
/** Vẽ SVG ra PNG. SVG chỉ chứa tranh nên ảnh không dính nút điều khiển. */
export async function svgToPng(svg: SVGSVGElement, width = 1200): Promise<Blob> {
  const box = svg.viewBox.baseVal
  const copy = svg.cloneNode(true) as SVGSVGElement
  const height = Math.round((width * box.height) / box.width)
  copy.setAttribute('width', String(width)); copy.setAttribute('height', String(height))
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }))
  try {
    const img = new Image()
    await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('Không vẽ được ảnh')); img.src = url })
    const canvas = document.createElement('canvas')
    canvas.width = width; canvas.height = height
    canvas.getContext('2d')!.drawImage(img, 0, 0, width, height)
    return await new Promise<Blob>((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('Không tạo được PNG'))), 'image/png'))
  } finally { URL.revokeObjectURL(url) }
}
export async function savePng(svg: SVGSVGElement, name: string) {
  const blob = await svgToPng(svg)
  const file = new File([blob], `${name}.png`, { type: 'image/png' })
  // Trên điện thoại, bảng chia sẻ cho phép lưu thẳng vào thư viện ảnh.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return } catch (e) { if ((e as Error).name === 'AbortError') return }
  }
  download(blob, file.name)
}
