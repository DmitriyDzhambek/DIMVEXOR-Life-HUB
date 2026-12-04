export function getTelegramChannelUrl(value) {
  try {
    const url = new URL(value)
    if (
      url.protocol === 'https:'
      && ['t.me', 'telegram.me'].includes(url.hostname.toLowerCase())
      && url.pathname !== '/'
    ) {
      return url.href
    }
  } catch {
    return ''
  }

  return ''
}
