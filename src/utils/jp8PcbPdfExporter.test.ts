import test from 'node:test';
import assert from 'node:assert/strict';
import {
  A4_HEIGHT_MM,
  A4_WIDTH_MM,
  MM_TO_PT,
  generatePcbPrintReadyA4Pdf,
} from './jp8PcbPdfExporter.ts';

const decoder = new TextDecoder('latin1');

test('generatePcbPrintReadyA4Pdf produces a valid PDF 1.4 binary with exact byte-accurate xref offsets', () => {
  const bytes = generatePcbPrintReadyA4Pdf();
  assert.ok(bytes instanceof Uint8Array);
  assert.ok(bytes.length > 20_000, `PDF should contain rich vector geometry, got ${bytes.length} bytes`);

  const text = decoder.decode(bytes);
  assert.ok(text.startsWith('%PDF-1.4\n'), 'Must start with %PDF-1.4 header');
  assert.ok(text.trimEnd().endsWith('%%EOF'), 'Must end with %%EOF marker');

  // Verify startxref points to the exact byte position of "xref\n"
  const startXrefMatch = text.match(/startxref\n(\d+)\n%%EOF/);
  assert.ok(startXrefMatch, 'Must include startxref offset');
  const xrefByteOffset = Number(startXrefMatch[1]);
  assert.equal(
    decoder.decode(bytes.slice(xrefByteOffset, xrefByteOffset + 5)),
    'xref\n',
    'startxref must point directly to xref table byte offset'
  );

  // Parse xref entries and verify every single object byte offset is exact
  const xrefSection = text.slice(xrefByteOffset);
  const entryRegex = /^(\d{10}) 00000 n $/gm;
  const entries = [...xrefSection.matchAll(entryRegex)];
  assert.equal(entries.length, 8, 'PDF must declare exactly 8 indirect objects');

  entries.forEach((match, idx) => {
    const objNum = idx + 1;
    const byteOffset = Number(match[1]);
    const expectedPrefix = `${objNum} 0 obj\n`;
    const actualPrefix = decoder.decode(bytes.slice(byteOffset, byteOffset + expectedPrefix.length));
    assert.equal(
      actualPrefix,
      expectedPrefix,
      `Object ${objNum} offset ${byteOffset} must point directly to "${expectedPrefix.trim()}"`
    );
  });
});

test('PDF uses exact ISO A4 MediaBox (210x297 mm -> 595.276x841.89 pt) and contains 2 pages', () => {
  const text = decoder.decode(generatePcbPrintReadyA4Pdf());
  const expectedW = Number((A4_WIDTH_MM * MM_TO_PT).toFixed(3)).toString();
  const expectedH = Number((A4_HEIGHT_MM * MM_TO_PT).toFixed(3)).toString();
  assert.equal(expectedW, '595.276');
  assert.equal(expectedH, '841.89');

  assert.ok(text.includes('/Count 2'), 'Pages dictionary must declare 2 pages');
  assert.ok(
    text.includes(`/MediaBox [0 0 ${expectedW} ${expectedH}]`),
    'Both pages must use exact ISO A4 MediaBox'
  );
});

test('Page 1 contains 1:1 Mainboard (180x150mm), Button Daughterboard (76x38mm), and X/Y calibration rulers', () => {
  const text = decoder.decode(generatePcbPrintReadyA4Pdf());
  const mainW = Number((180 * MM_TO_PT).toFixed(3)).toString(); // 510.236
  const mainH = Number((150 * MM_TO_PT).toFixed(3)).toString(); // 425.197
  const subW = Number((76 * MM_TO_PT).toFixed(3)).toString(); // 215.433
  const subH = Number((38 * MM_TO_PT).toFixed(3)).toString(); // 107.717

  assert.ok(text.includes(`${mainW} ${mainH} re S`), 'Page 1 must stroke exact 180x150mm Mainboard outline');
  assert.ok(text.includes(`${subW} ${subH} re S`), 'Page 1 must stroke exact 76x38mm Button Daughterboard outline');
  assert.ok(
    text.includes('100.0 mm \\(CONFERIR EIXO X COM REGUA!\\)'),
    'Page 1 must include 100mm X calibration ruler with properly escaped PDF parentheses'
  );
  assert.ok(text.includes('(50mm Y)'), 'Page 1 must include 50mm Y calibration ruler');
  assert.ok(text.includes('FOTOLITO A4 1:1 TRANSFERENCIA TERMICA'), 'Page 1 must include toner transfer title');
});

test('Page 2 contains complete 12-jumper workbench guide, pinout labels, and Rev 8.2 DAC configuration', () => {
  const text = decoder.decode(generatePcbPrintReadyA4Pdf());
  assert.ok(text.includes('GUIA DE MONTAGEM 1:1'), 'Page 2 must include 1:1 assembly guide header');
  assert.ok(text.includes('U3 GY-PCM5102A'), 'Page 2 must include DAC module outline');
  assert.ok(text.includes('3=5'), 'Page 2 must document DAC pin 3->5 strap');
  assert.ok(text.includes('1,2,4=G'), 'Page 2 must document DAC pins 1,2,4->GND strap');
  assert.ok(text.includes('U1'), 'Page 2 must include Teensy 4.1 pinout');
  assert.ok(text.includes('U2'), 'Page 2 must include MCP23017 pinout');
  assert.ok(text.includes('J_BTN_L') && text.includes('J_BTN_R'), 'Page 2 must include daughterboard headers');

  for (let i = 1; i <= 12; i++) {
    assert.ok(text.includes(`JMP${i}`), `Page 2 checklist must include JMP${i}`);
  }
});

