/**
 * Attaches Safari light-dismiss (`pointerdown` + `pointerup` outside dialog rect)
 * when `<dialog closedby="any">` is not natively supported by the browser.
 */
export function attachNativeDialogLightDismiss(dialog: HTMLDialogElement): () => void {
  if (typeof HTMLDialogElement === "undefined") return () => {};
  if ("closedBy" in HTMLDialogElement.prototype) return () => {};

  let startedOutside = false;
  const isOutside = (e: PointerEvent) => {
    const r = dialog.getBoundingClientRect();
    return (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    );
  };

  const onDown = (e: PointerEvent) => {
    startedOutside = dialog.open && isOutside(e);
  };
  const onUp = (e: PointerEvent) => {
    if (startedOutside && dialog.open && isOutside(e)) {
      dialog.close();
    }
    startedOutside = false;
  };

  dialog.addEventListener("pointerdown", onDown);
  dialog.addEventListener("pointerup", onUp);
  return () => {
    dialog.removeEventListener("pointerdown", onDown);
    dialog.removeEventListener("pointerup", onUp);
  };
}
