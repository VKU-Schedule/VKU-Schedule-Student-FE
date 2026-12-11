import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { message, Button } from 'antd'
import { GoogleLogin } from '@react-oauth/google'
import { LoginOutlined } from '@ant-design/icons'
import { useAuth } from '../contexts/AuthContext'
import Panel from '../components/ui/Panel'
import './Login.css'

const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'

const Login = () => {
    const navigate = useNavigate()
    const { login, isAuthenticated } = useAuth()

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

    return (
        <div className="login">
            <div className="login-topbar" />
            <main className="login-main">
                <img src="/vku-mark.png" alt="VKU" className="login-mark" width="140" height="88" />
                <p className="login-org">
                    <span className="login-org__red">Đại học Đà Nẵng</span>
                    <span className="login-org__orange">Trường ĐH Công nghệ Thông tin và Truyền thông Việt - Hàn</span>
                    <span className="login-org__navy">Hệ thống xếp lịch học</span>
                </p>

                <Panel title="Đăng nhập" className="login-panel">
                    <p className="login-hint">Dùng tài khoản Google của trường để đăng nhập.</p>
                    <div className="login-action">
                        {USE_MOCK ? (
                            <Button
                                type="primary"
                                size="large"
                                icon={<LoginOutlined />}
                                onClick={handleMockLogin}
                                block
                            >
                                Đăng nhập (Mock Mode)
                            </Button>
                        ) : (
                            <GoogleLogin
                                onSuccess={handleSuccess}
                                onError={handleError}
                                useOneTap
                                text="signin_with"
                                shape="rectangular"
                                size="large"
                            />
                        )}
                    </div>
                    <p className="login-note">Chỉ chấp nhận email có đuôi <strong>@vku.udn.vn</strong></p>
                </Panel>
            </main>
            <footer className="login-footer">
                Trường Đại học Công nghệ Thông tin và Truyền thông Việt - Hàn, Đại học Đà Nẵng
            </footer>
        </div>
    )
}

export default Login
