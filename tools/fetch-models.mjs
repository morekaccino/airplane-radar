/*
 * Fetch upstream source models for reference into models/upstream/.
 * Run: node tools/fetch-models.mjs
 * The committed models/ files are converted to glTF 2.0 and optimized.
 * Do not overwrite them with this upstream copy. Skips existing files unless
 * --force is passed.
 */
import { mkdir, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const force = process.argv.includes("--force");

const FR24 = "https://raw.githubusercontent.com/Flightradar24/fr24-3d-models/master";
const FAM = "https://raw.githubusercontent.com/Ysurac/FlightAirMap-3dmodels/master";
const NASA = "https://airbornescience.nasa.gov/sites/default/files/pages";

const jobs = [];

for (const name of [
  "a318", "a319", "a320", "a321", "a332", "a333", "a343", "a346", "a359", "a380",
  "an225", "ask21", "atr42", "b736", "b737", "b738", "b739", "b744", "b748",
  "b752", "b753", "b762", "b763", "b764", "b772", "b773", "b788", "b789",
  "bae146", "beluga", "citation", "crj700", "crj900", "cs100", "cs300",
  "e170", "e190", "heli", "pa28", "q400",
]) {
  const ext = name === "an225" ? "gltf" : "glb";
  jobs.push({ url: `${FR24}/models/${name}.${ext}`, dest: `models/upstream/fr24/${name}.${ext}` });
}
jobs.push({ url: `${FR24}/LICENSE`, dest: "models/upstream/licenses/GPL-2.0.txt" });
jobs.push({ url: `${FR24}/README.md`, dest: "models/upstream/fr24/README.md" });

const fam = {
  sr22: "sr22/glTF2/SR22.glb",
  c182: "c182/glTF2/C182.glb",
  c208: "c208/glTF2/C208.glb",
  c421: "c421/glTF2/C421.glb",
  c550: "c550/glTF2/C550.glb",
  pc12: "pc12/glTF2/PC12.glb",
  at75: "atr72/glTF2/AT75.glb",
  b407: "b407/glTF2/B407.glb",
  b707: "b707/glTF2/707.glb",
  t134: "t134/glTF2/T134.glb",
  e145: "e145/glTF2/E145.glb",
  crj2: "crj2/glTF2/CRJ2.glb",
  dr40: "dr40/glTF2/DR40.glb",
  pa18: "pa18/glTF2/PA18.glb",
  pa22: "pa22/glTF2/PA22.glb",
  pa32: "pa32/glTF2/PA32.glb",
  dhc4: "dhc4/glTF2/DHC4.glb",
  pc21: "pc21/glTF2/PC21.glb",
  ec35: "ec35/glTF2/EC35.glb",
  gazl: "gazl/glTF2/GAZL.glb",
  md11: "md11/glTF2/MD11.glb",
  paraglider: "paraglider/glTF2/paraglider.glb",
  p40: "p40/glTF2/P40.glb",
  ulac: "ulac/output/ulac.glb",
};
for (const [id, path] of Object.entries(fam)) {
  jobs.push({ url: `${FAM}/${path}`, dest: `models/upstream/fam/${id}.glb` });
}

const nasa = {
  b200: "B200_LARC_AIR_0824.glb",
  dhc6: "TWIN_OTTER_CIRPAS_AIR_0824.glb",
  c130: "C130_WFF_AIR_0824.glb",
  g5: "G5_JSC_AIR_0824.glb",
  dc8: "DC8_AFRC_AIR_0824.glb",
};
for (const [id, file] of Object.entries(nasa)) {
  jobs.push({ url: `${NASA}/${file}`, dest: `models/upstream/nasa/${id}.glb` });
}

const exists = async (path) => {
  try { return (await stat(path)).size > 0; } catch { return false; }
};

let next = 0;
let done = 0;
async function worker() {
  while (next < jobs.length) {
    const job = jobs[next++];
    const dest = join(root, job.dest);
    if (!force && await exists(dest)) { done++; continue; }
    await mkdir(dirname(dest), { recursive: true });
    let lastErr;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await fetch(job.url);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const buf = Buffer.from(await res.arrayBuffer());
        await writeFile(dest, buf);
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
      }
    }
    if (lastErr) throw new Error(`${job.dest}: ${lastErr.message}`);
    done++;
  }
}

await Promise.all(Array.from({ length: 6 }, worker));
console.log(`models ready: ${done}/${jobs.length}`);
