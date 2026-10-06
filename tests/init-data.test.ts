import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { parseContactResponse, parseInitData, validateSignedData } from "@/server/telegram/init-data";

const BOT_TOKEN = "123456:TEST-token";

/** Signs fields exactly like Telegram does. */
function sign(fields: Record<string, string>, token = BOT_TOKEN) {
  const checkString = Object.keys(fields)
    .sort()
    .map((k) => `${k}=${fields[k]}`)
    .join("\n");
  const secret = crypto.createHmac("sha256", "WebAppData").update(token).digest();
  const hash = crypto.createHmac("sha256", secret).update(checkString).digest("hex");
  return new URLSearchParams({ ...fields, hash }).toString();
}

const now = () => String(Math.floor(Date.now() / 1000));
const user = JSON.stringify({ id: 987654321, first_name: "Ali", last_name: "Karimov", username: "alik", language_code: "uz" });

describe("Telegram initData validation", () => {
  it("accepts correctly signed data", () => {
    const raw = sign({ auth_date: now(), query_id: "AAE", user });
    const parsed = parseInitData(raw, BOT_TOKEN);
    expect(parsed).toMatchObject({ id: "987654321", firstName: "Ali", username: "alik" });
  });

  it("accepts data that includes the Bot API 8.0 signature field", () => {
    const raw = sign({ auth_date: now(), user, signature: "abc" });
    expect(parseInitData(raw, BOT_TOKEN)?.id).toBe("987654321");
  });

  it("rejects tampered data", () => {
    const raw = sign({ auth_date: now(), user });
    const tampered = raw.replace("987654321", "111111111");
    expect(parseInitData(tampered, BOT_TOKEN)).toBeNull();
  });

  it("rejects data signed with another bot token", () => {
    const raw = sign({ auth_date: now(), user }, "999:OTHER");
    expect(parseInitData(raw, BOT_TOKEN)).toBeNull();
  });

  it("rejects expired data", () => {
    const old = String(Math.floor(Date.now() / 1000) - 3 * 24 * 3600);
    expect(validateSignedData(sign({ auth_date: old, user }), BOT_TOKEN)).toBeNull();
  });

  it("extracts a verified phone from requestContact only for the same user", () => {
    const contact = JSON.stringify({ user_id: 987654321, phone_number: "998901234567", first_name: "Ali" });
    const raw = sign({ auth_date: now(), contact });
    expect(parseContactResponse(raw, BOT_TOKEN, "987654321")).toBe("998901234567");
    expect(parseContactResponse(raw, BOT_TOKEN, "5")).toBeNull();
  });
});
