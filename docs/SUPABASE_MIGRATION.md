# Supabase 새 프로젝트로 마이그레이션 가이드

본인 Supabase 계정의 새 프로젝트로 DB를 옮기고 앱을 연결하는 방법입니다.

---

## 1. 새 Supabase 프로젝트 만들기

1. [supabase.com](https://supabase.com) 로그인
2. **New project** → Organization 선택, 프로젝트 이름·비밀번호·리전 설정 후 생성
3. 프로젝트가 준비될 때까지 대기 (1~2분)

---

## 2. DB 스키마 적용 (한 번만 실행)

1. Supabase 대시보드에서 새 프로젝트 선택
2. 왼쪽 메뉴 **SQL Editor** 클릭
3. **New query** 선택
4. 아래 파일 내용을 **전부 복사**해서 SQL Editor에 붙여넣기  
   - 파일: `supabase/migrations/00000000000000_full_schema_for_new_project.sql`
5. **Run** (또는 Ctrl/Cmd + Enter) 실행  
   - 에러 없이 끝나면 스키마 적용 완료

---

## 3. Auth 설정 (이메일 로그인 사용 시)

1. 왼쪽 **Authentication** → **Providers**
2. **Email** 켜기
3. (선택) **Confirm email** 끄면 이메일 인증 없이 바로 로그인 가능

---

## 4. 프로젝트 URL·키 확인

1. **Settings** (왼쪽 하단 톱니바퀴) → **API**
2. 아래 값 확인:
   - **Project URL** → `VITE_SUPABASE_URL` 에 넣을 값
   - **Project API keys** → **anon public** 키 → `VITE_SUPABASE_PUBLISHABLE_KEY` 에 넣을 값
   - **Reference ID** (URL의 `https://xxxx.supabase.co` 에서 xxxx 부분) → `VITE_SUPABASE_PROJECT_ID` (선택, 앱에서 쓰지 않을 수도 있음)

---

## 5. 로컬 앱에 새 프로젝트 연결

1. 프로젝트 루트에 `.env` 파일이 없다면 `.env.example` 을 복사해서 `.env` 생성
2. `.env` 를 아래처럼 수정 (값은 4번에서 복사한 것으로 채움):

```env
VITE_SUPABASE_PROJECT_ID=방금_확인한_Reference_ID
VITE_SUPABASE_URL=https://방금_확인한_Reference_ID.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=방금_복사한_anon_public_키
```

3. 저장 후 `npm run dev` 로 실행해서 로그인·팀·연습 기록이 정상 동작하는지 확인

---

## 6. (선택) 기존 데이터 가져오기

이전 Lovable용 Supabase에 있던 **데이터**를 새 프로젝트로 옮기려면:

1. **이전 프로젝트** 대시보드 → **SQL Editor** 또는 **Table Editor**에서 테이블별로 데이터 export (CSV 또는 SQL INSERT)
2. **새 프로젝트**에서 동일한 테이블에 import  
   - Table Editor에서 **Insert** 로 일일이 넣거나  
   - SQL Editor에서 `INSERT INTO ...` 로 실행

또는 Supabase의 **Database backup/restore** 기능이 있으면 그걸 사용할 수 있습니다 (조직/플랜에 따라 다름).

---

## 요약

| 단계 | 할 일 |
|------|--------|
| 1 | Supabase에서 새 프로젝트 생성 |
| 2 | SQL Editor에서 `00000000000000_full_schema_for_new_project.sql` 전체 실행 |
| 3 | Authentication에서 Email 등 사용할 로그인 방식 설정 |
| 4 | Settings > API에서 URL, anon key 복사 |
| 5 | `.env` 에 `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` 넣고 `npm run dev` 로 확인 |

이후 Vercel/Netlify 등에 배포할 때도 **같은 환경 변수**를 설정하면 새 Supabase 프로젝트로 동작합니다.
