# 교회 프레젠테이션 프로그램 - 구현 진행 상황

## 현재 상태: Phase 1 핵심 기능 + 7차 수정 완료 ✅
- 빌드 성공 (`npx electron-vite build`)
- 개발 서버 실행 가능 (`npm run dev`)

---

## 완료된 작업

### Step 1: 프로젝트 초기화 ✅
- [x] package.json (sql.js 사용 - better-sqlite3 대신, VS C++ 빌드도구 불필요)
- [x] npm 의존성 설치 완료
- [x] electron.vite.config.ts (main/preload/renderer 3중 빌드, dual entry)
- [x] tsconfig.json + tsconfig.node.json + tsconfig.web.json
- [x] index.html (에디터) + projection.html (송출)
- [x] src/styles/globals.css (Tailwind v4 + 다크 테마 CSS 변수)
- [x] .gitignore

### Step 2: Electron 멀티 윈도우 + IPC ✅
- [x] electron/main/index.ts - 메인 프로세스 (DB 초기화, 시드, IPC 등록)
- [x] electron/main/windows/editorWindow.ts - 편집 창 (1400x900)
- [x] electron/main/windows/projectionWindow.ts - 송출 창 (외부 디스플레이 전체화면)
- [x] electron/preload/index.ts - contextBridge 타입 안전 API
- [x] electron/main/ipc/index.ts - 핸들러 통합 등록
- [x] electron/main/ipc/bible.ipc.ts - 성경 검색 IPC + 가져오기 기능
- [x] electron/main/ipc/hymn.ipc.ts - 찬송가 관리 IPC
- [x] electron/main/ipc/pptx.ipc.ts - PPTX 파싱 IPC
- [x] electron/main/ipc/file.ipc.ts - 파일 다이얼로그 IPC
- [x] electron/main/ipc/display.ipc.ts - 디스플레이/송출 제어 IPC

### Step 3: 데이터베이스 + 서비스 ✅
- [x] electron/main/db/connection.ts - sql.js 연결, 테이블 마이그레이션
- [x] electron/main/db/bible.repository.ts - 성경 66권 메타 + CRUD + 검색 + 텍스트 가져오기
- [x] electron/main/db/bible-seed.ts - 창세기 1장 + 요한복음 3:16-17 시드 (개역개정+개역한글)
- [x] electron/main/db/hymn.repository.ts - 찬송가 인덱스 CRUD
- [x] electron/main/services/hymn-scanner.service.ts - 디렉토리 재귀 스캔, .ppt/.pptx 지원, 8가지 파일명 패턴 번호 추출
- [x] electron/main/services/pptx-parser.service.ts - JSZip + fast-xml-parser PPTX 파싱 (배경/텍스트/이미지 추출, 그룹 도형 재귀 탐색, 레이아웃/마스터 배경 탐색, 슬라이드 크기 자동 감지, .ppt 미지원 안내)

### Step 4: TypeScript 타입 + Zustand 스토어 ✅
- [x] src/types/index.ts - 전체 타입 정의 + BibleProjectionSettings + HymnSlide.backgroundColor/slideWidth/slideHeight + ElectronAPI global 선언
- [x] src/stores/bibleStore.ts - 성경 상태관리 (버전, 책, 장, 절, 검색, 송출설정)
- [x] src/stores/slideStore.ts - 슬라이드 편집 상태관리 (Zustand + Immer)
- [x] src/stores/projectionStore.ts - 송출 상태관리 (큐 기반 이전/다음 네비게이션)
- [x] src/stores/hymnStore.ts - 찬송가 상태관리

### Step 5: 성경 컴포넌트 ✅
- [x] src/components/bible/BiblePanel.tsx - 패널 컨테이너 (버전 선택, 네비게이션, 송출 설정, 가져오기 버튼)
- [x] src/components/bible/BookSelector.tsx - 66권 그리드 (구약/신약 탭)
- [x] src/components/bible/ChapterVerseSelector.tsx - 장/절 그리드 선택기
- [x] src/components/bible/BibleSearchBar.tsx - 전문 검색 (참조 형식 지원)
- [x] src/components/bible/VerseResultList.tsx - 구절 목록 + 다중 선택 + 개별 송출(큐 기반)
- [x] src/components/bible/BibleProjectionSettings.tsx - 송출 배경/폰트 설정 패널

