export class ApiError extends Error {
  constructor({ status, field, message }) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.field = field
  }
}

export async function request(path, { method = 'GET', body } = {}) {
  let response

  try {
    response = await fetch(path, {
      method,
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError({
      status: 0,
      field: 'form',
      message: 'Could not reach the server.',
    })
  }

  if (response.status === 204) {
    return null
  }

  let data = null
  const text = await response.text()
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!response.ok) {
    throw new ApiError({
      status: response.status,
      field: data?.error?.field ?? 'form',
      message: data?.error?.message ?? 'Something went wrong.',
    })
  }

  return data
}

export const api = {
  get(path) {
    return request(path, { method: 'GET' })
  },
  post(path, body) {
    return request(path, { method: 'POST', body })
  },
  put(path, body) {
    return request(path, { method: 'PUT', body })
  },
  delete(path) {
    return request(path, { method: 'DELETE' })
  },
}
