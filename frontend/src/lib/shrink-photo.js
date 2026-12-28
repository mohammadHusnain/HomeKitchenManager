const LONGEST_SIDE = 1200

/**
 * Makes a photo from a phone small enough for the web: from several MB to about 200 KB.
 * Drawing it again also removes hidden details, such as the place where it was taken.
 */
export async function shrinkPhoto(file) {
  let picture
  try {
    picture = await createImageBitmap(file)
  } catch {
    throw new Error('This file could not be opened. Choose a photo in the format JPG, PNG or WebP.')
  }
  const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(picture.width * scale))
  canvas.height = Math.max(1, Math.round(picture.height * scale))
  const context = canvas.getContext('2d')
  // JPG has no transparent parts. Without this they would become black.
  context.fillStyle = 'white'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(picture, 0, 0, canvas.width, canvas.height)
  picture.close()
  return new Promise((resolve) => { canvas.toBlob(resolve, 'image/jpeg', 0.85) })
}
