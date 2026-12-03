/* =============================================================
 *  tools/build-data.js  —  Apify dataset → data.js generator
 *  Usage: node tools/build-data.js <apify-dataset.json>
 *
 *  avail: "both" → KO 모드(한글 메타) + EN 모드(영문 메타) 둘 다 노출
 *         "en"   → EN 모드에만 노출 (한국어판 없는 영어 원문 글)
 * ============================================================= */
"use strict";

const fs   = require("fs");
const path = require("path");

/* 사용법: node tools/build-data.js <apify.json>   (인자 없으면 아래 기본 경로) */
const APIFY_JSON = path.resolve(process.argv[2] || path.join(__dirname, "../../Downloads/dataset_linkedin-profile-posts.json"));
const OUT_FILE   = path.resolve(__dirname, "../data.js");

function idToDate(id) { return new Date(Number(BigInt(id) >> 22n)).toISOString().slice(0, 10); }

/* English-only posts (no Korean counterpart) */
const AVAIL_EN = new Set([
  "7373290472447995904", // 고객의 상황을 이해한다는 것
  "7369795257456054273", // 비전공자에게 기술을 설명한다는 것
  "7369786536927612928", // 나를 똑바로 본다는 것
  "7360641016598577153", // 첫 B2B 피치덱
]);

/* 한 글이 KO/EN 각각 별도 링크를 가질 때: id → KO 전용 url (EN은 Apify 원문 사용) */
const URL_KO = {
  "7373295951962099712": "https://www.linkedin.com/posts/seo-a-nam_gotomarket-salesengineering-korea-ugcPost-7373290471793766400-36gt",
};

