# Booking Flow Component Matrix

- Status: Active
- Owner: Maintainers
- Last verified: 2026-05-25
- Validation path: local stdio MCP server (`node dist/index.js`) with `STORYBOOK_BASE_URL=https://storybook.example.com`
- Tools used: `recommend_component`, `get_component_docs`
- Note: host, component, and story identifiers are anonymized examples from a real validation run against a production design-system Storybook.

## Matrix

| Booking-flow need             | Candidate component                   | Candidate story                                                       | Confidence     | Note                                                       |
| ----------------------------- | ------------------------------------- | --------------------------------------------------------------------- | -------------- | ---------------------------------------------------------- |
| Primary CTA / continue action | components/Button/Examples            | components-button-examples--primary                                   | strong_match   | Direct primary action fit                                  |
| Back / secondary action       | components/Forward-Back Button/Styles | components-forward-back-button-styles--type                           | strong_match   | Good step-navigation fit                                   |
| Date picker for travel dates  | components/Date Picker/Examples       | components-date-picker-examples--range-mode-with-two-calendars        | strong_match   | Covers travel-date range flow                              |
| Passenger count selector      | components/Increment Stepper          | components-increment-stepper--default                                 | possible_match | Likely requires composition for full passenger selector UX |
| Alert or validation message   | components/Contextual Alert/Examples  | components-contextual-alert-examples--error-alert-with-primary-button | strong_match   | Suitable for validation feedback                           |
| Summary card / review section | components/Card/Examples              | components-card-examples--full-background-card                        | possible_match | Structural base; full review section is composition        |
| Modal or drawer confirmation  | components/Side Drawer Modal          | components-side-drawer-modal--default                                 | strong_match   | Direct drawer/modal pattern                                |

## Retirement Criteria

- Archive this artifact if booking-flow recommendations are replaced by a more comprehensive benchmark suite.
