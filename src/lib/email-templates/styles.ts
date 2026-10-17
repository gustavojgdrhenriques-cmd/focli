// Email clients cannot consume app CSS, so email-safe brand tokens live here.
export const main = { backgroundColor: '#ffffff', fontFamily: 'DM Sans, Arial, sans-serif' }
export const container = { padding: '32px 24px', maxWidth: '560px', margin: '0 auto' }
export const h1 = { fontFamily: 'Manrope, Arial, sans-serif', fontSize: '24px', fontWeight: 'bold' as const, color: '#32274d', margin: '0 0 20px' }
export const text = { fontSize: '16px', color: '#55515f', lineHeight: '1.6', margin: '0 0 24px' }
export const link = { color: '#8064D8', textDecoration: 'underline' }
export const button = { backgroundColor: '#8064D8', color: '#ffffff', fontSize: '16px', border: '1px solid #8064D8', borderRadius: '8px', padding: '14px 24px', textDecoration: 'none' }
export const footer = { fontSize: '12px', color: '#777181', lineHeight: '1.6', margin: '30px 0 0' }
export const codeStyle = { fontFamily: 'Courier, monospace', fontSize: '28px', fontWeight: 'bold' as const, color: '#8064D8', margin: '0 0 30px' }
export const darkModeCss = `
  @media (prefers-color-scheme: dark) {
    .dm-btn { background-color: #8064D8 !important; color: #ffffff !important; }
  }
  [data-ogsc] .dm-btn { background-color: #8064D8 !important; color: #ffffff !important; }
  [data-ogsb] .dm-btn { background-color: #8064D8 !important; color: #ffffff !important; }
`