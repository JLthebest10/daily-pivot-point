import type { User } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";

/**
 * Who is signed in, for the gate in front of every signed-in screen.
 *
 * The server confirms the account when the app opens and again after every sign-in event
 * (`forgetSignedInUser`). Between those, switching screens only checks that the same session is
 * still on the device: asking the server each time held every screen back by a round trip.
 * This is not what protects the data: each request is still checked by the database.
 */
let confirmed: User | null = null;
let round = 0;

export async function signedInUser(): Promise<User | null> {
  if (confirmed) {
    const known = confirmed;
    const { data } = await supabase.auth.getSession();
    if (data.session?.user.id === known.id) return known;
    confirmed = null;
  }
  const mine = round;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  // An answer from before the last sign-in event is used once, never remembered.
  if (mine === round) confirmed = data.user;
  return data.user;
}

/** The next screen asks the server again. */
export function forgetSignedInUser() {
  round++;
  confirmed = null;
}