### Step 6: 슬라이드 에디터 컴포넌트 ✅
- [x] src/components/slide-editor/SlideCanvas.tsx - Konva.js Stage (텍스트/이미지/도형 렌더링, 드래그/리사이즈/회전)
- [x] src/components/slide-editor/SlideToolbar.tsx - 도구 모음 (텍스트/이미지/도형/배경색/배경이미지/영상배경/삭제)
- [x] src/components/slide-editor/PropertyPanel.tsx - 속성 편집 (위치, 크기, 회전, 투명도, 텍스트 스타일, 도형 채우기)
- [x] src/components/slide-editor/SlideList.tsx - 슬라이드 목록 (추가/복제/삭제)
- [x] src/components/slide-editor/SlideEditorPanel.tsx - 에디터 통합 패널

### Step 7: 찬송가 컴포넌트 ✅
- [x] src/components/hymn/HymnPanel.tsx - 찬송가 패널 (폴더 관리 + 목록 + 뷰어)
- [x] src/components/hymn/HymnSearch.tsx - 번호/제목 검색
- [x] src/components/hymn/HymnSlideViewer.tsx - PPTX 슬라이드 미리보기 + 화살표/키보드 네비게이션 + 이미지 렌더링 + 원본 해상도 렌더링(CSS transform) + 송출

### Step 8: 송출 + 레이아웃 ✅
- [x] src/components/projection/ProjectionView.tsx - 전체화면 송출 (성경/슬라이드/찬송가/빈화면 + 영상배경 + 성경 배경이미지 + 찬송가 이미지 렌더링 + CSS transform 고품질 스케일링)
- [x] src/components/projection/ProjectionPreview.tsx - 편집기 하단 16:9 미리보기 + 이전/다음 화살표
- [x] src/components/layout/MainLayout.tsx - 탭 기반 메인 레이아웃 (성경/슬라이드/찬송가)
- [x] src/App.tsx + src/ProjectionApp.tsx - 루트 컴포넌트
- [x] src/main.tsx + src/projection-main.tsx - React 진입점

---

## 버그 수정 이력

### 1차 수정 - 초기 빌드 오류
| 문제 | 원인 | 해결 |
|------|------|------|
| better-sqlite3 설치 실패 | Windows에 VS C++ 빌드도구 없음 | sql.js (순수 JS) 로 교체 |
| electron-vite@^2.4.0 없음 | 해당 버전 미존재 | v5.0.0으로 변경 |
| "entry point required" 빌드 에러 | electron-vite v5는 명시적 entry 필요 | `build.lib.entry` 추가 |
| projection.html 경로 못 찾음 | renderer root 미설정 | `root: '.'` 추가 |

### 2차 수정 - 성경 기능
| 문제 | 원인 | 해결 |
|------|------|------|
| 성경 검색 결과 안 나옴 | `getState()` 사용 (비반응형) | reactive hook에서 `searchResults` 직접 구독 |
| 개역한글 DB 비어있음 | seedBibleData()가 krv 카운트만 체크 | 각 버전 독립적으로 체크 |
| 버전 전환 시 UI 안 바뀜 | 상태 초기화 누락 | 전체 상태 리셋 + viewMode 'books' 리셋 |

### 3차 수정 - 듀얼 모니터 + 송출
| 문제 | 원인 | 해결 |
|------|------|------|
| 송출 창 잘못된 모니터에 뜸 | `d.internal` 은 macOS 전용 | `d.id !== primaryDisplay.id` 로 변경 |
| 송출 후 다음 자료로 이동 불가 | 단일 송출만 지원 | 큐 기반 네비게이션 시스템 구현 (next/prev) |

### 4차 수정 - PPTX + 성경 검색 + 화살표
| 문제 | 원인 | 해결 |
|------|------|------|
| .ppt 파일 인식 안됨 | 스캐너가 .pptx만 지원 | SUPPORTED_EXTENSIONS에 '.ppt' 추가 |
| PPTX 슬라이드 안 보임 | 파서 에러 무시 + .ppt는 ZIP 아님 | 상세 로깅 추가, .ppt 바이너리 포맷 경고 |
| PPTX rels 경로 오류 | `../media/` 를 `ppt/media/`로 변환 실패 | `resolveRelTarget` 정규식 수정 |
| 성경 검색 안됨 | 시드 데이터가 33절뿐 | 텍스트 파일 가져오기 기능 추가 |
| 성경 화살표 이동 안됨 | 개별 송출이 큐 1개만 생성 | 같은 장/검색결과 전체를 큐로 설정 |

