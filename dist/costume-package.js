/* Package the player's UTF-8 files in an uncompressed ZIP. */
const CapePackage = (() => {
  const encoder = new TextEncoder();
  function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }
  function header(length, fields) {
    const bytes = new Uint8Array(length);
    const view = new DataView(bytes.buffer);
    for (const [offset, width, value] of fields) {
      if (width === 2) view.setUint16(offset, value, true);
      else view.setUint32(offset, value, true);
    }
    return bytes;
  }
  function zip(files) {
    const records = [],
      directory = [];
    let offset = 0,
      directorySize = 0;
    for (const [path, text] of Object.entries(files)) {
      const name = encoder.encode(path),
        body = encoder.encode(text),
        crc = crc32(body);
      const local = header(30, [
        [0, 4, 0x04034b50],
        [4, 2, 20],
        [6, 2, 0x0800],
        [12, 2, 33],
        [14, 4, crc],
        [18, 4, body.length],
        [22, 4, body.length],
        [26, 2, name.length],
      ]);
      const central = header(46, [
        [0, 4, 0x02014b50],
        [4, 2, 20],
        [6, 2, 20],
        [8, 2, 0x0800],
        [14, 2, 33],
        [16, 4, crc],
        [20, 4, body.length],
        [24, 4, body.length],
        [28, 2, name.length],
        [42, 4, offset],
      ]);
      records.push(local, name, body);
      directory.push(central, name);
      offset += local.length + name.length + body.length;
      directorySize += central.length + name.length;
    }
    const count = Object.keys(files).length;
    const end = header(22, [
      [0, 4, 0x06054b50],
      [8, 2, count],
      [10, 2, count],
      [12, 4, directorySize],
      [16, 4, offset],
    ]);
    return new Blob([...records, ...directory, end], { type: 'application/zip' });
  }
  function files(description, templates) {
    return Object.fromEntries(
      Object.entries(templates).map(([path, contents]) => [
        'cape-fit/' + path,
        path === 'SKILL.md'
          ? contents.replace(
              /^description: .*$/m,
              () => 'description: ' + JSON.stringify(description.trim()),
            )
          : contents,
      ]),
    );
  }
  return { zip, files };
})();
if (typeof module === 'object' && module.exports) module.exports = CapePackage;
