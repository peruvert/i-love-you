(() => {
  const mediaDirectory = new URL('./assets/media/', document.currentScript.src);
  const asset = (path) => new URL(path, mediaDirectory).href;

  window.FDA_MEDIA = Object.freeze({
    songs: Object.freeze([
      Object.freeze({
        title: 'ONLY',
        artist: 'LeeHi',
        audio: asset('audio/leehi-only.mp3'),
        cover: asset('covers/leehi-only.svg')
      }),
      Object.freeze({
        title: 'Pink + White',
        artist: 'Frank Ocean',
        audio: asset('audio/frank-ocean-pink-white.mp3'),
        cover: asset('covers/frank-ocean-pink-white.svg')
      }),
      Object.freeze({
        title: 'Japanese Denim',
        artist: 'Daniel Caesar',
        audio: asset('audio/daniel-caesar-japanese-denim.mp3'),
        cover: asset('covers/daniel-caesar-japanese-denim.svg')
      })
    ]),
    cinema: Object.freeze({
      video: asset('cinema-film.mp4'),
      poster: asset('cinema-cover.png')
    })
  });
})();
