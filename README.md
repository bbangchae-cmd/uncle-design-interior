# 집고치는삼촌

전국 시공, 부산 중심의 아파트 인테리어 시뮬레이터. Vite와 JavaScript로 화면을 만들고 Express와 Node 내장 SQLite로 상담을 접수합니다.

## 실행

Node.js 24 LTS에서 아래 명령을 실행하고 http://localhost:5173 을 엽니다.

```sh
npm ci
npm run dev
```

개발 서버를 종료한 뒤 운영 빌드를 확인합니다.

```sh
npm test
npm run build
npm start
```

## GitHub 및 배포

압축을 해제하고 프로젝트 루트에서 실행합니다. 원격 저장소는 비어 있는 저장소를 사용하고 아래 URL을 교체하세요.

```sh
git init -b main
git add .
git commit -m "집고치는삼촌 견적 시뮬레이터"
git remote add origin https://github.com/OWNER/REPO.git
git push -u origin main
```

GitHub 저장소를 Node 웹 서비스에 연결하고 빌드 명령을 `npm ci && npm run build`, 시작 명령을 `npm start`로 설정합니다. 서버는 호스팅 환경의 PORT를 사용하며 기본값은 5173입니다. DATA_DIR에 영구 디스크를 연결하고 단일 인스턴스로 운영하세요. GitHub Pages 등 정적 호스팅만 사용하면 상담 API가 동작하지 않습니다. 개발 서버는 외부에 공개하지 마세요.

Docker로도 실행할 수 있습니다.

```sh
docker build -t zip-uncle .
docker run -d --name uncle -p 5173:5173 -v uncle-data:/app/data zip-uncle
docker exec uncle npm run requests
```

## 상담 운영

- POST /api/consult 는 입력값과 동의를 확인한 뒤 서버에서 견적을 다시 계산하고 접수 번호를 반환합니다. 외부 알림 연동은 없습니다.
- 기본 경로는 data/requests.sqlite 입니다. 서버에서 동일한 DATA_DIR로 `npm run requests`를 실행하면 한국 시간 기준 최신순으로 조회됩니다. 출력에 개인정보가 포함되므로 접근과 로그를 제한하세요.
- 90일이 지난 레코드는 시작 시와 매시간 삭제합니다. 공개 전 HTTPS, 접근 권한, 백업 보존 기간, 개인정보 처리방침과 동의 문구를 검토하세요. 역방향 프록시 환경에서는 신뢰할 프록시 및 IP별 요청 제한 설정을 확인하세요.

## 수정할 곳

- src/model.js 에서 기본가와 추가 단가를 관리합니다. 전체 리모델링은 평당 200만 원이며 주방·욕실·도배·마루·조명을 포함합니다. 스타일 할증 없이 선택한 고급형 차액과 별도 옵션만 합산합니다.
- 첫 화면은 39평 기본 7,800만 원입니다. 다운로드 파일은 브라우저에서 열어 인쇄하거나 PDF로 저장할 수 있는 HTML입니다.
- src/main.js 에 단지 예시, 선택 상태, 모달, 상담 폼이 있고 src/style.css 에 반응형 레이아웃이 있습니다. public 에는 생성형 이미지와 예시 도면이 있습니다. 실제 단지 면적이나 시공 실적을 보증하지 않습니다.
- 아파트 검색은 예시 목록에서 작동합니다. 직접 입력과 이미지 업로드를 지원하며 면적은 직접 지정합니다. 도면 이미지는 브라우저에서만 처리합니다. 로그인은 기기 내 별명별 저장 기능이며 계정 인증은 없습니다.
- 시뮬레이션은 준비된 이미지에 공간 전환, 확대, 색감 변화 등을 적용합니다. 생성 버튼은 다른 시안 또는 좌우 반전 화면을 보여줍니다. 3D 투어는 공간 사진을 회전해 보는 CSS 뷰어입니다. 도면 구조를 분석하거나 실제 시공 결과를 렌더링하지 않습니다.
- test/quote.js 에서 계산 로직을 검증합니다. Pretendard Variable 글꼴은 SIL OFL 1.1, Lucide 아이콘은 ISC 및 MIT 라이선스를 따릅니다.
