// Uzbekistan phone numbers: +998 XX XXX XX XX

/** Returns "+998XXXXXXXXX" or null when the input is not a valid UZ mobile/landline number. */
export function normalizePhone(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.length === 9) digits = `998${digits}`;
  if (digits.length !== 12 || !digits.startsWith("998")) return null;
  return `+${digits}`;
}

/** "+998901234567" → "+998 90 123 45 67" */
export function formatPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length !== 12) return phone;
  return `+${digits.slice(0, 3)} ${digits.slice(3, 5)} ${digits.slice(5, 8)} ${digits.slice(8, 10)} ${digits.slice(10, 12)}`;
}

/** Progressive mask for an input field; always keeps the +998 prefix. */
export function maskPhoneInput(input: string): string {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("998") && (input.trim().startsWith("+") || digits.length > 9)) digits = digits.slice(3);
  digits = digits.slice(0, 9);
  const parts = [digits.slice(0, 2), digits.slice(2, 5), digits.slice(5, 7), digits.slice(7, 9)].filter(Boolean);
  return ["+998", ...parts].join(" ");
}
