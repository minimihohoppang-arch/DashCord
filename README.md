# DashCord 1.0.0 Alpha

**Connect faster. Play together.**

현재 저장소는 반응형 웹 프런트엔드 Alpha 프로토타입입니다. 한국어 UI에서 채널 탐색, 검색 입력에 따른 메시지 필터, 메시지 작성 및 브라우저 내 임시 상태 저장, 다크/라이트/AMOLED 테마, 모바일 탐색을 직접 확인할 수 있습니다. 대화의 초기 데이터는 화면 미리보기용 예시이며 실제 사용자 간 공유 데이터가 아닙니다. 브라우저 새로고침 후 메시지 저장도 보장하지 않습니다.

## 실행

요구 사항: Node.js 20 이상, npm.

```sh
npm install
npm run dev
```

터미널에 표시되는 Vite 주소를 브라우저에서 엽니다. 프로덕션 정적 번들은 `npm run build`로 `dist/`에 생성됩니다.

## GitHub Pages에 올리기

이 저장소에는 GitHub Pages 자동 배포 워크플로가 포함되어 있습니다. GitHub에서 비어 있는 공개 저장소를 만들고 이 프로젝트 파일을 올리면, `main` 브랜치에 올린 뒤 자동으로 빌드·배포됩니다.

1. GitHub 저장소의 **Settings → Pages**를 엽니다.
2. **Build and deployment**의 Source를 **GitHub Actions**로 선택합니다.
3. 저장소의 **Actions** 탭에서 `Deploy DashCord to GitHub Pages`가 초록색 체크가 될 때까지 기다립니다.
4. **Settings → Pages**에 표시되는 주소를 엽니다. 일반적으로 `https://<GitHub-ID>.github.io/<repository-name>/` 형식입니다.

GitHub Pages는 이 Alpha의 정적 웹 화면을 배포합니다. 계정, 실제 실시간 채팅, 데이터베이스와 음성 통화는 별도 서버가 필요하므로 Pages만으로는 동작하지 않습니다.

## 현재 범위

- 구현: React + TypeScript + Vite, 모바일 대응 UI, 채널 선택, 로컬 메시지 작성, 검색 필터, 테마 토글, 상태 안내 토스트.
- 데모 전용: 참여자, 채널, 메시지 시드 데이터.
- 아직 연결되지 않음: 계정/세션, 이메일 인증, 서버 DB, Socket.IO 게이트웨이, 파일 업로드, 친구/초대/권한, 푸시 알림, WebRTC 음성/영상 및 화면공유, 봇, 운영 대시보드, 데스크톱/모바일 패키지, 운영 배포.

이 Alpha를 실제 다중 사용자 서비스나 음성 통화가 가능한 상태로 소개하지 않습니다. 다음 단계에서 API와 데이터베이스, 실제 인증을 구현한 뒤 프런트엔드 데이터 어댑터를 연결해야 합니다.

## 권장 아키텍처

웹 앱(React/Vite)은 API 계약 및 공통 타입을 공유합니다. Fastify 기반 Node.js API는 REST 인증·관리 작업과 Socket.IO 이벤트를 제공합니다. PostgreSQL은 영속 데이터의 원본이고 Prisma는 스키마 및 마이그레이션을 관리합니다. Redis는 세션/속도 제한/Socket.IO 어댑터와 휘발성 상태에 사용합니다. 첨부파일은 비공개 S3 호환 버킷에 저장하고 짧은 유효기간의 서명 URL을 발급합니다. 음성/영상은 브라우저 WebRTC와 별도 SFU(Tw​​ilio LiveKit 등 배포 시 선정), STUN/TURN을 분리합니다. Caddy/Nginx는 TLS 종료 및 프록시를 담당합니다.

```text
Browser/PWA ─HTTPS/WSS─> Reverse proxy ─> Fastify REST + Socket.IO
                                          ├─ PostgreSQL (Prisma)
                                          ├─ Redis
                                          ├─ private object storage
                                          └─ SFU + TURN (media plane)
```

## 초기 데이터 모델

| 영역 | 주요 테이블 | 관계 및 제약 |
|---|---|---|
| 계정 | User, UserProfile, UserSettings, Device, Session | 정규화된 이메일과 사용자명 unique, 세션 토큰 해시, 사용자 외래키 |
| 관계 | Friendship, Block | 사용자 쌍 정렬 후 unique, 자기 자신과의 관계 금지 |
| 커뮤니티 | Community, CommunityMember, Role, MemberRole, Permission | 커뮤니티-멤버 unique, 역할 우선순위/권한은 서버에서 매 요청 검증 |
| 공간 | Category, Channel, ChannelPermission, Invite | 정렬 순서, 초대 코드 해시 unique 및 만료/사용 한도 |
| 대화 | Message, MessageReaction, Attachment, Thread, ForumPost | 메시지 idempotency key unique, 커서 정렬용 `(channelId, createdAt, id)` 인덱스 |
| 운영 | Notification, VoiceSession, Report, AuditLog, Bot, Webhook | 감사 로그 append-only, 비밀 토큰은 해시 보관, 보존기간 정책 적용 |

개인 대화는 별도 Conversation/ConversationMember 관계를 추가합니다. 메시지 검색은 접근 가능한 채널을 먼저 제한하고 PostgreSQL 전문 검색 인덱스를 적용합니다. 삭제/역할 변경과 다중 레코드 작업은 트랜잭션으로 처리합니다.

## 단계별 계획

1. 기반: 모노레포/공통 계약, 개발 도커, PostgreSQL/Redis, health check, 로깅, 초기 UI.
2. 계정: Argon2id, 이메일 검증/재설정, HttpOnly Secure SameSite 쿠키, 세션 철회, 속도 제한.
3. 채팅: 서버/채널/메시지 Prisma 모델, 권한 검사, Socket.IO 인증, 재연결·멱등성·커서 페이징.
4. 커뮤니티 안전: 역할/초대/차단/신고/감사 로그 및 운영 정책.
5. 미디어: SFU/TURN을 구성하고 브라우저별 마이크/카메라/공유 기능을 실제 기기에서 검증.
6. 첨부·알림·검색·설정·PWA, 이후 데스크톱/모바일 패키징과 운영 배포.

각 단계는 마이그레이션, 테스트, 사용자 가이드 및 미완료 항목 기록 후 진행합니다. 이 저장소에는 아직 이 백엔드가 구현되지 않았습니다.

## 보안·운영 기준

실서비스 전에는 TLS/WSS, 쿠키 CSRF 대책, CSP, CORS allowlist, 입력 검증, API/WebSocket rate limit, 백엔드 권한 검사, 업로드 MIME/시그니처 검사, 비공개 객체 저장, 비밀키 환경변수, 로그 마스킹, 의존성 감사, 자동 백업/복구 리허설이 필요합니다. `.env.example`은 실제 비밀 값 없이 이후 구성할 예정입니다. E2E/통합/부하 테스트, 실제 두 사용자 간 통신, 백업 복구, 운영 배포는 아직 검증하지 않았습니다.
