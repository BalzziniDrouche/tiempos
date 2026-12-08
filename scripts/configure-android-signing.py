#!/usr/bin/env python3
"""Configure the generated Capacitor Android Gradle project for release signing."""
from pathlib import Path
import re
import sys

gradle = Path("android/app/build.gradle")
if not gradle.exists():
    sys.exit("Android Gradle file not found: " + str(gradle))

source = gradle.read_text(encoding="utf-8")
release_version = __import__("os").environ.get("RELEASE_VERSION", "")
version_code = __import__("os").environ.get("ANDROID_VERSION_CODE", "")
if not re.fullmatch(r"\\d+\\.\\d+\\.\\d+", release_version):
    sys.exit("RELEASE_VERSION must use the format X.Y.Z.")
if not version_code.isdigit() or int(version_code) < 1:
    sys.exit("ANDROID_VERSION_CODE must be a positive integer.")
required = [
    "ANDROID_KEYSTORE_PATH",
    "ANDROID_KEYSTORE_PASSWORD",
    "ANDROID_KEY_ALIAS",
    "ANDROID_KEY_PASSWORD",
]
if any(token in source for token in required):
    print("Release signing configuration already present.")
    sys.exit(0)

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
print("Configured release signing in android/app/build.gradle.")
