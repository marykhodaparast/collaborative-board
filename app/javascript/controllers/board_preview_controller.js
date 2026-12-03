import { Controller } from "@hotwired/stimulus";

export default class extends Controller {
  static targets = ["canvas"];

  connect() {
    this.canvasTargets.forEach((canvas) => {
      this.renderPreview(canvas);
    });
  }

  renderPreview(canvas) {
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
    ctx.globalCompositeOperation = "source-over";
  }
}
