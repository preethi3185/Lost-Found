export const unwrapData = (payload, key) => {
  const data = payload?.data ?? payload
  return key && data && !Array.isArray(data) && key in data ? data[key] : data
}

export const unwrapList = (payload) => {
  const data = payload?.data ?? payload
  if (Array.isArray(data)) return data
  if (Array.isArray(data?.items)) return data.items
  if (Array.isArray(data?.claims)) return data.claims
  if (Array.isArray(data?.users)) return data.users
  throw new Error('The server returned an unexpected list response.')
}

export const errorMessage = (error) => {
  const payload = error?.response?.data
  if (Array.isArray(payload?.errors) && payload.errors.length) {
    return payload.errors.map((entry) => entry.msg || entry.message).join(' ')
  }
  return payload?.message || error?.message || 'Something went wrong.'
}

export const itemId = (item) => item?._id || item?.id

export const personId = (person) =>
  typeof person === 'string' ? person : person?._id || person?.id
