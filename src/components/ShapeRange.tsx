import type { GroupId } from '../features/nav/sections'

export type Shape = 'square' | 'circle' | 'rise' | 'fall' | 'hill' | 'gem' | 'leaf'

const CELL = 40
const COLUMNS = 10
const ROWS = 3

/** One flat block: [column, row, shape, colour 1–5]. */
export type Block = readonly [number, number, Shape, number]

const MOUNTAINS: readonly Block[] = [
  [1, 0, 'circle', 1],
  [4, 0, 'rise', 4],
  [5, 0, 'fall', 4],
  [8, 0, 'gem', 3],
  [2, 1, 'circle', 2],
  [3, 1, 'rise', 5],
  [4, 1, 'square', 3],
  [5, 1, 'square', 2],
  [6, 1, 'fall', 5],
  [8, 1, 'rise', 2],
  [9, 1, 'square', 1],
  [0, 2, 'hill', 5],
  [1, 2, 'square', 2],
  [2, 2, 'rise', 3],
  [3, 2, 'square', 1],
  [4, 2, 'square', 5],
  [5, 2, 'hill', 4],
  [6, 2, 'square', 1],
  [7, 2, 'fall', 3],
  [8, 2, 'square', 5],
  [9, 2, 'hill', 4],
]

const CAMPUS: readonly Block[] = [
  [2, 0, 'rise', 4],
  [3, 0, 'fall', 4],
  [8, 0, 'circle', 1],
  [1, 1, 'rise', 5],
  [2, 1, 'square', 2],
  [3, 1, 'square', 2],
  [4, 1, 'fall', 5],
  [6, 1, 'rise', 3],
  [7, 1, 'fall', 3],
  [9, 1, 'leaf', 5],
  [0, 2, 'leaf', 1],
  [1, 2, 'square', 3],
  [2, 2, 'hill', 1],
  [3, 2, 'hill', 4],
  [4, 2, 'square', 3],
  [5, 2, 'square', 2],
  [6, 2, 'square', 5],
  [7, 2, 'hill', 2],
  [8, 2, 'square', 4],
  [9, 2, 'square', 2],
]

const COINS: readonly Block[] = [
  [9, 0, 'circle', 1],
  [6, 0, 'gem', 2],
  [2, 1, 'circle', 3],
  [4, 1, 'hill', 4],
  [6, 1, 'hill', 5],
  [8, 1, 'hill', 3],
  [9, 1, 'square', 3],
  [0, 2, 'circle', 3],
  [1, 2, 'circle', 1],
  [2, 2, 'square', 5],
  [3, 2, 'square', 2],
  [4, 2, 'square', 4],
  [5, 2, 'square', 1],
  [6, 2, 'square', 5],
  [7, 2, 'square', 2],
  [8, 2, 'square', 3],
  [9, 2, 'square', 4],
]

const GARDEN: readonly Block[] = [
  [4, 0, 'circle', 4],
  [8, 0, 'leaf', 5],
  [1, 1, 'leaf', 1],
  [2, 1, 'gem', 3],
  [5, 1, 'leaf', 2],
  [7, 1, 'circle', 3],
  [8, 1, 'leaf', 1],
  [0, 2, 'hill', 2],
  [1, 2, 'leaf', 5],
  [2, 2, 'hill', 4],
  [3, 2, 'hill', 5],
  [4, 2, 'hill', 3],
  [5, 2, 'leaf', 5],
  [6, 2, 'hill', 1],
  [7, 2, 'hill', 2],
  [8, 2, 'leaf', 5],
  [9, 2, 'hill', 4],
]

const SWITCHES: readonly Block[] = [
  [3, 0, 'circle', 1],
  [8, 0, 'gem', 4],
  [1, 1, 'circle', 3],
  [2, 1, 'square', 5],
  [3, 1, 'leaf', 2],
  [6, 1, 'square', 1],
  [7, 1, 'circle', 4],
  [8, 1, 'square', 2],
  [0, 2, 'leaf', 4],
  [1, 2, 'square', 2],
  [2, 2, 'circle', 1],
  [3, 2, 'square', 3],
  [4, 2, 'square', 5],
  [5, 2, 'circle', 2],
  [6, 2, 'square', 3],
  [7, 2, 'square', 5],
  [8, 2, 'circle', 1],
  [9, 2, 'leaf', 3],
]

type ScenePage = GroupId | 'settings'

/** Mountains for Today, a campus for study, stacked coins for money, a garden for wellbeing, switches for Settings. */
const SCENES: Record<ScenePage, readonly Block[]> = {
  today: MOUNTAINS,
  study: CAMPUS,
  money: COINS,
  wellbeing: GARDEN,
  settings: SWITCHES,
}

/** Each shape drawn in its own 40 × 40 cell. */
const PATHS: Record<Shape, string> = {
  square: 'M0 0h40v40H0z',
  circle: 'M20 0a20 20 0 0 1 0 40a20 20 0 0 1 0-40z',
  rise: 'M40 0v40H0z',
  fall: 'M0 0l40 40H0z',
  hill: 'M0 40V20a20 20 0 0 1 40 0v20z',
  gem: 'M20 0l20 20-20 20L0 20z',
  leaf: 'M0 40V20A20 20 0 0 1 20 0h20v20a20 20 0 0 1-20 20z',
}

interface SceneProps {
  readonly className: string
  readonly columns: number
  readonly rows: number
  readonly blocks: readonly Block[]
}

/** Simple shapes on a grid. Always decoration, so hidden from screen readers. */
export function ShapeScene({ className, columns, rows, blocks }: SceneProps) {
  return (
    <svg className={className} viewBox={`0 0 ${columns * CELL} ${rows * CELL}`} aria-hidden="true" focusable="false">
      {blocks.map(([column, row, shape, color]) => (
        <path
          key={`${column}-${row}`}
          d={PATHS[shape]}
          transform={`translate(${column * CELL} ${row * CELL})`}
          style={{ fill: `var(--shape-${color})` }}
        />
      ))}
    </svg>
  )
}

/** Decoration beside a page's title: its own scene built from simple shapes. */
export function ShapeRange({ page }: { readonly page: ScenePage }) {
  return <ShapeScene className="shape-range" columns={COLUMNS} rows={ROWS} blocks={SCENES[page]} />
}
