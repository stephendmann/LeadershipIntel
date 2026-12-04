/**
 * THEME_PAGE_LAYOUTS must be built at module scope from a literal import
 * (issue #155).
 *
 * When page layouts were created inside useLayoutByTheme from a template-literal
 * import, next/dynamic could not preload them. The first server render in a
 * fresh process emitted the LayoutLoading placeholder instead of the article,
 * and the browser's first render was always the placeholder, so React threw
 * hydration errors #418/#423 whenever the server had sent the full page.
 *
 * Like themeBaseLayouts.test.js, these assert the source text: the property
 * that matters (a literal, statically analysable import registered at module
 * load) is a property of the source. The behavioural check is a production
 * build: request an article first after `next start` and confirm the HTML
 * contains id="article-wrapper".
 */
const fs = require('fs')
const path = require('path')

const ROOT = path.join(__dirname, '..', '..')
const THEME_SOURCE = fs.readFileSync(path.join(ROOT, 'themes', 'theme.js'), 'utf8')

function listedLayoutNames() {
  const block = THEME_SOURCE.match(/const PAGE_LAYOUT_NAMES = \[([\s\S]*?)\]/)
  if (!block) return []
  return [...block[1].matchAll(/'([A-Za-z0-9]+)'/g)].map(m => m[1])
}

/** Every layoutName='...' passed to DynamicLayout under pages/. */
function layoutNamesUsedByPages() {
  const names = new Set()
  const walk = dir => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) {
        const src = fs.readFileSync(full, 'utf8')
        for (const m of src.matchAll(/layoutName=['"]([A-Za-z0-9]+)['"]/g)) {
          names.add(m[1])
        }
      }
    }
  }
  walk(path.join(ROOT, 'pages'))
  return [...names].sort()
}

describe('THEME_PAGE_LAYOUTS', () => {
  it('loads page layouts with a literal import of the configured theme', () => {
    const factory = THEME_SOURCE.match(/const nextPageLayout = [\s\S]*?\n\n/)
    expect(factory).not.toBeNull()
    expect(factory[0]).toMatch(/import\('@\/themes\/next'\)/)
    // A template literal here is the bug this map exists to prevent.
    expect(factory[0]).not.toMatch(/import\(`/)
  })

  it('is built at module scope, not inside a hook', () => {
    expect(THEME_SOURCE).toMatch(/^const THEME_PAGE_LAYOUTS = \{/m)
    expect(THEME_SOURCE).toMatch(/THEME_PAGE_LAYOUTS\[themeQuery\]\?\.\[layoutName\]/)
  })

  it('covers every layout name a page passes to DynamicLayout', () => {
    const missing = layoutNamesUsedByPages().filter(
      name => !listedLayoutNames().includes(name)
    )
    expect(missing).toEqual([])
  })
})
