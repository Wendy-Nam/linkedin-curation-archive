# 남서아 (Wendy) · LinkedIn 글 큐레이션

링크드인 글을 카테고리별로 모아 보여주는 정적 큐레이션 사이트.
**백엔드 없음 / 로그인 없음 / 데이터는 코드 안에** → 친구분이 겪은 "새로고침하면 초기화" 버그가 구조적으로 발생하지 않습니다.

```
Linkedin_Curation_Website/
├─ index.html   ← 화면 뼈대 (건드릴 일 거의 없음)
├─ styles.css   ← 디자인 (색/폰트 바꿀 때만)
├─ app.js       ← 동작 로직 (건드릴 일 거의 없음)
├─ data.js      ← ⭐ 글 목록. 평소엔 여기만 수정합니다
└─ assets/
   └─ profile.jpg  ← (선택) 프로필 사진
```

---

## 본인 버전 만들기 (Fork)

이 레포를 포크해서 **내 링크드인 글 아카이브**로 만들 수 있습니다.

### 4단계 요약

**1. 내 링크드인 포스팅 데이터 수집**
- [Apify — LinkedIn Profile Posts Scraper](https://console.apify.com/actors/A3cAPGpwBEG8RJwse/input) 에서 본인 프로필 URL 입력 후 실행
- 결과를 **JSON 파일**로 다운로드

**2. 이 레포 코드 받기**
- 이 레포를 Fork → 본인 GitHub에 복제
- [Claude Code](https://claude.ai/code) 에 레포 링크 전달

**3. Claude Code에 데이터 변환 요청**
- 다운로드한 Apify JSON 파일을 Claude Code에 전달
- `tools/build-data.js` 를 실행하면 `data.js` 로 자동 변환됩니다

  > 터미널에서 JSON 경로를 인자로 넘겨 실행하세요:
  > ```bash
  > node tools/build-data.js ~/Downloads/다운로드한파일.json
  > ```
  > 리포스트(남의 글)는 반응 수가 0으로 들어가서 '인기' 배지는 내 글에만 붙습니다.

**4. Vercel에 배포**
- [vercel.com](https://vercel.com) → GitHub 레포 import → 무료 호스팅 완료

---

## 1. 지금 바로 열어보기

`index.html` 파일을 **더블클릭** → 브라우저에서 바로 열립니다. (서버 불필요)

---

## 2. 새 글 추가하기  ← 가장 자주 할 일

`data.js` 를 열고, `posts:` 목록 안에 항목 하나를 **복사 → 맨 위에 붙여넣기 → 내용만 수정**합니다.

```js
{
  cat: "ai",                          // 카테고리 id (아래 표 참고)
  sub: "",                            // 소분류 (없으면 빈칸 "")
  title: "새 글 제목",
  summary: "한 줄 요약",
  url: "https://lnkd.in/xxxxxxxx",    // 링크드인 원문 주소
  reactions: 0,                       // 반응 수 (0이면 화면에 안 보임)
  comments: 0                         // 댓글 수
},
```

**카테고리 id 표**

| id        | 화면 이름        |
|-----------|------------------|
| `build`   | 🛠 만든 것 (WORK) |
| `kudos`   | 💌 남서아 미담 — 다른 분들이 남긴 후기 (WORK) |
| `tips`    | 💡 AI 활용 팁 (WORK) |
| `ax`      | 🏢 AX 현장 (WORK) |
| `sales`   | 💼 세일즈 & 시장 (WORK) |
| `story`   | 🌱 경험 & 스토리 (GROW) |
| `career`  | ✍️ 글쓰기 & 퍼스널 브랜딩 (GROW) |
| `essay`   | 🧭 고찰 (GROW) |
| `network` | 🤝 네트워크 (CONNECT) |

> 홈 '대표 글'은 `tools/build-data.js`의 `FEATURED` 목록 순서대로 나옵니다 (`featured: 1, 2, …`).
> 예전 링크 `#ai` → `#tips`, `#market` → `#sales` 로 자동 연결됩니다.
>
> **남서아 미담 카드**: `tools/build-data.js`의 `KUDOS` 에서 후기마다 `theme`(필터 칩), `headline`(무엇이 달라졌나), `quote`(원문 한 문장), `who`/`role`, `pin`(상단 큰 카드 순서)을 정합니다.
> **만든 것 카드**: 같은 파일의 `BUILDS` 에서 `metric`, `stack`(도구 태그), `links`(GitHub 등)를 정합니다.
> **링크 미리보기 이미지**: `assets/og.jpg` (1200×630)

> ⚠️ 따옴표 `"` 와 쉼표 `,` 위치만 그대로 지키면 깨지지 않습니다.
> 카테고리 자체를 추가/이름변경하려면 `data.js` 위쪽 `categories:` 를 수정하세요.

---

## 3. 이력서 PDF 넣기

`assets/resume/` 폴더에 PDF를 넣고 `data.js`의 `resume.files` 목록에 추가하면 모달에 자동 노출됩니다.

> ⚠️ **PDF 메타데이터 반드시 확인하세요**
>
> 특정 회사에 제출했던 이력서를 그대로 올리면, PDF 내부 제목(Title)에
> **지원 회사명, 문서 작성자, 파일명** 등이 박혀 있을 수 있습니다.
> PDF 뷰어 상단에 고스란히 노출되니 업로드 전 반드시 정리하세요.
>
> **터미널에서 확인 & 수정:**
> ```bash
> # 설치 (최초 1회)
> brew install exiftool
>
> # 현재 제목 확인
> exiftool -Title assets/resume/내이력서.pdf
>
> # 제목 변경
> exiftool -Title="테크세일즈 이력서" assets/resume/내이력서.pdf
> rm assets/resume/내이력서.pdf_original  # 백업 파일 정리
> ```

---

## 4. 프로필 사진 넣기 (선택)

`assets/` 폴더를 만들고 `profile.jpg` 를 넣으면 자동으로 표시됩니다.
없으면 파란 원에 이니셜(`남`)이 나옵니다. (이니셜은 `data.js`의 `initials` 에서 변경)

---

## 5. 인터넷에 배포하기 (무료)

### 가장 쉬운 방법 — Vercel 드래그앤드롭
1. [vercel.com](https://vercel.com) 가입 (GitHub 계정으로 로그인)
2. **Add New → Project → Deploy** 에서 이 폴더를 통째로 드래그
3. 끝. `your-name.vercel.app` 주소가 발급됩니다.

### GitHub 연동 (권장 — 수정이 편함)
1. 이 폴더를 GitHub 저장소로 올림
2. Vercel에서 그 저장소를 import
3. 이후 **`data.js` 수정 → `git push` 하면 자동으로 다시 배포**됩니다.

배포가 끝나면 그 주소를 링크드인 프로필 **스페셜(Featured) 섹션**에 고정하세요.

---

## 6. 카테고리 링크 공유

주소 뒤에 `#카테고리id` 를 붙이면 해당 탭이 바로 열립니다.

```
https://your-site.vercel.app/#build    → 만든 것 탭
https://your-site.vercel.app/#kudos    → 남서아 미담 탭
```

---

## 7. 방문자 통계 (Google Analytics)

이 코드에는 기본으로 GA4 측정 ID가 심어져 있습니다.
**그대로 쓰면 제 계정으로 통계가 잡히니 반드시 본인 ID로 교체하세요.**

### GA4 계정 만들기

1. [analytics.google.com](https://analytics.google.com) → Google 계정으로 로그인
2. **측정 시작** 클릭
3. 계정 이름 아무거나 입력 → 속성 이름: 본인 사이트 이름
4. 플랫폼 **웹** 선택 → 사이트 URL 입력
5. 완료하면 **측정 ID** (`G-XXXXXXXXXX` 형식) 발급

### data.js에서 교체

`index.html`이 아닌 **`data.js`** 파일 상단에서 교체합니다.

```js
ga: "G-ZVS1SMYQVP",  // ← 본인 측정 ID로 교체
```

GA 없이 쓰고 싶으면 값을 비워두면 됩니다.

```js
ga: "",  // GA 비활성화
```

---

## 8. (다음 단계) 폰에서 "공유 → 담기" 기능

지금 구조는 **읽기 전용 공개 블로그**입니다.
나중에 *링크드인 글을 폰에서 공유시트로 바로 담는* 기능을 원하면:

- **PWA `share_target`** (안드로이드) + **Supabase** (무료 DB) 를 추가하면 됩니다.
- 아이폰은 공유받기(Web Share Target)를 OS가 막아둬서, **iOS 단축어**로 우회해야 합니다.

이건 백엔드가 붙는 작업이라, 공개 블로그가 배포된 뒤 별도로 진행하는 걸 권장합니다.
