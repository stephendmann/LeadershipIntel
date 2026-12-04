import BLOG from '@/blog.config'
import { mapImgUrl } from '@/lib/db/notion/mapImage'

const SIGNED =
  'https://file.notion.com/f/f/427487c8-7fd8-81dc-a5ee-00034e84d0b0/89da7f2e-0215-4515-8cc8-204d6646257f/image.png?table=block&id=3ab487c8-7fd8-80df-b976-e74078232d32&expirationTimestamp=1788177600000&signature=abc'
const BLOCK = { id: '3ab487c8-7fd8-80df-b976-e74078232d32', type: 'image' }

describe('mapImgUrl with signed file.notion.com links', () => {
  it('defaults the image proxy host to app.notion.com', () => {
    expect(BLOG.NOTION_HOST).toBe('https://app.notion.com')
  })

  it('routes a signed file.notion.com link through the NOTION_HOST /image/ proxy', () => {
    const url = mapImgUrl(SIGNED, BLOCK, 'block', false)
    expect(url.startsWith(`${BLOG.NOTION_HOST}/image/`)).toBe(true)
    expect(url).toContain(
      encodeURIComponent('attachment:89da7f2e-0215-4515-8cc8-204d6646257f:image.png')
    )
    expect(url).toContain(`table=block&id=${BLOCK.id}`)
    // no expiring signature or direct CDN host left in the output
    expect(url).not.toContain('file.notion.com')
    expect(url).not.toContain('expirationTimestamp')
    expect(url).not.toContain('signature=')
  })

  it('does not wrap an existing proxy link a second time', () => {
    const once = mapImgUrl(SIGNED, BLOCK, 'block', false)
    const twice = mapImgUrl(once, BLOCK, 'block', false)
    expect(twice.split('/image/').length).toBe(2)
  })

  it('leaves external images (e.g. Unsplash) on their own host', () => {
    const url = mapImgUrl(
      'https://images.unsplash.com/photo-1?ixlib=rb-4.0.3',
      BLOCK,
      'block',
      false
    )
    expect(url.startsWith('https://images.unsplash.com/')).toBe(true)
  })
})