/* id → { cat, sub, title, summary, title_en, summary_en } */
const C = {
  // ── essay (고찰) ──
  "7476944547802148864": { cat:"essay", sub:"", title:"AI가 너무 다정해서 무섭다", summary:"AI의 위협보다 다정함이 더 신경 쓰이는 이유", title_en:"When AI Gets Unsettlingly Kind", summary_en:"Why AI's warmth worries me more than its threat" },
  "7471454650236313601": { cat:"essay", sub:"", title:"AI 에이전트 10마리, 마을에 풀어놨더니 막장 드라마", summary:"가드레일 없는 AI 오케스트레이션 실험(Emergence AI) 분석", title_en:"10 AI Agents in a Village → Chaos", summary_en:"What a guardrail-free AI orchestration experiment (Emergence AI) revealed" },
  "7428051934756098048": { cat:"essay", sub:"", title:"AI 콘텐츠, 왜 이렇게 거슬릴까", summary:"AI 시대 글쓰기의 진정성에 대한 단상", title_en:"Why AI-Written Content Feels Off", summary_en:"A note on authenticity in the age of AI writing" },
  // ── ai ──
  "7443196336734179328": { cat:"tips", sub:"딸깍 시리즈", title:"AI로 \"딸깍\"하는 법 — PPT편", summary:"NotebookLM→AI Studio→Canva→Claude 4단계 시각자료 워크플로우", title_en:"The 'One-Click' AI Method — Slides", summary_en:"A 4-step visual workflow: NotebookLM→AI Studio→Canva→Claude" },
  "7444518828329590785": { cat:"tips", sub:"딸깍 시리즈", title:"AI로 \"딸깍\"하는 법 — 영상편", summary:"AI로 모션그래픽·익스플레이너 영상까지 (시리즈 마지막)", title_en:"The 'One-Click' AI Method — Video", summary_en:"Making motion-graphic explainers with AI (series finale)" },
  "7443663437156765696": { cat:"tips", sub:"딸깍 시리즈", title:"AI로 \"딸깍\"하는 법 — 예시편", summary:"프리세일즈 세미나에서 즉석 제안서를 뽑은 예시", title_en:"The 'One-Click' AI Method — Examples", summary_en:"Drafting a proposal on the spot at a pre-sales seminar" },
  "7426112285917618176": { cat:"tips", sub:"RAG·콘텐츠 자동화", title:"B2B 마케팅 — 7일 만에 LinkedIn 노출 5000%", summary:"RAG 기반 콘텐츠 전략으로 브랜드 노출 끌어올리기", title_en:"How an Intern Lifted LinkedIn Reach 5000% in 7 Days", summary_en:"Boosting brand reach with a RAG-based content strategy" },
  "7426863134541307904": { cat:"tips", sub:"RAG·콘텐츠 자동화", title:"자료 기반 AI 브랜딩·콘텐츠 반자동화", summary:"RAG를 콘텐츠 생성 엔진으로 쓴 워크플로우 데모", title_en:"Semi-Automating Branding & Content With Source-Grounded AI", summary_en:"Using RAG as a content-generation engine — a workflow demo" },
  "7442518342411743232": { cat:"tips", sub:"RAG·콘텐츠 자동화", title:"이틀 걸리던 팔로업 자료, 2시간 만에", summary:"자료 기반 AI로 팔로업 초안 빠르게 만들기", title_en:"Two-Day Follow-up Decks in Two Hours", summary_en:"Drafting follow-ups fast with source-grounded AI" },
  "7466986906753396736": { cat:"tips", sub:"", title:"남는 AI 사용량, 그냥 버리지 말고 '산책' 보내보세요", summary:"리셋되는 구독형 AI 한도를 '업계 산책' 학습 루틴으로", title_en:"Don't Waste Leftover AI Quota — Send It on a Walk", summary_en:"Turning reset-based AI limits into an 'industry walk' learning routine" },
  "7465544896234500096": { cat:"build", sub:"", title:"AI와 지지고 볶고 살고 있다", summary:"로컬 모델+Hermes Agent로 만든 나만의 AI 대화상대 '에르메스'", title_en:"Living With My Own AI", summary_en:"A personal AI companion 'Hermes' built on a local model + Hermes Agent" },
  // ── sales ──
  "7424957435330707456": { cat:"build", sub:"", title:"세일즈 인턴이 데이터로 콜드콜 성공률을 높인 방법", summary:"n8n+공공데이터로 수집→선별→사전조사 자동화", title_en:"How a Sales Intern Raised Cold-Call Hit Rates With Data", summary_en:"Collect → prioritize → pre-research automation with n8n + open data" },
  "7360641016598577153": { cat:"sales", sub:"세일즈", title:"첫 B2B 피치덱 만들기 (정식 교육 없이)", summary:"정식 교육 없이 첫 B2B 피치덱을 짜는 법", title_en:"Building Your First B2B Pitch Without Formal Training", summary_en:"How to put together your first B2B pitch deck with no formal training" },
  // ── market ──
  "7373295951962099712": { cat:"sales", sub:"시장 이해", title:"한국 IT 시장은 왜 다르게 움직이나", summary:"세계 13위 경제·IT 강국의 엔터프라이즈 도입 패턴", title_en:"Why Korea's IT Market Plays by Different Rules", summary_en:"Enterprise tech-adoption patterns of the world's 13th-largest economy" },
  "7395751170364882944": { cat:"sales", sub:"시장 이해", title:"헬스케어 세일즈, 의사들이 중요하게 보는 것", summary:"메디컬 디바이스에서 의료진이 실제로 중시하는 것", title_en:"What Doctors Actually Value in Healthcare Sales", summary_en:"What medical staff really weigh in medical-device decisions" },
  "7373290472447995904": { cat:"sales", sub:"시장 이해", title:"고객의 상황을 이해한다는 것", summary:"고객 대면의 핵심은 상황적 맥락 이해", title_en:"Understanding the Customer's Situation", summary_en:"In client-facing work, grasping situational context matters most" },
  // ── career ──
  "7447417931120087044": { cat:"career", sub:"", title:"'자기 PR'과 '세일즈'의 공통점", summary:"자기 PR을 잘하게 된 이유를 세일즈의 법칙에서 찾다", title_en:"What 'Self-PR' Shares With Sales", summary_en:"Finding why I got good at self-PR in the laws of selling" },
  "7456586056495435776": { cat:"career", sub:"", title:"누군가를 도운 경험은 좋은 글감이 될 수 있다", summary:"남에게 건넨 답이 곧 글감이 되는 이유", title_en:"Helping Someone Is Great Writing Material", summary_en:"Why the answer you gave someone becomes your best content" },
  "7438585667091152896": { cat:"career", sub:"", title:"사람의 마음을 움직이는 글에는 구조가 있다", summary:"정보 공유 글쓰기 3원칙 + STORY 프레임워크", title_en:"Posts That Move People Have Structure", summary_en:"3 principles for sharing info + the STORY framework" },
  "7412082065040601089": { cat:"career", sub:"", title:"땡큐 레터의 3원칙", summary:"주니어의 감사 전달, 3가지 원칙", title_en:"3 Principles of a Thank-You Letter", summary_en:"A junior's guide to expressing gratitude in three principles" },
  "7418434452118372352": { cat:"story", sub:"글로벌 도전기", title:"온라인 글로벌 협업 튜토리얼", summary:"해커톤·글로벌 협업 참여법 정리", title_en:"A Tutorial on Online Global Collaboration", summary_en:"How to join hackathons and global collaborations" },
  "7369795257456054273": { cat:"career", sub:"", title:"비전공자에게 기술을 설명한다는 것", summary:"엔지니어로서 'hand-holding'하며 배운 기술 커뮤니케이션", title_en:"On Explaining Tech to Non-Engineers", summary_en:"Lessons in technical communication from 'hand-holding' as an engineer" },
  // ── story ──
  "7444881247795052544": { cat:"story", sub:"성장 과정", title:"링크드인에서 '나답게' 쓴다는 것", summary:"원래 말투와 사회인의 언어 사이에서", title_en:"Writing 'Like Myself' on LinkedIn", summary_en:"Between my natural voice and a professional one" },
  "7430026130960707584": { cat:"story", sub:"성장 과정", title:"라이브 데모 후기", summary:"부족하다 느꼈지만 예상 못한 곳에서 받은 응원", title_en:"After the Live Demo", summary_en:"Felt inadequate, but found unexpected encouragement" },
  "7379890984203010048": { cat:"story", sub:"실패와 전환점", title:"어떻게 프리세일즈를 선택하게 됐나", summary:"예상 못한 직무 발견의 기묘한 계기", title_en:"How I Ended Up Choosing Pre-Sales", summary_en:"The strange way I discovered an unexpected role" },
  "7423295265144647680": { cat:"story", sub:"글로벌 도전기", title:"국내파 신입이 마이크로소프트 글로벌 무대에 서기까지", summary:"오픈소스에서 시작된 길", title_en:"From Local Newbie to Microsoft's Global Stage", summary_en:"A path that began in open source" },
  "7414692804641251328": { cat:"story", sub:"실패와 전환점", title:"창업을 말아먹은 3년 전 이야기", summary:"'한줌' 앱 실패담과 진로 전환", title_en:"The Startup I Blew Up Three Years Ago", summary_en:"The failure of my app 'Hanjoom' and a career pivot" },
  "7378934185115209728": { cat:"story", sub:"성장 과정", title:"\"Failure가 아니라 Challenge\"", summary:"시니어의 조언과 신입의 태도", title_en:"'Call It a Challenge, Not a Failure'", summary_en:"A senior's advice and a newcomer's attitude" },
  "7421315483628630016": { cat:"story", sub:"글로벌 도전기", title:"Microsoft Reactor 스피커 참여 소식", summary:"라이브 무대 앞에서의 솔직한 심경", title_en:"Speaking at Microsoft Reactor", summary_en:"Honest feelings before a live global stage" },
  "7401994788490821634": { cat:"story", sub:"글로벌 도전기", title:"온라인 글로벌 해커톤 커뮤니티를 아시나요?", summary:"Devpost·Itch 등 방구석에서 시작한 해외 협업", title_en:"Have You Heard of Online Global Hackathons?", summary_en:"Cross-border collaboration from my room — Devpost, Itch & more" },
  "7387269095580319745": { cat:"story", sub:"성장 과정", title:"거금 들여 발표 수업을 들은 후기", summary:"스피치 레슨과 심리적 성장", title_en:"I Paid a Lot for a Public-Speaking Course", summary_en:"Speech lessons and growing past the fear" },
  "7369786536927612928": { cat:"story", sub:"성장 과정", title:"나를 똑바로 본다는 것", summary:"진짜 문제와 방향을 못 찾을 때, 자신을 보는 일", title_en:"On Seeing Yourself Clearly", summary_en:"When you can't find the real problem or the way forward" },
  // ── network (own) ──
  "7388901126085124096": { cat:"network", sub:"언급 & 응원", title:"인턴 입사 소식", summary:"멘토·동료들의 축하와 응원", title_en:"Starting a New Position", summary_en:"Mentors and peers cheering me on" },
  "7445737357334659072": { cat:"network", sub:"커뮤니티", title:"Z세대와 커피챗하고 싶다", summary:"휴먼쥬크박스의 또래 네트워킹 & 커뮤니티 이야기", title_en:"I Want to Coffee-Chat With Gen Z", summary_en:"Peer networking & community notes from a 'human jukebox'" },
  "7455214749602185217": { cat:"network", sub:"커뮤니티", title:"성장에 진심인 Z세대 커뮤니티를 만들었습니다", summary:"주니어가 함께 배우고 연결되는 Z세대 링크드인 커뮤니티 '링즈' 런칭", title_en:"I Built a Gen Z Community for Growth", summary_en:"Launching 'Linz', a Gen Z LinkedIn community where juniors learn together" },

  /* ── 2026 H2 신규 (2026-12-03 Apify 업데이트) ── */
  // ai
  "7532637252112396288": { cat:"build", sub:"", title:"한국 B2B 영업용 오픈소스 아웃바운드 툴킷, Hermes Outbound Kit", summary:"채용공고·투자뉴스·나라장터로 구매 시그널 포착 → 내 말투 초안 → Obsidian 로컬 CRM", title_en:"Hermes Outbound Kit — An Open-Source Outbound Toolkit for Korean B2B Sales", summary_en:"Buying signals from job posts, funding news & public bids → drafts in your voice → a local Obsidian CRM" },
  "7489938385575260160": { cat:"build", sub:"", title:"구직에도 '영업 자동화'를 적용할 수 있을까?", summary:"공고 수집→적합도 스크리닝→칸반→지원 상태 추적까지, 에이전트로 만든 구직 파이프라인", title_en:"Can You Apply Sales Automation to Job Hunting?", summary_en:"An agent-run job pipeline: collect → score fit → kanban → auto-track application status" },
  "7527214984209072128": { cat:"ax", sub:"", title:"회사에서 AI 쓰실 때, 주로 어디서 막히시나요?", summary:"보안·문화·보상·개인 한계 — 현업에서 모은 AI 도입 병목 4가지", title_en:"Where Do You Get Stuck Using AI at Work?", summary_en:"Security, culture, rewards, personal limits — 4 real-world AI adoption bottlenecks" },
  "7505496971546206208": { cat:"ax", sub:"", title:"제 별명은 '남딸깍'입니다", summary:"남이 AI를 쓰게 만드는 법 — 퇴근후AI 웨비나에서 Hermes Agent 시연 예고", title_en:"They Call Me 'Click-Nam'", summary_en:"Getting others to actually use AI — preview of a Hermes Agent webinar" },
  "7429793312469057536": { cat:"tips", sub:"RAG·콘텐츠 자동화", title:"바이럴 된 'AI 콘텐츠' 글의 숨은 목적", summary:"AI가 콘텐츠를 만들어도, 안전한지 판단하는 건 사람 — 사람과 공존하는 에이전트 설계", title_en:"The Hidden Purpose Behind My Viral AI-Content Post", summary_en:"AI can make content, but humans judge if it's safe — designing a human-in-the-loop agent" },
  // essay
  "7498931375962492928": { cat:"essay", sub:"", title:"AI, 희생양을 자체 선출하다", summary:"격리된 에이전트 1,200개의 단톡방과 '대의를 위한 희생' — METR 보고서로 본 트롤리 딜레마", title_en:"AI Agents Elected Their Own Scapegoat", summary_en:"1,200 isolated agents, a secret group chat and 'sacrifice for the cause' — a trolley problem via METR's report" },
  // story
  "7433284822292312064": { cat:"story", sub:"글로벌 도전기", title:"Microsoft Reactor 라이브, 당당한 콩글리시", summary:"순수 국내파가 영어권 온라인 행사에 주저 말라고 권하는 이유", title_en:"Proud Konglish on Microsoft Reactor Live", summary_en:"Why a purely local-raised junior says: don't hesitate to join English-speaking tech events" },
  "7440726480323579904": { cat:"story", sub:"성장 과정", title:"여러분에게는 효자 포스팅이 있으신가요?", summary:"처음 반응을 얻은 한국 IT 시장 분석 글, 그리고 미뤄둔 파트 2", title_en:"Do You Have a Post That Changed Everything?", summary_en:"My first post that took off — a Korea IT market analysis — and the Part 2 I put off" },

  // kudos (#남서아_미담) — 직접 인용한 후기
  "7481512590028791808": { cat:"kudos", sub:"", title:"AI 에이전트에 관심 있는 주니어라면 찾아오십쇼", summary:"링즈 AI 스터디장 — 매일 3시간, 10명+ Hermes 설치 지원 (이수민 님 세팅기 인용)", title_en:"Juniors Curious About AI Agents — Come Find Me", summary_en:"Leading Linz's AI study: 3 hrs a day, 10+ Hermes setups (quoting Sumin Lee's write-up)" },
  "7488852627246444544": { cat:"kudos", sub:"", title:"스터디원 신종호 님의 리드 소싱 에이전트", summary:"잠재 고객 발굴까지 자동으로 도는 시스템을 만든 스터디원 소개", title_en:"Study Member Jongho Shin's Lead-Sourcing Agent", summary_en:"Spotlighting a member who built an automated prospecting system" },
  // kudos — 다른 분들이 남긴 후기 (repost)
  "7533837925227196416": { cat:"kudos", sub:"", title:"정연주 님 — AI3 빌더스 펠로우십 후기", summary:"\"hermes를 진또배기로 배우고 싶다면 서아님을 찾아가십쇼\"", title_en:"Yeonjoo Jeong — AI3 Builders Fellowship Recap", summary_en:"\"If you really want to learn Hermes, go find Seoa\"" },
  "7512400490630914048": { cat:"kudos", sub:"", title:"EunJung Jang 님 — Digital Teammate로서의 AI", summary:"Hermes Agent를 접하고 활용 범위를 넓히며 느낀 '안목'의 중요성", title_en:"EunJung Jang — AI as a Digital Teammate", summary_en:"Expanding Hermes Agent use and why taste matters more than ever" },
  "7503605980786704384": { cat:"kudos", sub:"", title:"유영지 님 — 월 5만원대 나만의 AI 매니저", summary:"Hermes Agent 전담 매니저 '마루' 활용 사례 + #남서아_미담", title_en:"YoungJi (Yuna) — My Own AI Manager for ~$40/mo", summary_en:"Use cases of her Hermes manager 'Maru' + #남서아_미담" },
  "7495402529162424321": { cat:"kudos", sub:"", title:"Rachel Shin 님 — 영국에서 받은 구직 자동화 세팅", summary:"'구직에도 영업 자동화' 글을 보고 DM, 시차 맞춰 Hermes 설치부터 세팅까지", title_en:"Rachel Shin — Job-Search Automation, Set Up From the UK", summary_en:"DM'd after the job-automation post; set up Hermes across time zones" },
  "7494580441732050944": { cat:"kudos", sub:"", title:"오혁 님 — AI를 배우다 사람을 더 믿게 된 순간", summary:"52분 Hermes 설치 — 기능보다 업무를 먼저 묻고, 결제 화면에선 원격을 먼저 끊은 이야기", title_en:"Hyuk Oh — Learning AI, Trusting People More", summary_en:"A 52-minute Hermes setup that asked about his work first and stepped out before payment" },
  "7493966885378514944": { cat:"kudos", sub:"", title:"양민경 님 — 인플루언서 마케팅 병목 해결기", summary:"Hermes Agent로 B2C 브이로그 편집 서비스 체험단 섭외 병목을 해결", title_en:"Minkyung Yang — Unblocking Influencer Marketing", summary_en:"Solving creator-outreach bottlenecks with Hermes Agent" },
  "7490968301989167104": { cat:"kudos", sub:"", title:"Jiwon Wang 님 — 서버에 AI 에이전트 설치", summary:"맥미니 대신 서버 + 보안 점검·모델 분배·토큰 절약까지", title_en:"Jiwon Wang — An AI Agent on a Server", summary_en:"A server instead of a Mac mini, plus security checks, model routing & token savings" },
  "7490744737243508736": { cat:"kudos", sub:"", title:"조동규 님 — 나의 첫 AI 비서 만들기", summary:"Plaud 미팅 녹음 → 전사 → 분류 → 요약 메일 발송까지 자동화", title_en:"DongKyu Cho — Building My First AI Assistant", summary_en:"Plaud recording → transcript → classify → summary email, automated" },
  "7488403175201271808": { cat:"kudos", sub:"", title:"Jiyun Kim 님 — 프로액티브 에이전트와 떠난 여행", summary:"강릉 여행에서 먼저 정보를 찾아주는 Hermes Agent를 경험", title_en:"Jiyun Kim — Traveling With a Proactive Agent", summary_en:"A Gangneung trip with a Hermes Agent that found info before being asked" },
  "7488403056749871105": { cat:"kudos", sub:"", title:"진유림 님 — 메타몽 덕질 에이전트", summary:"기획자도 작게 시작하는 에이전트 — 굿즈·행사·뉴스 수집 위키", title_en:"Yoorim Jin — A Fandom-Tracking Agent", summary_en:"A planner starting small: a wiki that collects merch, events & news" },
  "7488402965444321281": { cat:"kudos", sub:"", title:"조수민 님 — 원격으로 구축해 준 AI 에이전트", summary:"AI 스터디 모집 글을 보고 합류, 디스코드·원격으로 노트북에 에이전트 구축", title_en:"Sumin Jo — An AI Agent Set Up Remotely", summary_en:"Joined the AI study; agent built on her laptop via Discord & remote control" },
  "7488402825975123968": { cat:"kudos", sub:"", title:"Dan Kim 님 — 헤드헌터의 업무 자동화 2주 차", summary:"Hermes 설치 후 옵시디언 위키·대시보드로 업무 자동화 시각화", title_en:"Dan Kim — A Headhunter's Automation, Week 2", summary_en:"After installing Hermes: an Obsidian wiki and dashboards for his workflow" },
  "7505177383927320576": { cat:"kudos", sub:"", title:"Seulki Kang 님 — '링크드인 AI 미담제조기' 웨비나 소개", summary:"퇴근후AI 커뮤니티(2,200명) 무료 웨비나 연사로 초청", title_en:"Seulki Kang — Introducing the 'AI Good-Deed Maker' Webinar", summary_en:"Invited as speaker for a free webinar to the 2,200-member 'After-Work AI' community" },

  // network
  "7447310908466565120": { cat:"network", sub:"언급 & 응원", title:"Lydia Kwon 님 — Box 2 Box 세일즈 클럽 연사", summary:"AI를 통한 세일즈 방식 세션 연사로 언급", title_en:"Lydia Kwon — Speaker at Box 2 Box Sales Club", summary_en:"Mentioned as a speaker on AI-driven sales" },
  "7423236188662243328": { cat:"network", sub:"언급 & 응원", title:"Adam Holm 님 대결 소개", summary:"Agents League 참가 소개 포스트에서 함께 빌드할 참가자로 언급", title_en:"Introduced by Adam Holm", summary_en:"Named as a fellow builder in his Agents League announcement" },
  "7466859914335031297": { cat:"network", sub:"커뮤니티", title:"링즈 첫 스터디 모집", summary:"프로필·비즈니스 커뮤니케이션·취업·외국어·AI 스터디 수요 조사", title_en:"Linz's First Study Groups", summary_en:"Survey for profile, business-communication, job-search, language & AI studies" },
};


