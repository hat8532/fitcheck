# AI 이력서-채용공고 매칭

이력서와 채용공고를 붙여넣으면 Gemini가 매칭 점수, 일치하는 역량, 부족한 역량과 개선 제안을 분석해준다.

## 구조

- `backend/` — Spring Boot (Java 21). `/api/match`에서 Gemini API를 호출해 구조화된 JSON 결과를 반환한다.
- `frontend/` — React + Vite. 이력서/채용공고 입력 UI와 결과 시각화.

## 로컬 실행

### 1. Gemini API 키 & Supabase 연결 설정

`backend/src/main/resources/application-local.yml` 파일을 열어 Gemini 키와 Supabase 접속 정보를 채운다. 이 파일은 `.gitignore`에 등록되어 있어 커밋되지 않는다.

- `gemini.api-key`: Gemini API 키
- `spring.datasource.url`: `jdbc:postgresql://<supabase-host>:5432/postgres`
- `spring.datasource.username` / `password`: Supabase Project Settings → Database에서 확인

Supabase 프로젝트의 SQL Editor에서 아래 스키마를 한 번 실행해야 한다:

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

- 이력서/공고 원문은 저장하지 않고 분석 결과만 저장한다.
- 로그인 대신 브라우저가 만든 랜덤 ID(`X-Client-Id`)로 "내 이력"만 조회한다.
- `enable row level security`로 Supabase 공개 API 접근은 막고, 서버(JDBC)만 접근한다.
- EC2/로컬은 IPv4라서 Supabase의 **Session pooler** 주소(`aws-0-<region>.pooler.supabase.com:5432`, 사용자 `postgres.<project-ref>`)를 쓴다.
- 서버 환경변수: `HISTORY_ENABLED=true`, `DB_URL=jdbc:postgresql://<pooler-host>:5432/postgres`, `DB_USER`, `DB_PASSWORD`

Supabase 연결 정보가 없어도 백엔드는 정상 기동되고, 히스토리 저장/조회/공유링크 기능만 조용히 비활성화된다 (핵심 매칭 기능은 영향 없음).

### 2. 백엔드 실행 (포트 8080)

이 PC는 `PATH`의 `java`가 실제 JDK 21 경로(`F:\jdk-21_windows-x64_bin\jdk-21.0.11`)와 달라 `JAVA_HOME`을 명시해야 한다.

```bash
cd backend
JAVA_HOME="F:/jdk-21_windows-x64_bin/jdk-21.0.11" ./mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=local
```

### 3. 프론트엔드 실행 (포트 5173)

```bash
cd frontend
npm install
npm run dev
```

브라우저에서 `http://localhost:5173` 접속. Vite dev 서버가 `/api`를 8080으로 프록시한다.

## EC2 배포 (jar 하나로)

프론트를 빌드해서 Spring Boot jar 안에 넣기 때문에 서비스는 하나, 포트도 하나다.

1. 로컬에서 빌드: `JAVA_HOME=<JDK21 경로> bash deploy/build.sh` → `backend/target/resumematcher-0.0.1-SNAPSHOT.jar`
   (`application-local.yml`은 jar에 들어가지 않는다. 키는 EC2 환경변수로 준다.)
2. EC2(Amazon Linux)에 JDK 21 설치: `sudo dnf install -y java-21-amazon-corretto-headless`
3. jar 업로드: `scp -i key.pem backend/target/resumematcher-0.0.1-SNAPSHOT.jar ec2-user@<IP>:/tmp/app.jar`
4. EC2에서:
   ```bash
   sudo mkdir -p /opt/fitcheck && sudo mv /tmp/app.jar /opt/fitcheck/app.jar
   sudo tee /etc/fitcheck.env >/dev/null <<'EOF2'
   GEMINI_API_KEY=여기에_키
   SERVER_PORT=80
   EOF2
   sudo chmod 600 /etc/fitcheck.env
   sudo cp fitcheck.service /etc/systemd/system/   # deploy/fitcheck.service
   sudo systemctl daemon-reload && sudo systemctl enable --now fitcheck
   ```
5. 보안 그룹에서 인바운드 80(HTTP) 허용. 접속: `http://<EC2 퍼블릭 IP>`

환경변수: `GEMINI_API_KEY`(필수), `SERVER_PORT`(기본 8080), `GEMINI_MODELS`(쉼표 구분, 앞에서부터 시도),
`HISTORY_ENABLED=true` + `DB_URL`/`DB_USER`/`DB_PASSWORD`(Supabase 연결 시 히스토리·공유링크 활성화).

로그 확인: `journalctl -u fitcheck -f`
