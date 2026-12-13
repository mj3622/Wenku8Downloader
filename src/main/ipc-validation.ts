import {
  ANNUAL_RANKING_MAX_YEAR,
  ANNUAL_RANKING_MIN_YEAR,
  CATALOG_ANIMATIONS,
  CATALOG_INITIALS,
  CATALOG_PUBLISHER_OPTIONS,
  CATALOG_SORTS,
  CATALOG_STATUSES,
  CATALOG_TAGS,
  DOWNLOAD_TASK_TYPES,
  OPEN_FOLDER_TARGETS,
  RANKING_TYPES,
  type CatalogAnimation,
  type CatalogInitial,
  type CatalogPublisher,
  type CatalogQuery,
  type CatalogSort,
  type CatalogStatus,
  type CatalogTag,
  type DownloadHistoryScope,
  type DownloadTaskType,
  type EnqueueDownloadInput,
  type OpenFolderTarget,
  type RendererErrorReport,
  type RankingType,
} from '../shared/ipc-types'

const EXTERNAL_HOSTS = new Set(['github.com', 'wenku8.net', 'www.wenku8.net'])
const MAX_RENDERER_MESSAGE = 8 * 1024
const MAX_RENDERER_STACK = 32 * 1024
const MAX_RENDERER_SOURCE = 4 * 1024
const MAX_RENDERER_REPORT = 64 * 1024
const MAX_VOLUME_COVER_REQUESTS = 500
const MAX_RANKING_PAGE = 10_000
const MAX_CATALOG_PAGE = 500
const MAX_DOWNLOAD_BATCH_SIZE = 100
const CATALOG_PUBLISHERS = new Set<string>(CATALOG_PUBLISHER_OPTIONS.map(option => option.value))
const UUID_TASK_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const LEGACY_TASK_ID = /^dl-\d{1,16}-\d{1,10}$/

export function validateBookId(value: unknown): string {
  if (typeof value !== 'string' || !/^\d{1,12}$/.test(value)) {
    throw new Error('作品编号无效，请输入 1 到 12 位数字')
  }
  return value
}

export function validateSearchQuery(value: unknown): string {
  if (typeof value !== 'string') throw new Error('搜索内容格式不正确，请重新输入')
  const query = value.trim()
  if (query.length === 0 || query.length > 100) {
    throw new Error('请输入 1 到 100 个字符进行搜索')
  }
  return query
}

export function validateDiscoveryRankingPayload(value: unknown): {
  type: RankingType
  page: number
  refresh: boolean
} {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('榜单请求格式无效')
  }
  const record = value as Record<string, unknown>
  if (Object.keys(record).some(key => key !== 'type' && key !== 'page' && key !== 'refresh')) {
    throw new Error('榜单请求格式无效')
  }
  if (
    typeof record.type !== 'string'
    || !RANKING_TYPES.includes(record.type as RankingType)
  ) {
    throw new Error('榜单类型无效')
  }
  if (
    !Number.isSafeInteger(record.page)
    || (record.page as number) < 1
    || (record.page as number) > MAX_RANKING_PAGE
  ) {
    throw new Error('榜单页码无效')
  }
  if (record.refresh !== undefined && typeof record.refresh !== 'boolean') {
    throw new Error('榜单刷新参数无效')
  }
  return {
    type: record.type as RankingType,
    page: record.page as number,
    refresh: record.refresh ?? false,
  }
}

export function validateDiscoveryHomePayload(value: unknown): { refresh: boolean } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('发现页请求格式无效')
  }
  const record = value as Record<string, unknown>
  if (Object.keys(record).some(key => key !== 'refresh')) {
    throw new Error('发现页请求格式无效')
  }
  const refresh = record.refresh
  if (refresh !== undefined && typeof refresh !== 'boolean') {
    throw new Error('发现页刷新参数无效')
  }
  return { refresh: refresh === true }
}

