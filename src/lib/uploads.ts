import "server-only"
import { randomBytes } from "node:crypto"
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises"
import path from "node:path"

export const MAX_PHOTO_BYTES = 900 * 1024

export const UPLOAD_KINDS = ["members", "employees"] as const
export type UploadKind = (typeof UPLOAD_KINDS)[number]

export function isUploadKind(value: string): value is UploadKind {
  return (UPLOAD_KINDS as readonly string[]).includes(value)
}

const FILE_NAME = /^[a-z0-9]+-[a-f0-9]{16}\.(webp|jpg|png)$/

type ImageType = { ext: "webp" | "jpg" | "png"; mime: string }

// Runtime data, not part of the build: keep Turbopack from tracing this path
// into the standalone output.
function uploadRoot(): string {
  return path.resolve(/*turbopackIgnore: true*/ process.env.UPLOAD_DIR ?? "./storage/uploads")
}

/** Identifies the image from its first bytes, not the client-supplied type. */
export function sniffImage(bytes: Uint8Array): ImageType | null {
  const ascii = (start: number, end: number) => String.fromCharCode(...bytes.subarray(start, end))
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" }
  if (bytes[0] === 0x89 && ascii(1, 4) === "PNG") return { ext: "png", mime: "image/png" }
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { ext: "webp", mime: "image/webp" }
  return null
}

const MIME_BY_EXT: Record<ImageType["ext"], string> = { webp: "image/webp", jpg: "image/jpeg", png: "image/png" }

/** Absolute path for a stored photo, or null if the name is not one we generated. */
function photoPath(kind: UploadKind, fileName: string): string | null {
  if (!FILE_NAME.test(fileName)) return null
  return path.join(/*turbopackIgnore: true*/ uploadRoot(), kind, fileName)
}

export async function savePhoto(kind: UploadKind, ownerId: string, bytes: Uint8Array, type: ImageType): Promise<string> {
  const safeId = ownerId.toLowerCase().replace(/[^a-z0-9]/g, "")
  const fileName = `${safeId}-${randomBytes(8).toString("hex")}.${type.ext}`
  const dir = path.join(/*turbopackIgnore: true*/ uploadRoot(), kind)
  await mkdir(/*turbopackIgnore: true*/ dir, { recursive: true })
  await writeFile(path.join(/*turbopackIgnore: true*/ dir, fileName), bytes)
  return fileName
}

export async function deletePhoto(kind: UploadKind, fileName: string | null | undefined): Promise<void> {
  const file = fileName ? photoPath(kind, fileName) : null
  if (!file) return
  await unlink(/*turbopackIgnore: true*/ file).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") console.error("photo delete failed", error)
  })
}

export async function readPhoto(kind: UploadKind, fileName: string): Promise<{ bytes: Buffer; mime: string } | null> {
  const file = photoPath(kind, fileName)
  if (!file) return null
  try {
    const bytes = await readFile(/*turbopackIgnore: true*/ file)
    const ext = fileName.split(".").pop() as ImageType["ext"]
    return { bytes, mime: MIME_BY_EXT[ext] }
  } catch {
    return null
  }
}

export function photoUrl(kind: UploadKind, fileName: string | null | undefined): string | null {
  return fileName ? `/api/uploads/${kind}/${fileName}` : null
}
