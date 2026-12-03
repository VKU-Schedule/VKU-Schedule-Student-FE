import { createContext, useContext, useState, useEffect } from 'react'
import { authAPI } from '../services/api'
import { AUTH_STORAGE_KEY, clearStoredAccount, getErrorMessage, getStoredAccount } from '../services/httpClient'

const AuthContext = createContext(null)

export const useAuth = () => {
    const context = useContext(AuthContext)
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider')
    }
    return context
}

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        // Đã đăng nhập nếu còn token chưa hết hạn (dữ liệu cũ không có token thì phải đăng nhập lại)
        const savedUser = getStoredAccount()
        if (savedUser) {
            setUser(savedUser)
        } else {
            clearStoredAccount()
        }
        setLoading(false)
    }, [])

    const login = async (credential) => {
        try {
            // Send Google credential to backend
            const response = await authAPI.login(credential)
            const userData = response.data

            // Validate VKU email
            if (!userData.email || !userData.email.endsWith('@vku.udn.vn')) {
                throw new Error('Chỉ chấp nhận email @vku.udn.vn')
            }

            // Ensure user has ID and the gateway token
            if (!userData.id || !userData.token) {
                throw new Error('Dữ liệu người dùng không hợp lệ')
            }

            setUser(userData)
            localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(userData))
            return userData
        } catch (error) {
            // Provide more specific error message
            if (error.response) {
                throw new Error(getErrorMessage(error, 'Đăng nhập thất bại'))
            } else if (error.request) {
                throw new Error('Không thể kết nối đến server. Vui lòng kiểm tra backend đang chạy.')
            }
            throw error
        }
    }

    const logout = () => {
        setUser(null)
        clearStoredAccount()
    }

    const value = {
        user,
        loading,
        login,
        logout,
        isAuthenticated: !!user
    }

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
