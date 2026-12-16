"""Check classes actually defined in APK DEX files, rather than references.

Usage: python scripts/verify-android-apk.py path/to/app.apk
"""
from pathlib import Path
from zipfile import ZipFile
import struct
import sys

def definitions(data):
    if not data.startswith(b'dex\n'):
        raise ValueError('DEX no válido')
    def word(offset):
        return struct.unpack_from('<I', data, offset)[0]
    strings_size, strings_offset = word(0x38), word(0x3c)
    types_offset, classes_size, classes_offset = word(0x44), word(0x60), word(0x64)
    def descriptor(index):
        string_index = word(types_offset + 4 * index)
        if string_index >= strings_size:
            raise ValueError('Índice DEX no válido')
        offset = word(strings_offset + 4 * string_index)
        while data[offset] & 0x80:
            offset += 1
        offset += 1
        return data[offset:data.index(b'\0', offset)].decode('utf-8')
    return {descriptor(word(classes_offset + 32 * i)) for i in range(classes_size)}

required = {
    'es/brasa/local/KitchenActivity',
    'com/google/zxing/integration/android/IntentIntegrator',
    'com/journeyapps/barcodescanner/CaptureActivity',
    'com/journeyapps/barcodescanner/CaptureManager',
    'androidx/core/app/ActivityCompat',
    'androidx/core/content/ContextCompat',
    'androidx/fragment/app/Fragment',
    'androidx/fragment/app/FragmentActivity',
    'androidx/activity/result/contract/ActivityResultContract',
}
with ZipFile(Path(sys.argv[1])) as apk:
    found = set()
    for name in apk.namelist():
        if name.startswith('classes') and name.endswith('.dex'):
            found.update(definitions(apk.read(name)))
missing = sorted(name for name in required if f'L{name};' not in found)
if missing:
    raise SystemExit('Faltan clases del escáner en el APK:\n' + '\n'.join(missing))
print('OK: las 9 clases del escáner y sus dependencias AndroidX están definidas en el APK.')
