import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export interface UserProfile {
  nickname: string;
  avatarUrl: string | null;
  avatarType: "image" | "initial";
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  profile: UserProfile | null;
  refreshProfile: () => Promise<void>;
  signUp: (email: string, password: string, nickname: string) => Promise<{ error: Error | null }>;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const fetchProfile = async (userId: string) => {
    const { data } = await supabase
      .from("profiles")
      .select("nickname, avatar_url, avatar_type")
      .eq("user_id", userId)
      .maybeSingle();
    if (data) {
      setProfile({
        nickname: data.nickname,
        avatarUrl: data.avatar_url ?? null,
        avatarType: (data.avatar_type as "image" | "initial") ?? "initial",
      });
    }
  };

  const refreshProfile = async () => {
    if (user) await fetchProfile(user.id);
  };

  const ensureProfile = async (currentUser: User) => {
    const { data: existingProfile, error: selectError } = await supabase
      .from("profiles")
      .select("user_id")
      .eq("user_id", currentUser.id)
      .maybeSingle();

    if (selectError) {
      console.error("Profile lookup error:", selectError);
      return;
    }

    if (existingProfile) return;

    const nicknameFromMeta =
      typeof currentUser.user_metadata?.nickname === "string"
        ? (currentUser.user_metadata.nickname as string)
        : undefined;
    const fallbackNickname = currentUser.email?.split("@")[0] ?? "사용자";
    const nickname = (nicknameFromMeta ?? fallbackNickname).slice(0, 20);

    const { error: insertError } = await supabase.from("profiles").insert({
      user_id: currentUser.id,
      nickname,
    });

    if (insertError) {
      console.error("Profile creation error:", insertError);
    }
  };

  useEffect(() => {
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        if (event === "SIGNED_IN" && session?.user) {
          void ensureProfile(session.user);
          void fetchProfile(session.user.id);
        }
        if (event === "SIGNED_OUT") {
          setProfile(null);
        }
        setLoading(false);
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        void ensureProfile(session.user);
        void fetchProfile(session.user.id);
      }
      setLoading(false);
    }).catch((err) => {
      console.error("getSession error:", err);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const signUp = async (email: string, password: string, nickname: string) => {
    const redirectUrl = `${window.location.origin}/`;
    
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: { nickname }
      }
    });

    if (error) {
      return { error };
    }

    return { error: null };
  };

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (!error && data.user) {
      await ensureProfile(data.user);
    }

    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, profile, refreshProfile, signUp, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};
