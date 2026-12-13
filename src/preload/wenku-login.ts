import { ipcRenderer } from 'electron'
import { isWenkuLoginPage, LOGIN_AUTOFILL_CHANNEL, type LoginAutofill } from '../shared/wenku-login'

function isLoginForm(form: HTMLFormElement): boolean {
  // 官网有名为 action 的隐藏字段，form.action 会指向该字段。
  const action = new URL(form.getAttribute('action') ?? '', document.baseURI)
  return isWenkuLoginPage(action.href) && action.searchParams.get('do') === 'submit'
    && form.method === 'post' && !form.querySelector('[formaction]')
}

// 独立的隔离预加载脚本，不向网页暴露 IPC，也不代用户填写验证码或提交。
async function fillLoginForm(): Promise<void> {
  if (window !== window.top || !isWenkuLoginPage(location.href)) return
  const password = document.querySelector<HTMLInputElement>('form input[type="password"][name="password"]')
  const form = password?.form
  if (!form || !password || !isLoginForm(form)) return
  const username = form.querySelector<HTMLInputElement>('input[type="text"][name="username"]')
  const captcha = form.querySelector<HTMLInputElement>('input[name="checkcode"]:enabled')
  const duration = form.querySelector<HTMLSelectElement>('select[name="usecookie"]')
  if (!username || !captcha?.getClientRects().length || !duration) return

  const credentials: LoginAutofill = await ipcRenderer.invoke(LOGIN_AUTOFILL_CHANNEL)
  if (!credentials || !isLoginForm(form) || !isWenkuLoginPage(location.href)) return
  if (username.form !== form || password.form !== form || password.type !== 'password') return
  if ((username.value && username.value !== credentials.username) || password.value || captcha.value) return
  username.value = credentials.username
  password.value = credentials.password
  const year = Array.from(duration.options).find(option => option.text.trim() === '保存一年')
  if (year) year.selected = true
  captcha.focus()
}

window.addEventListener('load', () => {
  void fillLoginForm().catch(() => console.warn('无法自动填充，请在文库登录页手动填写'))
}, { once: true })
