"use client"

import { useEffect } from "react"
import { parseApiError, isTokenError } from "@/lib/auth-utils"
import { API_URL } from "@/lib/config"
import { usePOSStore } from "@/lib/store"

const RETRY_HEADER = "x-auth-retry"

let inFlightRefresh: Promise<boolean> | null = null

function isApiRequest(url: string): boolean {
  return url.startsWith(API_URL)
}

function isAuthBypassPath(url: string): boolean {
  return (
    url.startsWith(`${API_URL}/auth/login`) ||
    url.startsWith(`${API_URL}/auth/refresh`) ||
    url.startsWith(`${API_URL}/auth/logout`)
  )
}

function getRetryFlag(input: RequestInfo | URL, init?: RequestInit): boolean {
  if (input instanceof Request) {
    return input.headers.get(RETRY_HEADER) === "1"
  }

  const headers = new Headers(init?.headers)
  return headers.get(RETRY_HEADER) === "1"
}

function buildRetriedInit(init?: RequestInit): RequestInit {
  const headers = new Headers(init?.headers)
  headers.set(RETRY_HEADER, "1")

  const token = usePOSStore.getState().currentUser?.token
  if (token) {
    headers.set("Authorization", `Bearer ${token}`)
  }

  return {
    ...init,
    headers,
  }
}

export default function AuthFetchInterceptor() {
  useEffect(() => {
    if (typeof window === "undefined") return

    const originalFetch = window.fetch.bind(window)

    window.fetch = (async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const requestUrl = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url

      if (!isApiRequest(requestUrl) || isAuthBypassPath(requestUrl) || input instanceof Request) {
        return originalFetch(input, init)
      }

      const response = await originalFetch(input, init)

      if (response.status !== 401 || getRetryFlag(input, init)) {
        return response
      }

      const currentUser = usePOSStore.getState().currentUser
      if (!currentUser?.refreshToken) {
        return response
      }

      let shouldTryRefresh = true
      try {
        const { code } = await parseApiError(response.clone())
        shouldTryRefresh = !code || isTokenError(code)
      } catch {
        shouldTryRefresh = true
      }

      if (!shouldTryRefresh) {
        return response
      }

      if (!inFlightRefresh) {
        inFlightRefresh = usePOSStore.getState().refreshSession().finally(() => {
          inFlightRefresh = null
        })
      }

      const refreshed = await inFlightRefresh
      if (!refreshed) {
        return response
      }

      return originalFetch(input, buildRetriedInit(init))
    }) as typeof window.fetch

    return () => {
      window.fetch = originalFetch
    }
  }, [])

  return null
}
