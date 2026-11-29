import CleanupJob from "@/jobs/cleanup.job";

import CleanupService from "@/services/cleanup.service";

const TEN_MINUTES = 600_000;

describe("CleanupJob", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    CleanupJob.stop();
    jest.useRealTimers();
  });

  it("no corre enseguida y corre una vez cada 10 minutos", async () => {
    const run = jest.spyOn(CleanupService, "run").mockResolvedValue(true);
    const log = { warn: jest.fn() };

    CleanupJob.start(log);
    expect(run).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(TEN_MINUTES);
    expect(run).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(TEN_MINUTES);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("stop corta las siguientes", async () => {
    const run = jest.spyOn(CleanupService, "run").mockResolvedValue(true);

    CleanupJob.start({ warn: jest.fn() });
    CleanupJob.stop();
    await jest.advanceTimersByTimeAsync(TEN_MINUTES * 2);

    expect(run).not.toHaveBeenCalled();
  });

  it("si run falla, avisa en el log y sigue", async () => {
    const run = jest.spyOn(CleanupService, "run").mockRejectedValueOnce(new Error("db"));
    run.mockResolvedValue(true);
    const log = { warn: jest.fn() };

    CleanupJob.start(log);
    await jest.advanceTimersByTimeAsync(TEN_MINUTES);
    expect(log.warn).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(TEN_MINUTES);
    expect(run).toHaveBeenCalledTimes(2);
  });

  it("no empieza otra pasada si la anterior todavía corre", async () => {
    const run = jest.spyOn(CleanupService, "run").mockReturnValue(new Promise(() => undefined));

    CleanupJob.start({ warn: jest.fn() });
    await jest.advanceTimersByTimeAsync(TEN_MINUTES * 3);

    expect(run).toHaveBeenCalledTimes(1);
  });
});
