import assert from "node:assert/strict";
import { test } from "node:test";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, signupSchema } from "./auth";

const credentials = { email: "person@example.com", password: "Secure123!" };
const resolverOptions = { fields: {}, shouldUseNativeValidation: false };

test("login accepts valid credentials and rejects invalid fields", async () => {
  const resolve = zodResolver(loginSchema);
  const valid = await resolve(credentials, undefined, resolverOptions);
  assert.deepEqual(valid.errors, {});
  assert.deepEqual(valid.values, credentials);

  const invalid = await resolve(
    { email: "invalid", password: "short" },
    undefined,
    resolverOptions,
  );
  assert.deepEqual(invalid.values, {});
  assert.equal(invalid.errors.email?.message, "Invalid email address");
  assert.equal(
    invalid.errors.password?.message,
    "Password must be at least 8 characters",
  );
});

test("login preserves password length limits", () => {
  assert.equal(
    loginSchema.safeParse({ ...credentials, password: "a".repeat(100) })
      .success,
    true,
  );
  assert.equal(
    loginSchema.safeParse({ ...credentials, password: "a".repeat(101) })
      .success,
    false,
  );
});

test("signup accepts matching passwords and reports confirmation errors", async () => {
  const resolve = zodResolver(signupSchema);
  const values = { ...credentials, confirmPassword: credentials.password };
  const valid = await resolve(values, undefined, resolverOptions);
  assert.deepEqual(valid.errors, {});
  assert.deepEqual(valid.values, values);

  const invalid = await resolve(
    { ...values, confirmPassword: "Different123!" },
    undefined,
    resolverOptions,
  );
  assert.deepEqual(invalid.values, {});
  assert.equal(
    invalid.errors.confirmPassword?.message,
    "Passwords don't match",
  );
});

test("signup preserves each password strength rule", () => {
  for (const password of [
    "short",
    "secure123!",
    "SECURE123!",
    "Secureabc!",
    "Secure123",
    "A1!" + "a".repeat(98),
  ]) {
    assert.equal(
      signupSchema.safeParse({
        ...credentials,
        password,
        confirmPassword: password,
      }).success,
      false,
      `Password must be rejected: ${password}`,
    );
  }
});
