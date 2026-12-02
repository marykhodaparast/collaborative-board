import { Controller } from "@hotwired/stimulus";

export default class extends Controller {
  static targets = ["canvas", "color", "width", "tool"];

  connect() {
    this.ctx = this.canvasTarget.getContext("2d");
    this.isDrawing = false;
    this.currentTool = "pen";

    this.toolTargets.forEach((button) => {
      button.classList.toggle(
        "active",
        button.dataset.tool === this.currentTool,
      );
    });

    this.updateCursor();

    console.log("Canvasly drawing controller connected successfully");
  }

  start(event) {
    if (event.button !== 0) return;

    event.preventDefault();

    this.isDrawing = true;
    this.canvasTarget.setPointerCapture(event.pointerId);

    const point = this.getPoint(event);

    this.ctx.beginPath();
    this.ctx.moveTo(point.x, point.y);
  }

  draw(event) {
    if (!this.isDrawing) return;

    event.preventDefault();

    const point = this.getPoint(event);
    const width = Number(this.widthTarget.value);

    this.ctx.lineCap = "round";
    this.ctx.lineJoin = "round";

    if (this.currentTool === "eraser") {
      this.ctx.globalCompositeOperation = "destination-out";
      this.ctx.lineWidth = width * 4;
    } else {
      this.ctx.globalCompositeOperation = "source-over";
      this.ctx.strokeStyle = this.colorTarget.value;
      this.ctx.lineWidth = width;
    }

    this.ctx.lineTo(point.x, point.y);
    this.ctx.stroke();

    this.ctx.beginPath();
    this.ctx.moveTo(point.x, point.y);
  }

  stop(event) {
    if (!this.isDrawing) return;

    this.isDrawing = false;
    this.ctx.closePath();
    this.ctx.globalCompositeOperation = "source-over";

    if (
      event?.pointerId !== undefined &&
      this.canvasTarget.hasPointerCapture(event.pointerId)
    ) {
      this.canvasTarget.releasePointerCapture(event.pointerId);
    }
  }

  selectTool(event) {
    this.currentTool = event.currentTarget.dataset.tool;

    this.toolTargets.forEach((button) => {
      button.classList.toggle(
        "active",
        button.dataset.tool === this.currentTool,
      );
    });

    this.updateCursor();
  }

  updateCursor() {
    this.canvasTarget.style.cursor =
      this.currentTool === "eraser" ? "cell" : "crosshair";
  }

  getPoint(event) {
    const rect = this.canvasTarget.getBoundingClientRect();

    return {
      x: (event.clientX - rect.left) * (this.canvasTarget.width / rect.width),

      y: (event.clientY - rect.top) * (this.canvasTarget.height / rect.height),
    };
  }
}
