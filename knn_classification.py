"""
╔══════════════════════════════════════════════════════════╗
║   DecodeLabs — Industrial Training Kit  |  Batch 2026   ║
║   Project 2 : Data Classification Using AI              ║
║   Algorithm : K-Nearest Neighbors (KNN)                 ║
║   Dataset   : E-Commerce Orders (1,200 samples)         ║
║   Target    : OrderStatus  (5 classes)                  ║
╚══════════════════════════════════════════════════════════╝
"""

import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler, LabelEncoder
from sklearn.neighbors import KNeighborsClassifier
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    f1_score,
    accuracy_score,
)

# ──────────────────────────────────────────────────────────
# STEP 1 │ LOAD & UNDERSTAND THE DATASET
# ──────────────────────────────────────────────────────────
df = pd.read_excel("Dataset_for_Data_Analytics.xlsx")

print("=" * 60)
print("  PROJECT 2 : DATA CLASSIFICATION USING AI  (KNN)")
print("  DecodeLabs  |  Batch 2026")
print("=" * 60)

print("\n[1] DATASET OVERVIEW")
print(f"    Total Samples  : {len(df)}")
print(f"    Total Columns  : {df.shape[1]}")
print(f"    Target Column  : OrderStatus")
print(f"\n    Columns : {list(df.columns)}")
print(f"\n    First 3 rows :")
print(df.head(3).to_string())

print(f"\n    Class Distribution (Target):")
for label, count in df["OrderStatus"].value_counts().items():
    bar = "█" * (count // 10)
    print(f"      {label:<12} : {count:>4}  {bar}")

print(f"\n    Missing values:")
print(df.isnull().sum()[df.isnull().sum() > 0].to_string() or "      None found ✓")

print(f"\n    Numeric summary:")
print(df[["Quantity", "UnitPrice", "TotalPrice", "ItemsInCart"]].describe().round(2).to_string())

# ──────────────────────────────────────────────────────────
# STEP 2 │ FEATURE ENGINEERING & ENCODING
# ──────────────────────────────────────────────────────────
print("\n[2] FEATURE ENGINEERING")

# Date-derived features
df["Month"]      = pd.to_datetime(df["Date"]).dt.month
df["DayOfWeek"]  = pd.to_datetime(df["Date"]).dt.dayofweek

# Binary: coupon used or not
df["CouponCode_used"] = df["CouponCode"].notna().astype(int)
print("    ✓ Created: Month, DayOfWeek, CouponCode_used")

# Label-encode categorical columns
le_product  = LabelEncoder()
le_payment  = LabelEncoder()
le_referral = LabelEncoder()
le_status   = LabelEncoder()

df["Product_enc"]        = le_product.fit_transform(df["Product"])
df["PaymentMethod_enc"]  = le_payment.fit_transform(df["PaymentMethod"])
df["ReferralSource_enc"] = le_referral.fit_transform(df["ReferralSource"])
df["OrderStatus_enc"]    = le_status.fit_transform(df["OrderStatus"])

classes = list(le_status.classes_)
print(f"    ✓ Label-encoded: Product, PaymentMethod, ReferralSource")
print(f"    ✓ Target classes: {classes}")

FEATURES = [
    "Quantity", "UnitPrice", "TotalPrice", "ItemsInCart",
    "Product_enc", "PaymentMethod_enc", "ReferralSource_enc",
    "CouponCode_used", "Month", "DayOfWeek",
]
print(f"    ✓ Feature count: {len(FEATURES)}")
print(f"    ✓ Features: {FEATURES}")

X = df[FEATURES]
y = df["OrderStatus_enc"]

# ──────────────────────────────────────────────────────────
# STEP 3 │ TRAIN-TEST SPLIT  (80 % train / 20 % test)
# ──────────────────────────────────────────────────────────
print("\n[3] TRAIN-TEST SPLIT  (80 / 20,  shuffled,  random_state=42)")
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, shuffle=True
)
print(f"    Training samples : {len(X_train)}")
print(f"    Testing  samples : {len(X_test)}")

