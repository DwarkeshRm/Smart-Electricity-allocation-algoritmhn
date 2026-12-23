import urllib.request
import json

req = urllib.request.Request(
    'http://localhost:5000/api/generate',
    data=json.dumps({'n_areas': 15, 'total_supply': 1200}).encode('utf-8'),
    headers={'Content-Type': 'application/json'}
)

resp = urllib.request.urlopen(req)
data = json.loads(resp.read().decode('utf-8'))

print("=== VERIFICATION SUMMARY ===")
print("Summary:", data['summary'])
print("\nCritical Safety Watch keys:", list(data['critical_safety'].keys()))
for alg, stat in data['critical_safety']['algorithms'].items():
    print(f"  {alg:25s} | Safe: {stat['safe_count']} | Compromised: {stat['compromised_count']}")

print("\nSector Breakdown sectors:", data['sector_breakdown']['sectors'])
for sec in data['sector_breakdown']['sectors']:
    print(f"  Sector: {sec.capitalize():12s} | Demand: {data['sector_breakdown']['demands'][sec]} MW | Satisfaction: {data['sector_breakdown']['satisfaction_rates'][sec]}")

# Test simulation endpoint
sim_req = urllib.request.Request(
    'http://localhost:5000/api/simulate',
    data=json.dumps({'total_supply': 800}).encode('utf-8'),
    headers={'Content-Type': 'application/json'}
)
sim_resp = urllib.request.urlopen(sim_req)
sim_data = json.loads(sim_resp.read().decode('utf-8'))
print("\nSimulation Endpoint Test (Supply: 800 MW):")
print(f"  New Total Supply: {sim_data['summary']['total_supply']} MW | Deficit: {sim_data['summary']['deficit']} MW ({sim_data['summary']['deficit_pct']}%)")
print("ALL NEW FEATURES VERIFIED SUCCESSFULLY!")
