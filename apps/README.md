# Desktop applications

The [Welcome assistant](welcome/Main.qml) runs at first login on disk. A manually launched live preview leaves the setup preferences untouched. [User guide](../docs/welcome.md).

Use Qt 6 and QML for the user interface. Keep privileged operations separate and request authorization only for the operation selected. All first-run screens must be skippable and usable in English and French.

| V1 component | User outcome |
| --- | --- |
| Welcome | Confirm language and hardware, resume deferred profiles or skip setup |
| Center | Find network, display, security and system settings |
| Store | Preview download and disk costs, install profiles and retry failures |
| Update | Review signed updates and verify that a recovery point exists |
| Recovery | Inspect snapshots and restore a bootable system without reverting personal files |
| Toolbox | Find installed tools by task and open their documentation |

V2 candidates are AI, Lab and Connect. No cloud login or AI service is part of the boot path.
