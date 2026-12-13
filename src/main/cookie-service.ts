import type { CrawlerConfig, LoginPrompt, WebCrawler } from './crawler'
import { hasAuthenticatedCookies, type CookieSnapshot } from './config/secret-types'

export type CookieProgress = {
  step: 'login' | 'done'
  message: string
}

export type CookieResult = {
  loginCookies: Record<string, string>
}

export class CookieService {
  constructor(
    private readonly crawler: Pick<WebCrawler, 'getCookie'>,
    private readonly config: Pick<CrawlerConfig, 'getCredentials' | 'getCookies'>,
  ) {}

  /**
   * 复用文库会话，遇到图形验证码时由用户在官网表单完成登录。
   */
  async acquire(onProgress?: (p: CookieProgress) => void): Promise<CookieResult> {
    onProgress?.({ step: 'login', message: '正在登录...' })
    const loginCookies = await this.login((step) => {
      onProgress?.({
        step: 'login',
        message: step === 'captcha'
          ? '请在文库窗口输入图形验证码并登录'
          : '请按文库窗口提示完成验证',
      })
    })
    if (!hasAuthenticatedCookies(loginCookies)) {
      throw new Error('登录后未检测到有效登录状态')
    }
    onProgress?.({ step: 'login', message: '登录成功' })
    onProgress?.({ step: 'done', message: '登录成功，登录状态已更新' })
    return { loginCookies }
  }

  private async login(
    onCloudflareChallenge?: LoginPrompt,
  ): Promise<Omit<CookieSnapshot, 'cf_clearance'>> {
    const { username, password } = this.config.getCredentials()

    if (!username || !password) {
      throw new Error('请先配置登录账号和密码')
    }

    await this.crawler.getCookie(onCloudflareChallenge)

    const cookies = this.config.getCookies()
    return {
      PHPSESSID: cookies.PHPSESSID,
      jieqiUserInfo: cookies.jieqiUserInfo,
      jieqiVisitInfo: cookies.jieqiVisitInfo,
    }
  }
}
