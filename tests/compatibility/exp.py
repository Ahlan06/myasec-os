import base64, gzip, os, re, subprocess, sys, tempfile, time
from pathlib import Path
import machines
from machines import machine, manage, QEMU
kind, folder = sys.argv[1], Path(sys.argv[2])
Path("out").mkdir(exist_ok=True)
iso = next(folder.glob("*.iso"))
QEMU["small"] = dict(QEMU["q35-virtio-minimum"], display=["-device", "virtio-vga,xres=1024,yres=768"])
QEMU["wide"] = QEMU["q35-virtio-minimum"]
HEAD = r'''
export LC_ALL=C.UTF-8 XDG_RUNTIME_DIR=/run/user/1000 DBUS_SESSION_BUS_ADDRESS=unix:path=/run/user/1000/bus
for i in {1..150}; do busctl --user status org.kde.plasmashell >/dev/null 2>&1 && break; sleep 2; done
export $(systemctl --user show-environment | grep -E '^(WAYLAND_DISPLAY|XDG_CURRENT_DESKTOP|KDE_SESSION_VERSION|KDE_FULL_SESSION|XDG_CONFIG_DIRS)=')
js() { busctl --user call org.kde.plasmashell /PlasmaShell org.kde.PlasmaShell evaluateScript s "$1" 2>&1 | cut -c1-900; }
tick() { cat /proc/$(pgrep -x kwin_wayland)/stat /proc/$(pgrep -x plasmashell)/stat | awk '{print $14+$15}' | paste -sd' '; }
use() { read a b < <(tick); sleep 10; read c d < <(tick); echo "USE $1 kwin $(((c-a)/10))% shell $(((d-b)/10))%"; }
'''
PROBES = {
 "size": HEAD + r'''
sleep 45; cat /sys/class/drm/card*-*/modes | head -n1; use start
kscreen-doctor -o 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | grep -E 'Output|Modes' | cut -c1-300
''',
 "vbox": HEAD + r'''
sleep 45; use start
o=$(kscreen-doctor -o 2>&1 | sed 's/\x1b\[[0-9;]*m//g' | awk '/Output/ {print $3; exit}'); echo "OUT $o"
for m in 1280x800 1280x1024 1024x768; do kscreen-doctor output.$o.mode.$m@60 2>&1 | tail -1 | cut -c1-100; sleep 6; use "$m"; done
''',
 "parts": HEAD + r'''
sleep 45; use start
js 'var r="";panels().forEach(function(p){r+=p.id+":"+p.location+" ";p.widgets().forEach(function(w){r+=w.id+"="+w.type+" "})});desktops().forEach(function(d){r+=" desktop "+d.wallpaperPlugin;d.widgets().forEach(function(w){r+=w.id+"="+w.type+" "})});print(r)'
ids=$(js 'var r=[];panels().forEach(function(p){p.widgets().forEach(function(w){r.push(p.id+"/"+w.id+"/"+w.type)})});print(r.join(","))' | sed 's/^s "//;s/\\n//;s/"$//' | tr ',' ' ')
for e in $ids; do IFS=/ read p w t <<< "$e"; js "panels().forEach(function(p){p.widgets().forEach(function(w){if(w.id==$w)w.remove()})})" >/dev/null; sleep 4; use "without-$t"; done
js 'panels().forEach(function(p){p.remove()})' >/dev/null; sleep 4; use no-panels
js 'desktops().forEach(function(d){d.widgets().forEach(function(w){w.remove()})})' >/dev/null; sleep 4; use no-desktop-widgets
'''}
name = {"size-small": "small", "size-wide": "wide", "vbox": "virtualbox-vboxsvga-sata", "parts": "virtualbox-vboxsvga-sata"}.get(kind, "virtualbox-vmsvga-sata")
real = machines.manage
if kind == "noserial":
    def filtered(*a):
        a = list(a)
        if a[0] == "modifyvm" and "--uart1" in a:
            a = a[:a.index("--uart1")] + ["--uart1", "off"]
        return real(*a)
    machines.manage = filtered
with tempfile.TemporaryDirectory() as tmp:
    vm = machine(Path(tmp), iso, name)
    if kind == "noserial":
        vm.connect = lambda: None
    vm.start(); t0 = time.monotonic()
    try:
        if kind == "noserial":
            time.sleep(100); vm.picture(Path("out/a.png"))
            real("controlvm", vm.name, "acpipowerbutton"); start = time.monotonic()
            for i in range(120):
                if not vm.running(): break
                if i == 4: vm.picture(Path("out/b.png"))
                time.sleep(2)
            print("SHUT noserial", round(time.monotonic() - start, 1), "running", vm.running())
        else:
            vm.wait("| Live console", 420); time.sleep(2)
            if kind in ("exec", "bash"):
                time.sleep(30)
                off = "systemctl --no-ask-password poweroff || busctl --user call org.kde.Shutdown /Shutdown org.kde.Shutdown logoutAndShutdown"
                vm.send((off + "; exec sleep 600\n") if kind == "exec" else off + "\n")
                start = time.monotonic(); ok = vm.finish()
                print("SHUT", kind, round(time.monotonic() - start, 1), ok, vm.silences)
            else:
                p = base64.b64encode(gzip.compress((PROBES[kind.split("-")[0]] + "\nprintf 'SEEN:%s\\n' done\n").encode())).decode(); assert len(p) < 3900
                vm.send(f"echo {p} | base64 -d | gzip -d | bash\n")
                try: vm.wait("SEEN:done", 700)
                except TimeoutError: print("TIMEOUT")
                x = re.sub(r"\x1b\[[0-9;?]*[A-Za-z]|\x1b\][^\x07\x1b]*(\x07|\x1b.)", "", vm.log.decode(errors="replace").replace("\r", ""))
                print("OUTBEGIN", x[x.rindex("| gzip -d | bash"):][:6000], "OUTEND", sep="\n")
    finally:
        vm.stop()
