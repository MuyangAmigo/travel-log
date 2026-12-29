import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import trip_images as images
import photos
from PIL import Image
from test_tools import plan


def fixture(root):
    source, workspace = root / "source", root / "workspace"
    source.mkdir()
    for i in range(10):
        Image.new("RGB", (400, 300) if i % 2 else (300, 400), (100, 50+i*12, 100)).save(source / f"{i}.jpg")
    inventory = photos.scan(source, workspace)
    ids = [item["id"] for item in inventory["files"]]
    selection = plan(ids)
    rows = []
    for index, (start, count, layout) in enumerate([(0, 1, "one"), (1, 2, "two"), (3, 3, "three"), (6, 4, "four")]):
        rows.append({**selection["selectionRows"][index], "layout": layout,
                     "photoIds": ids[start:start+count], "shape": "portrait" if count > 1 else None})
    selection["selectionRows"] = rows
    path = workspace / "selection.json"
    photos.save_json(path, selection)
    assets = photos.export(workspace, path)
    text = {"zh": "测试日记", "en": "Test journal"}
    cover = dict(id="cover", type="cover", title=text, subtitle=text, intro=text, eyebrow=text,
                 date=text, backgroundImageId=ids[0])
    galleries = [dict(id=row["id"], type="gallery", layout=row["layout"], caption=text,
                      images=[{"imageId": key, **({"shape": row["shape"]} if row["shape"] else {})}
                              for key in row["photoIds"]]) for row in rows]
    content = dict(version=1, slug="fixture-trip-2025", metadata=dict(
        title=text, subtitle=text, location={"zh": "中国 · 测试", "en": "Test, China"},
        date="2025-01-01", dateRange="2025.01.01", private=True, style="photo-story", coverImageId=ids[0]),
        sections=[{"id": "overview"}, {"id": "walk"}],
        images=[dict(id=a["photoId"], filename=a["filename"], alt=text,
                     width=a["width"], height=a["height"]) for a in assets["images"]],
        pages=[dict(id="first", sectionId="overview", blocks=[cover]),
               dict(id="second", sectionId="walk", blocks=[dict(id="intro", type="prose", paragraphs=[text]), *galleries])])
    photos.save_json(workspace / "content.json", content)
    return workspace


class UploadTests(unittest.TestCase):
    def test_manifest_only_and_modified_bytes(self):
        with TemporaryDirectory() as folder:
            root = Path(folder)
            workspace = fixture(root)
            (workspace / "web/old.webp").write_bytes(b"unselected")
            staged = images.stage(workspace, "fixture-trip-2025", root)
            self.assertEqual(len(staged), 10)
            self.assertFalse(any(path.name == "old.webp" for path in staged))
            (workspace / "web" / next(iter(staged)).name).write_bytes(b"changed")
            with self.assertRaisesRegex(ValueError, "hash mismatch"):
                images.stage(workspace, "fixture-trip-2025", workspace)
            with self.assertRaisesRegex(ValueError, "slug differs"):
                images.stage(workspace, "another-slug", root)
            with (workspace / "selection.json").open("a") as handle:
                handle.write("\n")
            with self.assertRaisesRegex(ValueError, "stale selection"):
                images.stage(workspace, "fixture-trip-2025", root)

    def setUp(self):
        self.account = {"id": f"/subscriptions/{images.SUBSCRIPTION}/resourceGroups/junjieweb/providers/Microsoft.Storage/storageAccounts/junjieblob",
                        "primaryEndpoints": {"blob": "https://junjieblob.blob.core.windows.net/"}}
        self.files = {Path("a.webp"): "a", Path("b.webp"): "b"}

    @patch("trip_images.verify")
    @patch("trip_images.subprocess.run")
    def test_pins_every_call_and_verifies_new_and_existing(self, run, verify):
        from subprocess import CompletedProcess
        run.side_effect = [CompletedProcess([], 0, json.dumps(value)) for value in
                           [self.account, {"exists": False}, {"exists": True}, {}]]
        images.upload("test", self.files)
        self.assertEqual(run.call_count, 4)
        for call in run.call_args_list:
            cmd = call.args[0]
            self.assertEqual(cmd[cmd.index("--subscription")+1], images.SUBSCRIPTION)
        upload = run.call_args.args[0]
        self.assertEqual(upload[upload.index("--if-none-match")+1], "*")
        self.assertEqual(upload[upload.index("--overwrite")+1], "false")
        self.assertEqual(verify.call_count, 2)

    def test_conflict_or_lookup_failure_stops_before_any_upload(self):
        for response in [{"exists": True}, {"exists": None}, ValueError("lookup failed")]:
            with patch("trip_images.azure", side_effect=[self.account, {"exists": False}, response]) as az, \
                    patch("trip_images.verify", side_effect=ValueError("different bytes")), self.assertRaises(ValueError):
                images.upload("test", self.files)
            self.assertFalse(any("upload" in call.args for call in az.call_args_list))
