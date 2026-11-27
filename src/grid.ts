export interface Positioned {
  x: number;
  y: number;
}

/**
 * Uzamsal ızgara: dünyayı hücrelere böler, böylece "yakınımdaki yemekler"
 * sorusu tüm yemekleri taramak yerine sadece komşu hücrelere bakarak cevaplanır.
 * Yüzlerce yaratıkta O(n²) yerine ~O(n).
 */
export class SpatialGrid<T extends Positioned> {
  readonly cols: number;
  readonly rows: number;
  private readonly cells: T[][];

  constructor(
    width: number,
    height: number,
    readonly cellSize: number,
  ) {
    this.cols = Math.max(1, Math.ceil(width / cellSize));
    this.rows = Math.max(1, Math.ceil(height / cellSize));
    this.cells = Array.from({ length: this.cols * this.rows }, () => []);
  }

  clear(): void {
    for (const cell of this.cells) cell.length = 0;
  }

  insert(item: T): void {
    const cx = Math.min(this.cols - 1, Math.max(0, Math.floor(item.x / this.cellSize)));
    const cy = Math.min(this.rows - 1, Math.max(0, Math.floor(item.y / this.cellSize)));
    this.cells[cy * this.cols + cx].push(item);
  }

  /** (x, y) etrafında r yarıçapına değebilecek hücrelerdeki tüm öğeleri gezer. */
  forEachNear(x: number, y: number, r: number, fn: (item: T) => void): void {
    const x0 = Math.max(0, Math.floor((x - r) / this.cellSize));
    const x1 = Math.min(this.cols - 1, Math.floor((x + r) / this.cellSize));
    const y0 = Math.max(0, Math.floor((y - r) / this.cellSize));
    const y1 = Math.min(this.rows - 1, Math.floor((y + r) / this.cellSize));
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const cell = this.cells[cy * this.cols + cx];
        for (let k = 0; k < cell.length; k++) fn(cell[k]);
      }
    }
  }
}
