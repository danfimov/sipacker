import type { Element } from 'xml-js'

// Characters that XML 1.0 does not allow even when escaped
// eslint-disable-next-line no-control-regex
const forbidden = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g

const escapeText = (text: unknown) =>
  String(text ?? '')
    .replace(forbidden, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')

const escapeAttribute = (text: unknown) =>
  escapeText(text).replaceAll('"', '&quot;').replaceAll('\n', '&#10;')

/** js2xml from xml-js corrupts quotes and ampersands, so elements are serialized here */
export function toXml(node: Element): string {
  if (node.type === 'text') return escapeText(node.text)
  if (node.type === 'cdata') return escapeText(node.cdata)
  if (node.type !== 'element') return ''
  const attributes = Object.entries(node.attributes ?? {})
    .filter(([, value]) => value !== undefined && value !== '')
    .map(([name, value]) => ` ${name}="${escapeAttribute(value)}"`)
    .join('')
  const content = (node.elements ?? []).map(toXml).join('')
  return `<${node.name}${attributes}${content ? `>${content}</${node.name}>` : '/>'}`
}

type Attributes = NonNullable<Element['attributes']>

/** Creates an element, children can be elements or a text */
export const h = (
  name: string,
  attributes: Attributes = {},
  children: Element[] | string = []
): Element => ({
  type: 'element',
  name,
  attributes,
  elements: typeof children === 'string' ? [{ type: 'text', text: children }] : children,
})

export const child = (element: Element | undefined, name: string) =>
  element?.elements?.find(e => e.name === name)

export const children = (element: Element | undefined, name: string) =>
  element?.elements?.filter(e => e.name === name) ?? []

export const attribute = (element: Element | undefined, name: string) => {
  const value = element?.attributes?.[name]
  return value === undefined ? undefined : String(value)
}

export const text = (element: Element | undefined) =>
  (element?.elements ?? []).map(e => String(e.text ?? e.cdata ?? '')).join('')
