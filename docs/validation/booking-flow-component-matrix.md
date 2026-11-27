# Booking Flow Component Matrix

- Status: Active
- Owner: Maintainers
- Last verified: 2026-11-27
- Validation path: local stdio MCP server (`node dist/index.js`) with `STORYBOOK_BASE_URL=https://react.carbondesignsystem.com` (IBM Carbon Design System public Storybook)
- Tools used: `recommend_component`

## Matrix

| Booking-flow need             | Candidate component      | Candidate story                   | Confidence     | Note                                                             |
| ----------------------------- | ------------------------ | --------------------------------- | -------------- | ---------------------------------------------------------------- |
| Primary CTA / continue action | Components/Button        | components-button--danger         | possible_match | Partial match; choose the primary variant during implementation  |
| Back / secondary action       | Components/PageHeader    | components-pageheader--compact    | possible_match | Weak fit; step navigation likely needs composition               |
| Date picker for travel dates  | Components/DatePicker    | components-datepicker--default    | strong_match   | Direct component match; Fluid range variant also surfaced        |
| Passenger count selector      | Components/NumberInput   | components-numberinput--default   | possible_match | Likely requires composition for full passenger selector UX       |
| Alert or validation message   | Components/ErrorBoundary | components-errorboundary--default | possible_match | Partial match; notification components may fit better via search |
| Summary card / review section | Preview/preview\_\_Card  | preview-preview-card--clickable   | possible_match | Structural base; full review section is composition              |
| Modal or drawer confirmation  | Components/ComposedModal | components-composedmodal--default | possible_match | Modal pattern surfaced; drawer flow needs composition            |

## Retirement Criteria

- Archive this artifact if booking-flow recommendations are replaced by a more comprehensive benchmark suite.
