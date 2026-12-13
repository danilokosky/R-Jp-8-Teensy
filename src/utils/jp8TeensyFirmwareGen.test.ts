import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { JP8_FACTORY_PATCHES } from './jp8SchematicData';
import { generateTeensy41ProjectFiles } from './jp8TeensyFirmwareGen';
import { buildZipArchive, computeCrc32 } from './zipBuilder';

test('computeCrc32 matches standard IEEE 802.3 CRC-32 test vector "123456789"', () => {
  const bytes = new TextEncoder().encode('123456789');
  assert.equal(computeCrc32(bytes), 0xcbf43926);
});

test('buildZipArchive produces valid PKZIP binary with local header and EOCD', () => {
  const zip = buildZipArchive([
    { path: 'platformio.ini', content: '[env:teensy41]\n' },
    { path: '.github/workflows/build-teensy41.yml', content: 'name: CI\n' },
  ]);
  // Local file header signature: 0x04034b50 -> 'PK\x03\x04'
  assert.equal(zip[0], 0x50);
  assert.equal(zip[1], 0x4b);
  assert.equal(zip[2], 0x03);
  assert.equal(zip[3], 0x04);

  // End of Central Directory signature at length - 22: 0x06054b50 -> 'PK\x05\x06'
  const eocdOffset = zip.length - 22;
  assert.equal(zip[eocdOffset], 0x50);
  assert.equal(zip[eocdOffset + 1], 0x4b);
  assert.equal(zip[eocdOffset + 2], 0x05);
  assert.equal(zip[eocdOffset + 3], 0x06);
});

