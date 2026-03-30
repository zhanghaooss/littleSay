import * as https from 'https'
import * as zlib from 'zlib'
import * as cheerio from 'cheerio'
import type { ISourceAdapter } from '../base/ISourceAdapter'
import type { SearchBookItem } from '@shared/search'
import type { BookDetail } from '@shared/book'
import type { ChapterItem, ChapterContent } from '@shared/chapter'
import { ScraperError } from '../base/ISourceAdapter'

const BASE_URL = 'https://www.xinbiquge.com'
const TIMEOUT_MS = 25000

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

/** 从 URL 路径中提取 bookId，格式: "catCode~bookCode"（用 ~ 代替 / 避免破坏 URL 路由） */
function pathToBookId(href: string): string {
  return href.replace(/^\//, '').replace(/\.html$/, '').replace(/\//g, '~')
}

/** 将存储用的 bookId（~ 分隔）还原为 URL 路径（/ 分隔） */
function bookIdToPath(bookId: string): string {
  return bookId.replace(/~/g, '/')
}

/** 从 URL 路径中提取 chapterId（去掉分页后缀） */
function pathToChapterId(href: string): string {
  const parts = href.replace(/\.html$/, '').split('/')
  const raw = parts[parts.length - 1] ?? ''
  return raw.replace(/_\d+$/, '')
}

/** 清理正文：去除广告文本和多余空白 */
function cleanContent(raw: string): string {
  return raw
    .replace(/天才一秒记住本站地址.*?。/g, '')
    .replace(/请收藏本站.*?更新！/g, '')
    .replace(/最新网址.*?\n/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

export class XinbiqugeAdapter implements ISourceAdapter {
  readonly sourceId = 'xinbiquge'
  readonly sourceName = '新笔趣阁'

  /** 每个实例独立的 cookie jar，避免跨请求累积 ss_search_delay 等限流 cookie */
  private readonly cookieJar: Map<string, string> = new Map()

  private serializeCookies(): string {
    return [...this.cookieJar.entries()].map(([k, v]) => `${k}=${v}`).join('; ')
  }

  private parseCookies(setCookieHeaders: string | string[] | undefined): void {
    if (!setCookieHeaders) return
    const headers = Array.isArray(setCookieHeaders) ? setCookieHeaders : [setCookieHeaders]
    for (const header of headers) {
      const [kv] = header.split(';')
      const eqIdx = (kv ?? '').indexOf('=')
      if (eqIdx === -1) continue
      const k = kv!.slice(0, eqIdx).trim()
      const v = kv!.slice(eqIdx + 1).trim()
      // Skip ss_search_delay — it's an anti-bot throttle cookie; re-sending it
      // causes subsequent search responses to return empty results.
      if (k && k !== 'ss_search_delay') this.cookieJar.set(k, v)
    }
  }

  private request(
    method: 'GET' | 'POST',
    path: string,
    body?: string,
  ): Promise<string> {
    return new Promise((resolve, reject) => {
      const url = new URL(path.startsWith('http') ? path : BASE_URL + path)
      const postData = body ?? ''
      const cookieStr = this.serializeCookies()

      const headers: Record<string, string | number> = {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Encoding': 'gzip, deflate',
        'Accept-Language': 'zh-CN,zh;q=0.9',
        'Referer': BASE_URL + '/',
      }
      if (cookieStr) headers['Cookie'] = cookieStr
      if (method === 'POST') {
        headers['Content-Type'] = 'application/x-www-form-urlencoded'
        headers['Content-Length'] = Buffer.byteLength(postData)
        headers['Origin'] = BASE_URL
      }

      const opts: https.RequestOptions = {
        hostname: url.hostname,
        path: url.pathname + url.search,
        method,
        headers,
      }

      const req = https.request(opts, res => {
        this.parseCookies(res.headers['set-cookie'])
        const statusCode = res.statusCode ?? 0
        if (statusCode >= 400) {
          res.resume()
          reject(new Error(`HTTP ${statusCode}`))
          return
        }

        const encoding = res.headers['content-encoding']
        const chunks: Buffer[] = []
        const stream =
          encoding === 'gzip'
            ? res.pipe(zlib.createGunzip())
            : encoding === 'deflate'
              ? res.pipe(zlib.createInflate())
              : res

        stream.on('data', (c: Buffer) => chunks.push(c))
        stream.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')))
        stream.on('error', reject)
      })

      req.setTimeout(TIMEOUT_MS, () => {
        req.destroy()
        reject(new Error('请求超时'))
      })
      req.on('error', reject)
      if (method === 'POST') req.write(postData)
      req.end()
    })
  }

  /** 带重试的 GET */
  private async get(path: string): Promise<string> {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        return await this.request('GET', path)
      } catch (err) {
        if (attempt === 3) throw err
        await sleep(2000 * attempt)
      }
    }
    throw new Error('unreachable')
  }

  /** 带重试的 POST */
  private async post(path: string, body: string): Promise<string> {
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        return await this.request('POST', path, body)
      } catch (err) {
        if (attempt === 3) throw err
        await sleep(2000 * attempt)
      }
    }
    throw new Error('unreachable')
  }

  // ──────────────────────────────────────────────
  // 搜索
  // ──────────────────────────────────────────────
  async search(keyword: string, page: number): Promise<SearchBookItem[]> {
    try {
      const body = new URLSearchParams({
        searchkey: keyword,
        searchtype: 'articlename',
        page: String(page),
      }).toString()

      const html = await this.post('/search/', body)
      if (html.includes('请休息一会') || html.trim().startsWith('<script>alert')) {
        throw new ScraperError('搜索频率过高，请稍后再试', this.sourceId)
      }
      const $ = cheerio.load(html)
      const items: SearchBookItem[] = []

      $('ul.txt-list li').each((i, el) => {
        if (i === 0) return // 跳过表头行
        const s2 = $(el).find('span.s2 a')
        const href = s2.attr('href') ?? ''
        if (!href) return

        const bookId = pathToBookId(href)
        const title = s2.text().trim()
        const author = $(el).find('span.s4').text().trim()
        const category = $(el).find('span.s1').text().replace(/[\[\]]/g, '').trim()
        const latestChapter = $(el).find('span.s3 a').text().trim()
        const updatedAt = $(el).find('span.s5').text().trim()

        items.push({
          id: `${this.sourceId}_${bookId}`,
          sourceId: this.sourceId,
          sourceName: this.sourceName,
          title,
          author,
          cover: `${BASE_URL}/static/mx99/nocover.jpg`,
          category,
          status: 'unknown',
          latestChapter,
          updatedAt,
          wordCount: -1,
        })
      })

      return items
    } catch (err) {
      throw new ScraperError(`搜索失败: ${(err as Error).message}`, this.sourceId)
    }
  }

  // ──────────────────────────────────────────────
  // 书籍详情
  // ──────────────────────────────────────────────
  async getBookDetail(bookId: string): Promise<BookDetail> {
    try {
      const html = await this.get(`/${bookIdToPath(bookId)}.html`)
      const $ = cheerio.load(html)

      const title =
        $('meta[property="og:novel:book_name"]').attr('content') ??
        $('h1.novel_title').text().trim()

      const author =
        $('meta[property="og:novel:author"]').attr('content') ??
        $('.info p')
          .filter((_, el) => $(el).text().includes('作者：'))
          .first()
          .text()
          .replace('作者：', '')
          .trim()

      const category =
        $('meta[property="book:category"]').attr('content') ??
        $('meta[property="og:novel:category"]').attr('content') ?? ''

      const statusRaw = $('meta[property="og:novel:status"]').attr('content') ?? ''
      const status: 'ongoing' | 'completed' | 'unknown' =
        statusRaw === '完结' ? 'completed' : statusRaw === '连载' ? 'ongoing' : 'unknown'

      const description =
        $('meta[property="og:description"]').attr('content') ?? ''

      let cover = $('.imgbox img').attr('src') ?? ''
      if (cover && !cover.startsWith('http')) {
        cover = BASE_URL + '/' + cover.replace(/^\//, '')
      }
      if (!cover || cover.includes('nocover') || cover.includes('xinbiquge.comwww')) {
        cover = `${BASE_URL}/static/mx99/nocover.jpg`
      }

      const latestChapter =
        $('meta[property="og:novel:lastest_chapter_name"]').attr('content') ?? ''

      const updatedAt =
        $('meta[property="og:novel:update_time"]').attr('content') ??
        new Date().toISOString()

      const chapterCount = $('ul.section-list li').length

      return {
        id: `${this.sourceId}_${bookId}`,
        sourceId: this.sourceId,
        sourceName: this.sourceName,
        title,
        author,
        cover,
        category,
        status,
        description,
        latestChapter,
        updatedAt,
        wordCount: -1,
        chapterCount,
        alternateSources: [],
      }
    } catch (err) {
      throw new ScraperError(`获取书籍详情失败: ${(err as Error).message}`, this.sourceId)
    }
  }

  // ──────────────────────────────────────────────
  // 章节目录
  // ──────────────────────────────────────────────
  async getTableOfContents(bookId: string): Promise<ChapterItem[]> {
    try {
      const html = await this.get(`/${bookIdToPath(bookId)}.html`)
      const $ = cheerio.load(html)
      const chapters: ChapterItem[] = []

      $('ul.section-list li a').each((i, el) => {
        const href = $(el).attr('href') ?? ''
        const title = $(el).attr('title') ?? $(el).text().trim()
        const chapterId = pathToChapterId(href)
        if (!chapterId) return

        chapters.push({ id: chapterId, title, index: i, isVip: false })
      })

      return chapters
    } catch (err) {
      throw new ScraperError(`获取章节目录失败: ${(err as Error).message}`, this.sourceId)
    }
  }

  // ──────────────────────────────────────────────
  // 章节正文（自动合并多分页）
  // ──────────────────────────────────────────────
  async getChapterContent(chapterId: string, bookId: string): Promise<ChapterContent> {
    try {
      const firstPagePath = `/${bookIdToPath(bookId)}/${chapterId}.html`
      const { title, content, totalPages, nextChapterHref } =
        await this._fetchChapterPage(firstPagePath)

      let fullContent = content
      for (let page = 2; page <= totalPages; page++) {
        const { content: pageContent } = await this._fetchChapterPage(
          `/${bookIdToPath(bookId)}/${chapterId}_${page}.html`,
        )
        fullContent += '\n\n' + pageContent
      }
      fullContent = cleanContent(fullContent)

      const toc = await this.getTableOfContents(bookId)
      const currentIndex = toc.findIndex(c => c.id === chapterId)

      const prevChapter =
        currentIndex > 0 && toc[currentIndex - 1]
          ? { id: toc[currentIndex - 1].id, title: toc[currentIndex - 1].title }
          : null

      let nextChapter: { id: string; title: string } | null = null
      if (nextChapterHref && !nextChapterHref.startsWith('javascript')) {
        const nextId = pathToChapterId(nextChapterHref)
        const found = toc.find(c => c.id === nextId)
        if (found) nextChapter = { id: nextId, title: found.title }
      } else if (currentIndex >= 0 && currentIndex + 1 < toc.length && toc[currentIndex + 1]) {
        nextChapter = { id: toc[currentIndex + 1].id, title: toc[currentIndex + 1].title }
      }

      return {
        id: chapterId,
        title,
        content: fullContent,
        index: currentIndex >= 0 ? currentIndex : 0,
        prevChapter,
        nextChapter,
        wordCount: fullContent.length,
      }
    } catch (err) {
      if (err instanceof ScraperError) throw err
      throw new ScraperError(`获取章节内容失败: ${(err as Error).message}`, this.sourceId)
    }
  }

  private async _fetchChapterPage(path: string): Promise<{
    title: string
    content: string
    totalPages: number
    nextChapterHref: string
  }> {
    const html = await this.get(path)
    const $ = cheerio.load(html)

    const rawTitle = $('h1.title').text().trim()
    const title = rawTitle.replace(/（\d+\s*\/\s*\d+）$/, '').trim()

    const pageMatch = rawTitle.match(/（(\d+)\s*\/\s*(\d+)）$/)
    const totalPages = pageMatch ? parseInt(pageMatch[2], 10) : 1

    const paragraphs: string[] = []
    $('#content p').each((_, el) => {
      const text = $(el).text().trim()
      if (text) paragraphs.push(text)
    })
    const content = paragraphs.join('\n\n')

    const nextChapterHref = $('a#next_url').attr('href') ?? ''

    return { title, content, totalPages, nextChapterHref }
  }
}
