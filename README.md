# Tacloban Mission

타클로반 단기 선교팀을 위한 React + TypeScript 웹사이트입니다.

## 기술
- React + TypeScript + Vite
- MapLibre GL JS 지도
- GitHub Pages + GitHub Actions
- PWA 기본 캐시
- Supabase 백엔드 연동 예정

## 로컬 실행
```bash
npm install
npm run dev
```

## GitHub Pages
1. 저장소 Settings → Pages로 이동합니다.
2. Source를 **GitHub Actions**로 설정합니다.
3. main 브랜치에 push하면 배포 workflow가 자동 실행됩니다.
4. 주소: https://YJH31415.github.io/Tacloban.Mission/

## 중요: 현재 구현 범위
현재 사이트는 화면과 로컬 미리보기 기능을 갖춘 초기 버전입니다. 관리자 데모 비밀번호 0000, 콘텐츠 저장, 사진 업로드는 현재 브라우저에만 저장됩니다. 다른 팀원에게 공유되지 않으며 실제 인증 기능이 아닙니다.
공유 관리자 기능, 공용 갤러리, 다른 사용자에게 변경 사항 즉시 반영, 실시간 환율은 Supabase 및 외부 API 연동이 추가로 필요합니다. 실제 운영 전 Supabase Auth와 RLS를 반드시 구성해야 합니다. service_role 키를 브라우저에 넣으면 안 됩니다.
환율은 예시값이며 CCM 재생은 사용 권한이 확보된 음원 연결 후 구현해야 합니다.

## 구조
```
.github/workflows/deploy.yml
public/{manifest.webmanifest,sw.js,icon.svg,favicon.svg}
src/{App.tsx,main.tsx,styles.css}
index.html
vite.config.ts
package.json
.env.example
SUPABASE_SETUP.md
```
