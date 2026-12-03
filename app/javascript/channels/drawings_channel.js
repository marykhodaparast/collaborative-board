import consumer from "channels/consumer";

document.addEventListener("turbo:load", () => {
  const canvas = document.querySelector("#drawing-canvas");

  if (!canvas) return;

  const boardId = canvas.dataset.boardId;
  const pageId = canvas.dataset.pageId;

  consumer.subscriptions.create(
    {
      channel: "DrawingsChannel",
      board_id: boardId,
      page_id: pageId,
    },
    {
      connected() {
        console.log("Connected to DrawingsChannel");
      },

      disconnected() {
        console.log("Disconnected from DrawingsChannel");
      },

      received(data) {
        console.log("New drawing received:", data);

        const canvas = document.querySelector("#drawing-canvas");

        if (!canvas) return;

        canvas.dispatchEvent(
          new CustomEvent("drawing:received", {
            detail: data,
          }),
        );
      },
    },
  );
});
