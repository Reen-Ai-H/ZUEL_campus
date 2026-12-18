/** Retry a single failed download, leaving every successful asset in memory. */
export async function retryAsset(url, load, delays = [500, 1500]) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await load(attempt ? url + '?retry=' + attempt : url)
    } catch (error) {
      if (attempt >= delays.length || (error?.status >= 400 && error.status < 500 &&
          error.status !== 408 && error.status !== 429)) throw error
      await new Promise(resolve => setTimeout(resolve, delays[attempt]))
    }
  }
}