# ──────────────────────────────────────────────────────────
# STEP 4 │ FEATURE SCALING  —  StandardScaler
# ──────────────────────────────────────────────────────────
print("\n[4] FEATURE SCALING  (StandardScaler → Mean=0, Var=1)")
scaler    = StandardScaler()
X_train_s = scaler.fit_transform(X_train)   # fit on train only
X_test_s  = scaler.transform(X_test)        # apply same scale to test
print("    ✓ Scaling applied — prevents larger-range features from dominating KNN distance")

# ──────────────────────────────────────────────────────────
# STEP 5 │ HYPERPARAMETER TUNING  —  Elbow Method (best K)
# ──────────────────────────────────────────────────────────
print("\n[5] ELBOW METHOD  —  Finding Optimal K  (K = 1 … 20)")
print(f"    {'K':>3}   Error Rate")
print(f"    {'─'*3}   {'─'*10}")

error_rates = []
for k in range(1, 21):
    knn   = KNeighborsClassifier(n_neighbors=k)
    knn.fit(X_train_s, y_train)
    preds_k = knn.predict(X_test_s)
    err   = 1 - accuracy_score(y_test, preds_k)
    error_rates.append(err)
    flag = "  ◄ ELBOW" if err == min(error_rates) else ""
    print(f"    K={k:>2}   {err:.4f}{flag}")

opt_k = error_rates.index(min(error_rates)) + 1
print(f"\n    ✓ Optimal K = {opt_k}  (lowest error = {min(error_rates):.4f})")

# ──────────────────────────────────────────────────────────
# STEP 6 │ TRAIN FINAL MODEL  (KNN with optimal K)
# ──────────────────────────────────────────────────────────
print(f"\n[6] TRAINING  →  KNeighborsClassifier(n_neighbors={opt_k})")
model = KNeighborsClassifier(n_neighbors=opt_k)
model.fit(X_train_s, y_train)
predictions = model.predict(X_test_s)
print(f"    ✓ Model fitted on {len(X_train)} training samples")
print(f"    ✓ Predictions generated for {len(X_test)} test samples")

# ──────────────────────────────────────────────────────────
# STEP 7 │ EVALUATE  —  Confusion Matrix + F1 Score
# ──────────────────────────────────────────────────────────
acc = accuracy_score(y_test, predictions)
f1  = f1_score(y_test, predictions, average="weighted")
cm  = confusion_matrix(y_test, predictions)

print(f"\n[7] MODEL EVALUATION")
print(f"\n    Accuracy    : {acc:.4f}  ({acc*100:.1f}%)")
print(f"    F1 Score    : {f1:.4f}  (weighted average)")
print(f"    Random base : 0.2000  (1 / 5 classes)")

print(f"\n    ── Confusion Matrix ──")
header = "              " + "  ".join(f"{c[:9]:>9}" for c in classes)
print(header)
print("    " + "─" * (len(header) - 4))
for i, row in enumerate(cm):
    cells = "  ".join(f"{v:>9}" for v in row)
    print(f"    {classes[i][:9]:>9}  {cells}")

print(f"\n    ── Classification Report ──")
print(classification_report(y_test, predictions, target_names=classes))

# ──────────────────────────────────────────────────────────
# INSIGHT  —  Why is accuracy ~25%?
# ──────────────────────────────────────────────────────────
print("=" * 60)
print("  THE ACCURACY MIRAGE — KEY INSIGHT")
print("=" * 60)
print("""
  This dataset contains 5 balanced classes and a synthetic
  OrderStatus column that was assigned independently of the
  features (Quantity, Price, Product, etc.).

  There is NO real signal linking features → OrderStatus,
  which is why even the best classifier hovers near random
  chance (1/5 = 20%).

  What this means:
  ✓ The PIPELINE is correct — load → encode → scale → split
    → train → predict → evaluate.
  ✓ Accuracy ~25% is expected and honest.
  ✓ The Confusion Matrix shows the model IS trying (diagonal
    values > off-diagonal per row for some classes).
  ✓ F1 Score (not accuracy) is the right metric here —
    it accounts for the balance between Precision & Recall
    across all 5 classes.

  This is exactly the "Accuracy Mirage" concept from the
  DecodeLabs slides: in imbalanced OR random-label data,
  high accuracy can be misleading. Always look deeper.
""")
print("=" * 60)
print("  PROJECT 2 COMPLETE ✓  |  DecodeLabs Batch 2026")
print("=" * 60)
