import api from './api'

const adminService = {
  async summary() {
    const response = await api.get('/admin/summary')
    return response.data
  },
  async users() {
    const response = await api.get('/admin/users')
    return response.data
  },
  async items(params = {}) {
    const response = await api.get('/admin/items', { params })
    return response.data
  },
  async claims() {
    const response = await api.get('/admin/claims')
    return response.data
  },
  async updateItem(id, values) {
    const response = await api.patch(`/admin/items/${id}/status`, values)
    return response.data
  },
}

export default adminService
