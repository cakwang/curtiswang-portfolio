// Single-select category filter shared by the Ideas and Build listings.
// Entries can hold several categories, separated by "|" in data-tag.
(function () {
    const buttons = document.querySelectorAll('.listing-filters button');
    const entries = document.querySelectorAll('.listing-entries [data-tag]');

    buttons.forEach(button => button.addEventListener('click', () => {
        const tag = button.dataset.filter;
        buttons.forEach(b => b.setAttribute('aria-pressed', b === button));
        entries.forEach(entry => {
            entry.hidden = tag !== 'All' && !entry.dataset.tag.split('|').includes(tag);
        });
    }));
})();
