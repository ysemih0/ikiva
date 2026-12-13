// Treat this derived value like the password itself. Never persist or log it.
export async function derive(password, salt) {
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 128
  )
    throw Error("Şifre en az 8 karakter olmalı.");
  const encode = (x) => new TextEncoder().encode(x);
  const key = await crypto.subtle.importKey(
    "raw",
    encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: encode("ikiva-v1:" + salt),
      iterations: 600000,
    },
    key,
    256,
  );
  return Array.from(new Uint8Array(bits), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
}
