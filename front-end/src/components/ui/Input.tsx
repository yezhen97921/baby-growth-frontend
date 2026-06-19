/* 自研 Input（Halo token）：兼容既有 antd Input 调用面。
   支持 prefix / allowClear / onPressEnter；附 Input.Password 与 Input.TextArea。 */
import { useRef, useState } from 'react'
import type {
  CSSProperties,
  InputHTMLAttributes,
  KeyboardEvent,
  ReactNode,
  TextareaHTMLAttributes,
} from 'react'
import { Icon } from './Icon'

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix' | 'size'> {
  prefix?: ReactNode
  suffix?: ReactNode
  allowClear?: boolean
  onPressEnter?: (e: KeyboardEvent<HTMLInputElement>) => void
}

/** 经原生 value setter 清空真实节点并派发 input 事件，让 React 正常合成一个
 *  携带真实 target/currentTarget 的 onChange（避免伪造事件对象）。 */
function clearViaNativeSetter(el: HTMLInputElement | null): void {
  if (!el) return
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set
  setter?.call(el, '')
  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.focus()
}

export function Input({ prefix, suffix, allowClear, onPressEnter, onKeyDown, className, style, ...rest }: InputProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const handleKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') onPressEnter?.(e)
    onKeyDown?.(e)
  }
  const showClear = allowClear && !!rest.value && !rest.disabled
  if (!prefix && !suffix && !allowClear) {
    return <input className={'input ' + (className || '')} style={style} onKeyDown={handleKey} {...rest} />
  }
  return (
    <span className={'input input-affix ' + (className || '')} style={style}>
      {prefix && <span className="input-fix">{prefix}</span>}
      <input ref={inputRef} className="input-core" onKeyDown={handleKey} {...rest} />
      {showClear && (
        <button
          type="button"
          className="input-clear"
          aria-label="清空"
          onClick={() => clearViaNativeSetter(inputRef.current)}
        >
          <Icon name="x" size={12} />
        </button>
      )}
      {suffix && <span className="input-fix">{suffix}</span>}
    </span>
  )
}

type PasswordProps = Omit<InputProps, 'prefix' | 'suffix' | 'type'>

function Password(props: PasswordProps) {
  const [show, setShow] = useState(false)
  return (
    <Input
      {...props}
      type={show ? 'text' : 'password'}
      suffix={
        <button
          type="button"
          className="input-clear"
          aria-label={show ? '隐藏密码' : '显示密码'}
          onClick={() => setShow((v) => !v)}
        >
          <Icon name={show ? 'eyeoff' : 'eye'} size={15} />
        </button>
      }
    />
  )
}

interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  style?: CSSProperties
}

function TextArea({ className, ...rest }: TextAreaProps) {
  return <textarea className={'textarea ' + (className || '')} {...rest} />
}

Input.Password = Password
Input.TextArea = TextArea
