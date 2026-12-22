// A small ZIP writer, so the app needs no archive package. Files are stored
// without compression: most of the bytes are images and video, which are
// already compressed. Limits are the classic format's: 65,535 files and 4 GB.

const TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});

export function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** The format's date only covers 1980 to 2107, in local time with 2 second steps. */
function dosTime(ts: number) {
  const d = new Date(ts);
  if (!(d.getFullYear() >= 1980 && d.getFullYear() <= 2107)) return { time: 0, date: 0x21 };
  return {
    time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
    date: ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  };
}

export class ZipWriter {
  private parts: BlobPart[] = [];
  private directory: Uint8Array<ArrayBuffer>[] = [];
  private offset = 0;

  add(path: string, bytes: Uint8Array<ArrayBuffer>, modified: number) {
    const name = new TextEncoder().encode(path);
    const { time, date } = dosTime(modified);
    if (this.directory.length >= 0xffff || this.offset + bytes.length + name.length + 30 > 0xffffffff) {
      throw new Error("Too big for one zip");
    }
    // The local header and the directory entry share these 26 bytes.
    const shared = new DataView(new ArrayBuffer(26));
    shared.setUint16(0, 20, true); // version needed
    shared.setUint16(2, 0x0800, true); // names are UTF-8
    shared.setUint16(4, 0, true); // stored
    shared.setUint16(6, time, true);
    shared.setUint16(8, date, true);
    shared.setUint32(10, crc32(bytes), true);
    shared.setUint32(14, bytes.length, true);
    shared.setUint32(18, bytes.length, true);
    shared.setUint16(22, name.length, true);
    const both = new Uint8Array(shared.buffer);

    const local = new Uint8Array(30 + name.length);
    local.set([0x50, 0x4b, 3, 4]);
    local.set(both, 4);
    local.set(name, 30);

    const entry = new Uint8Array(46 + name.length);
    entry.set([0x50, 0x4b, 1, 2, 20, 0]);
    entry.set(both, 6);
    new DataView(entry.buffer).setUint32(42, this.offset, true);
    entry.set(name, 46);

    this.parts.push(local, bytes);
    this.directory.push(entry);
    this.offset += local.length + bytes.length;
  }

  finish(): Blob {
    const size = this.directory.reduce((n, e) => n + e.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, this.directory.length, true);
    end.setUint16(10, this.directory.length, true);
    end.setUint32(12, size, true);
    end.setUint32(16, this.offset, true);
    return new Blob([...this.parts, ...this.directory, end.buffer], { type: "application/zip" });
  }
}
