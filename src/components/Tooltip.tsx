import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { Info } from "lucide-react";

const FIRST_DELAY = 350;
const GAP = 8;

/**
 * One tooltip for the whole app. Put data-tip="text" on any element, or use
 * InfoTip where there is nothing to hover. It shows on hover and keyboard
 * focus, stays while the pointer is on it, and Escape closes it. It uses the
 * popover layer so it sits above dialogs and is never cut off by a table.
 */
export function TooltipLayer() {
  const ref = useRef<HTMLDivElement>(null);
  const hideNow = useRef<() => void>(() => {});
  const location = useLocation();

  useEffect(() => {
    const tip = ref.current;
    if (!tip?.showPopover) return;
    let target: HTMLElement | null = null;
    let timer = 0;
    let lastHidden = 0;

    const find = (node: EventTarget | null) => (node instanceof Element ? node.closest<HTMLElement>("[data-tip]") : null);

    const hide = () => {
      clearTimeout(timer);
      if (!target) return;
      if (tip.matches(":popover-open")) {
        tip.hidePopover();
        lastHidden = Date.now();
      }
      if (target.getAttribute("aria-describedby") === tip.id) target.removeAttribute("aria-describedby");
      target = null;
    };
    hideNow.current = hide;

    const show = (el: HTMLElement) => {
      const text = el.dataset.tip;
      if (!text || !el.isConnected) return;
      target = el;
      tip.textContent = text;
      tip.showPopover();
      // An icon button's label already says this. Don't have it read twice.
      if (el.getAttribute("aria-label") !== text && !el.hasAttribute("aria-describedby")) el.setAttribute("aria-describedby", tip.id);
      const at = el.getBoundingClientRect();
      const width = document.documentElement.clientWidth;
      const left = at.left + at.width / 2 - tip.offsetWidth / 2;
      const above = at.top - tip.offsetHeight - GAP;
      // In the narrow sidebar a tooltip above would cover the next icon.
      if (el.closest("[data-tip-side=right]")) {
        tip.style.left = `${at.right + GAP}px`;
        tip.style.top = `${Math.max(GAP, at.top + at.height / 2 - tip.offsetHeight / 2)}px`;
        return;
      }
      tip.style.left = `${Math.max(GAP, Math.min(left, width - tip.offsetWidth - GAP))}px`;
      tip.style.top = `${above >= GAP ? above : at.bottom + GAP}px`;
    };

    const queue = (el: HTMLElement, delay: number) => {
      if (el === target) return clearTimeout(timer);
      hide();
      timer = window.setTimeout(() => show(el), delay);
    };

    const over = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      if (e.target === tip) return clearTimeout(timer);
      const el = find(e.target);
      // Moving along a row of controls shouldn't wait again at each one.
      if (el) queue(el, target || Date.now() - lastHidden < 300 ? 0 : FIRST_DELAY);
    };
    const out = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const from = e.target === tip ? target : find(e.target);
      if (!from || (e.relatedTarget instanceof Node && from.contains(e.relatedTarget))) return;
      clearTimeout(timer);
      // Time to cross the gap onto the tooltip.
      timer = window.setTimeout(hide, 120);
    };
    const focus = (e: FocusEvent) => {
      const el = find(e.target);
      if (el && el === e.target && el.matches(":focus-visible")) queue(el, 0);
    };
    const press = (e: PointerEvent) => {
      if (e.target !== tip && !find(e.target)?.matches(".info-tip")) hide();
    };
    const click = (e: MouseEvent) => {
      const el = find(e.target);
      if (!el?.matches(".info-tip")) return;
      const open = el === target && tip.matches(":popover-open");
      // A mouse already opened it on hover, so only a tap closes it again.
      if (open && (e as PointerEvent).pointerType === "touch") return hide();
      if (open) return;
      hide();
      show(el);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && target && tip.matches(":popover-open")) {
        // Closes the tooltip only, not the dialog under it.
        e.stopPropagation();
        e.preventDefault();
        hide();
      }
    };

    document.addEventListener("pointerover", over);
    document.addEventListener("pointerout", out);
    document.addEventListener("focusin", focus);
    document.addEventListener("focusout", hide);
    document.addEventListener("pointerdown", press);
    document.addEventListener("click", click);
    window.addEventListener("keydown", key, true);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      hide();
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointerout", out);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("focusout", hide);
      document.removeEventListener("pointerdown", press);
      document.removeEventListener("click", click);
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, []);

  useEffect(() => hideNow.current(), [location.key]);

  return <div ref={ref} id="app-tip" className="tip" role="tooltip" popover="manual" />;
}

/** A small "i" beside a word that needs explaining. Hover, focus or tap it. */
export function InfoTip({ about, children }: { about: string; children: string }) {
  return (
    <button type="button" className="info-tip" aria-label={`About ${about}`} data-tip={children}>
      <Info size={14} aria-hidden="true" />
    </button>
  );
}
