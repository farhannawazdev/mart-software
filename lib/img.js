export function toThumb(file, size = 160, type = 'jpeg') {
  return new Promise(res => {
    const img = new Image(), url = URL.createObjectURL(file)
    img.onload = () => {
      const c = document.createElement('canvas'), k = Math.min(1, size / Math.max(img.width, img.height))
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url); res(c.toDataURL('image/' + type, 0.72))
    }
    img.onerror = () => { alert('This file could not be read as an image. Please choose a JPG or PNG.'); res('') }
    img.src = url
  })
}
