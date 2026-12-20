import api from './api'

const itemService = {
  async list(params = {}) {
    const response = await api.get('/items', { params })
    return response.data
  },
  async categories() {
    const response = await api.get('/items/categories')
    return response.data
  },
  async mine() {
    const response = await api.get('/items/mine')
    return response.data
  },
  async get(id) {
    const response = await api.get(`/items/${id}`)
    return response.data
  },
  async create(formData) {
    const response = await api.post('/items', formData)
    return response.data
  },
  async update(id, formData) {
    const response = await api.patch(`/items/${id}`, formData)
    return response.data
  },
  async remove(id) {
    const response = await api.delete(`/items/${id}`)
    return response.data
  },
  async flag(id) {
    const response = await api.post(`/items/${id}/flag`)
    return response.data
  },
}

export default itemService
