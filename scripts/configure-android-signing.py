#!/usr/bin/env python3
"""Configure versioning and release signing in the generated Capacitor Android project."""
from pathlib import Path
import os
import re
import sys

gradle = Path("android/app/build.gradle")
if not gradle.exists():
    sys.exit("Android Gradle file not found: " + str(gradle))

source = gradle.read_text(encoding="utf-8")
release_version = os.environ.get("RELEASE_VERSION", "")
version_code = os.environ.get("ANDROID_VERSION_CODE", "")
if not re.fullmatch(r"\d+\.\d+\.\d+", release_version):
    sys.exit("RELEASE_VERSION must use the format X.Y.Z.")
if not version_code.isdigit() or int(version_code) < 1:
    sys.exit("ANDROID_VERSION_CODE must be a positive integer.")

default_config = re.search(r"(defaultConfig\s*\{)([\s\S]*?)(\n\s*\})", source)
if not default_config:
    sys.exit("Could not locate defaultConfig in android/app/build.gradle.")
config_body = default_config.group(2)
config_body, code_count = re.subn(r"versionCode\s+\d+", "versionCode " + version_code, config_body, count=1)
config_body, name_count = re.subn(r"versionName\s+['\"][^'\"]*['\"]", 'versionName "' + release_version + '"', config_body, count=1)
if code_count != 1 or name_count != 1:
    sys.exit("Could not update defaultConfig versionCode/versionName.")
source = source[:default_config.start(2)] + config_body + source[default_config.end(2):]

required = [
    "ANDROID_KEYSTORE_PATH",
    "ANDROID_KEYSTORE_PASSWORD",
    "ANDROID_KEY_ALIAS",
    "ANDROID_KEY_PASSWORD",
]
present = [token in source for token in required]
if all(present):
    print("Release signing configuration already present.")
    gradle.write_text(source, encoding="utf-8")
    sys.exit(0)
if any(present):
    sys.exit("Partial release signing configuration found. Refusing to produce an ambiguously signed APK.")

android_match = re.search(r"\bandroid\s*\{", source)
if not android_match:
    sys.exit("Could not locate the Android Gradle configuration block.")

signing = """
    signingConfigs {
        release {
            storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))
            storePassword System.getenv("ANDROID_KEYSTORE_PASSWORD")
            keyAlias System.getenv("ANDROID_KEY_ALIAS")
            keyPassword System.getenv("ANDROID_KEY_PASSWORD")
        }
    }

"""
source = source[:android_match.end()] + "\n" + signing + source[android_match.end():]

release_match = re.search(r"(buildTypes\s*\{\s*release\s*\{)", source)
if not release_match:
    sys.exit("Could not locate buildTypes.release in android/app/build.gradle.")

source = source[:release_match.end()] + "\n            signingConfig signingConfigs.release" + source[release_match.end():]
gradle.write_text(source, encoding="utf-8")
print("Configured Android version " + release_version + " (" + version_code + ") and release signing.")