test('generateTeensy41ProjectFiles emits full PlatformIO + GitHub Actions project and compiles cleanly with g++ -Werror', () => {
  const patch = JP8_FACTORY_PATCHES[1]; // Hard-Sync Lead
  const files = generateTeensy41ProjectFiles(patch, 8, 2, true, true);

  const paths = files.map((f) => f.path);
  assert.ok(paths.includes('.github/workflows/build-teensy41.yml'));
  assert.ok(paths.includes('platformio.ini'));
  assert.ok(paths.includes('include/JP8Parameters.h'));
  assert.ok(paths.includes('include/JP8DspCore.h'));
  assert.ok(paths.includes('include/JP8ControlSurface.h'));
  assert.ok(paths.includes('include/AudioSynthJupiter8.h'));
  assert.ok(paths.includes('src/AudioSynthJupiter8.cpp'));
  assert.ok(paths.includes('src/main.cpp'));
  assert.ok(paths.includes('test/test_jp8_dsp_native.cpp'));
  assert.ok(paths.includes('HARDWARE_SCHEMATIC.md'));

  // Materialize in a temp dir and compile + execute with g++ -std=c++17 -Wall -Wextra -Werror
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jp8-dsp-verify-'));
  try {
    for (const file of files) {
      const target = path.join(tmpDir, file.path);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, file.content, 'utf8');
    }

    const outBin = path.join(tmpDir, 'test_jp8_dsp');
    execFileSync(
      'g++',
      [
        '-std=c++17',
        '-O2',
        '-Wall',
        '-Wextra',
        '-Werror',
        '-I',
        path.join(tmpDir, 'include'),
        path.join(tmpDir, 'test/test_jp8_dsp_native.cpp'),
        '-lm',
        '-o',
        outBin,
      ],
      { stdio: 'pipe' }
    );

    const runOutput = execFileSync(outBin, [], { encoding: 'utf8' });
    assert.ok(runOutput.includes('[OK] JP-8 C++17 DSP Engine'));
    assert.ok(runOutput.includes('Desktop Pro Control Surface'));

    // Verify Teensy 4.1 Pin 0 (RX1 / LPUART6_RX) IOMUXC ordering, AudioNoInterrupts, RMS Console + 22.05kHz FX
    const mainCpp = files.find((f) => f.path === 'src/main.cpp')?.content ?? '';
    const synthCpp = files.find((f) => f.path === 'src/AudioSynthJupiter8.cpp')?.content ?? '';
    const dspCoreH = files.find((f) => f.path === 'include/JP8DspCore.h')?.content ?? '';
    const pinMode0Idx = mainCpp.indexOf('pinMode(0, INPUT_PULLUP);');
    const trsBeginIdx = mainCpp.indexOf('trsMidi.begin(MIDI_CHANNEL_OMNI);');
    assert.ok(pinMode0Idx > 0 && trsBeginIdx > 0, 'pinMode(0) and trsMidi.begin must exist in src/main.cpp');
    assert.ok(
      pinMode0Idx < trsBeginIdx,
      'pinMode(0, INPUT_PULLUP) must be called BEFORE trsMidi.begin() so LPUART6_RX (ALT2) mux is not overwritten to GPIO (ALT5)'
    );
    assert.ok(mainCpp.includes('IOMUXC_SW_PAD_CTL_PAD_GPIO_AD_B0_03'));
    assert.ok(mainCpp.includes('MCP:%02X A:%02X B:%02X'));
    assert.ok(mainCpp.includes('Serial1.write(0xFE);'));
    assert.ok(mainCpp.includes('cancelAutoShowcaseIfActive()'));
    assert.ok(mainCpp.includes('telemetryDirty'));
    assert.ok(mainCpp.includes('static char statusBanner[64]'));

    assert.ok(synthCpp.includes('#include <Audio.h>'));
    assert.ok(synthCpp.includes('AudioNoInterrupts()'));
    assert.ok(!synthCpp.includes('__disable_irq()'));

    assert.ok(dspCoreH.includes('masterConsoleLimit'));
    assert.ok(!dspCoreH.includes('limDelayL_'));
    assert.ok(dspCoreH.includes('fxSubTick_ ^= 1u;'));

    const controlSurfaceH = files.find((f) => f.path === 'include/JP8ControlSurface.h')?.content ?? '';
    assert.ok(controlSurfaceH.includes('BTN_PAGE_MINUS = 0'));
    assert.ok(controlSurfaceH.includes('BTN_SW1        = 1'));
    assert.ok(controlSurfaceH.includes('BTN_SW2        = 2'));
    assert.ok(controlSurfaceH.includes('BTN_PAGE_PLUS  = 3'));
    assert.ok(controlSurfaceH.includes('contextualSwitchIndexForPortBBit'));
    assert.ok(controlSurfaceH.includes('stepPage(1)'));
    assert.ok(controlSurfaceH.includes('stepPage(-1)'));
    assert.ok(mainCpp.includes('#define JP8_ENABLE_MCP23017_PANEL 1'));
    assert.ok(!mainCpp.includes('14, 15, 16, 18, 19, 22'));
    assert.ok(mainCpp.includes('IOMUXC_SW_PAD_CTL_PAD_GPIO_AD_B1_01'));
    assert.ok(mainCpp.includes('BTN1 [PAGE -] -> TELA %u/7 [%s]'));
    assert.ok(mainCpp.includes('BTN4 [PAGE +] -> TELA %u/7 [%s]'));
    assert.ok(mainCpp.includes('triggerContextualSwitch(swIdx)'));
    assert.ok(mainCpp.includes('lastBtnDebounceMs'));

    // Verify on-disk /firmware/jp8_teensy41/ directory used by GitHub Actions CI is 100% synced
    const diskFiles = generateTeensy41ProjectFiles(JP8_FACTORY_PATCHES[0], 8, 2, true, true);
    for (const df of diskFiles) {
      if (!df.path.startsWith('.github/')) {
        const diskPath = path.join(process.cwd(), 'firmware/jp8_teensy41', df.path);
        const diskContent = fs.readFileSync(diskPath, 'utf8');
        assert.equal(diskContent, df.content, `On-disk file ${diskPath} must stay in sync with generator`);
      }
    }

    // Also compile & run the exact on-disk firmware/jp8_teensy41/test/test_jp8_dsp_native.cpp (Patch 0, matching CI)
    const diskOutBin = path.join(tmpDir, 'test_jp8_dsp_disk');
    execFileSync(
      'g++',
      [
        '-std=c++17',
        '-O2',
        '-Wall',
        '-Wextra',
        '-Werror',
        '-I',
        path.join(process.cwd(), 'firmware/jp8_teensy41/include'),
        path.join(process.cwd(), 'firmware/jp8_teensy41/test/test_jp8_dsp_native.cpp'),
        '-lm',
        '-o',
        diskOutBin,
      ],
      { stdio: 'pipe' }
    );
    const diskRunOutput = execFileSync(diskOutBin, [], { encoding: 'utf8' });
    assert.ok(diskRunOutput.includes('[OK] JP-8 C++17 DSP Engine'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
