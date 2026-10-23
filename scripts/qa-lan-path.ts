export function publicQaPath(raw: string, target: number) {
  let path: string;
  try {path = decodeURIComponent(new URL(raw,'http://qa.invalid').pathname).replaceAll('\\','/').toLowerCase();}
  catch {return false;}
  if(path.includes('\0') || path.includes('%') || path.includes('/.git/') || /\/(?:\.env(?:\.|\/|$)|[^/]+\.(?:pfx|pem|key|cer|secret))/.test(path)) return false;
  if(path.includes('/.data/')) {
    const cache=target===5199?'user-feedback-p10-vite':'user-feedback-p09-vite';
    return path.startsWith('/@fs/') && path.includes(`/.data/${cache}/deps/`) && /\.(?:js|map)$/.test(path);
  }
  return true;
}
