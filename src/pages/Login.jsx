import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { message, Button } from 'antd'
import { GoogleLogin } from '@react-oauth/google'
import { LoginOutlined } from '@ant-design/icons'
import { useAuth } from '../contexts/AuthContext'
import VariantSwitch, { useDesignVariant } from '../components/ui/VariantSwitch'
import './Login.css'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

const VARIANT_DESCRIPTIONS = {
    a: 'Nền xám, thẻ trắng có logo',
    b: 'Nền navy phẳng, thẻ trắng có logo',
    c: 'Chia đôi màn hình',
}

const Logo = ({ className = '' }) => (
    <img src="/vku-mark.png" alt="Logo VKU" width="94" height="60" className={`login-logo ${className}`} />
)

const LoginBox = ({ showLogo = true, onGoogleSuccess, onGoogleError, onMockLogin }) => (
    <div className="login-box">
        {showLogo && <Logo />}
        <h1 className="login-box__title">VKU Schedule</h1>
        <p className="login-box__sub">Xếp lịch học cho sinh viên VKU</p>

        <p className="login-box__hint">Đăng nhập bằng tài khoản VKU</p>
        <div className="login-box__action">
            {USE_MOCK ? (
                <Button type="primary" size="large" icon={<LoginOutlined />} onClick={onMockLogin} block>
                    Đăng nhập (Mock Mode)
                </Button>
            ) : (
                <GoogleLogin
                    onSuccess={onGoogleSuccess}
                    onError={onGoogleError}
                    useOneTap
                    text="signin_with"
                    shape="rectangular"
                    size="large"
                />
            )}
        </div>
        <p className="login-box__note">Chỉ chấp nhận email có đuôi @vku.udn.vn</p>
    </div>
)

const Login = () => {
    const navigate = useNavigate()
    const { login, isAuthenticated } = useAuth()
    const [variant, setVariant] = useDesignVariant('login')

    useEffect(() => {
        if (isAuthenticated) {
            navigate('/home')
        }
    }, [isAuthenticated, navigate])

    const handleSuccess = async (credentialResponse) => {
        try {
            await login(credentialResponse.credential)
            message.success('Đăng nhập thành công!')
            navigate('/home')
        } catch (error) {
            message.error(error.message || 'Đăng nhập thất bại')
        }
    }

    const handleError = () => {
        message.error('Đăng nhập thất bại. Vui lòng thử lại.')
    }

    const handleMockLogin = async () => {
        try {
            await login('mock-credential')
            message.success('Đăng nhập thành công (Mock Mode)!')
            navigate('/home')
        } catch (error) {
            message.error(error.message || 'Đăng nhập thất bại')
        }
    }

    const boxProps = {
        onGoogleSuccess: handleSuccess,
        onGoogleError: handleError,
        onMockLogin: handleMockLogin,
    }

    return (
        <>
            {variant === 'a' && (
                <main className="login-page login-page--plain">
                    <div className="login-card login-card--red-top">
                        <LoginBox {...boxProps} />
                    </div>
                </main>
            )}

            {variant === 'b' && (
                <main className="login-page login-page--navy">
                    <div className="login-card login-card--yellow-top">
                        <LoginBox {...boxProps} />
                    </div>
                </main>
            )}

            {variant === 'c' && (
                <main className="login-split">
                    <section className="login-split__intro" aria-label="Giới thiệu">
                        <div className="login-split__logo-tile">
                            <Logo />
                        </div>
                        <h2 className="login-split__title">VKU Schedule</h2>
                        <p className="login-split__lead">
                            Xếp lịch học cho sinh viên Trường Đại học Công nghệ Thông tin và Truyền thông Việt – Hàn.
                        </p>
                        <ul className="login-split__points">
                            <li>Chọn môn, xếp lịch thủ công hoặc tự động theo yêu cầu</li>
                            <li>Kiểm tra trùng lịch trước khi đăng ký học phần</li>
                            <li>Xem đánh giá môn học và giảng viên từ sinh viên khác</li>
                        </ul>
                    </section>
                    <section className="login-split__form">
                        <Logo className="login-logo--mobile" />
                        <LoginBox {...boxProps} showLogo={false} />
                    </section>
                </main>
            )}

            <VariantSwitch
                label="Đăng nhập"
                variant={variant}
                onChange={setVariant}
                descriptions={VARIANT_DESCRIPTIONS}
            />
        </>
    )
}

export default Login
