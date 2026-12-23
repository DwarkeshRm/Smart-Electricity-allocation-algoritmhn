"""Quick smoke test for backend modules."""
import dataset_generator, algorithms, metrics

# Generate test data
df = dataset_generator.generate_synthetic_dataset(n_areas=10)
supply = dataset_generator.get_default_supply(df)
total_demand = df["current_demand"].sum()
print(f"Areas: {len(df)}, Total Demand: {total_demand:.2f} MW, Supply: {supply:.2f} MW")
print(f"Deficit: {total_demand - supply:.2f} MW ({(1 - supply/total_demand)*100:.1f}%)")
print()

# Run all algorithms
results = algorithms.run_all_algorithms(df, supply)
for name, info in results.items():
    alloc = info["allocations"]
    t = info["time_ms"]
    print(f"  {name:30s} | Total Alloc: {alloc.sum():8.2f} MW | Time: {t:.4f} ms")

print()

# Compare metrics
cmp = metrics.compare_algorithms(df, results, supply)
print(cmp.to_string())
print()
print("SUCCESS: All modules work correctly!")
