import { describe, expect, it } from "vitest";
import { boards } from "@/lib/boards";
import {
  classifySource,
  isOfficialVerificationSource,
  isSafeExternalUrl,
  verificationSourceFor,
} from "@/lib/source-trust";

describe("external source trust", () => {
  it.each(["constructor", "__proto__", "toString"])("treats unknown vendor %s as third-party", (vendor) => {
    expect(classifySource(vendor, "https://www.arduino.cc/docs")).toBe("third-party");
    expect(classifySource(vendor, "https://github.com/arduino/Arduino")).toBe("third-party");
  });

  it("accepts credential-free public HTTPS URLs", () => {
    expect(isSafeExternalUrl("https://docs.arduino.cc/hardware/uno-rev3/"))
      .toBe(true);
  });

  it.each([
    "http://example.com/docs",
    "https://user:secret@example.com/docs",
    "https://example.com:8443/docs",
    "https://localhost/docs",
    "https://127.0.0.1/docs",
    "https://[::1]/docs",
    "/relative/docs",
  ])("rejects non-public or ambiguous source URL %s", (url) => {
    expect(isSafeExternalUrl(url)).toBe(false);
  });

  it("does not treat user-published Google surfaces as official Coral docs", () => {
    expect(
      classifySource(
        "Google Coral",
        "https://sites.google.com/view/community-coral-pinout",
      ),
    ).toBe("third-party");
    expect(
      classifySource("Google Coral", "https://coral.ai/docs/dev-board/"),
    ).toBe("official");
  });

  it("matches real vendor subdomains without accepting lookalike hosts", () => {
    expect(
      classifySource("Arduino", "https://docs.arduino.cc/hardware/uno-rev3/"),
    ).toBe("official");
    expect(
      classifySource("Arduino", "https://docs.arduino.cc.example.com/uno"),
    ).toBe("third-party");
  });

  it("treats the distributor site orangepi.net as third-party", () => {
    // orangepi.net describes itself as an official distributor owned by T&T
    // Trading Company Ltd, not as the board's maker.
    expect(classifySource("Orange Pi", "https://orangepi.net/index.html")).toBe("third-party");
    expect(classifySource("Orange Pi", "https://www.orangepi.net/")).toBe("third-party");
    expect(
      classifySource("Orange Pi", "https://github.com/orangepi-xunlong/wiringOP"),
    ).toBe("official");
  });

  describe("Orange Pi source links", () => {
    const orangePiBoards = boards.filter((board) => board.vendor === "Orange Pi");

    it("covers the boards whose links were replaced", () => {
      expect(orangePiBoards.map((board) => board.id)).toEqual(
        expect.arrayContaining([
          "orange-pi-5", "orange-pi-5-plus", "orange-pi-3b", "orange-pi-zero-2w",
        ]),
      );
    });

    it.each(orangePiBoards.map((board) => [board.id, board] as const))(
      "gives %s reachable hosts, its own manual, and an official pin table",
      (_id, board) => {
        // orangepi.org refuses HTTPS, and the manual once linked on
        // orangepi.net now answers 404.
        const hosts = board.sourceLinks.map((source) => new URL(source.url).hostname);
        expect(hosts.filter((host) => /(^|\.)orangepi\.(org|net)$/.test(host))).toEqual([]);

        const manual = board.sourceLinks.find((source) => source.type === "Manual");
        expect(manual?.label.startsWith(`${board.name} user manual`)).toBe(true);

        const verification = verificationSourceFor(board);
        expect(verification?.type).toBe("Pinout");
        expect(isOfficialVerificationSource(board, verification)).toBe(true);
      },
    );
  });
});
