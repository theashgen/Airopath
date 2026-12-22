## Android installs

When the user asks to install or update AiroPath on an Android device, handle the full install and launch without asking them to tap through the routine installer prompt.

1. Install the requested APK with `adb -s <serial> install -r <apk>` to preserve app data.
2. While the install is pending, check the same device for an installer prompt. If it identifies AiroPath and offers **Continue installation** with no risk warning, tap it using the bound device session. Leave security settings and unrelated prompts alone.
3. Confirm that installation succeeded. Open `com.ashwinsathiya.samfront` with the bound device command, verify that an AiroPath screen is visible, and leave the app open.
