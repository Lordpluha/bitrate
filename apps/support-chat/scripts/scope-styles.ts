import type { AtRule, Container, Node, Plugin } from 'postcss'

/**
 * The element MFECP mounts the chat into, and the panel, which is portalled to `<body>`, with the
 * element around it that places it on the page.
 */
const ROOTS = "[data-mfecp='SupportChat'], [data-support-chat], :has(> [data-support-chat])"
/** `:where` adds no specificity, so utilities keep the order Tailwind gave them. */
const SCOPE = `:where(${ROOTS}, :is(${ROOTS}) *)`

const isLayer = (node: Container | undefined, name: string): node is AtRule =>
  node?.type === 'atrule' && (node as AtRule).name === 'layer' && (node as AtRule).params === name

/** Tailwind's utilities start with a class; `*` cannot follow another simple selector. */
const scopeSelector = (selector: string) => `${SCOPE}${selector.replace(/^\*(?!\|)/, '')}`

/** Nested rules inherit the scope of the utility around them; only the outer one gets it. */
const isInsideRule = ({ parent }: Node): boolean => {
  if (!parent) return false
  if (parent.type === 'rule') return true
  if (parent.type === 'atrule' && (parent as AtRule).name.endsWith('keyframes')) return true
  return isInsideRule(parent)
}

/** Keeps the chat's stylesheet from touching the page it is loaded into; see src/styles.css. */
export function scopeStyles(): Plugin {
  return {
    postcssPlugin: 'support-chat-scope',
    OnceExit(root) {
      for (const node of [...(root.nodes ?? [])]) {
        // Theme variants (`:root.light`) and the page-wide base rules belong to the host.
        if (node.type === 'rule' || isLayer(node as Container, 'base')) node.remove()
        else if (isLayer(node as Container, 'utilities')) {
          ;(node as AtRule).walkRules((rule) => {
            if (!isInsideRule(rule)) rule.selectors = rule.selectors.map(scopeSelector)
          })
        }
      }
    },
  }
}
