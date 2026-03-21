import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response(JSON.stringify({ error: "unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  // 유저 클라이언트: JWT 검증 및 auth.uid() 기반 RPC 호출용
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: { user }, error: userError } = await userClient.auth.getUser();
  if (userError || !user) {
    return new Response(JSON.stringify({ error: "unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // 어드민 클라이언트: Service Role Key (auth.admin.deleteUser 전용)
  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  try {
    // 1) public 스키마 데이터 정리 RPC
    //    - 팀장 + 잔류 팀원 존재 시 예외 발생 → 409 반환
    //    - 팀원 탈퇴 기록 삽입
    //    - profiles 삭제 (CASCADE: team_members, teams, logs 전부 연쇄 삭제)
    const { error: rpcErr } = await userClient.rpc("delete_own_account" as never);

    if (rpcErr) {
      const msg = rpcErr.message ?? "";
      if (msg.includes("leader_with_members")) {
        const teamName = msg.split(":")[1]?.trim() ?? "";
        return new Response(
          JSON.stringify({ error: "leader_with_members", teamName }),
          {
            status: 409,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      throw new Error(msg);
    }

    // 2) Storage 아바타 파일 삭제 (어드민 권한 필요)
    const { data: files } = await adminClient.storage
      .from("profiles")
      .list(`avatars/${user.id}`);

    if (files && files.length > 0) {
      await adminClient.storage
        .from("profiles")
        .remove(files.map((f) => `avatars/${user.id}/${f.name}`));
    }

    // 3) auth.users 삭제 → 이메일 완전 파기
    const { error: deleteAuthError } = await adminClient.auth.admin.deleteUser(user.id);
    if (deleteAuthError) {
      throw new Error(deleteAuthError.message);
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return new Response(
      JSON.stringify({ error: "internal_error", details: message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
