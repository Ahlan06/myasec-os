// Follow a pointer until it is released. Screen coordinates stay valid
// when the event starts inside an application frame that moves with it.
export function follow(event, move, done) {
  const target = event.target;
  const page = target.ownerDocument;
  const { screenX, screenY, pointerId } = event;
  const onMove = e => e.pointerId === pointerId && move(e.screenX - screenX, e.screenY - screenY);
  const stop = e => {
    if (e.pointerId !== pointerId) return;
    page.removeEventListener("pointermove", onMove);
    page.removeEventListener("pointerup", stop);
    page.removeEventListener("pointercancel", stop);
    done?.();
  };
  target.setPointerCapture?.(pointerId);
  page.addEventListener("pointermove", onMove);
  page.addEventListener("pointerup", stop);
  page.addEventListener("pointercancel", stop);
}
