import type { UpdateCredentialsInput } from './config-types'

export const WENKU_BASE_URL = 'https://www.wenku8.net'
export const WENKU_LOGIN_URL = `${WENKU_BASE_URL}/login.php`
export const LOGIN_AUTOFILL_CHANNEL = 'wenku:login-autofill'
export type LoginAutofill = Readonly<Required<UpdateCredentialsInput>> | null

export function isWenkuLoginPage(url: string): boolean {
  return url.split(/[?#]/, 1)[0] === WENKU_LOGIN_URL
}
