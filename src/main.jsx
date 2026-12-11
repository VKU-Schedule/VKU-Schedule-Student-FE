import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { ConfigProvider } from 'antd'
import viVN from 'antd/locale/vi_VN'
import { GoogleOAuthProvider } from '@react-oauth/google'
import { AuthProvider } from './contexts/AuthContext'
import App from './App'
import './index.css'
import './styles/theme.css'

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || 'your-google-client-id'

// Theme V2 — màu cổng Daotao VKU (design-system/vku-schedule-student/MASTER.md)
const vkuTheme = {
    token: {
        colorPrimary: '#C42031',
        colorLink: '#D11E2E',
        colorInfo: '#374F8A',
        colorSuccess: '#2E7D32',
        colorWarning: '#F7961E',
        colorError: '#C42031',
        colorInfoBg: '#EEF1F7',
        colorInfoBorder: '#C9D0E2',
        colorSuccessBg: '#EDF6EE',
        colorSuccessBorder: '#B9DBBB',
        colorWarningBg: '#FFF6EA',
        colorWarningBorder: '#F9CB8F',
        colorErrorBg: '#FBEAEC',
        colorErrorBorder: '#F0B8BE',
        colorText: '#333333',
        colorTextSecondary: '#666666',
        colorBorder: '#D0D0D0',
        colorBorderSecondary: '#DDDDDD',
        colorBgLayout: '#F4F4F4',
        borderRadius: 4,
        borderRadiusLG: 4,
        borderRadiusSM: 2,
        fontFamily: "'Inter', 'Helvetica Neue', Helvetica, Arial, sans-serif",
        fontSize: 14,
        motionDurationMid: '0.15s',
        motionDurationSlow: '0.2s',
        boxShadowTertiary: 'none',
    },
    components: {
        Button: { primaryShadow: 'none', defaultShadow: 'none', dangerShadow: 'none', fontWeight: 500 },
        Card: { headerBg: '#F1F1F1', headerFontSize: 16 },
        Table: { headerBg: '#F1F1F1', headerColor: '#1A1A1A', rowHoverBg: '#FFF8D6' },
        Tabs: { inkBarColor: '#C42031', itemSelectedColor: '#C42031', itemHoverColor: '#D11E2E' },
        Modal: { titleFontSize: 17 },
    },
}

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
            <BrowserRouter>
                <ConfigProvider locale={viVN} theme={vkuTheme}>
                    <AuthProvider>
                        <App />
                    </AuthProvider>
                </ConfigProvider>
            </BrowserRouter>
        </GoogleOAuthProvider>
    </React.StrictMode>,
)
