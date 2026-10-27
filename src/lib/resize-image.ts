const OUTPUT_SIZE = 512
const MAX_INPUT_BYTES = 20 * 1024 * 1024

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

/**
 * Center-crops an image to a square and scales it to 512px, in the browser,
 * so uploads stay small (typically under 150 KB). WebP where supported,
 * otherwise JPEG (older Safari cannot encode WebP).
 */
export async function resizeImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) throw new Error("Choose an image file.")
  if (file.size > MAX_INPUT_BYTES) throw new Error("That image is larger than 20 MB.")

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" })
  } catch {
    throw new Error("This image format is not supported. Use JPG, PNG or WebP.")
  }

  const side = Math.min(bitmap.width, bitmap.height)
  const out = Math.min(OUTPUT_SIZE, side)
  const canvas = document.createElement("canvas")
  canvas.width = out
  canvas.height = out
  const context = canvas.getContext("2d")
  if (!context) throw new Error("Could not process the image.")
  context.imageSmoothingQuality = "high"
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, out, out)
  bitmap.close()

  let blob = await toBlob(canvas, "image/webp", 0.85)
  if (!blob || blob.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg", 0.85)
  if (!blob) throw new Error("Could not process the image.")

  const ext = blob.type === "image/webp" ? "webp" : "jpg"
  return new File([blob], `photo.${ext}`, { type: blob.type })
}
