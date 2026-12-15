import fs from "node:fs";
import path from "node:path";

const SOURCE_PATH =
  "C:\\Users\\hp\\.gemini\\antigravity\\scratch\\pokemon-fusion-generator\\.cache\\pif-meta\\speciesData.txt";
const OUT_PATH = path.resolve(process.cwd(), "src", "lib", "fusion-species.json");

function main() {
  if (!fs.existsSync(SOURCE_PATH)) {
    throw new Error(`Missing source speciesData.txt at ${SOURCE_PATH}`);
  }

  const raw = fs.readFileSync(SOURCE_PATH, "utf8");
  const loader = new Function(raw.replace(/export\s+const\s+species\s*=/, "return"));
  const speciesList = loader();

  if (!Array.isArray(speciesList)) {
    throw new Error("Parsed speciesData is not an array");
  }

  const normalized = speciesList
    .filter(
      (entry) =>
        entry &&
        entry.sprite_type === "base" &&
        typeof entry.id === "string" &&
        /^\d+$/.test(entry.id) &&
        Number(entry.id) >= 1 &&
        Number(entry.id) <= 501
    )
    .map((entry) => ({
      id: Number(entry.id),
      name: String(entry.name),
      types: Array.isArray(entry.types)
        ? entry.types.map((t) => String(t).toLowerCase())
        : ["normal"],
      abilities: Array.isArray(entry.abilities)
        ? entry.abilities.map((a) => String(a))
        : [],
      hiddenAbilities: Array.isArray(entry.hidden_abilities)
        ? entry.hidden_abilities.map((a) => String(a))
        : [],
      category: String(entry.category || "Hybrid"),
      stats: {
        hp: Number(entry.stats?.base_hp ?? 50),
        atk: Number(entry.stats?.base_atk ?? 50),
        def: Number(entry.stats?.base_def ?? 50),
        spa: Number(entry.stats?.base_sp_atk ?? 50),
        spd: Number(entry.stats?.base_sp_def ?? 50),
        spe: Number(entry.stats?.base_spd ?? 50),
      },
    }))
    .sort((a, b) => a.id - b.id);

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(normalized), "utf8");

  const stats = fs.statSync(OUT_PATH);
  console.log(
    `Generated ${normalized.length} base species (IDs ${normalized[0]?.id}..${normalized[normalized.length - 1]?.id}) -> ${OUT_PATH} (${(stats.size / 1024).toFixed(1)} KB)`
  );
}

main();
