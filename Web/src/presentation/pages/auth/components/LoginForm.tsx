import { useState } from 'react'
import { Alert, Button, Checkbox, Form, Input } from 'antd'
import { LockOutlined, UserOutlined } from '@ant-design/icons'

export interface LoginFormValues {
  username: string
  password: string
  remember: boolean
}

interface Props {
  loading?: boolean
  error?: string | null
  onSubmit: (values: LoginFormValues) => void
}

export const LoginForm = ({ loading, error, onSubmit }: Props) => {
  const [form] = Form.useForm<LoginFormValues>()
  const [showForgotHint, setShowForgotHint] = useState(false)
  const [capsLock, setCapsLock] = useState(false)

  return (
    <Form<LoginFormValues>
      form={form}
      layout="vertical"
      requiredMark={false}
      initialValues={{ remember: true }}
      onFinish={(values) => onSubmit({ ...values, username: values.username.trim() })}
      className="auth-form"
      disabled={loading}
    >
      <Form.Item
        name="username"
        label="Tên đăng nhập"
        rules={[{ required: true, whitespace: true, message: 'Vui lòng nhập tên đăng nhập' }]}
      >
        <Input
          size="large"
          prefix={<UserOutlined className="auth-form__icon" />}
          placeholder="Nhập tên đăng nhập"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          autoFocus
        />
      </Form.Item>

      <Form.Item
        name="password"
        label="Mật khẩu"
        rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}
        extra={capsLock ? <span className="auth-form__warn">Caps Lock đang bật</span> : undefined}
      >
        <Input.Password
          size="large"
          prefix={<LockOutlined className="auth-form__icon" />}
          placeholder="Nhập mật khẩu"
          autoComplete="current-password"
          onKeyUp={(e) => setCapsLock(e.getModifierState('CapsLock'))}
          onBlur={() => setCapsLock(false)}
        />
      </Form.Item>

      <div className="auth-form__row">
        <Form.Item name="remember" valuePropName="checked" noStyle>
          <Checkbox>Ghi nhớ đăng nhập</Checkbox>
        </Form.Item>
        <button type="button" className="auth-link" onClick={() => setShowForgotHint((v) => !v)}>
          Quên mật khẩu?
        </button>
      </div>

      {showForgotHint && (
        <Alert
          className="auth-form__alert"
          type="info"
          showIcon
          title="Vui lòng liên hệ bộ phận Công nghệ thông tin của bệnh viện để được cấp lại mật khẩu."
        />
      )}

      {error && <Alert className="auth-form__alert" type="error" showIcon title={error} />}

      <Button type="primary" htmlType="submit" size="large" block loading={loading} className="auth-form__submit">
        {loading ? 'Đang đăng nhập…' : 'Đăng nhập'}
      </Button>
    </Form>
  )
}
