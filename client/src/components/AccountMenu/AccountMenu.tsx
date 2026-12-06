import { ChevronDown } from "lucide-react";
import { Link } from "react-router";

import type { JSX } from "react";
import type { AccountMenuProps } from "@/types/props";

import Avatar from "@/components/Avatar/Avatar";

import { useAccountMenu } from "@/hooks/useAccountMenu";

import { texts } from "@/constants/texts";

import "@/components/AccountMenu/AccountMenu.css";

const AccountMenu = ({ email, onLogout }: AccountMenuProps): JSX.Element => {
  const {
    open,
    buttonRef,
    panelRef,
    toggle,
    handleKeyDown,
    handleProfileClick,
    handleLogoutClick,
  } = useAccountMenu(onLogout);

  return (
    <div className="account-menu">
      <button
        ref={buttonRef}
        id="account-menu-button"
        type="button"
        className="account-menu__button"
        aria-label={texts.accountMenu}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="account-menu-list"
        onClick={toggle}
        onKeyDown={handleKeyDown}
      >
        <Avatar size="header" />
        <ChevronDown aria-hidden="true" strokeWidth={1.75} className="account-menu__arrow" />
      </button>
      <div ref={panelRef} className="account-menu__panel" hidden={!open} inert={!open}>
        <p id="account-menu-email" className="account-menu__email">
          {email}
        </p>
        <ul
          id="account-menu-list"
          role="menu"
          aria-labelledby="account-menu-email"
          className="account-menu__list"
          onKeyDown={handleKeyDown}
        >
          <li role="none">
            <Link
              to="/perfil"
              replace
              role="menuitem"
              tabIndex={-1}
              className="account-menu__item"
              onClick={handleProfileClick}
            >
              {texts.myProfile}
            </Link>
          </li>
          <li role="none">
            <button
              type="button"
              role="menuitem"
              tabIndex={-1}
              className="account-menu__item"
              onClick={handleLogoutClick}
            >
              {texts.logout}
            </button>
          </li>
        </ul>
      </div>
    </div>
  );
};

export default AccountMenu;
