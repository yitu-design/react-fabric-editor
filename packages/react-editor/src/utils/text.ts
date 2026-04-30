export function removeTags(e = '') {
  return (e = e.replace(/<\/p>/gi, '\n')).replace(/(<([^>]+)>)/gi, '');
}
