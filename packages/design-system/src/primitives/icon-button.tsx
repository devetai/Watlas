import { type ComponentPropsWithRef, useEffect } from "react";
import { classNames } from "./class-names";
import { Icon, type IconName } from "./icon";
import "./icon-button.css";

export type IconButtonProps = Omit<ComponentPropsWithRef<"button">, "children" | "aria-label"> & {
  icon: IconName;
  /** Name for screen readers and text of the tooltip. */
  label: string;
};

let mounted = 0;
const hide = (event: KeyboardEvent) => {
  if (event.key === "Escape") document.documentElement.dataset.tips = "off";
};
const show = () => {
  delete document.documentElement.dataset.tips;
};
/** The pointer may show a tooltip while the focus is elsewhere, so Escape is heard on the whole page, once for all buttons. */
function useTooltipDismissal() {
  useEffect(() => {
    if (mounted++ === 0) {
      addEventListener("keydown", hide);
      addEventListener("pointerover", show);
      addEventListener("focusin", show);
    }
    return () => {
      if (--mounted > 0) return;
      removeEventListener("keydown", hide);
      removeEventListener("pointerover", show);
      removeEventListener("focusin", show);
    };
  }, []);
}

/** Only for signs that everybody knows: search, theme, menu, close, save. */
export function IconButton({ icon, label, className, type = "button", ...rest }: IconButtonProps) {
  useTooltipDismissal();
  return (
    <button {...rest} type={type} className={classNames("icon-button", className)} aria-label={label}>
      <Icon name={icon} />
      <span className="tooltip" aria-hidden="true">{label}</span>
    </button>
  );
}
