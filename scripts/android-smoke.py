"""Exercise the installed APK through Android's accessibility hierarchy."""
import re
import subprocess
import time
from xml.etree import ElementTree


def adb(*args):
    return subprocess.check_output(["adb", *args], text=True, timeout=25)


def locate(label, index=0):
    deadline = time.monotonic() + 45
    while time.monotonic() < deadline:
        adb("shell", "uiautomator", "dump", "/sdcard/gharbolo-window.xml")
        raw = adb("shell", "cat", "/sdcard/gharbolo-window.xml")
        root = ElementTree.fromstring(raw.strip())
        nodes = [node for node in root.iter("node")
                 if label in (node.get("text"), node.get("content-desc"), node.get("hint"),
                              node.get("class"), node.get("resource-id"))]
        if len(nodes) > index:
            return nodes[index]
        time.sleep(0.4)
    visible = [n.get("text") or n.get("content-desc") for n in root.iter("node")]
    raise RuntimeError(f"Missing {label!r}. Visible labels: {list(filter(None, visible))}")


def tap(label, index=0):
    bounds = locate(label, index).get("bounds")
    left, top, right, bottom = map(int, re.findall(r"\d+", bounds))
    adb("shell", "input", "tap", str((left + right) // 2), str((top + bottom) // 2))


adb("install", "-r", "android/app/build/outputs/apk/debug/app-debug.apk")
adb("shell", "wm", "size", "720x1440")
adb("shell", "wm", "density", "280")
adb("shell", "am", "start", "-W", "-n", "in.gharbolo.app/.MainActivity")
locate("Conversation")
tap("Settings and helpers")
locate("AI connections")
tap("Add API key")
locate("Claude chat")
locate("Claude model")
tap("android:id/button1")
locate("Enter the API key and model.")
adb("shell", "input", "keyevent", "4")
# Back may first dismiss the IME. Close the dialog explicitly if still visible.
def close_editor():
    adb("shell", "uiautomator", "dump", "/sdcard/gharbolo-window.xml")
    window = adb("shell", "cat", "/sdcard/gharbolo-window.xml")
    if "android:id/button2" in window:
        cancel = ElementTree.fromstring(window.strip()).find(".//node[@resource-id='android:id/button2']")
        x1,y1,x2,y2 = map(int, re.findall(r"\d+", cancel.get("bounds")))
        adb("shell", "input", "tap", str((x1+x2)//2), str((y1+y2)//2))


close_editor()
tap("Add API key", 1)
locate("ElevenLabs voice")
locate("Agent ID")
tap("android:id/button1")
locate("Enter the API key and agent ID.")
close_editor()
tap("Studio")
locate("Make a draft")
locate("Templates")
tap("Tasks")
tap("android.widget.EditText")
adb("shell", "input", "text", "Order%smilk")
adb("shell", "input", "keyevent", "66")
locate("Order milk")
locate("Complete task")
adb("shell", "am", "force-stop", "in.gharbolo.app")
adb("shell", "am", "start", "-W", "-n", "in.gharbolo.app/.MainActivity")
tap("Tasks")
locate("Order milk")
print("Android launch, native provider forms, studio and task persistence verified.")
