export function drawLandscape(canvas: HTMLCanvasElement) {
  const brush = canvas.getContext('2d')
  if (!brush) return
  const width = (canvas.width = 1800),
    height = (canvas.height = Math.max(850, Math.round((1800 * innerHeight) / innerWidth)))
  let seed = 123
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  let gradient = brush.createLinearGradient(0, 0, 0, height * 0.78)
  ;['#09142e', '#253e69', '#916e97', '#ffb18b', '#ffd598'].forEach((v, i) =>
    gradient.addColorStop(i / 4, v),
  )
  brush.fillStyle = gradient
  brush.fillRect(0, 0, width, height)
  for (let i = 0; i < 550; i++) {
    brush.fillStyle = 'rgba(255,245,219,' + random() * 0.84 + ')'
    brush.fillRect(random() * width, random() * height * 0.5, 2, 2)
  }
  const x = 1500,
    y = height * 0.265
  gradient = brush.createRadialGradient(x, y, 60, x, y, 310)
  gradient.addColorStop(0, '#ffb89866')
  gradient.addColorStop(1, '#ffb89800')
  brush.fillStyle = gradient
  brush.fillRect(0, 0, width, height)
  brush.fillStyle = '#ffebca'
  brush.beginPath()
  brush.arc(x, y, 81, 0, 7)
  brush.fill()
  for (let i = 0; i < 70; i++) {
    brush.fillStyle = '#ffcfad29'
    brush.fillRect(
      random() * width,
      height * (0.31 + random() * 0.32),
      random() * 260,
      random() * 5,
    )
  }
  ;['#916183', '#684e7a', '#453f69', '#2c3158', '#172441', '#0a152c'].forEach((col, layer) => {
    let noise = 0
    brush.fillStyle = col
    for (let i = 0; i < width; i += 2) {
      noise = noise * 0.962 + random() * 7 - 3.5
      let top =
        height *
          (0.49 +
            layer * 0.089 +
            0.061 * Math.sin(i / 161 + layer * 3) +
            0.023 * Math.cos(i / 53 + layer) -
            0.113 * Math.abs(i / 900 - 1)) +
        noise
      brush.fillRect(i, top, 2, height)
      if (layer > 2 && random() < 0.22) {
        let size = (random() + 0.45) * [0, 0, 0, 26, 63, 131][layer]!
        brush.fillRect(i - 1, top - size, 3, size + 22)
        for (let j = 1; j < 24; j++) {
          let branchHeight = (size * j) / 24,
            branchWidth = branchHeight * (0.07 + random() * 0.16)
          brush.beginPath()
          brush.moveTo(i, top - size + branchHeight - size * 0.22)
          brush.lineTo(i - branchWidth, top - size + branchHeight)
          brush.lineTo(i + branchWidth, top - size + branchHeight)
          brush.fill()
        }
      }
    }
  })
}
