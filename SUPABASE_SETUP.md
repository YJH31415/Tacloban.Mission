# Supabase 연동 작업

GitHub Pages는 정적 호스팅이므로 공용 데이터와 관리자 인증은 별도 백엔드가 필요합니다.

필요 테이블: site_settings, mission_info, schedules, packing_items, vocabulary, faqs, flights, emergency_contacts, songs, gallery.
필요 Storage buckets: gallery, home-assets, audio.
Auth: 관리자 계정 및 role 기반 권한.
RLS: 공개 읽기와 관리자 쓰기 정책 분리.
Realtime: 관리자 변경 사항을 사용자 화면에 동기화.

보안:
- anon key만 클라이언트 환경변수로 사용하고 RLS를 반드시 설정합니다.
- service_role 키는 절대 프런트엔드에 포함하지 않습니다.
- 데모 비밀번호 0000을 실제 운영 비밀번호로 사용하지 않습니다.
- 갤러리 업로드 파일 형식과 크기를 제한합니다.
- 공용 갤러리 비밀번호를 소스 코드에 하드코딩하지 않습니다.

.env.example의 값을 GitHub Actions Secrets 또는 배포 환경 변수로 설정한 뒤 앱의 로컬 저장 로직을 Supabase CRUD로 교체해야 합니다.
