import { authenticatePassword } from "../../app/src/backend/utils/authUtils.mjs";
import { hashPassword } from "../../app/src/backend/utils/authUtils.mjs";

describe("authService helper", () => {
  test("returns false when username or password is missing", async () => {
    await expect(authenticatePassword("", "pw")).resolves.toBe(false);
    await expect(authenticatePassword("bob", "")).resolves.toBe(false);
  });

  test("returns false when user does not exist", async () => {
    await expect(authenticatePassword("bob", "")).resolves.toBe(false);
  });

  test("returns false when password does not match", async () => {
    const storedHash = await hashPassword("other");
    await expect(authenticatePassword("alligator3", storedHash)).resolves.toBe(false);
  });

  test("returns true for valid credentials", async () => {
    const storedHash = await hashPassword("alligator3");
    await expect(authenticatePassword("alligator3", storedHash)).resolves.toBe(true);
  });

  test("returns false when stored password is not hashed", async () => {
    await expect(authenticatePassword("alligator3", "alligator3")).resolves.toBe(false);
  });
});
