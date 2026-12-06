# Bynarical 프로그램 페이지

Bynarical GitHub 조직의 저장소 중 **프로그램**만 골라 한 페이지에서 확인·다운로드하는 정적 웹페이지.
회로 설계(KiCad)와 펌웨어 저장소는 제외.

**주소: https://bynarical.github.io/Bynarical-Programs/**

- 기본 보기는 **분류별**. 각 분류 안에서 릴리즈가 있는 프로그램이 먼저(큰 카드, 다운로드 버튼), 릴리즈 없는 프로그램은 아래(작은 카드, 소스 ZIP·웹 링크).
- **최신 배포순** 보기: 릴리즈 있는 프로그램 전체를 배포일 순으로, 그 아래 소스·스크립트.
- 검색, 분류·실행 환경 필터, 보기 방식은 주소(`?q=…&cat=…&plat=…&view=release`)에 남으므로 링크로 공유 가능.
- 비공개 저장소의 파일은 Bynarical GitHub 조직 계정으로 로그인한 상태에서만 다운로드됨 (로그인 안 하면 GitHub가 404 표시).

## 구성

| 경로 | 내용 |
|---|---|
| `catalog.config.json` | 프로그램 목록: 한글 이름·설명·분류·실행 환경·웹 주소, 제외할 저장소 |
| `catalog.local.json` | 이름조차 공개되면 안 되는 저장소의 제외 목록. git에 올리지 않음(`.gitignore`) |
| `scripts/build-catalog.mjs` | GitHub에서 저장소·릴리즈·아이콘을 읽어 `site/data/catalog.js`, `site/icons/` 생성 |
| `scripts/deploy.mjs` | 목록을 다시 만들어 `gh-pages` 브랜치로 배포 |
| `scripts/serve.mjs` | 미리보기용 로컬 서버 (http://localhost:8090) |
| `scripts/windows/` | 매일 자동 갱신용 작업 스케줄러 등록 스크립트와 창 없이 실행하는 래퍼 |
| `site/` | 배포할 정적 사이트 전체 (`index.html`, `assets/`, `data/`, `icons/`) |

## 목록 갱신

```powershell
node scripts/build-catalog.mjs
```

- 토큰: `GITHUB_TOKEN`(또는 `GH_TOKEN`) 환경 변수, 없으면 `gh auth token`(GitHub CLI 로그인) 사용. 조직의 비공개 저장소 읽기 권한 필요.
- 옵션
  - `--notes all|public|none`: 릴리즈 노트 포함 범위. 기본값은 `catalog.config.json`의 `releaseNotes`(현재 `public` = 비공개 저장소의 노트 제외).
  - `--no-icons`: 아이콘 생략.
  - `--verbose`: 저장소별 분류 결과 출력.
- Node.js 18 이상 필요 (외부 패키지 없음).

## 프로그램 분류 규칙

1. 제외 목록에 있는 저장소: 항상 숨김(`programs`보다 우선).
   - `catalog.config.json`의 `exclude`(저장소 이름)와 `excludePatterns`(대소문자 무시 정규식).
   - `catalog.local.json`의 `exclude`·`excludePatterns`: 같은 형식. 공개 저장소에 이름이 남으면 안 되는 과제(협력사 과제 등)는 여기에 넣음. 이 파일은 git에 없으므로 자동 갱신을 돌리는 PC에 있어야 함.
2. `catalog.config.json`의 `programs`에 있는 저장소: 표시. 다른 프로그램의 `alsoRepos`로 묶인 저장소(예: 웹판)는 별도 카드 없음.
3. 나머지는 자동 판정:
   - 릴리즈에 `.exe`/`.zip`/`.apk` 등 실행 파일 → 프로그램 (분류 "미분류(새 repo)")
   - `sdkconfig`, `platformio.ini`, `*.ioc`, `*.ino` 등 → 펌웨어 (제외)
   - `*.kicad_pro`/`*.kicad_pcb`/`*.kicad_sch` → 회로 (제외)
   - 코드 언어 없음 → 기타 (제외)
   - 그 밖의 코드 저장소 → 프로그램 (분류 "미분류(새 repo)")

자동 추가된 저장소는 실행 끝에 목록으로 출력됨 → `programs`에 한글 이름·설명을 넣거나 `exclude`에 추가.

## 프로그램 추가·수정

`catalog.config.json`의 `programs` 항목:

```json
{
  "repo": "MR_LCR",
  "name": "MR LCR",
  "category": "instrument",
  "platforms": ["windows", "python"],
  "desc": "OWON LCR2300 LCR 미터를 LAN으로 원격 제어·측정함. …",
  "web": "https://…",
  "alsoRepos": ["…-Web"],
  "icon": "경로/icon.png",
  "abbr": "FP"
}
```

- `category`: `categories`의 `id` (wpt, instrument, esp32, design, work, etc).
- `platforms`: windows, android, web, python, kicad, server. 릴리즈 파일(.exe/.apk)에서 알아낸 환경은 자동 추가.
- `icon`: 생략하면 저장소에서 `icon.png`/`logo.png` 등을 찾음. `false`면 글자 아이콘. `abbr`: 글자 아이콘 문자.
- 설명 문장은 -음체(…함, …있음, 명사형)로 작성.

수정 후 `node scripts/build-catalog.mjs` 다시 실행.

## 미리보기

```powershell
node scripts/serve.mjs
```

http://localhost:8090 접속.

## 배포 (GitHub Pages)

```powershell
node scripts/deploy.mjs
```

- 목록을 다시 만든 뒤(`--notes public` 고정) `site/` 전체를 `gh-pages` 브랜치에 올림. 1분 정도 뒤 페이지에 반영.
- 바뀐 내용이 없으면 커밋·푸시 생략.
- `--fresh`: `gh-pages` 기록을 커밋 하나로 새로 만들어 강제 푸시. 예전 배포본에 남으면 안 되는 내용을 뺐을 때 사용.
- 공개 사이트라서 비공개 저장소의 릴리즈 노트는 넣지 않음. 프로그램 이름·설명·파일 목록은 공개됨. 비공개 저장소의 파일은 조직 계정으로 로그인해야 다운로드됨.
- 검색 엔진 수집은 `noindex`로 막아 둠.
- 배포용 작업 폴더는 OneDrive 밖 `C:\Temp\bynarical-programs-gh-pages` (`DEPLOY_DIR` 환경 변수로 변경 가능). 푸시는 GitHub CLI 로그인(`gh auth git-credential`) 사용.
- `site/data/`, `site/icons/`는 생성물이라 main 브랜치에는 올리지 않음.

## 자동 갱신 (매일)

Windows 작업 스케줄러가 매일 09:00에 `deploy.mjs`를 창 없이 실행함. 새 릴리즈·새 저장소·다운로드 수가 다음 날 페이지에 반영됨.

```powershell
powershell -ExecutionPolicy Bypass -File scripts\windows\register-refresh-task.ps1
```

- 작업 이름 `Bynarical-Programs catalog refresh`. 시각 변경은 `-At 08:30`, 해제는 `-Unregister`.
- 등록한 사용자로 로그인해 있을 때만 실행됨(그 사용자의 `gh` 로그인과 Node.js 사용). PC가 꺼져 있어 놓친 실행은 다음 로그인 때 실행.
- 실행 기록: `C:\Temp\bynarical-programs-deploy.log`. 작업 스케줄러의 "마지막 실행 결과"가 0이 아니면 이 파일 확인.
- 지금 바로 한 번 실행: `Start-ScheduledTask -TaskName 'Bynarical-Programs catalog refresh'`
- 새 저장소가 "미분류(새 repo)"로 자동 추가되면 페이지에 그대로 나오므로, 가끔 확인해 `catalog.config.json`에 이름·설명을 넣거나 제외함.
