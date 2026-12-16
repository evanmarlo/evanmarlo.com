// Click a project photo to view it full size. Arrow keys / buttons step through
// that project's photos; Escape, the close button or a click on the backdrop closes it.
// Without JS the photos are plain links to the full-size image, so nothing breaks.
(function () {
  const links = Array.from(document.querySelectorAll('a.zoom'));
  if (!links.length) return;

  const box = document.createElement('div');
  box.className = 'lightbox';
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Photo viewer');
  box.innerHTML =
    '<button class="lb-btn lb-close" aria-label="Close">&times;</button>' +
    '<button class="lb-btn lb-prev" aria-label="Previous photo">&#8249;</button>' +
    '<figure><img alt=""><figcaption></figcaption></figure>' +
    '<button class="lb-btn lb-next" aria-label="Next photo">&#8250;</button>';
  document.body.appendChild(box);

  const img = box.querySelector('img');
  const caption = box.querySelector('figcaption');
  let group = [];
  let index = 0;
  let opener = null;

  function show(i) {
    index = (i + group.length) % group.length;
    const link = group[index];
    const thumb = link.querySelector('img');
    img.src = link.href;
    img.alt = thumb ? thumb.alt : '';
    caption.textContent = (thumb ? thumb.alt : '') + '  ·  ' + (index + 1) + ' / ' + group.length;
    box.classList.toggle('single', group.length < 2);
  }

  function open(link) {
    // A "group" is every photo in the same project section.
    const section = link.closest('section');
    group = links.filter(function (l) { return l.closest('section') === section; });
    opener = link;
    show(group.indexOf(link));
    box.hidden = false;
    document.body.classList.add('lb-open');
    box.querySelector('.lb-close').focus();
  }

  function close() {
    box.hidden = true;
    img.removeAttribute('src');
    document.body.classList.remove('lb-open');
    if (opener) opener.focus();
  }

  links.forEach(function (link) {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      open(link);
    });
  });

  box.querySelector('.lb-close').addEventListener('click', close);
  box.querySelector('.lb-prev').addEventListener('click', function () { show(index - 1); });
  box.querySelector('.lb-next').addEventListener('click', function () { show(index + 1); });
  box.addEventListener('click', function (e) {
    if (e.target === box || e.target.tagName === 'FIGURE') close();
  });

  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(index - 1);
    else if (e.key === 'ArrowRight') show(index + 1);
  });
})();
