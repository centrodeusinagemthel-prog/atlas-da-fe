(function () {
  const menuButton = document.querySelector('[data-menu-button]');
  const nav = document.querySelector('[data-nav]');
  if (menuButton && nav) {
    menuButton.addEventListener('click', function () {
      const open = nav.classList.toggle('is-open');
      menuButton.setAttribute('aria-expanded', String(open));
    });
  }

  document.querySelectorAll('[data-filter]').forEach(function (button) {
    button.addEventListener('click', function () {
      const filter = button.dataset.filter;
      document.querySelectorAll('[data-filter]').forEach(function (item) {
        item.classList.toggle('is-active', item === button);
      });
      document.querySelectorAll('[data-post-card]').forEach(function (card) {
        const category = card.dataset.category;
        card.hidden = filter !== 'All' && category !== filter;
      });
    });
  });

  const search = document.querySelector('[data-search]');
  if (search) {
    search.addEventListener('input', function () {
      const term = search.value.trim().toLowerCase();
      document.querySelectorAll('[data-search-card]').forEach(function (card) {
        card.hidden = term && !card.textContent.toLowerCase().includes(term);
      });
    });
  }
})();
