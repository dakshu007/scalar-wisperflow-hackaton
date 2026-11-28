import { useEffect, useRef } from 'react'

export default function HouseSketch({ active = false }: { active?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    ctx.setTransform(2, 0, 0, 2, 0, 0)
    ctx.clearRect(0, 0, 320, 188)
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    const stroke = (path: string, color: string, width = 1.25) => {
      ctx.strokeStyle = color
      ctx.lineWidth = width
      ctx.stroke(new Path2D(path))
    }
    const fill = (path: string, color: string) => {
      ctx.fillStyle = color
      ctx.fill(new Path2D(path))
    }
    const paper = '#eacb9e'
    const green = '#afc6a4'
    const orange = '#ff996e'

    fill('M218 38 A26 26 0 1 0 218 90 A26 26 0 1 0 218 38', '#824838')
    stroke('M220 42 C241 44 246 64 236 78 C224 94 204 88 197 77', orange)
    stroke('M83 158 Q173 151 250 158 M95 163 Q163 167 224 161', '#9b806b')
    fill('M99 100 L151 53 L204 99 L201 154 L103 155 Z', '#352b27')
    fill('M164 121 Q172 110 183 121 L185 152 L164 154 Z', '#a25940')
    stroke('M88 104 Q121 78 151 52 Q176 75 214 103 M97 106 L151 61 L207 109 M103 102 L103 153 L201 153 L202 104 M169 151 L168 121 Q176 114 184 122 L184 151 M179 136 L180 136', paper, 1.8)
    stroke('M115 118 L139 117 L139 138 L116 139 Z M127 119 L127 138 M116 128 L139 127 M147 87 Q152 82 157 87 Q160 93 153 96 Q145 96 147 87', paper)
    stroke('M126 72 L124 61 L113 62 L115 82 M110 58 L128 57 M108 147 L119 147 M147 146 L155 145 M188 113 L196 113', paper)
    stroke('M76 153 Q75 134 68 114 M76 144 Q91 138 92 128 Q82 130 77 139 M73 137 Q58 130 56 120 Q67 120 73 130 M76 149 Q63 149 58 144 Q66 140 75 146', green)
    stroke('M222 155 Q221 138 230 116 M224 142 Q239 135 244 126 Q234 126 226 136 M222 148 Q210 143 210 130 Q222 138 222 145 M228 124 Q230 111 237 107 Q237 117 228 124', green)
    stroke('M65 56 Q74 48 82 57 Q87 48 95 51 M252 89 Q258 85 263 92 Q266 83 274 85 M146 34 L146 23 M141 29 L151 28 M264 61 L266 50 M260 54 L270 56', orange)
    stroke('M55 92 Q43 96 42 110 M50 85 Q33 92 32 112 M265 109 Q274 114 276 128 M271 102 Q286 111 286 128', active ? '#ffc497' : '#8b816f', active ? 2.4 : 1.25)
    for (let index = 0; index < 65; index++) {
      const x = 34 + (index * 43 % 252)
      const y = 24 + (index * 29 % 143)
      if (x > 95 && x < 217 && y > 74) continue
      ctx.fillStyle = index % 4 ? '#eacb9e20' : '#eacb9e49'
      ctx.fillRect(x, y, 1, 1)
    }
  }, [active])
  return <canvas ref={canvas} width={640} height={376} className="house-sketch" aria-hidden="true" />
}
