import path from 'node:path';

// Vendored browser assets (NeuroMechFly model, meshes, three.js) live under ui/vendor and are the
// only directory the server serves by path. The panel's own four files keep their fixed allowlist.
export const VENDOR_PREFIX='/vendor/';
const CONTENT_TYPES=Object.freeze({
  '.js':'text/javascript',
  '.json':'application/json',
  '.stl':'model/stl',
  '.md':'text/markdown; charset=utf-8',
  '.txt':'text/plain; charset=utf-8'
});
const SEGMENT=/^[A-Za-z0-9_-][A-Za-z0-9._-]*$/;

// Map a request path to a file inside ui/vendor, or null when the request is anything other than
// a plain file there: traversal in any spelling, encoded dots, backslashes, NUL bytes, absolute or
// drive-letter paths, hidden files, trailing slashes and extensions outside the allowlist. The
// resolved path is checked against the vendor root as a final guard.
export function resolveVendorFile(root,pathname){
  if(typeof pathname!=='string'||!pathname.startsWith(VENDOR_PREFIX))return null;
  let relative;
  try{relative=decodeURIComponent(pathname.slice(VENDOR_PREFIX.length));}catch{return null;}
  if(!relative||relative.includes('..')||/[\\\0]/.test(relative)||relative.startsWith('/')||/^[A-Za-z]:/.test(relative))return null;
  const segments=relative.split('/');
  if(segments.some(segment=>!SEGMENT.test(segment)))return null;
  const type=CONTENT_TYPES[path.extname(relative).toLowerCase()];
  if(!type)return null;
  const vendorRoot=path.resolve(root,'ui','vendor'),file=path.resolve(vendorRoot,...segments);
  if(!file.startsWith(vendorRoot+path.sep))return null;
  return {file,type};
}