### 5차 수정 - 성경 송출 설정
| 문제 | 요청 | 해결 |
|------|------|------|
| 성경 배경 없음 | 배경 이미지/영상 지원 요청 | BibleProjectionSettings 추가 (이미지/영상 선택) |
| 폰트 고정 | 폰트 색상/크기 조절 요청 | 색상 피커(+프리셋 6색) + 크기 슬라이더(16~80px) |

### 6차 수정 - PPTX 텍스트 파싱 + 슬라이드 뷰어 개선
| 문제 | 원인 | 해결 |
|------|------|------|
| PPTX 텍스트 0개 추출 | `p:txBody`가 `isArray`에 포함되어 배열로 변환됨 | `isArray`에서 `p:txBody` 제거 |
| 그룹 도형 내 텍스트 누락 | `p:grpSp` 내부 탐색 안 함 | 재귀적 `parseShapeTree` 함수로 그룹 도형 지원 |
| 검은 텍스트가 안 보임 | 뷰어 배경이 검정, 텍스트도 검정 | 배경 없을 때 흰색 배경 기본 적용 |
| 슬라이드 배경 미감지 | 슬라이드 레이아웃/마스터 배경 미탐색 | 레이아웃 → 마스터 순서로 배경 이미지/색상 탐색 |
| PPTX 이미지 안 보임 | 뷰어가 `type=text`만 렌더링 | 이미지 요소(`p:pic`)도 미리보기에 렌더링 |
| 슬라이드 넘기기 불편 | 하단 작은 버튼만 존재 | 미리보기 양쪽에 큰 화살표 버튼 추가 |
| 키보드로 넘기기 불가 | 키보드 이벤트 미지원 | `←` `→` 방향키로 슬라이드 이전/다음 이동 |
| HymnSlide 배경색 타입 없음 | backgroundColor 필드 누락 | `HymnSlide` 타입에 `backgroundColor` 추가 |
| 송출 화면 찬송가 배경 | 배경색 미반영 | ProjectionView, ProjectionPreview에 배경색 적용 |

### 7차 수정 - PPTX 슬라이드 크기 감지 + 이미지 품질 개선
| 문제 | 원인 | 해결 |
|------|------|------|
| PPTX 이미지가 작게 표시 | 뷰어가 슬라이드 크기를 1920x1080으로 가정, 실제는 960x540 | `ppt/presentation.xml`의 `p:sldSz`에서 실제 크기 추출 |
| 슬라이드 크기 타입 없음 | HymnSlide에 크기 정보 없음 | `slideWidth`, `slideHeight` 필드 추가 |
| 이미지 화질 깨짐 | 각 엘리먼트를 축소 좌표로 직접 렌더링 (리샘플링 품질 저하) | 원본 해상도로 렌더링 후 CSS `transform: scale()`로 축소 (고품질 리샘플링) |
| 송출 화면 이미지 누락 | HymnProjection이 텍스트만 렌더링 | 이미지 엘리먼트도 렌더링 + CSS transform 스케일링 적용 |

---

## 기술 변경사항 (계획 대비)
| 항목 | 계획 | 실제 | 이유 |
|------|------|------|------|
| SQLite | better-sqlite3 | sql.js | VS C++ 빌드도구 없이 설치 가능 |
| electron-vite | v2.4.0 | v5.0.0 | v2.4.0 미존재, v5.0.0이 최신 안정판 |
| XML 파서 | 직접 파싱 | fast-xml-parser | 더 안정적인 XML 파싱 |

---

## 실행 방법
```bash
# 개발 모드
npm run dev

# 프로덕션 빌드
npm run build
```

## 성경 데이터 가져오기
현재 시드 데이터는 창세기 1장 + 요한복음 3:16-17만 포함되어 있습니다.
전체 성경을 사용하려면 텍스트 파일을 가져와야 합니다.

### 지원 형식
1. **책이름 장:절 본문** (한 줄에 하나씩)
   ```
   창세기 1:1 태초에 하나님이 천지를 창조하시니라
   창세기 1:2 땅이 혼돈하고 공허하며...
   ```
2. **탭 구분** (bookId, chapter, verse, text)
   ```
   1	1	1	태초에 하나님이 천지를 창조하시니라
   1	1	2	땅이 혼돈하고 공허하며...
   ```

### 가져오기 방법
1. 앱 실행 → 성경 탭
2. 버전 선택 (개역한글/개역개정)
3. "가져오기" 버튼 클릭
4. .txt 파일 선택
5. 가져오기 완료 후 절 수 표시 확인

