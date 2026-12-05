import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_NATIVE_ANDROID_CONFIG,
  generateGithubActionsAndroidWorkflowYaml,
  generateNativeAndroidProjectFiles,
} from './jp8NativeAndroidGen';

test('generateGithubActionsAndroidWorkflowYaml uses preinstalled sdkmanager (no broken setup-android@v3), JDK 17, Gradle 8.7, unit tests, and APK artifact upload', () => {
  const yaml = generateGithubActionsAndroidWorkflowYaml();
  assert.ok(yaml.includes('actions/setup-java@v4'));
  assert.ok(!yaml.includes('android-actions/setup-android'), 'Must not use broken setup-android@v3 that calls obsolete sdkmanager tools');
  assert.ok(yaml.includes('cmdline-tools/latest/bin/sdkmanager'));
  assert.ok(yaml.includes('"platforms;android-34"'));
  assert.ok(yaml.includes('"build-tools;34.0.0"'));
  assert.ok(yaml.includes('gradle/actions/setup-gradle@v4'));
  assert.ok(yaml.includes('gradle testDebugUnitTest'));
  assert.ok(yaml.includes('gradle assembleDebug assembleRelease'));
  assert.ok(yaml.includes('actions/upload-artifact@v4'));
  assert.ok(yaml.includes('JP8-Teensy41-Workstation-Native-Android-debug.apk'));
});

test('generateNativeAndroidProjectFiles produces a 100% Native Kotlin + Jetpack Compose project with zero WebView usage', () => {
  const files = generateNativeAndroidProjectFiles();
  assert.ok(files.length >= 15);

  const byPath = new Map(files.map((f) => [f.path, f.content]));

  // Verify GitHub Actions workflow is present
  assert.ok(byPath.has('.github/workflows/build-android-apk.yml'));

  // Verify AndroidManifest has USB Host + AudioRecord + USB_DEVICE_ATTACHED intent filter
  const manifest = byPath.get('android/jp8_usb_workstation/app/src/main/AndroidManifest.xml')!;
  assert.ok(manifest.includes('android.hardware.usb.host'));
  assert.ok(manifest.includes('android.permission.RECORD_AUDIO'));
  assert.ok(manifest.includes('android.hardware.usb.action.USB_DEVICE_ATTACHED'));
  assert.ok(!manifest.includes('android.permission.INTERNET'), 'Native USB app does not depend on web/internet');

  // Verify USB device filter has PJRC Teensy 4.1 VID 5824 (0x16C0) and PID 1162 (0x048A)
  const usbFilter = byPath.get('android/jp8_usb_workstation/app/src/main/res/xml/usb_device_filter.xml')!;
  assert.ok(usbFilter.includes(`vendor-id="${DEFAULT_NATIVE_ANDROID_CONFIG.teensyVendorIdDec}"`));
  assert.ok(usbFilter.includes(`product-id="${DEFAULT_NATIVE_ANDROID_CONFIG.teensyProductIdAudioMidiDec}"`));

  // Verify native Kotlin files use Jetpack Compose Canvas, AudioRecord, and MidiManager, and NEVER WebView
  const pkgPath = DEFAULT_NATIVE_ANDROID_CONFIG.applicationId.replace(/\./g, '/');
  const canvasKt = byPath.get(`android/jp8_usb_workstation/app/src/main/java/${pkgPath}/Ili9341NativeCanvas.kt`)!;
  const audioKt = byPath.get(`android/jp8_usb_workstation/app/src/main/java/${pkgPath}/Jp8UsbAudioMonitorEngine.kt`)!;
  const midiKt = byPath.get(`android/jp8_usb_workstation/app/src/main/java/${pkgPath}/Jp8UsbMidiRouterEngine.kt`)!;
  const mainKt = byPath.get(`android/jp8_usb_workstation/app/src/main/java/${pkgPath}/MainActivity.kt`)!;

  assert.ok(canvasKt.includes('androidx.compose.foundation.Canvas'));
  assert.ok(audioKt.includes('android.media.AudioRecord'));
  assert.ok(audioKt.includes('AudioDeviceInfo.TYPE_USB_DEVICE'));
  assert.ok(
    audioKt.includes('AudioDeviceInfo.TYPE_BUILTIN_SPEAKER'),
    'Must explicitly route AudioTrack to phone built-in speaker so Android OTG does not route audio back into Teensy USB sink'
  );
  assert.ok(
    audioKt.includes('findPhoneSpeakerOrHeadphoneOutput'),
    'Must include explicit phone speaker/headphone selector that excludes TYPE_USB_DEVICE'
  );
  assert.ok(
    audioKt.includes('AudioMonitorMode'),
    'Must support Hybrid Auto (USB PCM + 8-Voice Native Kotlin Synth) mode'
  );
  assert.ok(midiKt.includes('android.media.midi.MidiManager'));
  assert.ok(midiKt.includes('sysexAccumulator'), 'Must reassemble fragmented USB MIDI SysEx packets');
  assert.ok(!mainKt.includes('android.webkit.WebView'));
  assert.ok(!canvasKt.includes('android.webkit.WebView'));
});
