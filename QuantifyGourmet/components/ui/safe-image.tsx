"use client"

import type { ImgHTMLAttributes } from "react"

/* eslint-disable @next/next/no-img-element */
export function SafeImage(props: ImgHTMLAttributes<HTMLImageElement>) {
  const { alt = "", ...rest } = props
  return <img alt={alt} {...rest} />
}