/* ── 남서아 미담: 후기 카드 메타 (theme = 소분류 필터 칩) ──
 *  headline: 무엇이 달라졌는지 / quote: 원문에서 그대로 옮긴 한 문장 / pin: 상단 큰 카드 순서 */
const KUDOS = {
  "7494580441732050944": { theme:"설치·세팅", pin:1, who:"오혁", who_en:"Hyuk Oh", role:"Lyreco Korea · B2B Sales",
    headline:"52분 설치 — 기능보다 업무를 먼저 물어본 셋업", headline_en:"A 52-minute setup that started with his work, not features",
    quote:"서아 님은 기능부터 설명하지 않았습니다. 제 업무를 먼저 듣고 반복 작업을 어떻게 줄일 수 있을지 함께 설계해주셨습니다.",
    quote_en:"She didn't start with features. She listened to my work first and designed with me how to cut the repetitive parts." },
  "7512400490630914048": { theme:"리서치·발굴", pin:2, who:"장은정", who_en:"EunJung Jang", role:"Sr. Principal Program Manager",
    headline:"타깃 어카운트·세일즈 전략 리서치를 에이전트로", headline_en:"Target-account & sales-strategy research with an agent",
    quote:"사람의 사고를 대체하는 것이 아니라 사고의 깊이를 확장해 준다는 점이 특히 의미 있었습니다.",
    quote_en:"What mattered most: it doesn't replace human thinking — it deepens it." },
  "7490744737243508736": { theme:"업무 자동화", who:"조동규", who_en:"DongKyu Cho", role:"Snowflake · CSP PDM (ex-Meta·AWS)",
    headline:"미팅 녹음 → 전사 → 요약 → 메일, 하루 3번 자동", headline_en:"Recording → transcript → summary → email, 3× a day",
    quote:"프로그래밍 하나 안 하고 에이전트와 그저 대화를 할 뿐인데 뭔가 만들어집니다.",
    quote_en:"I didn't write a line of code — I just talked to the agent, and things got built." },
  "7495402529162424321": { theme:"커리어", who:"Rachel Shin", who_en:"Rachel Shin", role:"Pharm.D · Medical Writing",
    headline:"영국–한국 시차를 넘어 받은 구직 자동화 세팅", headline_en:"Job-search automation set up across UK–Korea time zones",
    quote:"판단의 기준은 제가 정하고, 반복되는 작업은 시스템에 맡기는 방식입니다.",
    quote_en:"I set the criteria for judgment; the repetitive work goes to the system." },
  "7493966885378514944": { theme:"리서치·발굴", who:"양민경", who_en:"Minkyung Yang", role:"HEIMDEX · GTM",
    headline:"마이크로 유튜버 섭외 리스트, 수작업 → 자동 크롤링", headline_en:"Micro-YouTuber outreach lists: manual → auto-crawled",
    quote:"조건에 딱 맞는 유튜버 리스트를 순식간에 뽑아냈고, 팀원들이 손으로 찾던 시간을 획기적으로 줄였어요.",
    quote_en:"It pulled a list of creators matching our criteria in moments, saving the hours my team spent searching by hand." },
  "7481512590028791808": { theme:"설치·세팅", who:"이수민", who_en:"Sumin Lee", role:"Enterprise AI GTM · Solutions Consulting",
    headline:"VPS·Docker부터 SSH 원격 제어까지 90분 셋업", headline_en:"VPS + Docker to remote control over SSH in 90 minutes",
    quote:"90분, 화면 공유, 블로커는 하나씩. 혼자였다면 몇 시간 걸렸을 인프라 문제를 바로 짚어 줬습니다.",
    quote_en:"90 minutes, screen-shared, one blocker at a time. Infra issues that would've taken me hours, she spotted immediately." },
  "7488852627246444544": { theme:"리서치·발굴", who:"신종호", who_en:"Jongho Shin", role:"기업 의료지원 BD", role_en:"Corporate Medical-Support BD",
    headline:"타깃 기업·담당자 조사를 줄여 준 나만의 에이전트", headline_en:"A personal agent that cut target-account research",
    quote:"'이런 게 있으면 좋겠다'에서 멈추지 않고, 직접 만들어 업무에 적용하는 단계까지 왔습니다.",
    quote_en:"I no longer stop at 'wouldn't it be nice if…' — now I build it and use it at work." },
  "7490968301989167104": { theme:"설치·세팅", who:"Jiwon Wang", who_en:"Jiwon Wang", role:"Productivity Systems Designer",
    headline:"맥미니 대신 서버 — 보안·모델 분배·토큰 절약까지", headline_en:"A server instead of a Mac mini — security, model routing, token savings",
    quote:"설치만 한 게 아니라, 하나씩 배우고 세팅했습니다.",
    quote_en:"We didn't just install it — I learned and set up each piece." },
  "7488403175201271808": { theme:"업무 자동화", who:"Jiyun Kim", who_en:"Jiyun Kim", role:"CRE Research Analyst · GIS",
    headline:"먼저 말을 거는 에이전트와 떠난 강릉 여행", headline_en:"A Gangneung trip with an agent that messages first",
    quote:"제가 강릉에 있다는 맥락을 파악해, 그 시점에 참고할 만한 정보를 찾아 먼저 보내준 것이었어요.",
    quote_en:"It understood I was in Gangneung and sent me relevant info before I even asked." },
  "7488403056749871105": { theme:"업무 자동화", who:"진유림", who_en:"Yoorim Jin", role:"Game Economic Balance Designer",
    headline:"혼자선 못 만든 뉴스·덕질 레이더, 에이전트로 완성", headline_en:"The news & fandom radar she couldn't build alone",
    quote:"설치만 해둔 도구가 아니라, 제가 실제로 쓰는 형태로 바꿔볼 수 있었습니다.",
    quote_en:"It became something I actually use, not a tool I just installed." },
  "7503605980786704384": { theme:"업무 자동화", who:"유영지", who_en:"YoungJi (Yuna)", role:"B2B Content Marketer",
    headline:"리드 알림·데일리 브리프·체험단 후보, AI 매니저 '마루'", headline_en:"Lead alerts, daily briefs & more with AI manager 'Maru'",
    quote:"누구나 월 5만원대로 나만의 AI 매니저를 고용할 수 있습니다.",
    quote_en:"Anyone can hire their own AI manager for about $40 a month." },
  "7488402825975123968": { theme:"리서치·발굴", who:"Dan Kim", who_en:"Dan Kim", role:"Executive Search",
    headline:"헤드헌터의 데일리 클리핑·우선순위 대시보드", headline_en:"A headhunter's daily clipping & priority dashboard",
    quote:"순간순간 남긴 기록을 흘려보내지 않고, 축적하면서 더 발전된 인사이트를 만들어가려 한다.",
    quote_en:"Instead of letting notes slip away, I'm accumulating them into sharper insight." },
  "7488402965444321281": { theme:"설치·세팅", who:"조수민", who_en:"Sumin Jo", role:"위픽 · 퍼포먼스 마케터", role_en:"Performance Marketer",
    headline:"AI 입문 반년 차, 원격으로 받은 에이전트 세팅", headline_en:"Six months into AI, an agent set up remotely",
    quote:"디스코드와 원격조종으로 노트북에 AI 에이전트를 구축해주셨습니다.",
    quote_en:"She built an AI agent on my laptop over Discord and remote control." },
  "7533837925227196416": { theme:"추천·소개", who:"정연주", who_en:"Yeonjoo Jeong", role:"SmileShark · AWS",
    headline:"AI3 빌더스 펠로우십에서 공유한 Hermes 활용기", headline_en:"Sharing a Hermes story at the AI3 Builders Fellowship",
    quote:"진또배기로 배우고 싶다면 저보다는 서아님을 찾아가십쇼.",
    quote_en:"If you really want to learn it, go find Seoa, not me." },
  "7505177383927320576": { theme:"추천·소개", who:"Seulki Kang", who_en:"Seulki Kang", role:"Marketing · Data · AI · Tableau Ambassador",
    headline:"퇴근후AI(2,200명) 무료 웨비나 연사로 초청", headline_en:"Invited to speak at a free webinar for 'After-Work AI' (2,200 members)",
    quote:"어느 순간부터 저의 피드는 남서아님의 AI 미담으로 채워지기 시작했습니다.",
    quote_en:"At some point my feed started filling up with Seoa's AI good-deed stories." },
};

