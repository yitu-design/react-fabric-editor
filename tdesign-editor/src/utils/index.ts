export function getType(e) {
  const { type: t } = e;
  return t.indexOf('svg') >= 0
    ? 'svg'
    : t.indexOf('image') >= 0
    ? 'image'
    : t.indexOf('video') >= 0
    ? 'video'
    : t.indexOf('audio') >= 0
    ? 'audio'
    : 'image';
}

export function dataURLtoBlob(dataurl) {
  let arr = dataurl.split(','),
    mime = arr[0].match(/:(.*?);/)[1],
    bstr = atob(arr[1]),
    n = bstr.length,
    u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

// const url_params = new URLSearchParams(window.location.search);
export function blobToDataURL(blob, callback) {
  const a = new FileReader();
  a.onload = function (e) {
    callback(e.target.result);
  };
  a.readAsDataURL(blob);
}
