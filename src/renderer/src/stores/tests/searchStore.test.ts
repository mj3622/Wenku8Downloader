import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  searchAuthor: vi.fn(),
  searchTitle: vi.fn(),
}))

vi.mock('../../api/client', () => ({ api: mocks }))

import { useSearchStore } from '../searchStore'
import { useToastStore } from '../toastStore'

beforeEach(() => {
  vi.clearAllMocks()
  useSearchStore.setState({
    results: [],
    loading: false,
    error: null,
    hasSearched: false,
    lastType: null,
    lastQuery: null,
    retryAt: null,
    cached: false,
  })
  useToastStore.getState().clear()
})

describe('searchStore', () => {
  it('stops loading and warns when an unsupported runtime search type reaches the store', async () => {
    const search = useSearchStore.getState().search as (type: string, query: string) => Promise<void>

    await search('id', '3057')

    expect(useSearchStore.getState()).toMatchObject({ loading: false, hasSearched: false })
    expect(mocks.searchAuthor).not.toHaveBeenCalled()
    expect(mocks.searchTitle).not.toHaveBeenCalled()
    expect(useToastStore.getState().items[0]).toMatchObject({
      tone: 'warning',
      title: '搜索方式不可用',
    })
  })

  it('stores safe text and displays a toast when search fails', async () => {
    mocks.searchTitle.mockRejectedValue(
      new Error("Error invoking remote method 'search:title': Error: HTTP 403 Cookie expired"),
    )

    await useSearchStore.getState().search('title', '测试')

    expect(useSearchStore.getState()).toMatchObject({
      loading: false,
      error: '请在「配置」中点击「刷新状态」，登录后再试。',
      hasSearched: true,
    })
    expect(JSON.stringify(useSearchStore.getState())).not.toContain('HTTP 403')
    expect(useToastStore.getState().items[0]?.title).toBe('登录状态已失效')
  })

  it('keeps the newest search result when an older request finishes later', async () => {
    let resolveFirst!: (value: {
      status: 'ok'
      results: Array<{ id: string; title: string; cover: string }>
      fetchedAt: number
      cached: boolean
    }) => void
    let resolveSecond!: typeof resolveFirst
    mocks.searchTitle
      .mockReturnValueOnce(new Promise((resolve) => { resolveFirst = resolve }))
      .mockReturnValueOnce(new Promise((resolve) => { resolveSecond = resolve }))

    const first = useSearchStore.getState().search('title', '旧查询')
    const second = useSearchStore.getState().search('title', '新查询')
    resolveSecond({
      status: 'ok',
      results: [{ id: '2', title: '新结果', cover: '' }],
      fetchedAt: 2,
      cached: false,
    })
    await second
    resolveFirst({
      status: 'ok',
      results: [{ id: '1', title: '旧结果', cover: '' }],
      fetchedAt: 1,
      cached: false,
    })
    await first

    expect(useSearchStore.getState()).toMatchObject({
      loading: false,
      lastQuery: '新查询',
      results: [{ id: '2', title: '新结果', cover: '' }],
    })
  })

  it('does not restore results after the user clears a pending search', async () => {
    let resolveSearch!: (value: {
      status: 'ok'
      results: Array<{ id: string; title: string; cover: string }>
      fetchedAt: number
      cached: boolean
    }) => void
    mocks.searchTitle.mockReturnValueOnce(new Promise((resolve) => { resolveSearch = resolve }))

    const request = useSearchStore.getState().search('title', '即将清除')
    useSearchStore.getState().clear()
    resolveSearch({
      status: 'ok',
      results: [{ id: '1', title: '过期结果', cover: '' }],
      fetchedAt: 1,
      cached: false,
    })
    await request

    expect(useSearchStore.getState()).toMatchObject({
      results: [],
      loading: false,
      error: null,
      hasSearched: false,
      lastType: null,
      lastQuery: null,
      retryAt: null,
    })
  })

  it('stores the retry time and cached results returned during cooldown', async () => {
    mocks.searchTitle.mockResolvedValue({
      status: 'cooldown',
      retryAt: 12_000,
      cachedResults: [{ id: '1', title: '缓存结果', cover: '' }],
    })

    await useSearchStore.getState().search('title', '测试')

    expect(useSearchStore.getState()).toMatchObject({
      loading: false,
      results: [{ id: '1', title: '缓存结果', cover: '' }],
      retryAt: 12_000,
      cached: true,
      hasSearched: true,
    })
    expect(useToastStore.getState().items[0]).toMatchObject({
      tone: 'warning',
      title: '搜索需要稍等',
    })
  })
})
