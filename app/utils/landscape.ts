const MAX_CANVAS_PIXELS = 4_000_000
const WAVE_PERIOD_SECONDS = 20
const CREST_WIDTH = 32

export type Pulse = { x: number; y: number; progress: number }

function ridge(x: number, center: number, width: number) {
  const distance = (x - center) / width
  return Math.exp(-distance * distance)
}

// Координаты в долях экрана. Глубина меняется от дальнего гребня до переднего плана.
function surface(x: number, depth: number) {
  const left = 0.17 * ridge(x, 0.065 + 0.12 * depth, 0.16)
  const right = 0.61 * ridge(x, 0.94 - 0.085 * depth, 0.115 + 0.09 * depth)
  const wave = 0.075 * Math.sin(11 * x + 4 * depth) + 0.035 * Math.cos(18 * x - 3 * depth)
  const floor = 0.81 + 0.13 * depth + 0.18 * depth * depth
  return floor - (left + right) * (1 - depth * depth) + wave * depth
}

function createMesh(width: number, height: number) {
  const rows = Math.max(20, Math.min(42, Math.round(height / 25)))
  const columns = Math.max(32, Math.min(128, Math.round(width / 16)))

  // Рельеф и фазы считаем при изменении размера. В кадре меняется только высота.
  return Array.from({ length: rows + 1 }, (_, row) => {
    const depth = row / rows
    const spread = 1 + 0.65 * depth
    return Array.from({ length: columns * 2 + 1 }, (_, step) => {
      const column = step / 2
      const x = 0.5 + (column / columns - 0.5) * spread
      const phase = 9 * x - 4 * depth
      return {
        x: x * width,
        base: surface(x, depth) * height,
        phase,
        light: (column * 13 + row * 7 + row * column) % 17 < 3,
      }
    })
  })
}

type DrawLandscape = (seconds: number, pulse?: Pulse) => void

export function createLandscape(canvas: HTMLCanvasElement): DrawLandscape | undefined {
  const brush = canvas.getContext('2d')
  if (!brush) {
    return
  }

  const width = window.innerWidth
  const height = window.innerHeight
  const scale = Math.min(
    window.devicePixelRatio,
    1.5,
    Math.sqrt(MAX_CANVAS_PIXELS / (width * height)),
  )
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  brush.scale(scale, scale)
  const rows = createMesh(width, height)
  const amplitude = Math.min(height * 0.038, 40)
  // Градиенты для двух обводок и узлов готовим один раз при смене размера.
  const mint = brush.createLinearGradient(0, 0, 0, height)
  mint.addColorStop(0.15, '#78ffdb8c')
  mint.addColorStop(0.32, '#82ffdfcc')
  mint.addColorStop(0.58, '#32edb86b')
  mint.addColorStop(0.74, '#45f3bc94')
  mint.addColorStop(1, '#16c99036')

  const glow = brush.createLinearGradient(0, 0, 0, height)
  glow.addColorStop(0.16, '#50ffd108')
  glow.addColorStop(0.32, '#50ffd118')
  glow.addColorStop(0.58, '#12dc9f06')
  glow.addColorStop(0.74, '#12dc9f13')
  glow.addColorStop(1, '#12dc9f03')

  const highlights = brush.createLinearGradient(0, 0, 0, height)
  highlights.addColorStop(0.2, '#c2ffefdb')
  highlights.addColorStop(0.72, '#97ffe1f2')
  highlights.addColorStop(1, '#70ffcf66')
  brush.lineJoin = 'round'

  const previousRow: Array<{ x: number; y: number }> = []

  const pulseRange = Math.min(560, Math.max(300, height * 0.65))

  return (seconds, pulse) => {
    const mesh = new Path2D()
    const lights = new Path2D()
    const phase = (seconds * 2 * Math.PI) / WAVE_PERIOD_SECONDS
    const radius = pulse ? 8 + pulseRange * pulse.progress : 0
    const strength = pulse ? (1 - pulse.progress) ** 2 : 0
    let nearest = Infinity

    for (const [index, row] of rows.entries()) {
      for (const [step, point] of row.entries()) {
        const { x, base } = point
        let y = base + amplitude * Math.sin(point.phase - phase)
        let glint = 0
        if (pulse) {
          const distance = Math.sqrt((x - pulse.x) ** 2 + (y - pulse.y) ** 2)
          nearest = Math.min(nearest, distance)
          const offset = distance - radius
          if (Math.abs(offset) < CREST_WIDTH * 3) {
            glint = strength * ridge(offset, 0, CREST_WIDTH)
            y += 4 * strength * ridge(offset, -CREST_WIDTH, CREST_WIDTH) - 9 * glint
          }
        }
        if (step === 0) {
          mesh.moveTo(x, y)
        } else {
          mesh.lineTo(x, y)
        }
        // Нечётные точки сглаживают гребень между соседними линиями сетки.
        if (step % 2 !== 0) {
          continue
        }

        const above = previousRow[step]
        if (!above) {
          previousRow[step] = { x, y }
        } else {
          if (index > 0) {
            mesh.lineTo(above.x, above.y)
            mesh.moveTo(x, y)
          }
          above.x = x
          above.y = y
        }
        const size = (point.light ? 1 : 0) + glint * 1.6
        if (size > 0.2) {
          lights.moveTo(x + size, y)
          lights.arc(x, y, size, 0, Math.PI * 2)
        }
      }
    }

    brush.clearRect(0, 0, width, height)
    brush.strokeStyle = glow
    brush.lineWidth = 4
    brush.stroke(mesh)
    brush.strokeStyle = mint
    brush.lineWidth = 0.75
    brush.stroke(mesh)
    brush.fillStyle = highlights
    brush.fill(lights)

    // Чем ближе клик к сетке, тем меньше нужен отдельный контур на фоне.
    if (pulse && nearest > CREST_WIDTH) {
      const opacity = Math.min(1, (nearest - CREST_WIDTH) / CREST_WIDTH) * strength
      brush.beginPath()
      brush.arc(pulse.x, pulse.y, radius, 0, Math.PI * 2)
      brush.strokeStyle = `rgba(120, 255, 219, ${0.32 * opacity})`
      brush.lineWidth = 1
      brush.stroke()
    }
  }
}
