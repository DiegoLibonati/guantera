import DownloadService from "@/services/downloadService";

describe("downloadService", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("should download the bytes as a file and revoke the URL later", () => {
    jest.useFakeTimers();
    const createSpy = jest.spyOn(URL, "createObjectURL");
    const revokeSpy = jest.spyOn(URL, "revokeObjectURL");
    let connectedOnClick = false;
    const clickSpy = jest
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function click(this: HTMLAnchorElement) {
        connectedOnClick = this.isConnected;
      });

    DownloadService.downloadFile(
      new Uint8Array([37, 80, 68, 70]),
      "guantera-AB123CD.pdf",
      "application/pdf"
    );

    const blob = createSpy.mock.calls[0]?.[0] as Blob;
    expect(blob).toBeInstanceOf(Blob);
    expect(blob.type).toBe("application/pdf");
    expect(blob.size).toBe(4);

    expect(clickSpy).toHaveBeenCalledTimes(1);
    const anchor = clickSpy.mock.contexts[0] as HTMLAnchorElement | undefined;
    expect(anchor).toBeInstanceOf(HTMLAnchorElement);
    expect(anchor?.getAttribute("download")).toBe("guantera-AB123CD.pdf");
    expect(anchor?.getAttribute("href")).toBe("blob:guantera-test");
    expect(connectedOnClick).toBe(true);
    expect(anchor?.isConnected).toBe(false);

    expect(revokeSpy).not.toHaveBeenCalled();
    jest.advanceTimersByTime(39_999);
    expect(revokeSpy).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(revokeSpy).toHaveBeenCalledWith("blob:guantera-test");
  });
});
