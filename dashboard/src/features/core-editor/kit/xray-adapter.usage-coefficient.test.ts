import assert from 'node:assert/strict'
import { test } from 'node:test'
import { importRawToProfile, profileToPersistedConfig, validateProfileForPersist, validateProfileForSave } from './xray-adapter'
import type { InboundWithUsageCoefficient } from './xray-adapter'

test('inbound coefficients survive edits, tag changes and reordering', () => {
  const { profile } = importRawToProfile({
    inbounds: [
      { tag: 'FIRST', protocol: 'vless', port: 11001, settings: { clients: [], decryption: 'none' }, usageCoefficient: 2.5 },
      { tag: 'SECOND', protocol: 'trojan', port: 11002, settings: { clients: [] }, usageCoefficient: 0 },
    ],
    outbounds: [{ tag: 'DIRECT', protocol: 'freedom' }],
  })
  assert.equal((profile.inbounds[0] as InboundWithUsageCoefficient).usageCoefficient, 2.5)
  assert.equal((profile.inbounds[1] as InboundWithUsageCoefficient).usageCoefficient, 0)
  const edited = { ...profile, inbounds: [profile.inbounds[1], { ...profile.inbounds[0], tag: 'RENAMED', usageCoefficient: 1.5 }] }
  const inbounds = profileToPersistedConfig(edited).inbounds as { tag: string; usageCoefficient: number }[]
  assert.deepEqual(inbounds.map(({ tag, usageCoefficient }) => [tag, usageCoefficient]), [['SECOND', 0], ['RENAMED', 1.5]])
  assert.equal(validateProfileForSave(edited).ok, true)
})

test('saved Reality and Shadowsocks coefficients do not block strict core validation', () => {
  const { profile } = importRawToProfile({
    inbounds: [
      {
        tag: 'VLESS TCP REALITY 20208',
        protocol: 'vless',
        port: 20208,
        settings: { clients: [], decryption: 'none' },
        streamSettings: {
          network: 'tcp',
          security: 'reality',
          realitySettings: {
            target: 'example.com:443',
            serverNames: ['example.com'],
            privateKey: Buffer.alloc(32, 7).toString('base64url'),
            shortIds: ['0123456789abcdef'],
          },
        },
        usageCoefficient: 2,
      },
      {
        tag: 'SHADOWSOCKS TCP UDP 51512',
        protocol: 'shadowsocks',
        port: 51512,
        settings: { method: 'aes-256-gcm', network: 'tcp,udp', clients: [] },
        usageCoefficient: 0,
      },
    ],
    outbounds: [{ tag: 'DIRECT', protocol: 'freedom' }],
  })
  const result = validateProfileForPersist(profile)
  assert.ok(result.ok, JSON.stringify(result))
  const inbounds = result.config.inbounds as InboundWithUsageCoefficient[]
  assert.deepEqual(inbounds.map(inbound => inbound.usageCoefficient), [2, 0])
})
