import { useEffect, useState } from "react";

import type { JSX } from "react";
import type { NoticeContext } from "@/types/contexts";

import { useNoticeContext } from "@/hooks/useNoticeContext";

import { texts } from "@/constants/texts";

import "@/components/Toast/Toast.css";

const Toast = (): JSX.Element => {
  const { toast } = useNoticeContext();
  const [shown, setShown] = useState<NoticeContext["toast"]>(null);

  useEffect(() => {
    setShown(null);
    if (toast === null) return undefined;
    const timer = setTimeout(() => {
      setShown(toast);
    }, 0);
    return (): void => {
      clearTimeout(timer);
    };
  }, [toast]);

  return (
    <div role="status" className="toast">
      {shown ? <p className="toast__message">{texts[shown.key]}</p> : null}
    </div>
  );
};

export default Toast;
