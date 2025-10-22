# Bitbucket MCP Server

빗버킷 API와 연동하는 Model Context Protocol (MCP) 서버입니다.

## 설정

1. 빗버킷 앱 패스워드 생성:
   - 빗버킷 계정 설정 → 앱 패스워드 → 새 앱 패스워드 생성
   - 권한: Repositories (Read, Write), Pull requests (Read, Write)

2. 환경 변수 설정:
   ```bash
   cp .env.example .env
   ```
   
   `.env` 파일에 실제 값 입력:
   ```
   BITBUCKET_USERNAME=your_username -> 이메일
   BITBUCKET_APP_PASSWORD=your_app_password -> API Token
   BITBUCKET_WORKSPACE=your_workspace_name -> 워크스페이스명
   ```

## 빌드 및 실행

```bash
# 의존성 설치
npm install

# 빌드
npm run build

# 실행
npm start

# 개발 모드
npm run dev
```

## 사용 가능한 도구

- `list_repositories`: 워크스페이스의 저장소 목록 조회
- `get_repository`: 특정 저장소 정보 조회
- `list_branches`: 저장소의 브랜치 목록 조회
- `get_commits`: 저장소의 커밋 목록 조회
- `create_pull_request`: 풀 리퀘스트 생성

## MCP 클라이언트 연결

Claude Desktop 등의 MCP 클라이언트에서 다음과 같이 설정:

```json
{
  "mcpServers": {
    "bitbucket": {
      "command": "node",
      "args": ["/path/to/mcp-server/dist/bitbucket-server.js"],
      "env": {
        "BITBUCKET_USERNAME": "your_username",
        "BITBUCKET_APP_PASSWORD": "your_app_password",
        "BITBUCKET_WORKSPACE": "your_workspace"
      }
    }
  }
}
```