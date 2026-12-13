import { placeMenu } from "@/helpers/placeMenu";

const VIEWPORT = { width: 390, height: 844 };

const MARGIN = 16;

const OFFSET = 4;

const MENU_HEIGHT = 108;

const rect = (
  top: number,
  bottom: number,
  left = 326,
  right = 374
): Parameters<typeof placeMenu>[0] => ({ top, right, bottom, left });

const panelBelow = (
  anchor: Parameters<typeof placeMenu>[0],
  height = MENU_HEIGHT,
  left = 134,
  right = 374
): Parameters<typeof placeMenu>[1] => ({
  top: anchor.bottom + OFFSET,
  right,
  bottom: anchor.bottom + OFFSET + height,
  left,
});

describe("placeMenu", () => {
  it("should open below a button in the middle, without a shift", () => {
    const anchor = rect(300, 348);

    expect(
      placeMenu(anchor, { top: 352, right: 374, bottom: 460, left: 134 }, VIEWPORT, MARGIN)
    ).toEqual({ side: "below", shift: 0 });
  });

  it("should open above when it does not fit below and fits above (CL1)", () => {
    const anchor = rect(760, 808);

    expect(placeMenu(anchor, panelBelow(anchor), VIEWPORT, MARGIN)).toEqual({
      side: "above",
      shift: 0,
    });
  });

  it("should stay below when it ends exactly at the margin", () => {
    const anchor = rect(600, 648);

    expect(placeMenu(anchor, panelBelow(anchor, 176), VIEWPORT, MARGIN).side).toBe("below");
  });

  it("should open above when it passes the margin by one pixel", () => {
    const anchor = rect(600, 648);

    expect(placeMenu(anchor, panelBelow(anchor, 177), VIEWPORT, MARGIN).side).toBe("above");
  });

  describe("when it fits on neither side (CL14)", () => {
    const LOW_VIEWPORT = { width: 390, height: 200 };

    it("should open on the side with more room, above here", () => {
      const anchor = rect(80, 128);

      expect(placeMenu(anchor, panelBelow(anchor), LOW_VIEWPORT, MARGIN).side).toBe("above");
    });

    it("should open below when both sides have the same room", () => {
      const anchor = rect(76, 124);

      expect(placeMenu(anchor, panelBelow(anchor), LOW_VIEWPORT, MARGIN).side).toBe("below");
    });
  });

  describe("shift (CA14)", () => {
    it("should move right to stay at the margin from the left edge", () => {
      const anchor = rect(300, 348, 200, 248);

      expect(placeMenu(anchor, panelBelow(anchor, MENU_HEIGHT, 4, 244), VIEWPORT, MARGIN)).toEqual({
        side: "below",
        shift: 12,
      });
    });

    it("should move left to stay at the margin from the right edge", () => {
      const anchor = rect(300, 348, 332, 380);

      expect(
        placeMenu(anchor, panelBelow(anchor, MENU_HEIGHT, 140, 380), VIEWPORT, MARGIN).shift
      ).toBe(-6);
    });

    it("should keep the left margin when the menu is wider than both margins allow", () => {
      const anchor = rect(300, 348, 336, 384);

      expect(
        placeMenu(anchor, panelBelow(anchor, MENU_HEIGHT, 4, 384), VIEWPORT, MARGIN).shift
      ).toBe(12);
    });

    it("should keep the shift when it opens above", () => {
      const anchor = rect(760, 808, 200, 248);

      expect(placeMenu(anchor, panelBelow(anchor, MENU_HEIGHT, 4, 244), VIEWPORT, MARGIN)).toEqual({
        side: "above",
        shift: 12,
      });
    });
  });

  it("should take the margin in px, so a bigger root letter leaves more room (200 %)", () => {
    const anchor = rect(600, 648);
    const panel = { top: 652, right: 374, bottom: 820, left: 134 };

    expect(placeMenu(anchor, panel, VIEWPORT, MARGIN).side).toBe("below");
    expect(placeMenu(anchor, panel, VIEWPORT, 32).side).toBe("above");
  });
});