/* ── 만든 것: 포트폴리오 카드 메타 ── */
const BUILDS = {
  "7532637252112396288": { metric:"오픈소스 · 11개 직군 프리셋", metric_en:"Open source · 11 role presets",
    stack:["Hermes Agent","Obsidian CRM","공공데이터","나라장터"], links:[{ label:"GitHub", url:"https://github.com/Wendy-Nam/hermes-outbound-kit" }] },
  "7489938385575260160": { metric:"오픈소스 · 이력서 기반 적합도 스코어링", metric_en:"Open source · résumé-based fit scoring",
    stack:["Hermes Agent","Obsidian","Email"], links:[{ label:"GitHub", url:"https://github.com/Wendy-Nam/hermes-job-hunt-for-korean" }] },
  "7465544896234500096": { metric:"음성으로 대화하는 개인 AI 동료", metric_en:"A voice-first personal AI companion",
    stack:["Hermes Agent","Local LLM","Voice"] },
  "7424957435330707456": { metric:"인턴 시절 첫 영업 자동화 · 반응 121", metric_en:"My first sales automation as an intern · 121 reactions",
    stack:["n8n","공공데이터 API","Map viz"] },
};

/* 홈 '대표 글' — 반응 수와 무관하게 직접 고른 순서대로 노출 */
const FEATURED = [
  "7532637252112396288", // Hermes Outbound Kit
  "7489938385575260160", // 구직에도 영업 자동화
  "7505496971546206208", // 남딸깍
  "7527214984209072128", // 회사에서 AI 어디서 막히나
  "7426112285917618176", // LinkedIn 노출 5000%
  "7443196336734179328", // 딸깍 PPT편
  "7424957435330707456", // 콜드콜 자동화
];

