import { Controller } from "@hotwired/stimulus";

export default class extends Controller {
  static targets = ["canvas", "color", "width", "tool", "preview"];

  connect() {
    this.ctx = this.canvasTarget.getContext("2d");
    this.isDrawing = false;
    this.currentTool = "pen";
    this.currentPoints = [];

    this.toolTargets.forEach((button) => {
      button.classList.toggle(
        "active",
        button.dataset.tool === this.currentTool,
      );
    });

    this.updateCursor();
    this.handleRemoteDrawing = (event) => {
      this.renderRemoteDrawing(event.detail);
    };

    this.canvasTarget.addEventListener(
      "drawing:received",
      this.handleRemoteDrawing,
    );
    this.renderSavedDrawings();
    this.renderPagePreviews();
    console.log("Canvasly drawing controller connected");
  }

  start(event) {
    if (event.button !== 0) return;

    event.preventDefault();

    this.isDrawing = true;
    this.currentPoints = [];

    this.canvasTarget.setPointerCapture(event.pointerId);

    const point = this.getPoint(event);
    this.currentPoints.push(point);

    this.ctx.beginPath();
    this.ctx.moveTo(point.x, point.y);
  }

  draw(event) {
    if (!this.isDrawing) return;

    event.preventDefault();

    const point = this.getPoint(event);
    this.currentPoints.push(point);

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

  async stop(event) {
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

    if (this.currentPoints.length === 0) return;

    await this.saveDrawing();
  }

  async saveDrawing() {
    const boardId = this.canvasTarget.dataset.boardId;
    const pageId = this.canvasTarget.dataset.pageId;

    const url = `/boards/${boardId}/pages/${pageId}/drawings`;

    const token = document.querySelector('meta[name="csrf-token"]')?.content;

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-CSRF-Token": token,
        },
        body: JSON.stringify({
          drawing: {
            tool: this.currentTool,
            color: this.colorTarget.value,
            stroke_width: Number(this.widthTarget.value),
            points: this.currentPoints,
          },
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(JSON.stringify(result.errors));
      }

      console.log("Drawing saved:", result.id);
    } catch (error) {
      console.error("Could not save drawing:", error);
    }
  }
  renderSavedDrawings() {
    const drawings = JSON.parse(this.canvasTarget.dataset.drawings || "[]");

    this.ctx.clearRect(0, 0, this.canvasTarget.width, this.canvasTarget.height);

    drawings.forEach((drawing) => {
      const savedData = JSON.parse(drawing.data);
      const points = savedData.points || [];

      if (points.length === 0) return;

      this.ctx.beginPath();
      this.ctx.lineCap = "round";
      this.ctx.lineJoin = "round";
      this.ctx.lineWidth = drawing.stroke_width;

      if (drawing.tool === "eraser") {
        this.ctx.globalCompositeOperation = "destination-out";
      } else {
        this.ctx.globalCompositeOperation = "source-over";
        this.ctx.strokeStyle = drawing.color;
      }

      this.ctx.moveTo(points[0].x, points[0].y);

      if (points.length === 1) {
        this.ctx.lineTo(points[0].x + 0.1, points[0].y + 0.1);
      } else {
        points.slice(1).forEach((point) => {
          this.ctx.lineTo(point.x, point.y);
        });
      }

      this.ctx.stroke();
    });

    this.ctx.globalCompositeOperation = "source-over";
  }

  renderPagePreviews() {
    this.previewTargets.forEach((canvas) => {
      const ctx = canvas.getContext("2d");
      const drawings = JSON.parse(canvas.dataset.drawings || "[]");

      const scaleX = canvas.width / 1600;
      const scaleY = canvas.height / 900;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.scale(scaleX, scaleY);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      drawings.forEach((drawing) => {
        const savedData = JSON.parse(drawing.data);
        const points = savedData.points || [];

        if (points.length === 0) return;

        ctx.beginPath();

        if (drawing.tool === "eraser") {
          ctx.globalCompositeOperation = "destination-out";
          ctx.lineWidth = drawing.stroke_width * 4;
        } else {
          ctx.globalCompositeOperation = "source-over";
          ctx.strokeStyle = drawing.color;
          ctx.lineWidth = drawing.stroke_width;
        }

        ctx.moveTo(points[0].x, points[0].y);

        if (points.length === 1) {
          ctx.lineTo(points[0].x + 0.1, points[0].y + 0.1);
        } else {
          points.slice(1).forEach((point) => {
            ctx.lineTo(point.x, point.y);
          });
        }

        ctx.stroke();
      });

      ctx.restore();
    });
  }

  renderRemoteDrawing(drawing) {
    const savedData = JSON.parse(drawing.data);
    const points = savedData.points || [];

    if (points.length === 0) return;

    this.ctx.beginPath();
    this.ctx.lineCap = "round";
    this.ctx.lineJoin = "round";

    if (drawing.tool === "eraser") {
      this.ctx.globalCompositeOperation = "destination-out";
      this.ctx.lineWidth = drawing.stroke_width * 4;
    } else {
      this.ctx.globalCompositeOperation = "source-over";
      this.ctx.strokeStyle = drawing.color;
      this.ctx.lineWidth = drawing.stroke_width;
    }

    this.ctx.moveTo(points[0].x, points[0].y);

    if (points.length === 1) {
      this.ctx.lineTo(points[0].x + 0.1, points[0].y + 0.1);
    } else {
      points.slice(1).forEach((point) => {
        this.ctx.lineTo(point.x, point.y);
      });
    }

    this.ctx.stroke();
    this.ctx.globalCompositeOperation = "source-over";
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

    const x =
      (event.clientX - rect.left) * (this.canvasTarget.width / rect.width);

    const y =
      (event.clientY - rect.top) * (this.canvasTarget.height / rect.height);

    return {
      x: Math.max(0, Math.min(this.canvasTarget.width, x)),
      y: Math.max(0, Math.min(this.canvasTarget.height, y)),
    };
  }

  exportJpeg() {
    const canvas = this.canvasTarget;

    const exportCanvas = document.createElement("canvas");
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;

    const ctx = exportCanvas.getContext("2d");

    // JPEG does not support transparency.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    ctx.drawImage(canvas, 0, 0);

    const link = document.createElement("a");

    link.download = `canvasly-board-${canvas.dataset.boardId}-page-${canvas.dataset.pageId}.jpg`;
    link.href = exportCanvas.toDataURL("image/jpeg", 0.95);

    link.click();
  }

  disconnect() {
    if (this.handleRemoteDrawing) {
      this.canvasTarget.removeEventListener(
        "drawing:received",
        this.handleRemoteDrawing,
      );
    }
  }
}
