import { placeTooltip } from "@/helpers/placeTooltip";

const VIEWPORT = { width: 1280, height: 800 };

const MARGIN = 8;

const SIZE = { width: 120, height: 32 };

const anchorAt = (left: number, top: number, size = 44): Parameters<typeof placeTooltip>[0] => ({
  top,
  right: left + size,
  bottom: top + size,
  left,
});

describe("placeTooltip", () => {
  it("should go below a button in the middle, centered with it", () => {
    const anchor = anchorAt(600, 300);

    expect(placeTooltip(anchor, SIZE, VIEWPORT, MARGIN)).toEqual({
      side: "below",
      top: 344,
      left: 562,
    });
  });

  it("should go above when it does not fit below (CA13)", () => {
    const anchor = anchorAt(600, 730);

    expect(placeTooltip(anchor, SIZE, VIEWPORT, MARGIN)).toEqual({
      side: "above",
      top: 698,
      left: 562,
    });
  });

  it("should stay below when it fits exactly up to the margin", () => {
    const anchor = anchorAt(600, 716);

    expect(placeTooltip(anchor, SIZE, VIEWPORT, MARGIN)).toMatchObject({
      side: "below",
      top: 760,
    });
  });

  it("should move left to stay at the margin from the right edge (CL13)", () => {
    const anchor = anchorAt(1228, 10);

    expect(placeTooltip(anchor, { width: 160, height: 32 }, VIEWPORT, MARGIN).left).toBe(
      1280 - 160 - 8
    );
  });

  it("should move right to stay at the margin from the left edge", () => {
    const anchor = anchorAt(4, 300);

    expect(placeTooltip(anchor, SIZE, VIEWPORT, MARGIN).left).toBe(8);
  });

  it("should stay at the margin when it is wider than a screen of 320 px", () => {
    const anchor = anchorAt(140, 300);

    expect(
      placeTooltip(anchor, { width: 400, height: 48 }, { width: 320, height: 640 }, MARGIN).left
    ).toBe(8);
  });
});