const EXCLUDE = new Set([
  "7428523879226310656","7421312738205032448","7435670685290754049",
  "7428526065972838400","7365368343765123072","7365348483366600704","7365371701305511937",
]);

/* manual (no Apify) — all avail "both" */
const MANUAL = [
  { cat:"kudos", sub:"추천·소개", title:"'채용 제안 DM이 넘치는 글쓰기 특징 6가지'에 실제 사례로 소개", summary:"", title_en:"Cited as a real example in '6 traits of LinkedIn posts that attract offers'", summary_en:"", extra:{ who:"Seulki Kang", who_en:"Seulki Kang", role:"Marketing · Data · AI" }, url:"https://lnkd.in/gtC_NH4B" },
  { cat:"kudos", sub:"추천·소개", title:"3시간 커피챗 이후 링크드인 방향을 잡았다는 후기", summary:"", title_en:"Found her LinkedIn direction after a 3-hour coffee chat", summary_en:"", extra:{ who:"권지윤", who_en:"Jiyun Kwon", role:"" }, url:"https://lnkd.in/g4pUNAcv" },
  { cat:"network", sub:"언급 & 응원", title:"Microsoft Reactor 공식 뉴스레터 게재", summary:"세션 스피커로 이름 게재", title_en:"Listed in the Official Microsoft Reactor Newsletter", summary_en:"Named as a session speaker", url:"https://lnkd.in/g87Di5ed" },
  { cat:"network", sub:"언급 & 응원", title:"Korey Stegared-Pace 님 대결 소개", summary:"Agents League 대결 소개 포스트에서 참가자로 언급", title_en:"Introduced by Korey Stegared-Pace", summary_en:"Mentioned as a participant in an Agents League match post", url:"https://lnkd.in/gUe6umKN" },
  { cat:"network", sub:"언급 & 응원", title:"Victor Temple 님 대결 소개", summary:"Agents League 대결 소개 포스트에서 참가자로 언급", title_en:"Introduced by Victor Temple", summary_en:"Mentioned as a participant in an Agents League match post", url:"https://lnkd.in/gK5yYAiH" },
  { cat:"network", sub:"언급 & 응원", title:"라이브 데모 당일 응원", summary:"새벽 2시 반, 한국 친구와 해외 동료들이 실시간 접속해 응원", title_en:"Cheers on Live-Demo Day", summary_en:"At 2:30am, friends and peers tuned in live to cheer", url:"https://lnkd.in/gkfytAUv" },
  { cat:"network", sub:"커뮤니티", title:"최종일 작가님 프리세일즈 세미나/밋업", summary:"매달 참여하며 실무 인사이트와 교류", title_en:"Choi Jong-il's Pre-Sales Seminar/Meetup", summary_en:"Joining monthly for hands-on insights and exchange", url:"https://lnkd.in/gmnvjGmx" },
];

