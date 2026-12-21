"""Silent disk check. No agent calls, file uploads or backup cursor changes."""
import argparse
import json
import os
import re
import subprocess
from pathlib import Path

from lapis_common import ApiError, Client, sync_home


def ssd_capacity(home):
    """Follow the home Btrfs volume through encrypted members to NVMe."""
    try:
        uuid = subprocess.check_output(
            ["findmnt", "-n", "-o", "UUID", "--target", str(home)],
            stderr=subprocess.DEVNULL, timeout=5, text=True,
        ).strip()
        if not re.fullmatch(r"[0-9a-fA-F-]{36}", uuid):
            return None
        members = Path("/sys/fs/btrfs") / uuid / "devices"
        disks = set()
        for member in members.iterdir():
            for dev in [member, *(member / "slaves").iterdir()]:
                if re.fullmatch(r"nvme\d+n\d+", dev.name):
                    disks.add(dev.resolve())
        # Linux sysfs counts 512-byte sectors, even for 4K logical blocks.
        return sum(int((disk / "size").read_text()) * 512 for disk in disks) or None
    except (OSError, ValueError, subprocess.SubprocessError):
        return None


def storage_reading():
    home = sync_home()
    stat = os.statvfs(home)
    result = {
        "totalBytes": stat.f_blocks * stat.f_frsize,
        "usedBytes": (stat.f_blocks - stat.f_bfree) * stat.f_frsize,
        "availableBytes": stat.f_bavail * stat.f_frsize,
    }
    capacity = ssd_capacity(home)
    if capacity:
        result["ssdBytes"] = capacity
    return result


def check_in(client):
    # The GET is read-only. Only a due or requested sample updates last check-in.
    due = client.get("/sync/check-in")
    if due.get("due") is True:
        client.post("/sync/check-in", {**storage_reading(), "request": due["request"]})


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview", action="store_true", help="print local sizes without contacting Convex")
    if parser.parse_args().preview:
        print(json.dumps(storage_reading()))
    else:
        try:
            check_in(Client(timeout=8))
        except (ApiError, OSError, KeyError) as error:
            raise SystemExit("Check-in failed (%s)" % getattr(error, "status", type(error).__name__))
