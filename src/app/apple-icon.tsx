import { ImageResponse } from 'next/og'

export const size = {
  width: 180,
  height: 180,
}
export const contentType = 'image/png'

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#6366f1',
          borderRadius: '36px',
          position: 'relative',
        }}
      >
        <span
          style={{
            fontSize: 108,
            fontWeight: 'bold',
            color: 'white',
          }}
        >
          G
        </span>
        <div
          style={{
            position: 'absolute',
            top: 24,
            right: 32,
            width: 40,
            height: 40,
            borderRadius: '50%',
            background: '#fbbf24',
          }}
        />
      </div>
    ),
    {
      ...size,
    }
  )
}
