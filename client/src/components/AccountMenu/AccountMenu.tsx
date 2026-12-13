import { ChevronDown, ChevronUp, LogOut, UserRound } from "lucide-react";
import { Link } from "react-router";

import type { JSX } from "react";
import type { AccountMenuProps } from "@/types/props";

import Avatar from "@/components/Avatar/Avatar";
import Icon from "@/components/Icon/Icon";
import Menu from "@/components/Menu/Menu";
import Tooltip from "@/components/Tooltip/Tooltip";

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
        <Icon
          icon={open ? ChevronUp : ChevronDown}
          size="control"
          className="account-menu__arrow"
        />
      </button>
      <Tooltip anchorRef={buttonRef} label={texts.accountMenu} disabled={open} />
      <Menu
        listId="account-menu-list"
        labelledBy="account-menu-email"
        open={open}
        panelRef={panelRef}
        className="account-menu__panel"
        header={
          <p id="account-menu-email" className="account-menu__email">
            {email}
          </p>
        }
        onKeyDown={handleKeyDown}
      >
        <li role="none">
          <Link
            to="/profile"
            replace
            role="menuitem"
            tabIndex={-1}
            className="menu__item"
            onClick={handleProfileClick}
          >
            <Icon icon={UserRound} size="control" />
            {texts.myProfile}
          </Link>
        </li>
        <li role="none">
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            className="menu__item"
            onClick={handleLogoutClick}
          >
            <Icon icon={LogOut} size="control" />
            {texts.logout}
          </button>
        </li>
      </Menu>
    </div>
  );
};

export default AccountMenu;
