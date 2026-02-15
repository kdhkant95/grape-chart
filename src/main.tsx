import { createRoot } from "react-dom/client";
import "./index.css";

const root = createRoot(document.getElementById("root")!);

// 앱 로드 실패 시(예: 환경 변수 누락) 하얀 화면 대신 에러 메시지 표시
import("./App.tsx")
  .then(({ default: App }) => {
    root.render(<App />);
  })
  .catch((err: Error) => {
    const message = err?.message || String(err);
    root.render(
      <div
        style={{
          padding: 24,
          fontFamily: "'Noto Sans KR', sans-serif",
          maxWidth: 560,
          margin: "40px auto",
          lineHeight: 1.6,
        }}
      >
        <h2 style={{ color: "#7c3aed" }}>로딩 오류</h2>
        <p>{message}</p>
        <p style={{ marginTop: 16, color: "#666" }}>
          Vercel인 경우: Project → Settings → Environment Variables 에서
          <code style={{ display: "block", marginTop: 8, padding: 8, background: "#f3f4f6" }}>
            VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY
          </code>
          를 추가하고, <strong>Build</strong> 시 사용에 체크한 뒤 다시 배포해 주세요.
        </p>
      </div>
    );
  });
