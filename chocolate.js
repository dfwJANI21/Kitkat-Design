const CHOCOLATE_LIFE = 620;
const CHOCOLATE_PALETTE = {
  base: "#632b1d",
  edge: "#3e140f",
  light: "#d98a50",
};

class LiquidChocolate {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    this.samples = [];
    this.drops = [];
    this.pointer = null;
  }

  move(event) {
    if (!this.context) return;
    const bounds = this.canvas.getBoundingClientRect();
    this.pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    const ratio = Math.min(window.devicePixelRatio || 1, 1.4);
    const width = Math.round(bounds.width * ratio);
    const height = Math.round(bounds.height * ratio);
    if (width !== this.canvas.width || height !== this.canvas.height) {
      this.canvas.width = width;
      this.canvas.height = height;
      this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
      this.samples.length = 0;
      this.drops.length = 0;
    }
  }

  release() {
    this.pointer = null;
  }

  clear() {
    this.release();
    this.samples.length = 0;
    this.drops.length = 0;
    this.context?.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  addSample(now) {
    if (!this.pointer) return;
    const { x, y } = this.pointer;
    this.pointer = null;
    const last = this.samples.at(-1);
    const distance = last ? Math.hypot(x - last.x, y - last.y) : 0;
    if (last && distance < 4) return;

    const radius = Math.min(29, 13 + distance * .23);
    this.samples.push({ x, y, time: now, radius });
    if (this.samples.length > 36) this.samples.shift();

    if (last && distance > 14 && now - (this.lastDrop ?? 0) > 46) {
      const nx = (last.y - y) / distance;
      const ny = (x - last.x) / distance;
      const side = this.drops.length % 2 ? -1 : 1;
      this.drops.push({ x, y, dx: nx * radius * side, dy: ny * radius * side, radius: radius * .24, time: now });
      this.lastDrop = now;
    }
  }

  draw(now) {
    if (!this.context) return false;
    this.addSample(now);
    this.samples = this.samples.filter((point) => now - point.time < CHOCOLATE_LIFE);
    this.drops = this.drops.filter((drop) => now - drop.time < CHOCOLATE_LIFE);
    const ctx = this.context;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    const ribbon = this.samples.map((point, index, points) => {
      const before = points[Math.max(0, index - 1)];
      const after = points[Math.min(points.length - 1, index + 1)];
      const dx = after.x - before.x;
      const dy = after.y - before.y;
      const distance = Math.hypot(dx, dy) || 1;
      const life = (now - point.time) / CHOCOLATE_LIFE;
      return {
        x: point.x,
        y: point.y + life * life * 15,
        nx: -dy / distance,
        ny: dx / distance,
        radius: point.radius * (1 - life) ** .75,
      };
    });
    const head = ribbon.at(-1);
    if (!head) return this.drops.length > 0;

    if (ribbon.length > 1) {
      const direction = head.nx || head.ny ? head : { nx: 0, ny: 1 };
      const material = ctx.createLinearGradient(
        head.x - direction.nx * 30, head.y - direction.ny * 30,
        head.x + direction.nx * 30, head.y + direction.ny * 30,
      );
      material.addColorStop(0, CHOCOLATE_PALETTE.edge);
      material.addColorStop(.45, CHOCOLATE_PALETTE.base);
      material.addColorStop(.76, "#aa6038");
      material.addColorStop(1, CHOCOLATE_PALETTE.edge);
      this.paintRibbon(ribbon, 1, 0, material);
      this.paintRibbon(ribbon, .12, .52, "#efaa7075");
    }

    this.paintDrop(head.x, head.y, head.radius * .91);
    for (const drop of this.drops) {
      const age = (now - drop.time) / CHOCOLATE_LIFE;
      this.paintDrop(
        drop.x + drop.dx * (1 + age * 2.8),
        drop.y + drop.dy * (1 + age * 2.8) + age * age * 31,
        drop.radius * (1 - age),
      );
    }

    return true;
  }

  paintRibbon(points, width, offset, material) {
    const ctx = this.context;
    const edge = (direction) => points.map((p) => {
      const distance = p.radius * (offset + width * direction);
      return { x: p.x + p.nx * distance, y: p.y + p.ny * distance };
    });
    const outline = [...edge(1), ...edge(-1).reverse()];
    ctx.fillStyle = material;
    ctx.beginPath();
    ctx.moveTo(outline[0].x, outline[0].y);
    for (let i = 0; i < outline.length; i++) {
      const point = outline[i];
      const next = outline[(i + 1) % outline.length];
      ctx.quadraticCurveTo(point.x, point.y, (point.x + next.x) / 2, (point.y + next.y) / 2);
    }
    ctx.closePath();
    ctx.fill();
  }

  paintDrop(x, y, radius) {
    if (radius < .7) return;
    const ctx = this.context;
    const glaze = ctx.createRadialGradient(x - radius * .36, y - radius * .4, 0, x, y, radius);
    glaze.addColorStop(0, CHOCOLATE_PALETTE.light);
    glaze.addColorStop(.42, "#965035");
    glaze.addColorStop(.81, CHOCOLATE_PALETTE.base);
    glaze.addColorStop(1, CHOCOLATE_PALETTE.edge);
    ctx.fillStyle = glaze;
    ctx.beginPath();
    ctx.ellipse(x, y, radius, radius * .85, -.38, 0, 2 * Math.PI);
    ctx.fill();
  }
}