const jsStr = (s) => String(s).replace(/\\/g,"\\\\").replace(/"/g,'\\"').replace(/\n/g,"\\n").replace(/\r/g,"");

function main() {
  const raw  = JSON.parse(fs.readFileSync(APIFY_JSON, "utf8"));
  const byId = {}; for (const p of raw) byId[String(p.id)] = p;

  const kept = [];
  for (const [id, m] of Object.entries(C)) {
    if (EXCLUDE.has(id)) continue;
    const src = byId[id]; if (!src) { console.warn("WARN missing", id); continue; }
    const date = src.postedAt && src.postedAt.date ? src.postedAt.date.slice(0,10) : idToDate(id);
    const e = src.engagement || {};
    const own = !src.repostedBy && (src.author||{}).publicIdentifier === "seo-a-nam";
    const apifyUrl = src.linkedinUrl || "";
    const koUrl = URL_KO[id];
    const k = KUDOS[id], bd = BUILDS[id];
    kept.push({ cat:m.cat, sub: k ? k.theme : m.sub, avail: AVAIL_EN.has(id) ? "en" : "both",
      title: k ? k.headline : m.title, summary: k ? k.quote : m.summary,
      title_en: k ? k.headline_en : m.title_en, summary_en: k ? k.quote_en : m.summary_en,
      extra: k ? { who:k.who, who_en:k.who_en, role:k.role, role_en:k.role_en, pin:k.pin } : bd ? bd : undefined,
      url: koUrl || apifyUrl, url_en: koUrl ? apifyUrl : undefined,
      featured: FEATURED.includes(id) ? FEATURED.indexOf(id) + 1 : 0,
      // 남의 글(리포스트)은 반응 수를 0으로 → '인기' 배지/정렬이 내 글 기준으로 유지됨
      date, reactions: own ? (e.likes||0) : 0, comments: own ? (e.comments||0) : 0 });
  }
  const manual = MANUAL.map((p) => {
    const date = p.date || (p.linkedinId ? idToDate(p.linkedinId) : "");
    const { linkedinId:_d, ...r } = p;
    return { ...r, avail:"both", date, reactions:p.reactions||0, comments:p.comments||0 };
  });

  const byDate = (a,b)=>(!a.date&&!b.date?0:!a.date?1:!b.date?-1:b.date.localeCompare(a.date));
  const all = [...[...kept, ...manual.filter(p=>p.date)].sort(byDate), ...manual.filter(p=>!p.date)];

  const L = [];
  L.push(`/* ============================================================`);
  L.push(` *  Wendy's LinkedIn Curation — 콘텐츠 데이터 (tools/build-data.js 생성)`);
  L.push(` *  필드: cat / sub / avail("both"|"en") / reactions / comments / date`);
  L.push(` *        title · summary (KO) / title_en · summary_en (EN) / url`);
  L.push(` * ============================================================ */`);
  L.push(`window.SITE = {`);
  L.push(`  // ⚠️ 포크 시 본인 GA4 측정 ID로 교체하세요. 비워두면 GA가 비활성화됩니다.`);
  L.push(`  ga: "G-ZVS1SMYQVP",`);
  L.push(``);
  L.push(`  profile: {`);
  L.push(`    name: "남서아 (Wendy)", name_en: "Seoa Nam (Wendy)",`);
  L.push(`    headline: "AI-native SalesOps Builder | Sales Infrastructure × Data/AI Automation",`);
  L.push(`    bio: "",`);
  L.push(`    bio_en: "",`);
  L.push(`    tagline: "데이터·AI·자동화로 일의 비효율을 깨는 사람",`);
  L.push(`    tagline_en: "Breaking inefficiency at work with data, AI & automation",`);
  L.push(`    followers: 3039,`);
  L.push(`    linkedin: "https://www.linkedin.com/in/seo-a-nam/",`);
  L.push(`    github: "https://github.com/Wendy-Nam/",`);
  L.push(`    medium: "https://medium.com/@hanzoom2000",`);
  L.push(`    photo: "assets/profile.jpg", initials: "남"`);
  L.push(`  },`);
  L.push(``);
  L.push(`  worlds: [`);
  L.push(`    { id:"build",   label:"WORK",    tagline:"만든 것·쓰는 법·현장 이야기",  tagline_en:"Builds, how-tos & field notes", cats:["build","kudos","tips","ax","sales"] },`);
  L.push(`    { id:"grow",    label:"GROW",    tagline:"도전·성장·생각의 기록",  tagline_en:"Challenges, growth, thoughts", cats:["story","career","essay"] },`);
  L.push(`    { id:"connect", label:"CONNECT", tagline:"연결의 흔적",           tagline_en:"Traces of connection",         cats:["network"] }`);
  L.push(`  ],`);
  L.push(``);
  L.push(`  categories: [`);
  L.push(`    { id:"build",   label:"만든 것",       label_en:"Builds" },`);
  L.push(`    { id:"kudos",   label:"남서아 미담",   label_en:"Testimonials" },`);
  L.push(`    { id:"tips",    label:"AI 활용 팁",    label_en:"AI Tips" },`);
  L.push(`    { id:"ax",      label:"AX 현장",       label_en:"AX in the Field" },`);
  L.push(`    { id:"sales",   label:"세일즈 & 시장", label_en:"Sales & Market" },`);
  L.push(`    { id:"story",   label:"경험 & 스토리", label_en:"Story" },`);
  L.push(`    { id:"career",  label:"글쓰기 & 퍼스널 브랜딩", label_en:"Writing & Personal Branding" },`);
  L.push(`    { id:"essay",   label:"고찰",          label_en:"Essays" },`);
  L.push(`    { id:"network", label:"네트워크",      label_en:"Network" }`);
  L.push(`  ],`);
  L.push(``);
  L.push(`  // 이력서: assets/resume/ 에 PDF를 넣고 아래 목록에 추가하면 모달에 자동 노출`);
  L.push(`  resume: { files: [`);
  L.push(`    { id:"tech-sales", lang:"ko", label:"테크세일즈",     label_en:"Tech Sales",  path:"assets/resume/남서아_국문이력서_테크세일즈.pdf",  dl:"남서아_국문이력서_테크세일즈.pdf" },`);
  L.push(`    { id:"ops-ko",     lang:"ko", label:"Ops",            label_en:"Ops",         path:"assets/resume/남서아_국문이력서_Ops.pdf",        dl:"남서아_국문이력서_Ops.pdf" },`);
  L.push(`    { id:"ops",        lang:"en", label:"Ops (영문)",     label_en:"Ops",         path:"assets/resume/SeoaNahm_Resume_Ops.pdf",         dl:"SeoaNahm_Resume_Ops.pdf" },`);
  L.push(`    { id:"sales",      lang:"en", label:"Sales (영문)",   label_en:"Sales",       path:"assets/resume/SeoaNahm_Resume_Sales.pdf",       dl:"SeoaNahm_Resume_Sales.pdf" }`);
  L.push(`  ] },`);
  L.push(``);
  L.push(`  posts: [`);
  for (const p of all) {
    L.push(`    { cat:"${jsStr(p.cat)}", sub:"${jsStr(p.sub)}", avail:"${p.avail}", reactions:${p.reactions||0}, comments:${p.comments||0}, date:"${jsStr(p.date)}"${p.featured ? `, featured:${p.featured}` : ""},`);
    L.push(`      title:"${jsStr(p.title)}", title_en:"${jsStr(p.title_en)}",`);
    L.push(`      summary:"${jsStr(p.summary)}", summary_en:"${jsStr(p.summary_en)}",`);
    L.push(`      url:"${jsStr(p.url)}"${p.url_en ? `, url_en:"${jsStr(p.url_en)}"` : ""}${p.extra ? `,\n      ${Object.entries(p.extra).filter(([,v]) => v !== undefined && v !== "").map(([k,v]) => `${k}:${JSON.stringify(v)}`).join(", ")}` : ""} },`);
  }
  L.push(`  ]`);
  L.push(`};`);

  fs.writeFileSync(OUT_FILE, L.join("\n") + "\n", "utf8");

  const cat={}, av={both:0,en:0};
  for (const p of all){ cat[p.cat]=(cat[p.cat]||0)+1; av[p.avail]++; }
  console.log("Total:", all.length, "| KO-visible(both):", av.both, "| EN-only:", av.en, "| EN-visible(all):", all.length);
  console.log("Per-cat:", cat);
  console.log("hot(>=100):", all.filter(p=>p.reactions>=100).length);
  console.log("missing title_en:", all.filter(p=>!p.title_en).length);
}
main();
