#!/usr/bin/env bash
# GitHub Actions only: isolated checkout, no force-push, no production writes
# until the strict verification has passed twice on the same RSS bytes.
set -euo pipefail
: "${GITHUB_REPOSITORY:?}" "${RUNNER_TEMP:?}" "${GH_TOKEN:?}"
test "$GITHUB_REPOSITORY" = "Lee-Miyoung/cheonginmaru-site"
export PYTHONDONTWRITEBYTECODE=1
rss="$RUNNER_TEMP/cheonginmaru-blog.xml"
live="$RUNNER_TEMP/cheonginmaru-live-feed.js"
output=maru-color/blog-feed.js

# Make sure the established branch-based Pages deployment is still in use.
# An Actions token push alone does not trigger a Pages build.
gh api "repos/$GITHUB_REPOSITORY/pages" | python -c '
import json, sys
p=json.load(sys.stdin)
assert p.get("build_type") == "legacy", "예상한 Pages 브랜치 배포 방식이 아님"
assert p.get("source", {}).get("branch") == "main" and p.get("source", {}).get("path") == "/", "Pages 게시 위치 변경"
'
curl --fail --silent --show-error --max-time 60 \
  --proto '=https' 'https://rss.blog.naver.com/chonginmaru.xml' -o "$rss"
git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
refresh() { git fetch --no-tags origin refs/heads/main:refs/remotes/origin/main; }
remote_head() { git rev-parse refs/remotes/origin/main; }
get_live() {
  curl --fail --silent --show-error --max-time 30 --proto '=https' \
    -H 'Cache-Control: no-cache' \
    "https://cheonginmaru.com/maru-color/blog-feed.js?sync=${GITHUB_RUN_ID:-ci}-$(date +%s)" -o "$live"
}

for attempt in 1 2 3 4; do
  refresh
  base=$(remote_head)
  # This reset affects only the throwaway Actions runner checkout.
  git checkout --detach --force "$base"
  python -m unittest discover -s scripts -p 'test*blog*.py'
  python scripts/verify_blog_sync.py "$rss"
  changed=$(git diff --name-only)
  if [[ -n "$changed" && "$changed" != "$output" ]]; then
    echo "::error::동기화 허용 범위를 벗어난 파일 변경"; exit 1
  fi
  if [[ -n "$(git ls-files --others --exclude-standard)" ]]; then
    echo "::error::예상하지 못한 새 파일"; exit 1
  fi
  refresh
  if [[ "$(remote_head)" != "$base" ]]; then
    echo "main 동시 변경 감지: 같은 RSS 원본으로 최신 커밋에서 재생성"
    continue
  fi
  expected="$base"
  if [[ -n "$changed" ]]; then
    git add -- "$output"
    test "$(git diff --cached --name-only)" = "$output"
    git commit -m "chore: sync verified Naver blog cases"
    expected=$(git rev-parse HEAD)
    if ! git push origin HEAD:refs/heads/main; then
      refresh
      if [[ "$(remote_head)" != "$base" ]]; then
        echo "동시 푸시 감지: 강제 덮어쓰기 없이 재생성"
        continue
      fi
      echo "::error::제품 연결 파일 푸시 실패"; exit 1
    fi
  fi
  refresh
  if [[ "$(remote_head)" != "$expected" ]]; then
    echo "배포 직전 main 동시 변경: 최신 본으로 재검증"
    continue
  fi

  # No-op sync normally requests no build. If the live file is stale (also
  # recovers a prior successful push/failed deployment), explicitly build
  # the current main with the repository's short-lived Pages write token.
  # The initial code-install push tests this permission once as well.
  if get_live && cmp -s "$output" "$live" && [[ "${GITHUB_EVENT_NAME:-}" != push ]]; then
    echo "운영 홈페이지 확인: 최신 파일과 일치, 배포 요청 없음"
  else
    gh api --method POST "repos/$GITHUB_REPOSITORY/pages/builds" --jq '.status'
    echo "Pages 빌드 요청 완료; 실제 운영 파일 일치 확인 중"
    superseded=false
    deployed=false
    for poll in $(seq 1 30); do
      if get_live && cmp -s "$output" "$live"; then
        deployed=true
        break
      fi
      refresh
      if [[ "$(remote_head)" != "$expected" ]]; then
        superseded=true
        break
      fi
      sleep 20
    done
    if [[ "$superseded" == true ]]; then
      echo "배포 도중 main 동시 변경: 최신 본으로 재검증"
      continue
    fi
    if [[ "$deployed" != true ]]; then
      echo "::error::Pages 빌드 요청 후 운영 파일 일치 미확인; 다음 실행에서 재검증"
      exit 1
    fi
    echo "운영 홈페이지 확인: 최신 파일과 바이트 단위 일치"
  fi
  refresh
  if [[ "$(remote_head)" != "$expected" ]]; then
    echo "검증 중 main 변경: 최신 본 재생성"
    continue
  fi
  if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then
    printf '\n- 최종 main: `%s`\n- 운영 홈페이지 파일 반영 검증 완료\n' "$expected" >> "$GITHUB_STEP_SUMMARY"
  fi
  exit 0
done
echo "::error::반복적인 동시 변경으로 안전한 저장을 할 수 없음. 강제 푸시하지 않았습니다."
exit 1
