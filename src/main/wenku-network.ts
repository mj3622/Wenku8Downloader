export { WENKU_BASE_URL, WENKU_LOGIN_URL } from '../shared/wenku-login'

export function wenkuRequestCredentials(rawUrl: string): 'include' | 'omit' {
  try {
    const hostname = new URL(rawUrl).hostname.toLowerCase()
    return hostname === 'wenku8.net' || hostname.endsWith('.wenku8.net')
      ? 'include'
      : 'omit'
  } catch {
    return 'omit'
  }
}