export function validateAnnualRankingPayload(value: unknown): {
  year: number
  refresh: boolean
} {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('年度榜单请求格式无效')
  }
  const record = value as Record<string, unknown>
  if (Object.keys(record).some(key => key !== 'year' && key !== 'refresh')
    || !Number.isSafeInteger(record.year)
    || (record.year as number) < ANNUAL_RANKING_MIN_YEAR
    || (record.year as number) > ANNUAL_RANKING_MAX_YEAR
    || (record.refresh !== undefined && typeof record.refresh !== 'boolean')) {
    throw new Error('年度榜单请求格式无效')
  }
  return { year: record.year as number, refresh: record.refresh === true }
}

export function validateCatalogPayload(value: unknown): {
  query: CatalogQuery
  refresh: boolean
} {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('找书请求格式无效')
  }
  const payload = value as Record<string, unknown>
  if (Object.keys(payload).some(key => key !== 'query' && key !== 'refresh')) {
    throw new Error('找书请求格式无效')
  }
  if (!payload.query || typeof payload.query !== 'object' || Array.isArray(payload.query)) {
    throw new Error('找书请求格式无效')
  }
  if (payload.refresh !== undefined && typeof payload.refresh !== 'boolean') {
    throw new Error('找书刷新参数无效')
  }
  const record = payload.query as Record<string, unknown>
  const allowedKeys = new Set(['publisher', 'initial', 'tag', 'status', 'animation', 'sort', 'page'])
  if (Object.keys(record).some(key => !allowedKeys.has(key))) {
    throw new Error('找书请求格式无效')
  }
  if (record.publisher !== undefined
    && (typeof record.publisher !== 'string' || !CATALOG_PUBLISHERS.has(record.publisher))) {
    throw new Error('出版社筛选无效')
  }
  if (record.initial !== undefined
    && (typeof record.initial !== 'string' || !CATALOG_INITIALS.includes(record.initial as CatalogInitial))) {
    throw new Error('首字母筛选无效')
  }
  if (record.tag !== undefined
    && (typeof record.tag !== 'string' || !CATALOG_TAGS.includes(record.tag as CatalogTag))) {
    throw new Error('标签筛选无效')
  }
  if (typeof record.status !== 'string'
    || !CATALOG_STATUSES.includes(record.status as CatalogStatus)) {
    throw new Error('连载状态无效')
  }
  if (typeof record.animation !== 'string'
    || !CATALOG_ANIMATIONS.includes(record.animation as CatalogAnimation)) {
    throw new Error('动画化筛选无效')
  }
  if (typeof record.sort !== 'string'
    || !CATALOG_SORTS.includes(record.sort as CatalogSort)) {
    throw new Error('排序方式无效')
  }
  if (!Number.isSafeInteger(record.page)
    || (record.page as number) < 1
    || (record.page as number) > MAX_CATALOG_PAGE) {
    throw new Error('找书页码无效')
  }
  if (record.tag !== undefined && (record.publisher !== undefined || record.initial !== undefined)) {
    throw new Error('标签不能与出版社或首字母同时筛选')
  }
  if ((record.publisher !== undefined || record.initial !== undefined) && record.sort === 'allvisit') {
    throw new Error('出版社或首字母筛选仅支持按更新排序')
  }
  return {
    query: {
      ...(record.publisher === undefined ? {} : { publisher: record.publisher as CatalogPublisher }),
      ...(record.initial === undefined ? {} : { initial: record.initial as CatalogInitial }),
      ...(record.tag === undefined ? {} : { tag: record.tag as CatalogTag }),
      status: record.status as CatalogStatus,
      animation: record.animation as CatalogAnimation,
      sort: record.sort as CatalogSort,
      page: record.page as number,
    },
    refresh: payload.refresh === true,
  }
}

