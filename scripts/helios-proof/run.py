import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tarfile
import urllib.request

parser = argparse.ArgumentParser(description="Build and compare pinned native Helios organ fixtures")
parser.add_argument("--cache", type=Path, default=Path("/tmp/helios-native-proof"))
parser.add_argument("--output", type=Path, default=Path("output/helios-proof"))
args = parser.parse_args()
project = Path(__file__).resolve().parents[2]
cache = args.cache.resolve()
output = args.output.resolve()
cache.mkdir(parents=True, exist_ok=True)
revision = "da5103dfca17977ddd887abf8bd63ae5d58b4a8a"
archive = cache / "source.tar.gz"
if not archive.exists():
    urllib.request.urlretrieve(f"https://codeload.github.com/PlantSimulationLab/Helios/tar.gz/{revision}", archive)
assert hashlib.sha256(archive.read_bytes()).hexdigest() == "b2999cb25fb1daced19c7def5d948aef3b0f17adb679bb8a37cd795e545f2444", "Unexpected source archive"
source = cache / "source"
source.mkdir(exist_ok=True)
with tarfile.open(archive) as bundle:
    members = []
    for member in bundle:
        relative = member.name.partition("/")[2]
        if relative.startswith(("core/", "plugins/plantarchitecture/", "plugins/collisiondetection/")) or relative == "LICENSE":
            member.name = relative
            members.append(member)
    bundle.extractall(source, members=members, filter="data")

for relative in ["plugins/plantarchitecture/include/PlantArchitecture.h", "plugins/plantarchitecture/src/PlantArchitecture.cpp"]:
    (source / relative).touch()

build = cache / "build"
with (cache / "configure.log").open("w") as log:
    subprocess.run(["cmake", "-S", str(project / "scripts/helios-proof"), "-B", str(build),
                    f"-DHELIOS_SOURCE_DIR={source}", "-DCMAKE_BUILD_TYPE=Release"], stdout=log, stderr=subprocess.STDOUT, check=True)

results = {}
for variant in ["upstream", "patched"]:
    if variant == "patched":
        subprocess.run(["patch", "-p1", "--batch", "-i", str(project / "scripts/helios-proof/whorls-and-sessile.patch")], cwd=source, check=True)
    print(f"Building {variant}…", flush=True)
    with (cache / f"{variant}-build.log").open("w") as log:
        subprocess.run(["cmake", "--build", str(build), "-j", "6"], stdout=log, stderr=subprocess.STDOUT, check=True)
    target = cache / f"{variant}.json"
    subprocess.run([str(build / "juniper_proof"), str(target), variant], cwd=build, check=True)
    env = {**os.environ, "HELIOS_PROOF_RESULT": str(target)}
    result = subprocess.run(["node", "--test", "--test-reporter=tap", str(project / "scripts/helios-proof/verify.test.mjs")], env=env, text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    (cache / f"{variant}-tests.log").write_text(result.stdout)
    failed = [line.split(" - ", 1)[1] for line in result.stdout.splitlines() if line.startswith("not ok ")]
    if variant == "upstream":
        expected = [f"{name} {contract}" for name in ["ordinary", "whip"] for contract in [
            "keeps three distinct leaves 120 degrees apart at every node",
            "retains leaves while hiding all petiole meshes",
        ]]
        assert result.returncode == 1 and failed == expected, result.stdout
    else:
        assert result.returncode == 0, result.stdout
    results[variant] = json.loads(target.read_text())
    print(f"{variant}: expected test outcome verified", flush=True)

assert results["upstream"]["cases"][2] == results["patched"]["cases"][2], "Bean control changed"
repeat = cache / "repeat.json"
subprocess.run([str(build / "juniper_proof"), str(repeat), "patched"], cwd=build, check=True)
assert repeat.read_bytes() == (cache / "patched.json").read_bytes(), "Seeded replay changed"
output.mkdir(parents=True, exist_ok=True)
for variant in results:
    shutil.copyfile(cache / f"{variant}.json", output / f"{variant}.json")
print(f"12 corrected checks passed; 4 upstream failures reproduced; bean unchanged; replay identical. Outputs: {output}")
