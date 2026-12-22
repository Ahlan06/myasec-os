// What "Open" does in Toolbox: a window of this desktop, or a command in its terminal.
export const TOOLS = {
  Wireshark: ["wireshark"], TShark: ["terminal", "tshark -r example.pcap"], tcpdump: ["terminal", "tcpdump -r example.pcap"],
  KeePassXC: ["keepassxc"], ExifTool: ["exiftool"], Remmina: ["terminal", "remmina"],
  Docker: ["terminal", "docker --version"], Kubernetes: ["terminal", "kubectl --version"], Helm: ["terminal", "helm --version"],
  OpenTofu: ["terminal", "tofu --version"], Ansible: ["terminal", "ansible --version"], Git: ["terminal", "git --version"],
  "AWS CLI": ["terminal", "aws --version"], "Azure CLI": ["terminal", "az --version"], "Google Cloud": ["terminal", "gcloud --version"],
  rclone: ["terminal", "rclone --version"], s3cmd: ["terminal", "s3cmd --version"],
  Kate: ["kate"], Konsole: ["terminal"], Dolphin: ["terminal", "ls -l"], "Myasec Recovery": ["recovery"], btop: ["terminal", "btop"]
};

// Something for a window to do: a command to type, a file or a page to show.
const waiting = {}, ready = {};
export function send(id, what) { if (ready[id]) ready[id](what); else (waiting[id] ??= []).push(what); }
export function receive(id, act) {
  ready[id] = act;
  for (const what of waiting[id]?.splice(0) ?? []) act(what);
  return () => { if (ready[id] === act) delete ready[id]; };
}