### 성경 책 ID 참조 (탭 구분 형식용)
| ID | 책 | ID | 책 | ID | 책 |
|----|----|----|----|----|----|
| 1 | 창세기 | 23 | 이사야 | 45 | 로마서 |
| 2 | 출애굽기 | 24 | 예레미야 | 46 | 고린도전서 |
| 3 | 레위기 | 25 | 예레미야애가 | 47 | 고린도후서 |
| 4 | 민수기 | 26 | 에스겔 | 48 | 갈라디아서 |
| 5 | 신명기 | 27 | 다니엘 | 49 | 에베소서 |
| 6 | 여호수아 | 28 | 호세아 | 50 | 빌립보서 |
| 7 | 사사기 | 29 | 요엘 | 51 | 골로새서 |
| 8 | 룻기 | 30 | 아모스 | 52 | 데살로니가전서 |
| 9 | 사무엘상 | 31 | 오바댜 | 53 | 데살로니가후서 |
| 10 | 사무엘하 | 32 | 요나 | 54 | 디모데전서 |
| 11 | 열왕기상 | 33 | 미가 | 55 | 디모데후서 |
| 12 | 열왕기하 | 34 | 나훔 | 56 | 디도서 |
| 13 | 역대상 | 35 | 하박국 | 57 | 빌레몬서 |
| 14 | 역대하 | 36 | 스바냐 | 58 | 히브리서 |
| 15 | 에스라 | 37 | 학개 | 59 | 야고보서 |
| 16 | 느헤미야 | 38 | 스가랴 | 60 | 베드로전서 |
| 17 | 에스더 | 39 | 말라기 | 61 | 베드로후서 |
| 18 | 욥기 | 40 | 마태복음 | 62 | 요한일서 |
| 19 | 시편 | 41 | 마가복음 | 63 | 요한이서 |
| 20 | 잠언 | 42 | 누가복음 | 64 | 요한삼서 |
| 21 | 전도서 | 43 | 요한복음 | 65 | 유다서 |
| 22 | 아가 | 44 | 사도행전 | 66 | 요한계시록 |

---

## 파일 구조 (완성)
```
church-ppt/
├── electron/
│   ├── main/
│   │   ├── index.ts                    ✅ 메인 프로세스
│   │   ├── windows/
│   │   │   ├── editorWindow.ts         ✅ 편집 창
│   │   │   └── projectionWindow.ts     ✅ 송출 창 (듀얼 모니터)
│   │   ├── ipc/
│   │   │   ├── index.ts               ✅ IPC 통합
│   │   │   ├── bible.ipc.ts           ✅ 성경 IPC + 가져오기
│   │   │   ├── pptx.ipc.ts           ✅ PPTX IPC
│   │   │   ├── hymn.ipc.ts           ✅ 찬송가 IPC
│   │   │   ├── file.ipc.ts           ✅ 파일 IPC
│   │   │   └── display.ipc.ts        ✅ 디스플레이 IPC
│   │   ├── db/
│   │   │   ├── connection.ts          ✅ DB 연결+마이그레이션
│   │   │   ├── bible.repository.ts    ✅ 성경 쿼리 + 텍스트 가져오기
│   │   │   ├── bible-seed.ts          ✅ 성경 시드 데이터
│   │   │   └── hymn.repository.ts     ✅ 찬송가 인덱스
│   │   └── services/
│   │       ├── pptx-parser.service.ts ✅ PPTX 파싱 + 상세 로깅
│   │       └── hymn-scanner.service.ts ✅ 디렉토리 스캔 (.ppt+.pptx)
│   └── preload/
│       └── index.ts                    ✅ contextBridge
├── src/
│   ├── main.tsx                        ✅ 에디터 진입점
│   ├── projection-main.tsx             ✅ 송출 진입점
│   ├── App.tsx                         ✅ 에디터 루트
│   ├── ProjectionApp.tsx               ✅ 송출 루트
│   ├── types/index.ts                  ✅ 타입 정의 (BibleProjectionSettings 포함)
│   ├── stores/
│   │   ├── bibleStore.ts              ✅ (송출설정 포함)
│   │   ├── slideStore.ts              ✅
│   │   ├── projectionStore.ts         ✅ (큐 네비게이션)
│   │   └── hymnStore.ts              ✅
│   ├── styles/globals.css              ✅
│   └── components/
│       ├── bible/
│       │   ├── BiblePanel.tsx         ✅ (가져오기 버튼, 설정 토글)
│       │   ├── BookSelector.tsx       ✅
│       │   ├── ChapterVerseSelector.tsx ✅
│       │   ├── BibleSearchBar.tsx     ✅
│       │   ├── VerseResultList.tsx    ✅ (큐 기반 개별 송출)
│       │   └── BibleProjectionSettings.tsx ✅ (배경/폰트 설정)
│       ├── slide-editor/
│       │   ├── SlideCanvas.tsx        ✅
│       │   ├── SlideToolbar.tsx       ✅
│       │   ├── PropertyPanel.tsx      ✅
│       │   ├── SlideList.tsx          ✅
│       │   └── SlideEditorPanel.tsx   ✅
│       ├── hymn/
│       │   ├── HymnPanel.tsx          ✅
│       │   ├── HymnSearch.tsx         ✅
│       │   └── HymnSlideViewer.tsx    ✅
│       ├── projection/
│       │   ├── ProjectionView.tsx     ✅ (배경이미지/영상 + 폰트설정 반영)
│       │   └── ProjectionPreview.tsx  ✅ (16:9, 배경 반영)
│       └── layout/
│           └── MainLayout.tsx         ✅
├── index.html                          ✅
├── projection.html                     ✅
├── electron.vite.config.ts             ✅
├── tsconfig.json                       ✅
├── package.json                        ✅
├── requirements.txt                    ✅
├── proceed.md                          ✅ (이 파일)
└── .gitignore                          ✅
```

