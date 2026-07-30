# ARIA Implementation Patterns

## First Rule of ARIA

> Don't use ARIA if you can use a native HTML element.

```html
<!-- Bad — div with ARIA role -->
<div role="button" tabindex="0" onclick="...">Click me</div>

<!-- Good — native button -->
<button onclick="...">Click me</button>
```

## Common ARIA Patterns

### Landmark Regions
```html
<header role="banner">           <!-- or just <header> -->
<nav role="navigation">          <!-- or just <nav> -->
<main role="main">               <!-- or just <main> -->
<footer role="contentinfo">      <!-- or just <footer> -->
<aside role="complementary">     <!-- or just <aside> -->
<section role="region" aria-label="Features">
```

### Interactive Components

#### Dropdown Menu
```html
<button
  aria-haspopup="true"
  aria-expanded="false"
  aria-controls="menu-id"
>
  Menu
</button>
<ul id="menu-id" role="menu" aria-label="Options">
  <li role="menuitem">Option 1</li>
  <li role="menuitem">Option 2</li>
</ul>
```

#### Modal Dialog
```html
<div
  role="dialog"
  aria-modal="true"
  aria-labelledby="dialog-title"
  aria-describedby="dialog-desc"
>
  <h2 id="dialog-title">Confirm Action</h2>
  <p id="dialog-desc">Are you sure you want to proceed?</p>
  <button>Confirm</button>
  <button>Cancel</button>
</div>
```

#### Tabs
```html
<div role="tablist" aria-label="Settings">
  <button role="tab" aria-selected="true" aria-controls="panel-1" id="tab-1">
    General
  </button>
  <button role="tab" aria-selected="false" aria-controls="panel-2" id="tab-2">
    Security
  </button>
</div>
<div role="tabpanel" id="panel-1" aria-labelledby="tab-1">
  General settings content
</div>
```

#### Accordion
```html
<h3>
  <button
    aria-expanded="false"
    aria-controls="section-1"
  >
    Section Title
  </button>
</h3>
<div id="section-1" role="region" aria-labelledby="...">
  Section content
</div>
```

### Live Regions
For dynamic content updates:
```html
<!-- Polite — waits for user to finish current task -->
<div aria-live="polite" aria-atomic="true">
  3 items in cart
</div>

<!-- Assertive — interrupts immediately (use sparingly) -->
<div aria-live="assertive" role="alert">
  Error: Invalid email address
</div>

<!-- Status — polite by default -->
<div role="status">
  Saving...
</div>
```

### Form Accessibility
```html
<div>
  <label for="email">Email *</label>
  <input
    id="email"
    type="email"
    required
    aria-required="true"
    aria-invalid="true"
    aria-describedby="email-error email-hint"
  />
  <p id="email-hint">We'll never share your email.</p>
  <p id="email-error" role="alert">Please enter a valid email.</p>
</div>
```

## State Management

| State | Attribute | Values | Usage |
|-------|-----------|--------|-------|
| Expanded | aria-expanded | true/false | Dropdowns, accordions |
| Selected | aria-selected | true/false | Tabs, list items |
| Checked | aria-checked | true/false/mixed | Checkboxes, toggles |
| Disabled | aria-disabled | true | Disabled controls |
| Hidden | aria-hidden | true | Decorative elements |
| Current | aria-current | page/step/true | Navigation, wizards |
| Busy | aria-busy | true/false | Loading states |

## Common Mistakes

- Using `aria-label` when visible text exists (use `aria-labelledby`)
- Setting `aria-hidden="true"` on focusable elements
- Forgetting to update `aria-expanded` on toggle
- Using `role="button"` on a `<div>` instead of using `<button>`
- Not providing accessible names for icon-only buttons
- Overusing `aria-live` (causes screen reader noise)