test('PDF content streams are pure 7-bit ASCII (safe WinAnsi octal escapes, zero UTF-8 corruption)', () => {
  const bytes = generatePcbPrintReadyA4Pdf();
  const text = decoder.decode(bytes);
  // Extract both stream bodies and verify every byte inside streams is <= 0x7E
  const streamMatches = [...text.matchAll(/stream\n([\s\S]*?)\nendstream/g)];
  assert.equal(streamMatches.length, 2, 'Should have exactly 2 page content streams');
  for (const m of streamMatches) {
    const body = m[1];
    for (let i = 0; i < body.length; i++) {
      assert.ok(
        body.charCodeAt(i) <= 0x7e,
        `Content stream byte at index ${i} must be <= 0x7E (got 0x${body.charCodeAt(i).toString(16)})`
      );
    }
  }
});

test('generatePcbPrintReadyA4Pdf("REV_8_3") produces a valid 2-page A4 PDF with Rev 8.3 encoders, rear USB-C/pedals, and 22 jumpers', () => {
  const bytes = generatePcbPrintReadyA4Pdf('REV_8_3');
  assert.ok(bytes instanceof Uint8Array);
  assert.ok(bytes.length > 30_000, `Rev 8.3 PDF should contain rich vector geometry, got ${bytes.length} bytes`);

  const text = decoder.decode(bytes);
  assert.ok(text.startsWith('%PDF-1.4\n'));
  assert.ok(text.trimEnd().endsWith('%%EOF'));

  // Byte-accurate xref table verification
  const startXrefMatch = text.match(/startxref\n(\d+)\n%%EOF/);
  assert.ok(startXrefMatch);
  const xrefByteOffset = Number(startXrefMatch[1]);
  assert.equal(decoder.decode(bytes.slice(xrefByteOffset, xrefByteOffset + 5)), 'xref\n');

  const xrefSection = text.slice(xrefByteOffset);
  const entries = [...xrefSection.matchAll(/^(\d{10}) 00000 n $/gm)];
  assert.equal(entries.length, 8);
  entries.forEach((match, idx) => {
    const objNum = idx + 1;
    const byteOffset = Number(match[1]);
    const expectedPrefix = `${objNum} 0 obj\n`;
    assert.equal(decoder.decode(bytes.slice(byteOffset, byteOffset + expectedPrefix.length)), expectedPrefix);
  });

  // 2 pages A4 and pure 7-bit ASCII content streams
  assert.ok(text.includes('/Count 2'));
  assert.ok(text.includes('/MediaBox [0 0 595.276 841.89]'));
  const streamMatches = [...text.matchAll(/stream\n([\s\S]*?)\nendstream/g)];
  assert.equal(streamMatches.length, 2);
  for (const m of streamMatches) {
    for (let i = 0; i < m[1].length; i++) {
      assert.ok(m[1].charCodeAt(i) <= 0x7e);
    }
  }

  // Rev 8.3 specific content (200 x 150 mm FR-4 board centered on ISO A4!)
  const rev83MainW = Number((200 * MM_TO_PT).toFixed(3)).toString(); // 566.929
  const rev83MainH = Number((150 * MM_TO_PT).toFixed(3)).toString(); // 425.197
  assert.ok(text.includes(`${rev83MainW} ${rev83MainH} re S`), 'Rev 8.3 PDF must stroke exact 200x150mm Mainboard outline');
  assert.ok(text.includes('REV 8.3'), 'PDF must identify Rev 8.3');
  assert.ok(text.includes('USB-C'), 'Page 2 must label rear USB-C port');
  assert.ok(text.includes('EXP'), 'Page 2 must label rear Expression pedal port');
  assert.ok(text.includes('SUS'), 'Page 2 must label rear Sustain pedal port');
  for (let i = 1; i <= 22; i++) {
    assert.ok(text.includes(`JMP${i}`), `Rev 8.3 Page 2 checklist must include JMP${i}`);
  }
  for (let k = 1; k <= 8; k++) {
    assert.ok(text.includes(`K${k}`), `Rev 8.3 Page 2 map must include encoder K${k}`);
  }
  const cartouchePt = Number((1.05 * MM_TO_PT).toFixed(3)).toString(); // 2.976 pt
  const koskyPt = Number((1.1 * MM_TO_PT).toFixed(3)).toString(); // 3.118 pt
  assert.ok(streamMatches[0][1].includes(`${cartouchePt} w`), 'Page 1 photolith must draw heavy 1.05mm KOSKY cartouche');
  assert.ok(streamMatches[0][1].includes(`${koskyPt} w`), 'Page 1 photolith must draw heavy 1.10mm KOSKY letters');
  assert.ok(streamMatches[1][1].includes(`${cartouchePt} w`), 'Page 2 assembly must draw KOSKY cartouche reference');
});