export function validateExternalUrl(value: unknown): string {
  if (typeof value !== 'string') throw new Error('外部链接必须为 HTTPS 地址')
  let url: URL
  try {
    url = new URL(value)
  } catch {
    throw new Error('外部链接格式无效')
  }

  if (url.protocol !== 'https:' || !EXTERNAL_HOSTS.has(url.hostname.toLowerCase())) {
    throw new Error('外部链接不在允许范围内')
  }
  return url.toString()
}

export function validateOpenFolder(value: unknown): OpenFolderTarget {
  if (
    typeof value !== 'string'
    || !OPEN_FOLDER_TARGETS.includes(value as OpenFolderTarget)
  ) {
    throw new Error('下载文件夹类型无效，请重新打开页面后再试')
  }
  return value as OpenFolderTarget
}

export function validateOptionalVolumeName(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string' || value.length === 0 || value.length > 200) {
    throw new Error('分卷信息无效，请返回作品页重新选择')
  }
  return value
}

export function validateVolumeNames(value: unknown): string[] {
  if (
    !Array.isArray(value)
    || value.length === 0
    || value.length > MAX_VOLUME_COVER_REQUESTS
  ) {
    throw new Error('分卷列表无效，请返回作品页重新选择')
  }
  return [...new Set(value.map((item) => validateBoundedString(item, '分卷信息', 200)))]
}

export function validateOptionalTaskId(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'string' || !/^dl-\d+-\d+$/.test(value)) {
    throw new Error('下载任务信息已失效，请重新发起下载')
  }
  return value
}

export function validateLoginOperationId(value: unknown): string {
  if (typeof value !== 'string' || !/^login-\d{1,16}-\d{1,10}$/.test(value)) {
    throw new Error('登录请求已失效，请点击「刷新状态」重试')
  }
  return value
}

export function validateDownloadTaskId(value: unknown): string {
  if (
    typeof value !== 'string'
    || (!UUID_TASK_ID.test(value) && !LEGACY_TASK_ID.test(value))
  ) {
    throw new Error('下载任务信息无效，请刷新页面后重试')
  }
  return value
}

export const validateDownloadBatchId = validateDownloadTaskId

export function validateDownloadBatchPayload(value: unknown): { batchId: string } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('下载批次请求格式无效')
  }
  const record = value as Record<string, unknown>
  if (Object.keys(record).some(key => key !== 'batchId')) {
    throw new Error('下载批次请求格式无效')
  }
  return { batchId: validateDownloadBatchId(record.batchId) }
}

export function validateDownloadArtifactPayload(value: unknown): {
  taskId: string
  artifactId: string
} {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('下载产物请求格式无效')
  }
  const record = value as Record<string, unknown>
  if (
    Object.keys(record).some(key => key !== 'taskId' && key !== 'artifactId')
    || typeof record.artifactId !== 'string'
    || !/^[a-z0-9][a-z0-9_-]{0,63}$/.test(record.artifactId)
  ) throw new Error('下载产物请求格式无效')
  return {
    taskId: validateDownloadTaskId(record.taskId),
    artifactId: record.artifactId,
  }
}

function validateBoundedString(
  value: unknown,
  label: string,
  maxLength: number,
): string {
  if (typeof value !== 'string') throw new Error(`${label}格式无效`)
  const normalized = value.trim()
  if (!normalized || normalized.length > maxLength) {
    throw new Error(`${label}长度无效`)
  }
  return normalized
}

