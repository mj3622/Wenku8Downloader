import { BrowserWindow, session, type Cookie, type Session } from 'electron'
import { join } from 'node:path'
import {
  isWenkuLoginPage,
  LOGIN_AUTOFILL_CHANNEL,
  type LoginAutofill,
  WENKU_BASE_URL,
  WENKU_LOGIN_URL,
} from '../shared/wenku-login'
import { hasAuthenticatedCookies } from './config/secret-types'
import { logger } from './logging/logger'

const CHALLENGE_URL = WENKU_LOGIN_URL
const DEFAULT_TIMEOUT_MS = 90 * 1000
const COOKIE_SETTLE_DELAY_MS = 100
const CHALLENGE_FALLBACK_RELOAD_MS = 15_000

type CookieChangedListener = (
  event: unknown,
  cookie: Pick<Cookie, 'name' | 'value' | 'domain' | 'path' | 'secure'>,
  cause: string,
  removed: boolean,
) => void

interface CookieStore {
  get(filter: { name: string } | { url: string }): Promise<Array<Pick<Cookie, 'name' | 'value' | 'domain' | 'path'>>>
  on(event: 'changed', listener: CookieChangedListener): unknown
  removeListener(event: 'changed', listener: CookieChangedListener): unknown
}

interface NavigationEvent {
  url: string
  preventDefault(): void
}

interface ChallengeWindow {
  webContents: {
    setWindowOpenHandler(handler: () => { action: 'deny' }): void
    executeJavaScript(code: string): Promise<unknown>
    on(event: 'will-navigate', listener: (event: NavigationEvent) => void): unknown
    isLoadingMainFrame(): boolean
    on(event: 'dom-ready' | 'did-finish-load', listener: () => void): unknown
    removeListener(event: 'dom-ready' | 'did-finish-load', listener: () => void): unknown
  }
  loadURL(url: string): Promise<void>
  close(): void
  isDestroyed(): boolean
  on(event: 'closed', listener: () => void): unknown
  removeListener(event: 'closed', listener: () => void): unknown
}

interface ChallengeOptions {
  networkSession?: Session
  getCredentials?: () => LoginAutofill
  cookies: CookieStore
  createWindow: (networkSession?: Session) => ChallengeWindow
  timeoutMs: number
}

type LoginWindowResult = 'authenticated' | void

export interface CloudflareChallengeSolver {
  solve(onLoginForm?: () => void): Promise<LoginWindowResult>
}

function isAllowedNavigation(rawUrl: string): boolean {
  try {
    const url = new URL(rawUrl)
    return url.protocol === 'https:'
      && (url.hostname === 'wenku8.net' || url.hostname === 'www.wenku8.net')
  } catch {
    return false
  }
}

