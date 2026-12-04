// Progress photos live in the phone's IndexedDB (a browser database that holds big files),
// not in the main save, because pictures are much bigger than everything else put together.
// Like the rest of the app, they never leave the phone. Backups include them.

const DB = 'the-system-photos'
const STORE = 'photos'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode)
    const req = work(tx.objectStore(STORE))
    tx.oncomplete = () => {
      db.close()
      resolve(req.result)
    }
    tx.onerror = () => reject(tx.error)
  })
}

export const putPhoto = (id: string, blob: Blob) => run('readwrite', (s) => s.put(blob, id))
export const getPhoto = (id: string) => run<Blob | undefined>('readonly', (s) => s.get(id))
export const deletePhoto = (id: string) => run('readwrite', (s) => s.delete(id))

/**
 * Shrink a camera photo to at most `max` pixels on its long side and save it as JPEG.
 * A 12 MP phone photo (3-5 MB) becomes about 100-200 KB.
 */
export function shrinkImage(file: Blob, max = 1080): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(img.width * scale)
      canvas.height = Math.round(img.height * scale)
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(url)
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not read photo'))), 'image/jpeg', 0.8)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not read photo'))
    }
    img.src = url
  })
}

const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(r.result as string)
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })

/** Every photo as text, for the backup file. */
export async function exportPhotos(ids: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {}
  for (const id of ids) {
    try {
      const blob = await getPhoto(id)
      if (blob) out[id] = await toDataUrl(blob)
    } catch {
      // Skip a photo that can't be read.
    }
  }
  return out
}

/** Put photos from a backup file back into the photo store. */
export async function importPhotos(data: Record<string, string> | undefined): Promise<void> {
  if (!data) return
  for (const [id, url] of Object.entries(data)) {
    try {
      const blob = await (await fetch(url)).blob()
      await putPhoto(id, blob)
    } catch {
      // Skip a broken photo.
    }
  }
}