export function validateEnqueueDownloadInput(value: unknown): EnqueueDownloadInput {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('下载请求格式无效')
  }
  const record = value as Record<string, unknown>
  const bookId = validateBookId(record.bookId)
  const title = validateBoundedString(record.title, '作品标题', 500)
  if (
    typeof record.type !== 'string'
    || !DOWNLOAD_TASK_TYPES.includes(record.type as DownloadTaskType)
  ) {
    throw new Error('下载类型无效')
  }
  const type = record.type as DownloadTaskType
  let cover: string | undefined
  if (record.cover !== undefined && record.cover !== null && record.cover !== '') {
    const rawCover = validateBoundedString(record.cover, '封面地址', 2048)
    let parsed: URL
    try {
      parsed = new URL(rawCover)
    } catch {
      throw new Error('封面地址格式无效')
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('封面地址格式无效')
    }
    cover = parsed.toString()
  }

  let volume: string | undefined
  if (record.volume !== undefined && record.volume !== null && record.volume !== '') {
    volume = validateBoundedString(record.volume, '分卷信息', 200)
  }
  if (type === 'epub_volume' && volume === undefined) {
    throw new Error('分卷下载必须指定分卷')
  }
  if (type === 'epub_full') volume = undefined

  return {
    bookId,
    title,
    ...(cover === undefined ? {} : { cover }),
    type,
    ...(volume === undefined ? {} : { volume }),
  }
}

export function validateEnqueueDownloadBatchPayload(value: unknown): EnqueueDownloadInput[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('下载批次请求格式无效')
  }
  const record = value as Record<string, unknown>
  if (Object.keys(record).some(key => key !== 'inputs')
    || !Array.isArray(record.inputs)
    || record.inputs.length < 1
    || record.inputs.length > MAX_DOWNLOAD_BATCH_SIZE) {
    throw new Error('每个下载批次需要包含 1 到 100 项任务')
  }
  const allowedKeys = new Set(['bookId', 'title', 'cover', 'type', 'volume'])
  return record.inputs.map((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)
      || Object.keys(item).some(key => !allowedKeys.has(key))) {
      throw new Error('下载批次任务格式无效')
    }
    return validateEnqueueDownloadInput(item)
  })
}

export function validateDownloadHistoryScope(value: unknown): DownloadHistoryScope {
  if (value !== 'completed' && value !== 'terminal') {
    throw new Error('下载历史清理范围无效')
  }
  return value
}

function optionalRendererString(
  value: unknown,
  maxLength: number,
): string | undefined {
  if (value === undefined) return undefined
  if (typeof value !== 'string' || value.length > maxLength) {
    throw new Error('渲染进程错误报告格式无效')
  }
  return value
}

function optionalRendererPosition(value: unknown): number | undefined {
  if (value === undefined) return undefined
  if (!Number.isSafeInteger(value) || (value as number) < 0) {
    throw new Error('渲染进程错误报告格式无效')
  }
  return value as number
}

export function validateRendererErrorReport(value: unknown): RendererErrorReport {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('渲染进程错误报告格式无效')
  }
  const record = value as Record<string, unknown>
  let serializedInput: string | undefined
  try {
    serializedInput = JSON.stringify(record)
  } catch {
    throw new Error('渲染进程错误报告格式无效')
  }
  if (
    serializedInput === undefined
    || Buffer.byteLength(serializedInput, 'utf8') > MAX_RENDERER_REPORT
  ) {
    throw new Error('渲染进程错误报告超过大小限制')
  }
  if (record.kind !== 'error' && record.kind !== 'unhandled-rejection') {
    throw new Error('渲染进程错误报告格式无效')
  }
  if (
    typeof record.message !== 'string'
    || record.message.length === 0
    || record.message.length > MAX_RENDERER_MESSAGE
  ) {
    throw new Error('渲染进程错误报告格式无效')
  }

  const report: RendererErrorReport = {
    kind: record.kind,
    message: record.message,
  }
  const stack = optionalRendererString(record.stack, MAX_RENDERER_STACK)
  const source = optionalRendererString(record.source, MAX_RENDERER_SOURCE)
  const line = optionalRendererPosition(record.line)
  const column = optionalRendererPosition(record.column)
  if (stack !== undefined) report.stack = stack
  if (source !== undefined) report.source = source
  if (line !== undefined) report.line = line
  if (column !== undefined) report.column = column

  if (Buffer.byteLength(JSON.stringify(report), 'utf8') > MAX_RENDERER_REPORT) {
    throw new Error('渲染进程错误报告超过大小限制')
  }
  return report
}
