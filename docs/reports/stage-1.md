# Stage 1 report: analysis, architecture and planning

Date: 28 December 2026. Status: complete, waiting for approval.

## What was built

Documents only. No feature code was written.

| File | Content |
| --- | --- |
| `docs/PRD.md`, `docs/BLUEPRINT.md` | The two PDFs as Markdown |
| `docs/ARCHITECTURE.md` | Pages, journeys, feature map, permissions, components, database, diagrams |
| `docs/API_CONTRACT.md` | 38 operations with validation, example responses and errors |
| `docs/DECISIONS.md` | 68 decisions with reasons |
| `docs/ROADMAP.md` | Tasks for stages 2 to 7, 12 extra tests, targets and risks |
| `docs/learn/stage-1.md` | Learning note |

## Folder check

New build. `frontend/` and `backend/` were empty. The versions of the tools are in ARCHITECTURE section 1.

## Checks run

A temporary script compared the documents with the PRD. It is not part of the project.

| Check | Result |
| --- | --- |
| 18 pages, 10 features, 9 tables, 8 rules and 12 test cases are mapped | Pass |
| 38 operations on 30 addresses, each with access, request, example and errors | Pass |
| Permission table: 38 rows, no empty cell, agrees with the PRD's access column | Pass |
| All 40 JSON examples are valid, and their costs, totals and profits add up | Pass |
| The database design runs in SQLite 3.51.2, and its columns match the PRD plus `menu_theme` | Pass |
| The database refuses bad data: 9 attempts, such as a duplicate email or an impossible date | Pass |
| Portions left ignores rejected and cancelled orders | Pass |
| A second writer is refused while an order is being saved | Pass |
| Biryani example: Rs 265 cost, Rs 135 profit, 33.75% margin, Rs 450 suggested | Pass |
| 6 Mermaid diagrams can be read by Mermaid | Pass |
| PDF to Markdown: no words lost | Pass, apart from page footers, the contents page and repeated table headers, which were left out on purpose |
| Linter, tests and production build | Not applicable. They do not exist yet |

## Completion criteria

- [x] All 18 pages, 10 features, 9 tables, 8 rules and 12 test cases are mapped
- [x] Every PRD API has a contract entry with an example response and its errors
- [x] The permission table has no empty cells
- [x] Every decision has a reason, and no feature code was written

## Known problems

1. `Home Kitchen Manager Blueprint.pdf` in the project folder is damaged: all 23 pages are blank. The good copy is in Downloads. Git ignores the damaged file, and it was not deleted.
2. Node prints an "experimental" warning for its built-in SQLite. See D2 for the way out.
3. The diagrams were checked for correct syntax, but not looked at as pictures.

## Please confirm

These decisions change what people see. They are easy to change now and harder later.

- **D26:** the public menu shows seven days from today, because a Monday to Sunday page would be empty on Sundays.
- **D46:** the Orders page opens on today and later, not only today.
- **D35:** a menu dish with orders cannot be removed, only limited.

## Notes for Stage 2

- Use `frontend/` and `backend/` wherever the blueprint says `client/` and `server/`.
- `PriceBar` needs three modes: four parts, two parts (D25) and loss.
- Check the package versions again before installing.
