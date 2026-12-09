import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Profile = {
  id: string; username: string; display_name: string; account_type: string;
  university: string | null; department: string | null; profile_completed: boolean; lecturer_status: string;
};
export const PROFILE_COLUMNS = "id, username, display_name, account_type, university, department, profile_completed, lecturer_status";

/** Current session (browser only) plus the signed-in user's profile row. */
export function useAuth() {
  const qc = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); setReady(true); });
    void supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    return () => data.subscription.unsubscribe();
  }, []);
  const userId = session?.user.id;
  const profile = useQuery({
    queryKey: ["profile", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select(PROFILE_COLUMNS).eq("id", userId!).single();
      if (error) throw error;
      return data as Profile;
    },
  });
  const signOut = async () => { await supabase.auth.signOut(); qc.removeQueries({ queryKey: ["profile"] }); };
  return { ready: ready && (!userId || !profile.isLoading), session, userId, email: session?.user.email ?? null, profile: profile.data ?? null, signOut };
}

/** Where a signed-in user belongs after verifying their email. */
export async function homeFor(userId: string): Promise<"/complete-profile" | "/lecturer" | "/dashboard"> {
  const { data } = await supabase.from("profiles").select("profile_completed, account_type").eq("id", userId).maybeSingle();
  if (!data?.profile_completed) return "/complete-profile";
  return data.account_type === "lecturer" ? "/lecturer" : "/dashboard";
}

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("") || "?";
}
