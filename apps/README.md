# Desktop applications

The [Welcome assistant](welcome/main.py) runs at first login on disk. A manually launched live preview leaves the setup preferences untouched. [User guide](../docs/welcome.en.md).

Welcome and Toolbox share a local Qt WebEngine window. Tour uses Qt Quick. Keep privileged operations separate and request authorization only for the operation selected. All first-run screens must be skippable and usable in English and French.

| V1 component | User outcome |
| --- | --- |
| Welcome | Choose Express or Custom, test a keyboard, preview themes and save profiles for Toolbox. Resume or defer setup |
| Center | Find network, display, security and system settings |
| Store | Preview download and disk costs, install profiles and retry failures |
| Update | Review signed updates and verify that a recovery point exists |
| Recovery | Inspect snapshots and restore a bootable system without reverting personal files |
| Toolbox | Find installed tools by task and open their documentation |

V2 candidates are AI, Lab and Connect. No cloud login or AI service is part of the boot path.
