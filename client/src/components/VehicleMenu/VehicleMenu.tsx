import { Ellipsis, Pencil, Trash2 } from "lucide-react";
import { useLayoutEffect, useState } from "react";

import type { JSX } from "react";
import type { MenuPlacement } from "@/types/app";
import type { VehicleMenuProps } from "@/types/props";

import Icon from "@/components/Icon/Icon";
import Menu from "@/components/Menu/Menu";
import Tooltip from "@/components/Tooltip/Tooltip";

import { useMenuButton } from "@/hooks/useMenuButton";

import { placeMenu } from "@/helpers/placeMenu";

import { texts } from "@/constants/texts";
import { MENU_VIEWPORT_MARGIN_REM } from "@/constants/vars";

import "@/components/VehicleMenu/VehicleMenu.css";

const BELOW: MenuPlacement = { side: "below", shift: 0 };

const VehicleMenu = ({ plate, onEditPlate, onDeleteVehicle }: VehicleMenuProps): JSX.Element => {
  const { open, buttonRef, panelRef, toggle, handleKeyDown, chooseItem } = useMenuButton();
  const [placement, setPlacement] = useState<MenuPlacement>(BELOW);

  useLayoutEffect(() => {
    const place = (): void => {
      const button = buttonRef.current;
      const panel = panelRef.current;
      if (!open || !button || !panel) {
        setPlacement(BELOW);
        return;
      }
      const { clientWidth, clientHeight } = document.documentElement;
      const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
      setPlacement(
        placeMenu(
          button.getBoundingClientRect(),
          panel.getBoundingClientRect(),
          { width: clientWidth, height: clientHeight },
          MENU_VIEWPORT_MARGIN_REM * rootFontSize
        )
      );
    };
    place();
  }, [open, buttonRef, panelRef]);

  const handleDeleteClick = (): void => {
    const button = buttonRef.current;
    chooseItem(() => {
      if (button) onDeleteVehicle(button);
    });
  };

  return (
    <div className="vehicle-menu">
      <button
        ref={buttonRef}
        id="vehicle-menu-button"
        type="button"
        className="action action--secondary icon-button vehicle-menu__button"
        aria-label={texts.moreActionsFor(plate)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="vehicle-menu-list"
        onClick={toggle}
        onKeyDown={handleKeyDown}
      >
        <Icon icon={Ellipsis} size="control" />
      </button>
      <Tooltip anchorRef={buttonRef} label={texts.moreActions} disabled={open} />
      <Menu
        listId="vehicle-menu-list"
        labelledBy="vehicle-menu-button"
        open={open}
        panelRef={panelRef}
        side={placement.side}
        shift={placement.shift}
        onKeyDown={handleKeyDown}
      >
        <li role="none">
          <button
            id="vehicle-menu-edit-plate"
            type="button"
            role="menuitem"
            tabIndex={-1}
            className="menu__item"
            onClick={() => {
              chooseItem(onEditPlate);
            }}
          >
            <Icon icon={Pencil} size="control" />
            {texts.editPlate}
          </button>
        </li>
        <li role="separator" className="menu__separator" />
        <li role="none">
          <button
            id="vehicle-menu-delete"
            type="button"
            role="menuitem"
            tabIndex={-1}
            className="menu__item menu__item--danger"
            onClick={handleDeleteClick}
          >
            <Icon icon={Trash2} size="control" />
            {texts.deleteVehicle}
          </button>
        </li>
      </Menu>
    </div>
  );
};

export default VehicleMenu;
