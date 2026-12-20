import api from './api'

const claimService = {
  async create(values) {
    const response = await api.post('/claims', values)
    return response.data
  },
  async mine() {
    const response = await api.get('/claims/mine')
    return response.data
  },
  async received() {
    const response = await api.get('/claims/received')
    return response.data
  },
  async get(id) {
    const response = await api.get(`/claims/${id}`)
    return response.data
  },
  async review(id, decision) {
    const response = await api.patch(`/claims/${id}/review`, { decision })
    return response.data
  },
  async cancel(id) {
    const response = await api.patch(`/claims/${id}/cancel`)
    return response.data
  },
}

export default claimService
