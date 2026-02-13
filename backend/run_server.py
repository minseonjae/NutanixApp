import uvicorn
import os
import sys
import multiprocessing
from app.main import app  # 1. 문자열 대신 직접 import 합니다.

if __name__ == "__main__":
    # Mac/Windows 실행 파일 빌드 시 필수 (무한 프로세스 생성 방지)
    multiprocessing.freeze_support()

    # 경로 설정 (PyInstaller 임시 경로 대응)
    if getattr(sys, 'frozen', False):
        # 실행 파일로 실행될 때: 임시 폴더(_MEIPASS) 기준
        os.chdir(sys._MEIPASS)
        sys.path.append(sys._MEIPASS)
    else:
        # 일반 파이썬으로 실행될 때: 현재 파일 기준
        os.chdir(os.path.dirname(os.path.abspath(__file__)))
        sys.path.append(os.getcwd())

    print("=" * 50)
    print("Starting Nutanix Dashboard")
    print("=" * 50)
    print("Server accessible at: http://localhost:8000")
    print("Press Ctrl+C to stop\n")

    try:
        # 2. "app.main:app" (문자열) -> app (객체)로 변경
        # 이렇게 해야 실행 파일 안에서도 앱을 잃어버리지 않습니다.
        uvicorn.run(app, host="0.0.0.0", port=8000, reload=False)

    except ImportError:
        print("\nError: 'uvicorn' or 'fastapi' module not found.")
        input("Press Enter to exit...")  # 에러 확인용 멈춤
        sys.exit(1)
    except Exception as e:
        print(f"\nError starting server: {e}")
        input("Press Enter to exit...")  # 에러 확인용 멈춤
        sys.exit(1)