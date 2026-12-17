// A sign-in played alone from System's lists (Accounts › Renew) has no step of a quest to prove: its proof is the
// machine's sign-ins read again, then that sign-in's state in the document. Without it the drawer stayed on
// "Checking…" after a renewal that had worked.
import { describe, expect, it } from "vitest";
import { proveSignin } from "../desktop/src/system/signin-proof";

const doc = (state: string, status = "connected") => ({
  connections: [{ id: "accounts/claude", status, signins: [{ id: "signin-need-claude", state }] }],
}) as never;

describe("the proof of a sign-in played alone", () => {
  it("reads the sign-ins again, then says the sign-in's state", async () => {
    let checked = 0;
    const src = (state: string) => ({ checkSignins: async () => { checked++; return { read: 1, written: true }; }, system: async () => doc(state) });
    const at = { connection: "accounts/claude", signin: "signin-need-claude" };
    expect(await proveSignin(src("ok"), at)).toBe("pass");
    expect(await proveSignin(src("expiring"), at)).toBe("pass");
    expect(await proveSignin(src("expired"), at)).toBe("fail");
    expect(await proveSignin(src("missing"), at)).toBe("fail");
    expect(await proveSignin(src("unknown"), at)).toBe("unverifiable");
    expect(checked).toBe(5);
  });
  it("a connection with no sign-in of its own is proven by its status; nothing known is unverifiable, never a wait", async () => {
    const src = { checkSignins: async () => ({ read: 0, written: true }), system: async () => doc("ok", "connected") };
    expect(await proveSignin(src, { connection: "accounts/claude" })).toBe("pass");
    expect(await proveSignin(src, { connection: "nope" })).toBe("unverifiable");
    expect(await proveSignin(src, undefined)).toBe("unverifiable");
    expect(await proveSignin({ system: async () => null }, { connection: "accounts/claude" })).toBe("unverifiable");
  });
});