---

## 주요 기능 요약

### 성경
- 개역한글(기본) / 개역개정 버전 선택
- 66권 → 장 → 절 탐색
- 키워드 검색 + 구절 참조 검색 (예: "창세기 1:1")
- 다중 절 선택 후 일괄 송출
- 개별 절 송출 시 같은 장/검색결과 전체를 큐로 → 화살표로 이전/다음 이동
- 텍스트 파일에서 전체 성경 데이터 가져오기
- 송출 설정: 배경 이미지(JPG/PNG) / 배경 영상(MP4/WebM) / 폰트 색상 / 폰트 크기

### 찬송가
- 폴더 추가/제거로 PPT/PPTX 파일 스캔
- 파일명에서 찬송가 번호 자동 추출 (8가지 패턴)
- 번호/제목 검색
- PPTX 슬라이드 미리보기 (배경이미지/배경색 + 텍스트 + 이미지 + 좌표 + 슬라이드 크기 자동 감지 + 고품질 렌더링)
- 슬라이드 양쪽 화살표 버튼 + 키보드 방향키(←→)로 이전/다음 이동
- 전체 슬라이드 큐 송출

### 슬라이드 에디터
- Konva.js 캔버스 (1920x1080, 16:9)
- 텍스트/이미지/도형 추가, 드래그/리사이즈/회전
- 배경색/배경이미지/영상배경 설정
- 속성 편집 패널 (폰트, 색상, 투명도 등)
- 슬라이드 목록 (추가/복제/삭제)

### 송출
- 듀얼 모니터: 세컨드 모니터에 전체화면 자동 송출
- 디스플레이 선택 드롭다운
- 16:9 미리보기 + 이전/다음 화살표
- 송출 켜기/끄기 토글
- 성경/슬라이드/찬송가/빈화면 모든 타입 지원

---

## 향후 개선 가능 항목 (Phase 2)
- [ ] hangul-js 초성 검색 구현 (현재 기본 텍스트 검색만)
- [ ] 슬라이드 저장/불러오기 (JSON 파일)
- [x] 키보드 단축키 - 방향키로 찬송가 슬라이드 넘기기 (구현 완료)
- [ ] 키보드 단축키 - ESC로 송출 끄기 등 추가 단축키
- [ ] 전환 효과 (페이드, 슬라이드)
- [x] PPTX 파서 개선 - 텍스트 추출, 그룹 도형, 레이아웃/마스터 배경 탐색, 슬라이드 크기 자동 감지 (구현 완료)
- [ ] PPTX 파서 개선 - 그라데이션, 테마 색상(schemeClr) 지원
- [ ] .ppt 바이너리 형식 지원 (현재 .pptx만 파싱 가능)
- [ ] 프로그램 설정 저장 (마지막 사용 폴더, 디스플레이 설정 등)
- [ ] 자동 업데이트 (electron-updater)
