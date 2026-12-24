# Requirements draft (working file for step 2)

Scope confirmed by the user on 2026-12-24: audit and fixes. Everything else here is proposed.

| ID | Requirement | Priority |
|---|---|---|
| FR-1 | An automated UI check renders every sandbox preset of every widget at 320, 480 and 768 px in both themes and reports clipped text, overlapping labels, excess height, excess tab stops and axe A/AA violations | must |
| FR-2 | One findings register covers all 15 widgets and the shared states (loading, empty, error, drill-down menu, tooltip); each finding has a severity, evidence and a status | must |
| FR-3 | Values and labels stay readable from 320 px: a value is never cut, a long label ends in an ellipsis with the full text reachable, labels never overlap | must |
| FR-4 | A widget with many items opens at a bounded height, says how many items are hidden, and shows them on request | must |
| FR-5 | Every action works from the keyboard and every result of an action is announced to assistive technology | must |
| FR-6 | Text meets WCAG 2.2 AA contrast on every surface it sits on, including tiles inside a dashboard | must |
| FR-7 | One chart takes a small, fixed number of tab stops however many items it has | should |
| FR-8 | Numbers and dates use one locale rule across widgets | should |
| FR-9 | The widgets are audited by hand in real hosts, with a screen reader and with touch, and the results enter the register | must |
| FR-10 | Every critical and major finding in the register is fixed, or declined by the owner with a reason | must |
| FR-11 | The rules the fixes follow are written down, and the manual checklist matches the 15 widgets | should |
| NFR-1 | Every payload valid today stays valid and means the same | must |
| NFR-2 | Copy CSV and Copy PNG lose no data because of collapsed items (CSV exports every row; PNG exports what is shown) | must |
| NFR-3 | The CI check adds at most 5 minutes | should |
| NFR-4 | Palette, typography and overall look stay as they are, except where a contrast or legibility finding requires a change | must |
