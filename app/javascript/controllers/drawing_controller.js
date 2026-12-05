import { Controller } from "@hotwired/stimulus";

export default class extends Controller {
  static targets = ["canvas", "color", "width", "tool", "preview"];

  connect() {
    this.ctx = this.canvasTarget.getContext("2d");
    this.isDrawing = false;
    this.currentTool = "pen";
    this.currentPoints = [];
    this.renderedDrawingIds = new Set();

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

  async start(event) {
    if (event.button !== 0) return;

    event.preventDefault();

    const point = this.getPoint(event);

    if (this.currentTool === "text") {
      const text = window.prompt("Enter your text:");

      if (!text || !text.trim()) return;

      this.currentPoints = [point];
      this.currentText = text.trim();

      await this.saveDrawing();

      this.currentText = null;
      this.currentPoints = [];
      return;
    }

    this.isDrawing = true;
    this.currentPoints = [];

    this.canvasTarget.setPointerCapture(event.pointerId);

    this.startPoint = point;
    this.currentPoints.push(point);

    if (["rectangle", "circle"].includes(this.currentTool)) {
      this.canvasSnapshot = this.ctx.getImageData(
        0,
        0,
        this.canvasTarget.width,
        this.canvasTarget.height,
      );
      return;
    }

    this.ctx.beginPath();
    this.ctx.moveTo(point.x, point.y);
  }

  draw(event) {
    if (!this.isDrawing) return;

    event.preventDefault();

    const point = this.getPoint(event);
    const width = Number(this.widthTarget.value);

    if (["rectangle", "circle"].includes(this.currentTool)) {
      this.currentPoints = [this.startPoint, point];

      this.ctx.putImageData(this.canvasSnapshot, 0, 0);
      this.drawShape(this.ctx, this.currentTool, this.currentPoints, width);
      return;
    }

    this.currentPoints.push(point);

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

    if (
      ["rectangle", "circle"].includes(this.currentTool) &&
      Number.isFinite(event?.clientX) &&
      Number.isFinite(event?.clientY)
    ) {
      const point = this.getPoint(event);
      this.currentPoints = [this.startPoint, point];

      this.ctx.putImageData(this.canvasSnapshot, 0, 0);
      this.drawShape(
        this.ctx,
        this.currentTool,
        this.currentPoints,
        Number(this.widthTarget.value),
      );
    }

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
    this.canvasSnapshot = null;
  }

  drawShape(ctx, tool, points, width) {
    if (!points || points.length < 2) return;

    const [start, end] = points;

    const left = Math.min(start.x, end.x);
    const top = Math.min(start.y, end.y);
    const shapeWidth = Math.abs(end.x - start.x);
    const shapeHeight = Math.abs(end.y - start.y);

    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = this.colorTarget.value;
    ctx.lineWidth = width;
    ctx.lineCap = "round";

    ctx.beginPath();

    if (tool === "rectangle") {
      ctx.rect(left, top, shapeWidth, shapeHeight);
    } else if (tool === "circle") {
      ctx.ellipse(
        left + shapeWidth / 2,
        top + shapeHeight / 2,
        shapeWidth / 2,
        shapeHeight / 2,
        0,
        0,
        Math.PI * 2,
      );
    }

    ctx.stroke();
    ctx.restore();
  }

  async saveDrawing() {
    const boardId = this.canvasTarget.dataset.boardId;
    const pageId = this.canvasTarget.dataset.pageId;

    const url = `/boards/${boardId}/pages/${pageId}/drawings`;

    const token = document.querySelector('meta[name="csrf-token"]')?.content;

    try {
      const drawing = {
        tool: this.currentTool,
        color: this.colorTarget.value,
        stroke_width: Number(this.widthTarget.value),
        points: this.currentPoints,
        text: this.currentText,
      };

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-CSRF-Token": token,
        },
        body: JSON.stringify({ drawing }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(JSON.stringify(result.errors));
      }

      const savedDrawing = {
        id: result.id,
        tool: drawing.tool,
        color: drawing.color,
        stroke_width: drawing.stroke_width,
        data: JSON.stringify({
          points: drawing.points,
          text: drawing.text,
        }),
      };

      this.renderDrawing(this.ctx, savedDrawing);
      this.renderedDrawingIds.add(result.id);
      this.ctx.globalCompositeOperation = "source-over";

      console.log("Drawing saved:", result.id);
    } catch (error) {
      console.error("Could not save drawing:", error);
    }
  }

  renderDrawing(ctx, drawing) {
    const savedData = JSON.parse(drawing.data);
    const points = savedData.points || [];

    if (points.length === 0) return;

    ctx.save();
    ctx.beginPath();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (drawing.tool === "text") {
      ctx.globalCompositeOperation = "source-over";
      ctx.fillStyle = drawing.color;
      ctx.font = "24px Arial, sans-serif";
      ctx.textBaseline = "top";
      ctx.fillText(savedData.text, points[0].x, points[0].y);
      ctx.restore();
      return;
    }

    if (drawing.tool === "eraser") {
      ctx.globalCompositeOperation = "destination-out";
      ctx.lineWidth = drawing.stroke_width * 4;
      ctx.strokeStyle = "#000000";
    } else {
      ctx.globalCompositeOperation = "source-over";
      ctx.strokeStyle = drawing.color;
      ctx.lineWidth = drawing.stroke_width;
    }

    if (drawing.tool === "rectangle" || drawing.tool === "circle") {
      if (points.length < 2) {
        ctx.restore();
        return;
      }

      const [start, end] = points;
      const left = Math.min(start.x, end.x);
      const top = Math.min(start.y, end.y);
      const width = Math.abs(end.x - start.x);
      const height = Math.abs(end.y - start.y);

      if (drawing.tool === "rectangle") {
        ctx.rect(left, top, width, height);
      } else {
        ctx.ellipse(
          left + width / 2,
          top + height / 2,
          width / 2,
          height / 2,
          0,
          0,
          Math.PI * 2,
        );
      }
    } else {
      ctx.moveTo(points[0].x, points[0].y);

      if (points.length === 1) {
        ctx.lineTo(points[0].x + 0.1, points[0].y + 0.1);
      } else {
        points.slice(1).forEach((point) => {
          ctx.lineTo(point.x, point.y);
        });
      }
    }

    ctx.stroke();
    ctx.restore();
  }

  renderSavedDrawings() {
    const drawings = JSON.parse(this.canvasTarget.dataset.drawings || "[]");

    this.ctx.clearRect(0, 0, this.canvasTarget.width, this.canvasTarget.height);

    drawings.forEach((drawing) => {
      this.renderDrawing(this.ctx, drawing);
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

      drawings.forEach((drawing) => {
        this.renderDrawing(ctx, drawing);
      });

      ctx.restore();
      ctx.globalCompositeOperation = "source-over";
    });
  }

  renderRemoteDrawing(drawing) {
    if (this.renderedDrawingIds.has(drawing.id)) return;

    this.renderDrawing(this.ctx, drawing);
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
