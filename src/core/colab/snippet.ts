export const COLAB_EXPORT_SNIPPET = `# Run this cell in Google Colab after training any model to export a Stereo JSON file.
# Base Paper 3 Models (Tab 2):
#   "paper_m1_knn", "paper_m2_cnn", "paper_m3_cnn_cfs"
# Your 9 Techniques (Tab 1):
#   "linear_regression", "multiple_regression", "logistic_regression", "mle",
#   "pca", "random_forest", "decision_tree", "knn", "naive_bayes"

import json, time, numpy as np
from sklearn.metrics import accuracy_score, f1_score, balanced_accuracy_score, confusion_matrix

STEREO_LABEL_MAP = {
    "move-forward": 0,
    "slight-right-turn": 1,
    "sharp-right-turn": 2,
    "slight-left-turn": 3,
}

def _to_stereo_ids(arr):
    out = []
    for v in np.asarray(arr).tolist():
        if isinstance(v, str):
            out.append(STEREO_LABEL_MAP.get(v.strip().lower(), 0))
        else:
            out.append(int(np.clip(round(float(v)), 0, 3)))
    return np.asarray(out, dtype=int)

def export_for_stereo(
    model,
    technique_id,
    name,
    X_test,
    y_test,
    X_train=None,
    y_train=None,
    scaler=None,
    pca=None,
    feature_mode="auto",    # auto-detects 2, 4, or 24 sensors; or set "raw24" / "arc4" / "arc2"
    feature_indices=None,   # optional list of kept sensor indices, e.g. [0, 5, ...]
    train_time_ms=0.0,
    colab_url="",
    notes=""
):
    X_arr = np.asarray(X_test, dtype=float)
    ncols = X_arr.shape[1] if X_arr.ndim == 2 else 24
    if feature_mode == "auto":
        feature_mode = "arc2" if ncols == 2 else ("arc4" if ncols == 4 else "raw24")

    t0 = time.perf_counter()
    raw_pred = np.asarray(model.predict(X_arr))
    pred_ms = (time.perf_counter() - t0) * 1000.0 / max(1, len(X_arr))
    y_true_ids = _to_stereo_ids(y_test)
    y_pred_ids = _to_stereo_ids(raw_pred)

    cm = confusion_matrix(y_true_ids, y_pred_ids, labels=[0, 1, 2, 3]).tolist()
    per_f1 = [float(v) for v in f1_score(y_true_ids, y_pred_ids, labels=[0, 1, 2, 3], average=None, zero_division=0)]

    payload = {
        "schema": "stereo-colab-model-v1",
        "techniqueId": technique_id,
        "name": name,
        "dataset": feature_mode,
        "featureMode": feature_mode,
        "colabUrl": colab_url,
        "metrics": {
            "accuracy": float(accuracy_score(y_true_ids, y_pred_ids)),
            "macroF1": float(f1_score(y_true_ids, y_pred_ids, average="macro", zero_division=0)),
            "balancedAccuracy": float(balanced_accuracy_score(y_true_ids, y_pred_ids)),
            "confusionMatrix": cm,
            "perClassF1": per_f1,
            "trainTimeMs": float(train_time_ms),
            "predictTimeMs": float(pred_ms),
            "reducedRows": int(len(X_train)) if X_train is not None else None,
            "selectedFeatures": int(len(feature_indices)) if feature_indices is not None else int(ncols),
            "notes": notes,
        }
    }
    if hasattr(model, "classes_"):
        payload["classOrder"] = [int(c) for c in _to_stereo_ids(model.classes_)]
    if feature_indices is not None:
        payload["featureIndices"] = [int(i) for i in feature_indices]

    if scaler is not None:
        if hasattr(scaler, "data_min_"):
            payload["scaler"] = {"kind": "minmax", "min": scaler.data_min_.tolist(), "max": scaler.data_max_.tolist()}
        elif hasattr(scaler, "mean_"):
            payload["scaler"] = {"kind": "standard", "mean": scaler.mean_.tolist(), "std": scaler.scale_.tolist()}

    if pca is not None and hasattr(pca, "components_"):
        payload["pca"] = {"mean": pca.mean_.tolist(), "components": pca.components_.tolist()}

    cls_name = type(model).__name__
    if hasattr(model, "coef_") and hasattr(model, "intercept_"):
        w = np.asarray(model.coef_, dtype=float)
        b = np.asarray(model.intercept_, dtype=float)
        if w.ndim == 1:
            payload["artifact"] = {
                "kind": "scalar_linear",
                "weights": w.tolist(),
                "bias": float(b.flat[0]) if b.size > 0 else float(b),
            }
        else:
            payload["artifact"] = {"kind": "linear", "weights": w.tolist(), "bias": b.tolist()}
    elif hasattr(model, "theta_") and hasattr(model, "var_"):
        payload["artifact"] = {
            "kind": "gaussian",
            "priors": np.asarray(getattr(model, "class_prior_", [0.25]*len(model.theta_))).tolist(),
            "means": model.theta_.tolist(),
            "vars": model.var_.tolist(),
        }
    elif "DecisionTree" in cls_name:
        t = model.tree_
        payload["artifact"] = {
            "kind": "tree",
            "feature": t.feature.tolist(),
            "threshold": t.threshold.tolist(),
            "left": t.children_left.tolist(),
            "right": t.children_right.tolist(),
            "value": t.value.reshape(t.node_count, -1).tolist(),
        }
    elif "RandomForest" in cls_name:
        payload["artifact"] = {
            "kind": "forest",
            "trees": [{
                "feature": est.tree_.feature.tolist(),
                "threshold": est.tree_.threshold.tolist(),
                "left": est.tree_.children_left.tolist(),
                "right": est.tree_.children_right.tolist(),
                "value": est.tree_.value.reshape(est.tree_.node_count, -1).tolist(),
            } for est in model.estimators_]
        }
    elif hasattr(model, "n_neighbors") and X_train is not None and y_train is not None:
        payload["artifact"] = {
            "kind": "knn",
            "X": np.asarray(X_train, dtype=float).tolist(),
            "y": _to_stereo_ids(y_train).tolist(),
            "k": int(model.n_neighbors),
        }

    out_path = f"{technique_id}.json"
    with open(out_path, "w") as f:
        json.dump(payload, f)
    print(f"Saved {out_path} ({len(json.dumps(payload))//1024} KB)")
    return payload

def export_bundle_for_stereo(models_list, out_path="stereo_models_bundle.json"):
    """Save multiple trained models (e.g. all 3 Base Paper models) into ONE JSON file."""
    bundle = {"models": {m["techniqueId"]: m for m in models_list}}
    with open(out_path, "w") as f:
        json.dump(bundle, f)
    print(f"Saved {out_path} ({len(models_list)} models)")
    return out_path`;
