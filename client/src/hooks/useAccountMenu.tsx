import { useLocation } from "react-router";

import type { MouseEvent } from "react";
import type { UseAccountMenu } from "@/types/hooks";

import { useMenuButton } from "@/hooks/useMenuButton";

import { PROFILE_PATH } from "@/constants/vars";

const doNothing = (): void => undefined;

export const useAccountMenu = (onLogout: () => void): UseAccountMenu => {
  const { pathname } = useLocation();
  const { open, buttonRef, panelRef, toggle, handleKeyDown, chooseItem } = useMenuButton();

  const handleProfileClick = (event: MouseEvent<HTMLAnchorElement>): void => {
    if (pathname !== PROFILE_PATH) return;
    event.preventDefault();
    chooseItem(doNothing);
  };

  const handleLogoutClick = (): void => {
    chooseItem(onLogout);
  };

  return {
    open,
    buttonRef,
    panelRef,
    toggle,
    handleKeyDown,
    handleProfileClick,
    handleLogoutClick,
  };
};
