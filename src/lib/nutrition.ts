// OpenFoodFacts lookup — free, no key required.
// https://wiki.openfoodfacts.org/API
export type Macros = {
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  source?: string;
};

export async function lookupFood(query: string): Promise<Macros | null> {
  const q = query.trim();
  if (!q) return null;
  try {
    const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(
      q
    )}&search_simple=1&action=process&json=1&page_size=5&fields=product_name,brands,nutriments`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const products: any[] = data?.products ?? [];
    // pick the first product that has kcal data
    const p = products.find((x) => {
      const n = x?.nutriments ?? {};
      return n["energy-kcal_100g"] != null || n["energy-kcal_serving"] != null;
    });
    if (!p) return null;
    const n = p.nutriments ?? {};
    const per100 = (k: string) => Number(n[`${k}_100g`] ?? 0);
    // Estimate a 150g serving by default for raw ingredients
    const serving = 150 / 100;
    return {
      calories: Math.round(per100("energy-kcal") * serving),
      protein: Math.round(per100("proteins") * serving * 10) / 10,
      carbs: Math.round(per100("carbohydrates") * serving * 10) / 10,
      fats: Math.round(per100("fat") * serving * 10) / 10,
      source: p.product_name ?? p.brands ?? "OpenFoodFacts",
    };
  } catch {
    return null;
  }
}
