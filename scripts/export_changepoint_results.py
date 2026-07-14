"""
Paste this as a new final cell in Task_2_Bayesian_ChangePoint.ipynb, AFTER
trace_price has been sampled and tau_date / mu1_mean / mu2_mean / pct_change /
prob_increase have been computed (Sections 4-5 of that notebook).

It writes data/processed/changepoint_results.json, which the Task 3 dashboard
backend (dashboard/backend/app.py) reads to display real results instead of
its placeholder values.
"""
import json
import os

import numpy as np

output_dir = "../data/processed"
os.makedirs(output_dir, exist_ok=True)

ci_low, ci_high = np.percentile(tau_samples, [2.5, 97.5])

results = {
    "change_points": [
        {
            "tau_date": tau_date.strftime("%Y-%m-%d"),
            "credible_interval": [
                df["Date"].iloc[int(ci_low)].strftime("%Y-%m-%d"),
                df["Date"].iloc[int(ci_high)].strftime("%Y-%m-%d"),
            ],
            "mu_before": round(float(mu1_mean), 2),
            "mu_after": round(float(mu2_mean), 2),
            "pct_change": round(float(pct_change), 2),
            "prob_increase": round(float(prob_increase), 4),
        }
    ]
}

with open(os.path.join(output_dir, "changepoint_results.json"), "w") as f:
    json.dump(results, f, indent=2)

print(f"Saved: {os.path.join(output_dir, 'changepoint_results.json')}")
print(json.dumps(results, indent=2))
