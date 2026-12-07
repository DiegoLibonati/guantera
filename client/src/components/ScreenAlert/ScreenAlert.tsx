import { useLocation } from "react-router";

import type { JSX } from "react";

import AlertMessage from "@/components/AlertMessage/AlertMessage";

import { useNoticeContext } from "@/hooks/useNoticeContext";

import { texts } from "@/constants/texts";

const ScreenAlert = (): JSX.Element | null => {
  const { alert } = useNoticeContext();
  const { pathname } = useLocation();

  if (alert?.path !== pathname) return null;

  return <AlertMessage role="alert" className="screen-alert" text={texts[alert.key]} />;
};

export default ScreenAlert;
