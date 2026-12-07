import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const source = await readFile(new URL('../client.js', import.meta.url), 'utf8')

const fakeReact = {
  Fragment: Symbol('Fragment'),
  createElement: (type, props, ...children) => ({ type, props: { ...(props || {}), children } }),
  useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
  useEffect: () => {},
  useRef: (value) => ({ current: value }),
}

function loadPlugin(lang) {
  let entry
  globalThis.window = {
    __ModuleLoader__: { load: (value) => { entry = value } },
    setTimeout: () => 0,
    clearTimeout: () => {},
    innerWidth: 1200,
    innerHeight: 800,
    AudioContext: undefined,
  }
  globalThis.document = {
    documentElement: { lang },
    addEventListener() {},
    removeEventListener() {},
  }
  new Function('window', source)(globalThis.window)
  assert.ok(entry, 'module loader entry missing')
  assert.equal(entry.id, '@local/header-clock')
  return entry.factory((id) => {
    if (id === 'react') return fakeReact
    throw new Error('unexpected require: ' + id)
  })
}

const dicts = new Map()
const locale = {
  register(ns, localeOrDicts, dict) {
    const pairs = typeof localeOrDicts === 'string' ? [[localeOrDicts, dict]] : Object.entries(localeOrDicts)
    let table = dicts.get(ns)
    if (!table) dicts.set(ns, (table = new Map()))
    for (const [tag, entries] of pairs) {
      if (table.has(tag)) throw new Error('duplicate locale ' + tag)
      table.set(tag, entries)
    }
    return () => { for (const [tag] of pairs) table.delete(tag) }
  },
  bind(ns) {
    return (key) => {
      const table = dicts.get(ns)
      const entries = table?.get('zh') ?? table?.get('en') ?? {}
      return entries[key] ?? key
    }
  },
  getLocale() { return { active: 'zh' } },
  subscribe() { return () => {} },
}

const effects = []
const injections = []
const registrations = []
const ctx = {
  locale,
  get(name) { return name === 'locale' ? locale : undefined },
  effect(fn, label) { const off = fn(); effects.push({ label, off }); return off },
  slots: {
    inject(name, callback) { injections.push(name); return callback() },
    register(options, component) { registrations.push({ options, component }); return () => {} },
  },
}

const plugin = loadPlugin('zh-CN')
assert.equal(plugin.name, 'header-clock')
assert.deepEqual(plugin.inject, ['slots', 'locale'])
plugin.apply(ctx)

assert.deepEqual(injections, ['conversation.session.header.utilities'])
assert.equal(registrations.length, 1)
assert.equal(registrations[0].options.locale, 'header-clock')
assert.equal(registrations[0].options.id, 'header-clock')

const table = dicts.get('header-clock')
assert.ok(table?.has('zh') && table?.has('en'), 'dictionaries not registered')
assert.equal(table.get('zh').title, '番茄钟')
assert.equal(table.get('zh').finished, '时间到')

const t = locale.bind('header-clock')
assert.equal(t('title'), '番茄钟')
assert.equal(t('duration'), '时长')

const element = registrations[0].component({ t })
assert.equal(element.type.name, 'PomodoroClock')
assert.equal(element.props.t('start'), '开始')

// No locale service at all: the built-in zh fallback must still translate.
const fallbackPlugin = loadPlugin('zh-CN')
const fallbackRegistrations = []
const fallbackCtx = {
  get() { return undefined },
  effect(fn) { return fn() },
  slots: {
    inject(name, callback) { return callback() },
    register(options, component) { fallbackRegistrations.push({ options, component }); return () => {} },
  },
}
fallbackPlugin.apply(fallbackCtx)
assert.equal(fallbackRegistrations.length, 1)
const fallbackElement = fallbackRegistrations[0].component({})
assert.equal(fallbackElement.props.t('title'), '番茄钟')
assert.equal(fallbackElement.props.t('pause'), '暂停')

console.log('header-clock smoke test passed')
