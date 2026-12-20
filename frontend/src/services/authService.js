import api from './api'

const authService = {
  async register(values) {
    const response = await api.post('/auth/register', values)
    return response.data
  },
  async login(values) {
    const response = await api.post('/auth/login', values)
    return response.data
  },
  async me() {
    const response = await api.get('/auth/me')
    return response.data
  },
}

export default authService
