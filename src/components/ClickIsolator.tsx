import type { HTMLAttributes } from 'react'

const ClickIsolator = (props: HTMLAttributes<HTMLDivElement>) => (
  <div
    role='presentation'
    onClick={e => e.stopPropagation()}
    onKeyDown={e => e.stopPropagation()}
    {...props}
  >
    {props.children}
  </div>
)

ClickIsolator.displayName = 'ClickIsolator'
export default ClickIsolator
