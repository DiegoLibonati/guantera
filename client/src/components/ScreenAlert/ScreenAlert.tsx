import { useLocation } from "react-router";

import type { JSX } from "react";

import { useNoticeContext } from "@/hooks/useNoticeContext";

import { texts } from "@/constants/texts";

import "@/components/ScreenAlert/ScreenAlert.css";

const ScreenAlert = (): JSX.Element | null => {
  const { alert } = useNoticeContext();
  const { pathname } = useLocation();

  if (alert?.path !== pathname) return null;

  return (
    <p role="alert" className="screen-alert">
      {texts[alert.key]}
    </p>
  );
};

export default ScreenAlert;
