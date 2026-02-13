# Nutanix Prism Element Dashboard

Nutanix Prism Element 정보를 쉽게 조회하고 Excel/JSON으로 내보낼 수 있는 웹 애플리케이션

## 기술 스택

- **Backend**: FastAPI (Python 3.9+)
- **Frontend**: React + TypeScript + Ant Design
- **Build Tool**: Vite

## 기능

### Prism Element 관리
- Address, Port, Username, Password로 Prism Element 등록
- 클러스터 이름 자동 조회 및 표시
- 등록된 Prism Element 목록 관리

### 대시보드 (Prism Element 선택 시)
- **클러스터 정보**: 이름, 버전, 타임존, 노드 수
- **VM 통계**: 전체/온라인/오프라인 VM 수, VM 상세 정보 조회
- **컨트롤러 성능**: IOPS, IO 대역폭, 레이턴시
- **호스트 정보**: 노드별 하드웨어 정보 (CPU, 메모리, 디스크)
- **스토리지 정보**: Container, Volume Group, Storage Pool
- **알림 관리**: 알림 목록 조회, 알림 해결 기능

### 데이터 내보내기
- Excel (.xlsx) 파일 다운로드
- JSON 파일 다운로드

## 설치 및 실행

### 사전 요구사항
- Python 3.9 이상
- Node.js 18 이상 (최초 빌드 시에만 필요)

### 간편 실행 (권장)

**하나의 명령어로 전체 애플리케이션 실행:**

```bash
python run.py
```

이 명령은 자동으로:
1. Python 가상환경 생성 및 의존성 설치
2. Frontend 빌드 (최초 실행 시)
3. 통합 서버 시작

브라우저에서 http://localhost:8000 접속

**Frontend 재빌드가 필요한 경우:**
```bash
python run.py --build
```

### 개발 모드 (Backend/Frontend 분리 실행)

```bash
cd backend

python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

pip install -r requirements.txt

uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend 설정

```bash
cd frontend

npm install

npm run dev
```

### 개발 모드 접속
- Frontend (개발): http://localhost:5173
- Backend API: http://localhost:8000
- API 문서: http://localhost:8000/api/v1/openapi.json

### 통합 모드 접속 (python run.py)
- 애플리케이션: http://localhost:8000

## 프로젝트 구조

```
NutanixApp/
├── run.py                 # 통합 실행 스크립트
├── backend/
│   ├── app/
│   │   ├── api/           # API 라우터
│   │   ├── core/          # 설정
│   │   ├── schemas/       # Pydantic 모델
│   │   └── services/      # 비즈니스 로직
│   ├── static/            # Frontend 빌드 파일
│   ├── data/              # 데이터 저장소
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/    # React 컴포넌트
│   │   ├── pages/         # 페이지 컴포넌트
│   │   ├── services/      # API 서비스
│   │   └── types/         # TypeScript 타입
│   └── package.json
└── README.md
```

## API 엔드포인트

| Method | Endpoint | 설명 |
|--------|----------|------|
| GET | /api/v1/prism-elements | Prism Element 목록 |
| POST | /api/v1/prism-elements | Prism Element 등록 |
| DELETE | /api/v1/prism-elements/{id} | Prism Element 삭제 |
| GET | /api/v1/prism-elements/{id}/cluster | 클러스터 정보 |
| GET | /api/v1/prism-elements/{id}/vms | VM 목록 |
| GET | /api/v1/prism-elements/{id}/hosts | 호스트 목록 |
| GET | /api/v1/prism-elements/{id}/storage/containers | 스토리지 컨테이너 |
| GET | /api/v1/prism-elements/{id}/alerts | 알림 목록 |
| GET | /api/v1/prism-elements/{id}/export/excel | Excel 내보내기 |
| GET | /api/v1/prism-elements/{id}/export/json | JSON 내보내기 |

## 라이선스

MIT License
