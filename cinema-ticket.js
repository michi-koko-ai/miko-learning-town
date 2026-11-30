/* Render a portable souvenir from the three stamps earned on this device. */
async function cinemaTicket(stamps) {
  const art = new Image();
  art.src = 'assets/ribbon-cinema.webp';
  await Promise.all([
    art.decode(),
    document.fonts.load('700 40px Pixel'),
    document.fonts.load('800 24px Nunito'),
  ]);
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 600;
  const c = canvas.getContext('2d');
  function box(x, y, w, h, r, color) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = color;
    c.fill();
  }
  function text(t, x, y, font, color) {
    c.font = font;
    c.fillStyle = color;
    c.fillText(t, x, y);
  }
  box(0, 0, 1200, 600, 28, '#382e3b');
  box(16, 16, 1168, 568, 20, '#c99f73');
  box(22, 22, 1156, 556, 17, '#f8e9ca');
  c.save();
  c.beginPath();
  c.roundRect(39, 42, 478, 483, 12);
  c.clip();
  const cropWidth = (art.height * 478) / 483;
  c.drawImage(art, (art.width - cropWidth) / 2, 0, cropWidth, art.height, 39, 42, 478, 483);
  c.restore();
  box(45, 470, 466, 49, 6, '#3f3344');
  text('REWIND RIBBON CINEMA', 62, 504, '700 31px Pixel', '#ffe1a0');
  c.setLineDash([8, 9]);
  c.strokeStyle = '#b18d74';
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(540, 28);
  c.lineTo(540, 566);
  c.stroke();
  c.setLineDash([]);
  text('MICHI & KOKO  /  MIKO TOWN', 572, 77, '900 20px Nunito', '#855055');
  text('Projectionist ticket', 568, 139, '700 53px Pixel', '#432f3e');
  text('Three booths screened', 572, 177, '800 24px Nunito', '#5f5651');
  const rows = [
    ['PI SESSION TREE', 'Coral reel  ' + stamps.splice.path.join(' › '), '#735565'],
    ['CLAUDE CODE CHECKPOINT', 'Restored “' + stamps.rewind.line + '”', '#45726b'],
    [
      'CODEX FORKS',
      stamps.twins.winner +
        ' matched ' +
        stamps.twins.receipt +
        ' · ' +
        stamps.twins.overlap +
        ' overlapping cells',
      '#8a6348',
    ],
  ];
  rows.forEach(([label, value, color], i) => {
    const y = 214 + i * 94;
    box(570, y, 577, 78, 8, '#ecdbb8');
    box(570, y, 7, 78, 3, color);
    text(label, 591, y + 28, '900 17px Nunito', color);
    text(value, 591, y + 59, '800 23px Nunito', '#3f3540');
  });
  text(
    'michi-koko-ai.github.io/miko-learning-town/cinema.html',
    55,
    554,
    '800 18px Nunito',
    '#64504e',
  );
  text('ADMIT ONE PROJECTIONIST', 873, 550, '900 18px Nunito', '#845c4f');
  c.globalCompositeOperation = 'destination-out';
  for (const x of [0, 1200]) {
    c.beginPath();
    c.arc(x, 300, 22, 0, Math.PI * 2);
    c.fill();
  }
  const image = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!image) throw Error('Ticket image could not be created');
  const url = URL.createObjectURL(image),
    a = document.createElement('a');
  a.href = url;
  a.download = 'miko-projectionist-ticket.png';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
