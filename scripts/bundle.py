#!/usr/bin/env python3
"""Reproducible public releases. Only explicitly listed files are packaged."""
import gzip
import hashlib
import io
import json
from pathlib import Path
import sys
import tarfile
import zipfile

root = Path(__file__).resolve().parents[1]
skill = root / "skills" / "strictscore"
paths = ("SKILL.md", "agents/openai.yaml", "scripts/strictscore.mjs", "references/tools.md")
out = Path(sys.argv[1]).resolve()
out.mkdir(parents=True, exist_ok=False)
discovery = out / ".well-known" / "agent-skills"
discovery.mkdir(parents=True)


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def mode(name):
    return 0o755 if name.endswith(".mjs") else 0o644


def pack(name, files):
    with zipfile.ZipFile(out / name, "w") as archive:
        for relative, path in files:
            item = zipfile.ZipInfo(relative, (2026, 12, 16, 0, 0, 0))
            item.create_system = 3
            item.external_attr = (0o100000 | mode(relative)) << 16
            archive.writestr(item, path.read_bytes(), compress_type=zipfile.ZIP_DEFLATED)


manifest = json.loads((root / "manifest.json").read_text())
entry = "skills/strictscore/scripts/strictscore.mjs"
assert manifest["server"]["entry_point"] == entry
assert manifest["server"]["mcp_config"]["args"] == ["${__dirname}/" + entry]
assert manifest["user_config"]["api_key"]["sensitive"] is True
assert manifest["version"] == json.loads((root / "server.json").read_text())["version"]
assert manifest["version"] == json.loads((root / "package.json").read_text())["version"]
pack("strictscore.mcpb", [(f, root / f) for f in ("manifest.json", "icon.png", "LICENSE", entry)])
pack("strictscore-skill.zip", [("strictscore/" + f, skill / f) for f in paths])
archive = discovery / "strictscore.tar.gz"
with archive.open("wb") as stream, gzip.GzipFile(filename="", mode="wb", fileobj=stream, mtime=0) as zipped:
    with tarfile.open(fileobj=zipped, mode="w", format=tarfile.USTAR_FORMAT) as tar:
        for name in paths:
            data = (skill / name).read_bytes()
            file = discovery / "strictscore" / name
            file.parent.mkdir(exist_ok=True, parents=True)
            file.write_bytes(data)
            item = tarfile.TarInfo(name)
            item.size, item.mode, item.mtime = len(data), mode(name), 0
            tar.addfile(item, io.BytesIO(data))

description = next(line.removeprefix("description: ") for line in (skill / "SKILL.md").read_text().splitlines() if line.startswith("description: "))
index = {"$schema": "https://schemas.agentskills.io/discovery/0.2.0/schema.json", "skills": [
    {"name": "strictscore", "type": "archive", "description": description,
     "url": "/.well-known/agent-skills/strictscore.tar.gz", "digest": "sha256:" + sha(archive)}
]}
(discovery / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=2) + "\n")
files = [out / "strictscore.mcpb", out / "strictscore-skill.zip", archive]
(out / "SHA256SUMS").write_text("".join(f"{sha(path)}  {path.name}\n" for path in files))
print((out / "SHA256SUMS").read_text(), end="")
