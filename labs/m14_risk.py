#!/usr/bin/env python3
"""Module 14: is a control worth its price? SLE, ARO and ALE worked out.

  python3 m14_risk.py ASSET_VALUE EXPOSURE_FACTOR ARO_BEFORE ARO_AFTER CONTROL_COST
  python3 m14_risk.py 400000 0.5 0.3 0.05 20000
"""
import sys

if len(sys.argv) != 6:
    sys.exit(__doc__)
av, ef, before, after, cost = map(float, sys.argv[1:])
sle = av * ef
print(f"Single loss expectancy   {av:,.0f} x {ef} = {sle:,.0f}")
print(f"Yearly loss before       {sle:,.0f} x {before} = {sle * before:,.0f}")
print(f"Yearly loss after        {sle:,.0f} x {after} = {sle * after:,.0f}")
net = sle * (before - after) - cost
print(f"Value of the control     {sle * (before - after):,.0f} saved - {cost:,.0f} cost = {net:,.0f} a year")
print("Worth buying on these numbers." if net > 0 else "Not worth it on these numbers: accept, transfer or find a cheaper control.")
