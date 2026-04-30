export async function downloadFile(file: Blob, fileName: string) {
  const c = document.createElement('a');
  const n = URL.createObjectURL(file);
  c.href = n;
  c.download = fileName;
  document.body.appendChild(c);
  c.click();
  setTimeout(function () {
    (document.body.removeChild(c), window.URL.revokeObjectURL(n));
  }, 0);
}
