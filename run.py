#!/usr/bin/env python3
import subprocess
import sys
import os
import shutil
from typing import Optional
from pathlib import Path

ROOT_DIR = Path(__file__).parent
BACKEND_DIR = ROOT_DIR / "backend"
FRONTEND_DIR = ROOT_DIR / "frontend"
STATIC_DIR = BACKEND_DIR / "static"


def run_command(cmd: list, cwd: Optional[Path] = None, check: bool = True):
    print(f"Running: {' '.join(cmd)}")
    result = subprocess.run(cmd, cwd=cwd, check=check)
    return result.returncode == 0


def check_node():
    try:
        subprocess.run(["node", "--version"], capture_output=True, check=True)
        return True
    except (subprocess.CalledProcessError, FileNotFoundError):
        return False


def check_npm():
    try:
        subprocess.run(["npm", "--version"], capture_output=True, check=True)
        return True
    except (subprocess.CalledProcessError, FileNotFoundError):
        return False


def install_backend_deps():
    print("\n=== Installing Backend Dependencies ===")
    venv_dir = BACKEND_DIR / "venv"
    
    if not venv_dir.exists():
        run_command([sys.executable, "-m", "venv", str(venv_dir)])
    
    if sys.platform == "win32":
        pip_path = venv_dir / "Scripts" / "pip"
        python_path = venv_dir / "Scripts" / "python"
    else:
        pip_path = venv_dir / "bin" / "pip"
        python_path = venv_dir / "bin" / "python"
    
    run_command([str(pip_path), "install", "-r", "requirements.txt"], cwd=BACKEND_DIR)
    return python_path


def build_frontend():
    print("\n=== Building Frontend ===")
    
    if not check_node() or not check_npm():
        print("ERROR: Node.js and npm are required to build the frontend.")
        print("Please install Node.js from https://nodejs.org/")
        sys.exit(1)
    
    node_modules = FRONTEND_DIR / "node_modules"
    if not node_modules.exists():
        run_command(["npm", "install"], cwd=FRONTEND_DIR)
    
    run_command(["npm", "run", "build"], cwd=FRONTEND_DIR)
    
    dist_dir = FRONTEND_DIR / "dist"
    if STATIC_DIR.exists():
        shutil.rmtree(STATIC_DIR)
    
    shutil.copytree(dist_dir, STATIC_DIR)
    print(f"Frontend built and copied to {STATIC_DIR}")


def start_server(python_path: Path):
    print("\n=== Starting Nutanix Dashboard ===")
    print("Server running at: http://localhost:8000")
    print("Press Ctrl+C to stop\n")
    
    os.chdir(BACKEND_DIR)
    subprocess.run([
        str(python_path), "-m", "uvicorn",
        "app.main:app",
        "--host", "0.0.0.0",
        "--port", "8000"
    ])


def main():
    print("=" * 50)
    print("  Nutanix Prism Element Dashboard")
    print("=" * 50)
    
    python_path = install_backend_deps()
    
    if not STATIC_DIR.exists() or "--build" in sys.argv:
        build_frontend()
    
    start_server(python_path)


if __name__ == "__main__":
    main()
