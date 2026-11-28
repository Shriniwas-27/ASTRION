"""config.py - single source of truth for paths and constants."""
import os

BASE = os.environ.get("ASTRION_HOME", "/content/drive/MyDrive/ASTRION")
RAW_CSV = f"{BASE}/data/raw/neo.csv"
EXT_DIR = f"{BASE}/data/external"
PROC_DIR = f"{BASE}/data/processed"
INTEGRATED_CSV = f"{PROC_DIR}/integrated_neo.csv"
MODEL_CSV = f"{PROC_DIR}/model_dataset.csv"
DB_PATH = f"{BASE}/database/astrion.db"
MODELS_DIR = f"{BASE}/models"
RESULTS_DIR = f"{BASE}/results"
REPORTS_DIR = f"{RESULTS_DIR}/reports"
EXPERIMENTS_CSV = f"{RESULTS_DIR}/metrics/experiments.csv"
SEED = 42

DISCLAIMER = ("ASTRION is an academic research prototype for machine-learning-based Near-Earth Object "
              "classification. Its predictions are experimental outputs and do not represent official NASA "
              "or ESA hazard assessments or confirmed asteroid impact probabilities.")

def ensure_dirs():
    """Create the whole project folder tree (safe to call repeatedly)."""
    for d in ["data/raw", "data/external", "data/processed", "notebooks", "database", "tests", "docs",
              "models/logistic_regression", "models/random_forest", "models/xgboost", "models/lightgbm",
              "src", "results/metrics", "results/graphs", "results/reports"]:
        os.makedirs(f"{BASE}/{d}", exist_ok=True)
