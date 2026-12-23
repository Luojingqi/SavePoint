interface ZipSource {
  fileName: string;
  blob: Blob;
  modifiedAt: number;
}

interface PreparedEntry {
  name: Uint8Array;
  data: Uint8Array;
  checksum: number;
  dosDate: number;
  dosTime: number;
  localOffset: number;
}

const textEncoder = new TextEncoder();

const crcTable = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  return value >>> 0;
});

function crc32(data: Uint8Array) {
  let checksum = 0xffffffff;
  for (const value of data) {
    checksum = crcTable[(checksum ^ value) & 0xff] ^ (checksum >>> 8);
  }
  return (checksum ^ 0xffffffff) >>> 0;
}

function getDosTimestamp(timestamp: number) {
  const date = new Date(timestamp);
  const year = Math.max(1980, date.getFullYear());

  return {
    dosTime:
      (date.getHours() << 11) |
      (date.getMinutes() << 5) |
      Math.floor(date.getSeconds() / 2),
    dosDate:
      ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate(),
  };
}

function getUniqueFileNames(sources: ZipSource[]) {
  const usedNames = new Set<string>();

  return sources.map((source) => {
    const safeName = source.fileName.replace(/[\\/:*?"<>|]/g, "-") || "scan.png";
    const extensionIndex = safeName.lastIndexOf(".");
    const baseName = extensionIndex > 0 ? safeName.slice(0, extensionIndex) : safeName;
    const extension = extensionIndex > 0 ? safeName.slice(extensionIndex) : "";
    let candidate = safeName;
    let sequence = 2;

    while (usedNames.has(candidate.toLocaleLowerCase())) {
      candidate = `${baseName}-${sequence}${extension}`;
      sequence += 1;
    }

    usedNames.add(candidate.toLocaleLowerCase());
    return candidate;
  });
}

function writeLocalHeader(
  view: DataView,
  offset: number,
  entry: PreparedEntry,
) {
  view.setUint32(offset, 0x04034b50, true);
  view.setUint16(offset + 4, 20, true);
  view.setUint16(offset + 6, 0x0800, true);
  view.setUint16(offset + 8, 0, true);
  view.setUint16(offset + 10, entry.dosTime, true);
  view.setUint16(offset + 12, entry.dosDate, true);
  view.setUint32(offset + 14, entry.checksum, true);
  view.setUint32(offset + 18, entry.data.length, true);
  view.setUint32(offset + 22, entry.data.length, true);
  view.setUint16(offset + 26, entry.name.length, true);
  view.setUint16(offset + 28, 0, true);
}

function writeCentralHeader(
  view: DataView,
  offset: number,
  entry: PreparedEntry,
) {
  view.setUint32(offset, 0x02014b50, true);
  view.setUint16(offset + 4, 20, true);
  view.setUint16(offset + 6, 20, true);
  view.setUint16(offset + 8, 0x0800, true);
  view.setUint16(offset + 10, 0, true);
  view.setUint16(offset + 12, entry.dosTime, true);
  view.setUint16(offset + 14, entry.dosDate, true);
  view.setUint32(offset + 16, entry.checksum, true);
  view.setUint32(offset + 20, entry.data.length, true);
  view.setUint32(offset + 24, entry.data.length, true);
  view.setUint16(offset + 28, entry.name.length, true);
  view.setUint16(offset + 30, 0, true);
  view.setUint16(offset + 32, 0, true);
  view.setUint16(offset + 34, 0, true);
  view.setUint16(offset + 36, 0, true);
  view.setUint32(offset + 38, 0, true);
  view.setUint32(offset + 42, entry.localOffset, true);
}

export async function createStoredZip(sources: ZipSource[]) {
  if (sources.length === 0) throw new Error("没有可打包的扫描记录。");
  if (sources.length > 0xffff) throw new Error("一次打包的文件数量过多。");

  const uniqueNames = getUniqueFileNames(sources);
  const entries = await Promise.all(
    sources.map(async (source, index): Promise<PreparedEntry> => {
      const data = new Uint8Array(await source.blob.arrayBuffer());
      const timestamp = getDosTimestamp(source.modifiedAt);
      return {
        name: textEncoder.encode(uniqueNames[index]),
        data,
        checksum: crc32(data),
        dosDate: timestamp.dosDate,
        dosTime: timestamp.dosTime,
        localOffset: 0,
      };
    }),
  );

  const localSize = entries.reduce(
    (total, entry) => total + 30 + entry.name.length + entry.data.length,
    0,
  );
  const centralSize = entries.reduce(
    (total, entry) => total + 46 + entry.name.length,
    0,
  );
  const totalSize = localSize + centralSize + 22;
  if (totalSize > 0xffffffff) {
    throw new Error("所选记录超过浏览器 ZIP 大小限制。");
  }

  const output = new Uint8Array(totalSize);
  const view = new DataView(output.buffer);
  let offset = 0;

  for (const entry of entries) {
    entry.localOffset = offset;
    writeLocalHeader(view, offset, entry);
    offset += 30;
    output.set(entry.name, offset);
    offset += entry.name.length;
    output.set(entry.data, offset);
    offset += entry.data.length;
  }

  const centralOffset = offset;
  for (const entry of entries) {
    writeCentralHeader(view, offset, entry);
    offset += 46;
    output.set(entry.name, offset);
    offset += entry.name.length;
  }

  view.setUint32(offset, 0x06054b50, true);
  view.setUint16(offset + 4, 0, true);
  view.setUint16(offset + 6, 0, true);
  view.setUint16(offset + 8, entries.length, true);
  view.setUint16(offset + 10, entries.length, true);
  view.setUint32(offset + 12, centralSize, true);
  view.setUint32(offset + 16, centralOffset, true);
  view.setUint16(offset + 20, 0, true);

  return new Blob([output], { type: "application/zip" });
}
