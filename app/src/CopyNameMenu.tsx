// "Copy name": right-clicking a name (a player's, a member of staff's, a club's, a nation's…) in a list or a profile
// offers to put it on the clipboard. One listener for the whole window, so every place that shows a name has it.

import { useEffect, useRef, useState } from "react";
import { nameMenuText } from "./labels";

/** What a name is shown in, nearest first; a name column's cell stands for the name it holds. */
const NAMES =
  ".name-text, .name-link, .name, .profile-id h2, .profile-fullname, .compare-name, .compare-chip-name, .scout-reference-name, td.col-name";

/** The name `element` shows: its own text, not that of the badges and tags beside it. */
function nameOf(element: Element): string {
  const cell = element.matches("td.col-name")
    ? (element.querySelector(".name-text, .name-link, .name") ?? element)
    : element;
  const own = [...cell.childNodes]
    .filter((node) => node.nodeType === Node.TEXT_NODE)
    .map((node) => node.textContent ?? "")
    .join("");
  return (
    own.trim() ||
    (cell.querySelector(".name-text, .name-link, button")?.textContent ?? "").trim() ||
    (cell.textContent ?? "").trim()
  );
}

interface Open {
  x: number;
  y: number;
  name: string;
}

export function CopyNameMenu() {
  const [open, setOpen] = useState<Open | null>(null);
  const first = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onContextMenu = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      // Typed text keeps the browser's own menu, and so does a selection, or a right click with Shift held.
      if (
        !target ||
        target.closest("input, textarea, select, [contenteditable]") ||
        window.getSelection()?.toString() ||
        event.shiftKey
      ) {
        setOpen(null);
        return;
      }
      const found = target.closest(NAMES);
      const name = found ? nameOf(found) : "";
      if (!name) {
        setOpen(null);
        return;
      }
      event.preventDefault();
      setOpen({
        x: Math.min(event.clientX, window.innerWidth - 200),
        y: Math.min(event.clientY, window.innerHeight - 50),
        name,
      });
    };
    const close = () => setOpen(null);
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(null);
    window.addEventListener("contextmenu", onContextMenu);
    window.addEventListener("click", close);
    window.addEventListener("blur", close);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("contextmenu", onContextMenu);
      window.removeEventListener("click", close);
      window.removeEventListener("blur", close);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  useEffect(() => {
    if (open) first.current?.focus();
  }, [open]);

  if (!open) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(open.name);
    } catch {
      // The clipboard may be refused; there is nothing else to do about it.
    }
    setOpen(null);
  };
  return (
    <div
      className="settings-menu"
      role="menu"
      style={{ left: open.x, top: open.y }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <button ref={first} type="button" role="menuitem" onClick={copy}>
        {nameMenuText.copy}
      </button>
    </div>
  );
}