function createVerificationWindow(networkSession?: Session, getCredentials?: () => LoginAutofill): BrowserWindow {
  const parent = BrowserWindow.getFocusedWindow()
  const window = new BrowserWindow({
    width: 960,
    height: 720,
    minWidth: 720,
    minHeight: 520,
    title: '登录轻小说文库',
    ...(parent ? { parent } : {}),
    webPreferences: {
      ...(networkSession ? { session: networkSession } : {}),
      preload: join(__dirname, '../preload/wenku-login.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })
  // 仅登录窗口的官网主文档可以请求填充，普通应用页面和子框架均无此能力。
  window.webContents.ipc.handle(LOGIN_AUTOFILL_CHANNEL, (event): LoginAutofill => {
    const frame = event.senderFrame
    if (frame !== window.webContents.mainFrame || !isWenkuLoginPage(frame.url)) return null
    try {
      return getCredentials?.() ?? null
    } catch {
      // Electron 会将未捕获的 IPC 异常打印到 stderr。只记录固定提示，保留手动输入。
      logger.warn('login.autofill.failed', '无法读取自动填充信息，请手动输入')
      return null
    }
  })
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', (event) => {
    if (!isAllowedNavigation(event.url)) event.preventDefault()
  })
  window.webContents.on('will-redirect', (event) => {
    if (!isAllowedNavigation(event.url)) event.preventDefault()
  })
  return window
}

export class ElectronCloudflareChallengeSolver implements CloudflareChallengeSolver {
  private readonly options: ChallengeOptions
  private inFlight?: Promise<LoginWindowResult>

  constructor(options?: Partial<ChallengeOptions>) {
    const networkSession = options?.networkSession
    this.options = {
      networkSession,
      cookies: options?.cookies ?? (networkSession ?? session.defaultSession).cookies,
      createWindow: options?.createWindow ?? ((session) => createVerificationWindow(session, options?.getCredentials)),
      timeoutMs: options?.timeoutMs ?? DEFAULT_TIMEOUT_MS,
    }
  }

  solve(onLoginForm?: () => void): Promise<LoginWindowResult> {
    if (this.inFlight) return this.inFlight
    const solving = this.solveOnce(onLoginForm).finally(() => {
      if (this.inFlight === solving) this.inFlight = undefined
    })
    this.inFlight = solving
    return solving
  }

  private async solveOnce(onLoginForm?: () => void): Promise<LoginWindowResult> {
    const verificationWindow = this.options.createWindow(this.options.networkSession)
    // 用户关闭窗口后，closed 回调中不能再通过 BrowserWindow 获取 webContents。
    const { webContents } = verificationWindow

    return new Promise<LoginWindowResult>((resolve, reject) => {
      let settled = false
      let manualLogin = false
      let validating = false
      let validationRequested = false
      let cookieCheckTimer: ReturnType<typeof setTimeout> | undefined
      let fallbackReloadTimer: ReturnType<typeof setTimeout> | undefined
      const cleanup = () => {
        clearTimeout(timeout)
        if (cookieCheckTimer) clearTimeout(cookieCheckTimer)
        if (fallbackReloadTimer) clearTimeout(fallbackReloadTimer)
        this.options.cookies.removeListener('changed', handleCookieChanged)
        webContents.removeListener('dom-ready', handleDidFinishLoad)
        webContents.removeListener('did-finish-load', handleDidFinishLoad)
        verificationWindow.removeListener('closed', handleClosed)
      }
      const finish = (error?: Error) => {
        if (settled) return
        settled = true
        cleanup()
        if (!verificationWindow.isDestroyed()) verificationWindow.close()
        if (error) reject(error)
        else resolve(manualLogin ? 'authenticated' : undefined)
      }
      const hasUsableClearance = async (): Promise<boolean> => {
        const cookies = await this.options.cookies.get({ name: 'cf_clearance' })
        return cookies.some((candidate) => {
          const candidateDomain = candidate.domain?.replace(/^\./, '')
          const candidatePath = candidate.path || '/'
          return candidate.name === 'cf_clearance'
            && Boolean(candidate.value)
            && new URL(CHALLENGE_URL).pathname.startsWith(candidatePath)
            && (candidateDomain === 'wenku8.net' || candidateDomain === 'www.wenku8.net')
        })
      }
      const validateResolvedPage = async (): Promise<void> => {
        if (validating) {
          validationRequested = true
          return
        }
        validating = true
        validationRequested = false
        try {
          if (manualLogin) {
            const cookies = await this.options.cookies.get({ url: WENKU_BASE_URL })
            if (hasAuthenticatedCookies({
              jieqiUserInfo: cookies.find(c => c.name === 'jieqiUserInfo')?.value ?? '',
              jieqiVisitInfo: cookies.find(c => c.name === 'jieqiVisitInfo')?.value ?? '',
            })) finish()
            return
          }
          const isResolvedPage = await webContents.executeJavaScript(
            `(() => {
              const form = location.pathname === '/login.php' ? document.querySelector('form input[type="password"]')?.form : null
              if (form?.querySelector('input[name="checkcode"]:enabled')?.getClientRects().length) return 'captcha'
              return Boolean(form || document.querySelector('.block .blocktitle'))
            })()`,
          )
          if (settled) return
          if (isResolvedPage === 'captcha') {
            // 站点验证码与当前页面会话绑定。由用户提交原表单，不读取表单内容或刷新验证码。
            manualLogin = true
            clearTimeout(timeout)
            clearTimeout(fallbackReloadTimer)
            onLoginForm?.()
          } else if (isResolvedPage === true && await hasUsableClearance()) finish()
        } catch {
          if (manualLogin) finish(new Error('无法读取网页登录状态，请点击「刷新状态」重试'))
          // Keep the verification window open so Cloudflare can retry the challenge.
        } finally {
          validating = false
          if (validationRequested && !settled) void validateResolvedPage()
        }
      }
      const handleDidFinishLoad = () => {
        void validateResolvedPage()
      }
      const handleCookieChanged: CookieChangedListener = (_event, cookie, _cause, removed) => {
        if (removed || !cookie.value) return
        const domain = cookie.domain?.replace(/^\./, '')
        if (domain !== 'wenku8.net' && domain !== 'www.wenku8.net') return
        if (manualLogin) {
          if (cookie.name !== 'jieqiUserInfo' && cookie.name !== 'jieqiVisitInfo') return
        } else {
          if (cookie.name !== 'cf_clearance') return
          // 旧凭据也可能打开验证页。只在站点更新凭据后补载一次。
          clearTimeout(fallbackReloadTimer)
          fallbackReloadTimer = setTimeout(() => {
            if (webContents.isLoadingMainFrame()) return
            void verificationWindow.loadURL(CHALLENGE_URL).catch(() => undefined)
          }, CHALLENGE_FALLBACK_RELOAD_MS)
        }
        if (cookieCheckTimer) clearTimeout(cookieCheckTimer)
        cookieCheckTimer = setTimeout(() => {
          cookieCheckTimer = undefined
          void validateResolvedPage()
        }, COOKIE_SETTLE_DELAY_MS)
      }
      const handleClosed = () => finish(new Error(
        manualLogin ? '登录窗口已关闭，点击「刷新状态」可重新登录' : '安全验证未完成，请点击「刷新状态」重试',
      ))
      const timeout = setTimeout(() => {
        finish(new Error('等待文库安全验证超时，请稍后点击「刷新状态」重试'))
      }, this.options.timeoutMs)

      this.options.cookies.on('changed', handleCookieChanged)
      webContents.on('dom-ready', handleDidFinishLoad)
      webContents.on('did-finish-load', handleDidFinishLoad)
      verificationWindow.on('closed', handleClosed)
      void verificationWindow.loadURL(CHALLENGE_URL).catch(() => {
        finish(new Error('无法打开文库登录页，请检查网络后点击「刷新状态」重试'))
      })
    })
  }
}
