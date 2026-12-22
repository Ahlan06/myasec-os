"""A09 guest helper. Keep addresses inside the VM and close both controls on exit."""
from ipaddress import ip_address
import socket
import subprocess


def report(rows, tcp_port, udp_port):
    controls = {("tcp", "127.0.0.1", tcp_port), ("udp", "127.0.0.1", udp_port)}
    for row in rows:
        fields = row.split()
        if len(fields) < 6 or fields[0] not in ("tcp", "udp"):
            raise ValueError("Invalid ss record")
        proto = fields[0]
        address, raw = fields[4].rsplit(":", 1)
        port = int(raw)
        if not 1 <= port <= 65535:
            raise ValueError("Invalid listener port")
        if (proto, address, port) in controls:
            scope = "control"
        else:
            host = address.partition("%")[0].strip("[]")
            scope = "local" if host != "*" and ip_address(host).is_loopback else "bound"
        print("A09_SOCKET", proto, scope, port)


def main():
    with socket.socket() as tcp, socket.socket(type=socket.SOCK_DGRAM) as udp:
        tcp.bind(("127.0.0.1", 0))
        tcp.listen(1)
        udp.bind(("127.0.0.1", 0))
        # One unfiltered sample for both controls and the installed services.
        rows = subprocess.check_output(["ss", "-H", "-lntu"], text=True).splitlines()
        report(rows, tcp.getsockname()[1], udp.getsockname()[1])
    print("A09_CHECKED", len(rows))


if __name__ == "__main__":
    main()
