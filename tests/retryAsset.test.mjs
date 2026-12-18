import test from 'node:test'
import assert from 'node:assert/strict'
import { retryAsset } from '../src/retryAsset.js'

test('临时 503 后仅重试失败的模型，避开缓存中的错误响应', async () => {
  const calls = []
  const result = await retryAsset('./wentai.glb.bin', async url => {
    calls.push(url)
    if (calls.length === 1) throw Object.assign(new Error(), { status: 503 })
    return 'loaded'
  }, [0, 0])
  assert.equal(result, 'loaded')
  assert.deepEqual(calls, ['./wentai.glb.bin', './wentai.glb.bin?retry=1'])
})

test('断网最多重试两次，确定缺失的模型不反复请求', async () => {
  for (const [status, expected] of [[undefined, 3], [404, 1], [429, 3]]) {
    let attempts = 0
    await assert.rejects(retryAsset('asset', async () => {
      attempts++
      throw Object.assign(new Error('unavailable'), { status })
    }, [0, 0]), /unavailable/)
    assert.equal(attempts, expected)
  }
})
