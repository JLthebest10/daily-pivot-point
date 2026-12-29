import { beforeEach, expect, it, vi } from "vitest";

const auth = vi.hoisted(() => ({ getUser: vi.fn(), getSession: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { auth } }));

import { forgetSignedInUser, signedInUser } from "./signed-in-user";

const server = (id: string | null) =>
  auth.getUser.mockResolvedValue(id ? { data: { user: { id } }, error: null } : { data: { user: null }, error: new Error("401") });
const device = (id: string | null) => auth.getSession.mockResolvedValue({ data: { session: id ? { user: { id } } : null } });

beforeEach(() => {
  forgetSignedInUser();
  vi.clearAllMocks();
  server("a");
  device("a");
});

it("asks the server once, then only the device", async () => {
  await signedInUser();
  await signedInUser();
  expect((await signedInUser())?.id).toBe("a");
  expect(auth.getUser).toHaveBeenCalledTimes(1);
});

it("never remembers a refused session", async () => {
  server(null);
  expect(await signedInUser()).toBeNull();
  expect(await signedInUser()).toBeNull();
  expect(auth.getUser).toHaveBeenCalledTimes(2);
});

it("asks the server again when the session is gone or belongs to someone else", async () => {
  await signedInUser();
  device(null);
  server(null);
  expect(await signedInUser()).toBeNull();
  server("a");
  device("a");
  await signedInUser();
  device("b");
  server("b");
  expect((await signedInUser())?.id).toBe("b");
});

it("asks the server again after a sign-in event, even with an answer on the way", async () => {
  let answer!: (value: unknown) => void;
  auth.getUser.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
  const early = signedInUser();
  forgetSignedInUser();
  answer({ data: { user: { id: "a" } }, error: null });
  await early;
  await signedInUser();
  expect(auth.getUser).toHaveBeenCalledTimes(2);
});
