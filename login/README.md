# GitHub 로그인 중계 서버

GitHub의 토큰 교환 주소는 브라우저에서 부를 수 없어서 이 작은 서버(Cloudflare Worker)가 대신 부릅니다. GitHub 앱의 client id와 secret만 저장하고, 사용자의 토큰과 앱 데이터는 저장하거나 기록하지 않습니다.

[Cloudflare에 배포하기](https://deploy.workers.cloudflare.com/?url=https://github.com/ru2zi/job-tracker/tree/main/login)

1. 위 링크에서 Cloudflare에 로그인하고 배포합니다. 설정값은 그대로 둡니다.
2. 나온 `https://job-tracker-login.….workers.dev` 주소를 `config.js`의 `AUTH`와 `index.html`의 `connect-src`에 넣습니다.
3. 앱에서 **GitHub로 로그인**을 누릅니다. 처음 한 번은 GitHub 앱 등록과 저장소 선택 화면이 이어서 나옵니다.

`wrangler.jsonc`의 `OWNER` 계정만 로그인할 수 있고, `APP` 주소에서 온 요청만 받습니다. 권한은 고른 저장소의 파일 읽기와 쓰기뿐입니다.
