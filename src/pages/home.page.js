// Home page: product catalog with search, sort, filters and paging.
class HomePage {
  constructor(page) {
    this.page = page;
    this.cards = page.getByTestId(/^product-[0-9A-Z]{26}$/);
    this.names = page.getByTestId('product-name');
    this.prices = page.getByTestId('product-price');
    this.searchInput = page.getByTestId('search-query');
    this.searchSubmit = page.getByTestId('search-submit');
    this.searchReset = page.getByTestId('search-reset');
    this.noResults = page.getByTestId('no-results');
    this.sort = page.getByTestId('sort');
    this.next = page.getByTestId('pagination-next');
    this.prev = page.getByTestId('pagination-prev');
  }
  async goto() { await this.page.goto('/'); }
  async search(term) { await this.searchInput.fill(term); await this.searchSubmit.click(); }
  categoryCheckbox(id) { return this.page.getByTestId(`category-${id}`); }
  card(id) { return this.page.getByTestId(`product-${id}`); }
}
module.exports = { HomePage };
