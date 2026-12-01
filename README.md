# AI 이력서-채용공고 매칭

이력서와 채용공고를 붙여넣으면 Gemini가 매칭 점수, 일치하는 역량, 부족한 역량과 개선 제안을 분석해 줍니다.

## 화면

| | |
|---|---|
| <img src="docs/images/01-home.png" width="100%"><br>**입력** — 이력서와 채용공고(텍스트 또는 URL)를 입력합니다. | <img src="docs/images/02-summary.png" width="100%"><br>**종합 매칭 요약** — 적합도 점수, 일치하는 역량, 보완이 필요한 역량 |
| <img src="docs/images/03-detail.png" width="100%"><br>**항목별 상세 분석** — 항목별 점수와 평가 | <img src="docs/images/04-action-plan.png" width="100%"><br>**Action Plan & Gap** — 보완 전략과 누락된 정보 |
| <img src="docs/images/05-interview-tips.png" width="100%"><br>**면접/자소서 팁** — 자소서 키워드와 예상 면접 질문 | <img src="docs/images/06-compare.png" width="100%"><br>**공고 비교** — 여러 공고의 적합도 순위와 공통 기준 비교 |

## 구조

- `backend/` — Spring Boot (Java 21). `/api/match`에서 Gemini API를 호출해 구조화된 JSON 결과를 반환합니다.
- `frontend/` — React + Vite. 이력서/채용공고 입력 UI와 결과 시각화를 담당합니다.

## 로컬 실행

### 1. Gemini API 키 & Supabase 연결 설정

`backend/src/main/resources/application-local.yml` 파일을 열어 Gemini 키와 Supabase 접속 정보를 채웁니다. 이 파일은 `.gitignore`에 등록되어 있어 커밋되지 않습니다.

- `gemini.api-key`: Gemini API 키
- `spring.datasource.url`: `jdbc:postgresql://<supabase-host>:5432/postgres`
- `spring.datasource.username` / `password`: Supabase Project Settings → Database에서 확인합니다.

Supabase 프로젝트의 SQL Editor에서 아래 스키마를 한 번 실행해야 합니다.

```sql
create table match_results (
  id uuid primary key default gen_random_uuid(),
  client_id text not null,
  posting_title text not null default '',
  match_score int not null,
  category_scores jsonb not null,
  standard_scores jsonb,
  matched_skills jsonb not null,
  missing_skills jsonb not null,
  information_gaps jsonb not null,
  application_deadline text not null default '',
  cover_letter_keywords jsonb not null,
  interview_questions jsonb not null,
  summary text not null,
  created_at timestamptz not null default now()
);
create index match_results_client_idx on match_results (client_id, created_at desc);
alter table match_results enable row level security;
```

- 이력서/공고 원문은 저장하지 않고 분석 결과만 저장합니다.
- 로그인 대신 브라우저가 만든 랜덤 ID(`X-Client-Id`)로 "내 이력"만 조회합니다.
- `enable row level security`로 Supabase 공개 API 접근은 막고, 서버(JDBC)만 접근하도록 했습니다.
- EC2/로컬은 IPv4라서 Supabase의 **Session pooler** 주소(`aws-0-<region>.pooler.supabase.com:5432`, 사용자 `postgres.<project-ref>`)를 사용합니다.
- 서버 환경변수: `HISTORY_ENABLED=true`, `DB_URL=jdbc:postgresql://<pooler-host>:5432/postgres`, `DB_USER`, `DB_PASSWORD`

Supabase 연결 정보가 없어도 백엔드는 정상 기동되며, 히스토리 저장/조회/공유링크 기능만 조용히 비활성화됩니다. (핵심 매칭 기능에는 영향이 없습니다.)

### 2. 백엔드 실행 (포트 8080)

Windows에서 `PATH`의 `java`가 JDK 21이 아니라면 `JAVA_HOME`을 JDK 21 경로로 지정한 뒤 실행합니다.

```bash
cd backend
JAVA_HOME="<JDK 21 경로>" ./mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=local
```

### 3. 프론트엔드 실행 (포트 5173)

```bash
cd frontend
npm install
npm run dev
```

브라우저에서 `http://localhost:5173`에 접속합니다. Vite dev 서버가 `/api`를 8080으로 프록시합니다.

## EC2 배포 (jar 하나로)

프론트를 빌드해서 Spring Boot jar 안에 넣기 때문에 서비스도 하나, 포트도 하나입니다. 아래는 Ubuntu 기준입니다.

1. 로컬에서 빌드: `JAVA_HOME=<JDK21 경로> bash deploy/build.sh` → `backend/target/resumematcher-0.0.1-SNAPSHOT.jar`
   (`application-local.yml`은 jar에 들어가지 않으므로 키는 EC2 환경변수로 전달합니다.)
2. EC2(Ubuntu)에 JDK 21 설치: 예) `sudo apt install -y openjdk-21-jre-headless`
3. jar 업로드: `scp -i key.pem backend/target/resumematcher-0.0.1-SNAPSHOT.jar ubuntu@<IP>:/tmp/app.jar`
4. EC2에서 아래를 실행합니다.
   ```bash
   sudo mkdir -p /opt/fitcheck && sudo mv /tmp/app.jar /opt/fitcheck/app.jar
   sudo tee /etc/fitcheck.env >/dev/null <<'EOF2'
   GEMINI_API_KEY=여기에_키
   SERVER_PORT=8080
   EOF2
   sudo chmod 600 /etc/fitcheck.env
   sudo cp fitcheck.service /etc/systemd/system/   # deploy/fitcheck.service
   sudo sed -i 's/User=ec2-user/User=ubuntu/' /etc/systemd/system/fitcheck.service   # 서버 사용자에 맞게 수정
   sudo systemctl daemon-reload && sudo systemctl enable --now fitcheck
   ```
5. 보안 그룹에서 인바운드 8080(TCP)을 허용합니다. 접속: `http://<EC2 퍼블릭 IP>:8080`

메모리가 작은 인스턴스에서는 환경변수 파일에 `JAVA_TOOL_OPTIONS=-Xmx384m`처럼 힙 크기를 제한해 실행합니다.

환경변수: `GEMINI_API_KEY`(필수), `SERVER_PORT`(기본 8080), `GEMINI_MODELS`(쉼표 구분, 앞에서부터 시도),
`HISTORY_ENABLED=true` + `DB_URL`/`DB_USER`/`DB_PASSWORD`(Supabase 연결 시 히스토리·공유링크 활성화)

로그 확인: `journalctl -u fitcheck -f`
