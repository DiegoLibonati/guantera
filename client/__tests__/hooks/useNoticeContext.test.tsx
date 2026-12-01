import { renderHook } from "@testing-library/react";

import { useNoticeContext } from "@/hooks/useNoticeContext";

describe("useNoticeContext", () => {
  it("should throw outside NoticeProvider", () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);

    expect(() => renderHook(() => useNoticeContext())).toThrow(
      "useNoticeContext tiene que usarse dentro de NoticeProvider"
    );
  });
});
