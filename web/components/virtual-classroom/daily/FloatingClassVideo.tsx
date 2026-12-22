"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { GripHorizontal, PictureInPicture2 } from "lucide-react";
import styles from "./FloatingClassVideo.module.css";

function pictureInPicture() {
  if (typeof window === "undefined") return undefined;
  return (window as Window & {
    documentPictureInPicture?: { requestWindow: (options: { width: number; height: number }) => Promise<Window> };
  }).documentPictureInPicture;
}

function fitPosition(element: HTMLElement, x: number, y: number) {
  return {
    x: Math.max(8, Math.min(x, window.innerWidth - element.offsetWidth - 8)),
    y: Math.max(8, Math.min(y, window.innerHeight - element.offsetHeight - 8)),
  };
}

export function FloatingClassVideo({ children, controls, focusOnOpen = false }: {
  children: ReactNode; controls: ReactNode; focusOnOpen?: boolean;
}) {
  const panel = useRef<HTMLElement>(null);
  const grip = useRef<HTMLButtonElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);
  const pipWindow = useRef<Window | null>(null);
  const opening = useRef(false);
  const mounted = useRef(false);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [popoutFailed, setPopoutFailed] = useState(false);

  useEffect(() => {
    mounted.current = true;
    const onResize = () => {
      const element = panel.current;
      if (element && element.ownerDocument === document) {
        setPosition((point) => point && fitPosition(element, point.x, point.y));
      }
    };
    window.addEventListener("resize", onResize);
    return () => {
      mounted.current = false;
      window.removeEventListener("resize", onResize);
      pipWindow.current?.close();
      pipWindow.current = null;
    };
  }, []);

  useEffect(() => {
    if (!focusOnOpen) return;
    const before = document.activeElement;
    grip.current?.focus();
    return () => {
      if (before instanceof HTMLElement && before.isConnected) {
        requestAnimationFrame(() => before.focus());
      }
    };
  }, [focusOnOpen]);

  async function popOut() {
    const api = pictureInPicture();
    if (!api || pipWindow.current || opening.current) return;
    opening.current = true;
    setPopoutFailed(false);
    try {
      const win = await api.requestWindow({ width: 340, height: 245 });
      if (!mounted.current) { win.close(); return; }
      pipWindow.current = win;
      win.document.title = "Classroom video";
      for (const stylesheet of document.querySelectorAll('link[rel="stylesheet"], style')) {
        win.document.head.append(stylesheet.cloneNode(true));
      }
      win.document.body.style.margin = "0";
      win.document.body.style.background = "#253c43";
      win.addEventListener("pagehide", () => {
        pipWindow.current = null;
        if (mounted.current) setTarget(null);
      }, { once: true });
      setTarget(win.document.body);
    } catch {
      pipWindow.current?.close();
      pipWindow.current = null;
      if (mounted.current) setPopoutFailed(true);
    } finally {
      opening.current = false;
    }
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !panel.current) return;
    const bounds = panel.current.getBoundingClientRect();
    drag.current = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  const content = (
    <aside ref={panel} aria-label="Floating classroom video" className={styles.panel}
      data-popout={target ? true : undefined}
      style={!target && position ? { left: position.x, top: position.y, right: "auto" } : undefined}>
      <div className={styles.top}>
        {!target && <button ref={grip} type="button" className={styles.grip} aria-label="Move video dock" title="Drag or use arrow keys to move"
          onPointerDown={startDrag}
          onPointerMove={(event) => {
            if (drag.current && panel.current) setPosition(fitPosition(panel.current, event.clientX - drag.current.x, event.clientY - drag.current.y));
          }}
          onLostPointerCapture={() => { drag.current = null; }}
          onKeyDown={(event) => {
            const direction = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
            if (!direction || !panel.current) return;
            event.preventDefault();
            const bounds = panel.current.getBoundingClientRect();
            setPosition(fitPosition(panel.current, bounds.x + 16 * direction[0], bounds.y + 16 * direction[1]));
          }}>
          <GripHorizontal size={19} aria-hidden="true" />
        </button>}
        {!target && pictureInPicture() && <button type="button" className={styles.popout}
          aria-label="Pop out class video" title="Pop out class video" onClick={() => void popOut()}>
          <PictureInPicture2 size={17} aria-hidden="true" />
        </button>}
      </div>
      {popoutFailed && <p role="status">Couldn’t open a floating window. The dock is still in the classroom.</p>}
      <div className={styles.videos}>{children}</div>
      <div className={styles.controls} role="group" aria-label="Classroom sharing controls">{controls}</div>
    </aside>
  );
  return createPortal(content, target ?? document.body);
}
