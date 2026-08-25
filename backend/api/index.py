import os
import sys

# Add parent directory to sys.path so app module can be found by Vercel serverless function
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.main import app

