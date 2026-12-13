import type { JSX } from "react";
import type { MenuProps } from "@/types/props";

import "@/components/Menu/Menu.css";

const Menu = ({
  listId,
  labelledBy,
  open,
  panelRef,
  className,
  side,
  shift,
  header,
  onKeyDown,
  children,
}: MenuProps): JSX.Element => (
  <div
    ref={panelRef}
    className={["menu", side === "above" ? "menu--above" : null, className]
      .filter(Boolean)
      .join(" ")}
    hidden={!open}
    inert={!open}
    style={shift ? { translate: `${shift}px` } : undefined}
  >
    {header}
    <ul
      id={listId}
      role="menu"
      aria-labelledby={labelledBy}
      className="menu__list"
      onKeyDown={onKeyDown}
    >
      {children}
    </ul>
  </div>
);

export default Menu;
