/* Keep catalogue identity stable while resolving published song media. */
(function(root){
  'use strict';
  function url(path,library){
    const absolute=/^https?:\/\//i.test(path);
    const encoded=absolute?path:path.split('/').map(encodeURIComponent).join('/');
    const address=new URL(encoded,library);
    // Pages does not serve the affected tilde-named song directories. Their
    // tracked files are available on the same public repository's raw origin.
    if(address.origin==='https://danvneitzel.github.io'&&address.pathname.startsWith('/piu-songs/Songs/')&&
        /~|%7e/i.test(address.pathname)){
      return 'https://raw.githubusercontent.com/danvneitzel/piu-songs/main/'+
        address.pathname.slice('/piu-songs/'.length)+address.search+address.hash;
    }
    return address.href;
  }
  root.PiuLibraryMedia={url};
})(globalThis);
